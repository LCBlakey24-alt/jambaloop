// The Night Broker's room adapter (offer-room.js): per-viewer projections, authentication, the away-contestant
// pass, the single re-armable timer and a sealed-handover round trip in the middle of a claim window.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ASK_MS} from '../offer-game.js';
import {readOfferRules} from '../public/offer-rules.js';
import {
  advanceOffer, armOfferTimer, clearOfferTimer, offerContestantAway, offerRanks, passOffer, publicOffer, reviveOffer,
  startOffer, submitOffer,
} from '../offer-room.js';
import {reconnectWindow} from '../room-presence.js';
import {decodeRoom, encodeRoom} from '../room-handover.js';

function seeded(seed = 13) {
  let value = seed >>> 0;
  return max => { value = (Math.imul(value, 1664525) + 1013904223) >>> 0; return value % max; };
}

function fixture({count = 3, rules = {size:'quick'}} = {}) {
  const names = ['Alex', 'Sam', 'Jo', 'Kai', 'Rae', 'Lin', 'Max', 'Ola', 'Pat', 'Quin'];
  const players = new Map(Array.from({length:count}, (_, index) => ['private-key-' + (index + 1), {id:'p' + (index + 1), name:names[index], score:0}]));
  const room = {mode:'offer', game:1, host:'private-tv-key', captain:'private-key-1', playStyle:'individual',
    offerRules:readOfferRules(rules), players, waiting:new Map([['private-waiting', {id:'w1', name:'Later'}]]),
    lastSeen:new Map([...players.keys()].map(key => [key, Date.now()])),
    liveConnections:new Map([['private-tv-key', {destroyed:false, writableEnded:false}]]), publications:0};
  const publish = r => { r.publications++; };
  const randomInt = seeded();
  startOffer(room, publish, {trustedRandomInt:randomInt, gameId:'offer-room-1', seed:'room-test-seed-0001', now:Date.now()});
  const keyOf = id => [...room.players].find(([, player]) => player.id === id)[0];
  let sequence = 0;
  const submit = (id, type, extra = {}) => submitOffer(room, keyOf(id), {game:room.game, gameId:room.offer.gameId,
    turnId:room.offer.turnId, revision:room.offer.revision, actionId:'r-' + (++sequence), type, ...extra}, publish, {trustedRandomInt:randomInt});
  const contestant = () => room.offer.turn.contestant.slice(2);
  const away = id => room.lastSeen.set(keyOf(id), Date.now() - reconnectWindow - 1);
  return {room, publish, submit, contestant, keyOf, away, randomInt};
}

test('projections: the TV is neutral, each phone sees only its own secret, waiting phones and strangers see nothing', t => {
  const {room, submit, contestant, keyOf} = fixture();
  t.after(() => clearOfferTimer(room));
  assert.equal(submit(contestant(), 'pick', {locker:0})[0], 204);
  const turn = room.offer.turn;
  const tv = publicOffer(room, room.host);
  const tvText = JSON.stringify(tv);
  assert.equal(tv.mine, undefined);
  for (const secret of ['private-', 'room-test-seed', '"tips"', '"leans"', 'helper', 'spoiler', 'receipts', 'wobble']) assert.ok(!tvText.includes(secret), 'TV: ' + secret);
  assert.ok(tv.turn.lockers.every(locker => !('value' in locker)), 'nothing unopened on the TV');
  for (const [id, lean] of Object.entries(turn.leans)) {
    const view = publicOffer(room, keyOf(id));
    assert.equal(view.mine.lean, lean);
    assert.equal(view.mine.value, turn.lockers[turn.tips[id]]);
    const others = JSON.stringify({...view, mine:undefined});
    for (const secret of ['private-', '"tips"', '"leans"', 'helper', 'spoiler']) assert.ok(!others.includes(secret), id + ': ' + secret);
    const otherId = Object.keys(turn.leans).find(entry => entry !== id);
    if (turn.tips[otherId] !== turn.tips[id]) assert.ok(!('value' in view.turn.lockers[turn.tips[otherId]]), 'not another tipster’s locker');
  }
  assert.equal(publicOffer(room, keyOf(contestant())).mine, undefined);
  assert.equal(publicOffer(room, 'private-waiting'), undefined);
  assert.equal(publicOffer(room, 'not-in-room'), undefined);
});

test('authority: phones act only as themselves, the host cannot play, Next is the TV’s or captain’s', t => {
  const {room, publish, submit, contestant, keyOf} = fixture();
  t.after(() => clearOfferTimer(room));
  const body = {game:room.game, gameId:room.offer.gameId, turnId:room.offer.turnId, revision:room.offer.revision, actionId:'h1', type:'pick', locker:0};
  assert.equal(submitOffer(room, room.host, body, publish)[0], 403);
  assert.equal(submitOffer(room, keyOf(contestant()), {...body, game:2}, publish)[0], 409);
  assert.equal(submitOffer(room, keyOf(contestant()), {...body, type:'advance'}, publish)[0], 400);
  const other = [...room.players.values()].find(player => player.id !== contestant()).id;
  assert.equal(submit(other, 'pick', {locker:0})[0], 403);
  assert.equal(submit(contestant(), 'pick', {locker:0})[0], 204);
  // Retrying the same request is accepted without a second change.
  const revision = room.offer.revision;
  assert.equal(submitOffer(room, keyOf(contestant()), {...body, revision:revision - 1, actionId:'h1'}, publish)[0], 409);
  const plain = [...room.players.keys()].find(key => key !== room.captain);
  assert.equal(advanceOffer(room, plain, publish)[0], 403, 'a non-captain phone cannot move on');
  assert.equal(advanceOffer(room, room.host, publish)[0], 409, 'nothing to move on yet');
});

test('an away contestant: only after the grace, only the TV (or a covering captain), only when confirmed', t => {
  const {room, publish, contestant, away} = fixture();
  t.after(() => clearOfferTimer(room));
  const first = contestant();
  const body = () => ({game:room.game, gameId:room.offer.gameId, turnId:room.offer.turnId, revision:room.offer.revision, actionId:'pass-' + room.offer.revision, confirm:true});
  assert.equal(offerContestantAway(room), false);
  assert.equal(publicOffer(room, room.host).canPass, false);
  assert.equal(passOffer(room, room.host, body(), publish)[0], 409, 'still connected');
  away(first);
  assert.equal(offerContestantAway(room), true);
  const tv = publicOffer(room, room.host);
  assert.equal(tv.canPass, true);
  assert.equal(tv.pass.label, 'Move on');
  assert.equal(publicOffer(room, room.captain).canPass, room.captain !== room.host && false, 'the captain covers only while the TV is gone');
  assert.equal(passOffer(room, room.captain, body(), publish)[0], 403);
  assert.equal(passOffer(room, room.host, {...body(), confirm:false}, publish)[0], 400);
  assert.equal(passOffer(room, room.host, body(), publish)[0], 204);
  assert.notEqual(contestant(), first);
  assert.equal(room.offer.queue.at(-1), 'p:' + first);
  assert.equal(room.phase, 'offer-turn');
});

test('the claim window has one timer; a sealed handover mid-window restores every secret only to its owner', t => {
  const {room, publish, submit, contestant, keyOf} = fixture({count:4});
  t.after(() => clearOfferTimer(room));
  submit(contestant(), 'pick', {locker:1});
  assert.equal(submit(contestant(), 'ask')[0], 204);
  assert.equal(room.offer.turn.stage, 'ask');
  assert.ok(room.offerTimer, 'the claim window is timed');
  const [one] = Object.keys(room.offer.turn.leans);
  assert.equal(submit(one, 'claim', {band:'low', round:room.offer.turn.ask.round})[0], 204);
  const before = structuredClone(room.offer);
  const views = new Map([...room.players.keys(), room.host].map(key => [key, publicOffer(room, key)]));
  const encoded = encodeRoom(room);
  assert.deepEqual(encoded.skipped, []);
  assert.ok(!JSON.stringify(encoded.data).includes('offerTimer'), 'the timer is transient');
  clearOfferTimer(room);
  const restored = decodeRoom(JSON.parse(JSON.stringify(encoded.data)), encoded.images);
  restored.liveConnections = new Map([['private-tv-key', {destroyed:false, writableEnded:false}]]);
  for (const key of restored.players.keys()) restored.lastSeen.set(key, Date.now());
  assert.deepEqual(restored.offer, before);
  reviveOffer(restored, 4000);
  assert.equal(restored.offer.turn.ask.endsAt, before.turn.ask.endsAt + 4000);
  restored.offer.turn.ask.endsAt = before.turn.ask.endsAt;
  for (const [key, view] of views) assert.deepEqual(publicOffer(restored, key), view, 'same projection after the restore');
  armOfferTimer(restored, publish);
  t.after(() => clearOfferTimer(restored));
  assert.ok(restored.offerTimer, 'resumeTimers re-arms the window');
  // The claim already made is a duplicate; another tipster can still answer.
  const second = Object.keys(restored.offer.turn.leans).find(id => id !== one);
  const answer = submitOffer(restored, keyOf(second), {game:restored.game, gameId:restored.offer.gameId, turnId:restored.offer.turnId,
    revision:restored.offer.revision, actionId:'after-restore', type:'claim', band:'high', round:restored.offer.turn.ask.round}, publish, {trustedRandomInt:seeded(2)});
  assert.equal(answer[0], 204);
  assert.ok(ASK_MS > 0);
});

test('results: room phase and scores follow the engine; ranks only exist once finished', t => {
  const {room, publish, submit, contestant} = fixture({count:2});
  t.after(() => clearOfferTimer(room));
  assert.equal(offerRanks(room).size, 0);
  for (let turnNumber = 0; turnNumber < 2; turnNumber++) {
    submit(contestant(), 'pick', {locker:0});
    while (room.offer.turn.stage === 'open') {
      const turn = room.offer.turn;
      submit(contestant(), 'open', {locker:turn.lockers.findIndex((_, i) => i !== turn.own && !turn.opened.includes(i))});
    }
    submit(contestant(), 'decide', {choice:'take'});
    assert.equal(room.offer.turn.stage, 'reveal');
    assert.equal(advanceOffer(room, room.host, publish)[0], 204, 'Next completes the reveal');
    assert.equal(room.phase, 'offer-result');
    assert.equal(advanceOffer(room, room.captain, publish)[0], 204, 'the captain moves on');
  }
  assert.equal(room.phase, 'finished');
  assert.equal(offerRanks(room).size, 2);
  assert.ok(room.ceremony);
  for (const player of room.players.values()) assert.ok(player.score > 0);
});
