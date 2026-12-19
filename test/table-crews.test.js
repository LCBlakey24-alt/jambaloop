// Big groups at the turn-based card tables (owner direction, 19 December 2026): crews that share a seat.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createDeck} from '../bank-game.js';
import {BANK_CREW_SEATS, BANK_SEATS, bankCallerKey, passBank, publicBank, startBank, submitBank, advanceBank} from '../bank-room.js';
import {CARD_TABLE_SEATS, cardTableCallerKey, cardTableRanks, passCardTable, publicCardTable, startCardTable, submitCardTable} from '../card-table-room.js';
import {CREW_NAMES, callerKey, seatPlayers} from '../table-crews.js';
import {reconnectWindow} from '../room-presence.js';
import {decodeRoom, encodeRoom} from '../room-handover.js';
import {bigGroupLimit, maximumPlayers, playerRange} from '../public/game-config.js';

const seeded = (seed = 7) => {
  let value = seed;
  return max => {
    value = (value * 1103515245 + 12345) % 2147483648;
    return value % max;
  };
};

function bigRoom(mode, count, extra = {}) {
  const now = Date.now();
  const players = new Map(Array.from({length:count}, (_, index) => [`secret-key-${index + 1}`, {id:`p${index + 1}`, name:`Player ${index + 1}`, score:0}]));
  return {mode, game:1, host:'secret-tv-key', captain:'secret-key-1', playStyle:'individual', players, waiting:new Map(),
    lastSeen:new Map([...players.keys()].map(key => [key, now])),
    liveConnections:new Map([['secret-tv-key', {destroyed:false, writableEnded:false}]]), publications:0, ...extra};
}
const publish = room => { room.publications++; };
const keyOf = (room, id) => [...room.players].find(([, player]) => player.id === id)[0];
const crewKeys = (room, seatId) => room.tableCrews.list.find(crew => crew.id === seatId).members.map(id => keyOf(room, id));
const away = (room, key) => room.lastSeen.set(key, Date.now() - reconnectWindow - 1);

test('every card table and The Night Broker take thirty; Tumble Tray takes thirty in Teams and twelve individually', () => {
  assert.equal(bigGroupLimit, 30);
  for (const mode of ['bank', 'colourcircuit', 'relicriot', 'offer']) {
    assert.equal(maximumPlayers(mode), 30);
    assert.equal(playerRange(mode), '2–30');
  }
  assert.equal(maximumPlayers('edge', 'teams'), 30);
  assert.equal(maximumPlayers('edge', 'individual'), 12);
  assert.equal(playerRange('edge'), '1–30');
});

test('seatPlayers keeps one seat each up to the limit and deals a bigger group into even crews at random', () => {
  const players = Array.from({length:8}, (_, index) => ({id:'p' + index, name:'P' + index}));
  const solo = seatPlayers(players, 8, () => { throw new Error('no randomness needed'); });
  assert.equal(solo.crews, undefined);
  assert.deepEqual(solo.seats, players);
  for (const [count, seats] of [[9, 8], [13, 12], [13, 6], [30, 8], [30, 12], [30, 6]]) {
    const group = Array.from({length:count}, (_, index) => ({id:'p' + index, name:'P' + index}));
    const {seats:roster, crews} = seatPlayers(group, seats, seeded(count));
    assert.equal(roster.length, seats);
    assert.deepEqual(roster.map(seat => seat.name), CREW_NAMES.slice(0, seats));
    const sizes = crews.list.map(crew => crew.members.length);
    assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, 'crew sizes differ by at most one');
    assert.deepEqual(crews.list.flatMap(crew => crew.members).sort(), group.map(player => player.id).sort(), 'everyone is in exactly one crew');
    assert.ok(crews.list.every(crew => crew.calls === 0));
  }
  // The deal is random, not join order.
  const group = Array.from({length:30}, (_, index) => ({id:'p' + index, name:'P' + index}));
  assert.notDeepEqual(seatPlayers(group, 6, seeded(1)).crews.list[0].members, seatPlayers(group, 6, seeded(2)).crews.list[0].members);
});

// ---- Bank ----
function bankFixture(count = 30) {
  const room = bigRoom('bank', count, {bankTarget:20, bankJokerCount:2});
  // An ordered deck: every turn opens 2, then 4, 6, 8 (all "higher" guesses succeed).
  const cards = createDeck({jokerCount:2});
  const prefix = ['clubs-2', 'hearts-4', 'spades-6', 'diamonds-8', 'clubs-10', 'hearts-12'];
  const deckFactory = () => structuredClone([...prefix.map(id => cards.find(card => card.id === id)), ...cards.filter(card => !prefix.includes(card.id))]);
  startBank(room, publish, {deckFactory, gameId:'crew-bank', seatRandomInt:seeded(3)});
  let sequence = 0;
  const command = (type, extra = {}) => ({game:room.game, gameId:room.bank.gameId, turnId:room.bank.turnId,
    revision:room.bank.revision, actionId:'crew-' + (++sequence), type, ...extra});
  return {room, deckFactory, command};
}

test('Bank: thirteen to thirty play six crews on the settled rules; twelve still sit one to a seat', () => {
  assert.deepEqual([BANK_SEATS, BANK_CREW_SEATS], [12, 6]);
  const twelve = bankFixture(12).room;
  assert.equal(twelve.bank.players.length, 12);
  assert.equal(twelve.tableCrews, undefined);
  assert.equal(publicBank(twelve, 'secret-key-1').crew, undefined);
  for (const count of [13, 20, 30]) {
    const {room} = bankFixture(count);
    assert.equal(room.bank.players.length, 6);
    assert.equal(room.bank.target, 20);
    assert.equal(room.bank.jokerCount, 2);
    assert.equal(room.tableCrews.list.reduce((sum, crew) => sum + crew.members.length, 0), count);
  }
  const room = bigRoom('bank', 31, {bankTarget:20, bankJokerCount:2});
  assert.throws(() => startBank(room, publish), TypeError);
});

test('Bank crews: only the member holding the call decides, and the call passes along the crew after every card', () => {
  const {room, command} = bankFixture();
  const seat = room.bank.currentPlayerId;
  const members = crewKeys(room, seat);
  assert.ok(members.length === 5);
  assert.equal(bankCallerKey(room), members[0]);
  for (const key of members) {
    const view = publicBank(room, key);
    assert.equal(view.crew.seatId, seat);
    assert.equal(view.crew.isCaller, key === members[0]);
    assert.deepEqual(view.availableActions, key === members[0] ? ['replace', 'keep', 'higher', 'lower'] : []);
  }
  const otherSeat = room.bank.players.find(player => player.id !== seat).id;
  const outsider = crewKeys(room, otherSeat)[0];
  assert.deepEqual(publicBank(room, outsider).availableActions, []);
  assert.equal(publicBank(room, outsider).crew.active, false);
  // A crewmate without the call, and another crew, are refused.
  const [status, message] = submitBank(room, members[1], command('predict', {direction:'higher'}), publish);
  assert.equal(status, 403);
  assert.match(message, /Player \d+’s call/);
  assert.equal(submitBank(room, outsider, command('predict', {direction:'higher'}), publish)[0], 403);
  // The caller calls: the call moves to the next member, who calls next.
  const first = command('predict', {direction:'higher'});
  assert.deepEqual(submitBank(room, members[0], first, publish), [204]);
  assert.equal(room.bank.run, 1);
  assert.equal(bankCallerKey(room), members[1]);
  assert.deepEqual(publicBank(room, members[1]).availableActions, ['higher', 'lower', 'bank']);
  assert.deepEqual(publicBank(room, members[0]).availableActions, []);
  // A retry of the first caller's accepted action still answers quietly and changes nothing.
  const revision = room.bank.revision;
  assert.deepEqual(submitBank(room, members[0], first, publish), [204]);
  assert.equal(room.bank.revision, revision);
  assert.equal(bankCallerKey(room), members[1]);
  assert.deepEqual(submitBank(room, members[1], command('predict', {direction:'higher'}), publish), [204]);
  assert.equal(bankCallerKey(room), members[2]);
  assert.deepEqual(submitBank(room, members[2], command('bank'), publish), [204]);
  assert.equal(room.bank.players.find(player => player.id === seat).bank, 2);
  // Everyone in the crew carries the crew's score; other crews keep theirs.
  for (const key of members) assert.equal(room.players.get(key).score, 2);
  assert.equal(room.players.get(outsider).score, 0);
  // Next crew turn: the call carries on from where it left off.
  assert.deepEqual(advanceBank(room, room.host, publish, {deckFactory:() => structuredClone(createDeck({jokerCount:2}))}), [204]);
  assert.notEqual(room.bank.currentPlayerId, seat);
  assert.equal(callerKey(room, seat), members[3]);
});

test('Bank crews: an away caller is skipped for a connected crewmate, and only a wholly away crew can be passed', () => {
  const {room, command} = bankFixture();
  const members = crewKeys(room, room.bank.currentPlayerId);
  away(room, members[0]);
  assert.equal(bankCallerKey(room), members[1], 'the next connected member takes the call');
  assert.equal(publicBank(room, room.host).activeConnected, true);
  assert.equal(passBank(room, room.host, {...command('pass'), confirm:true}, publish)[0], 409, 'a crew with someone here cannot be passed');
  assert.deepEqual(submitBank(room, members[1], command('predict', {direction:'higher'}), publish), [204]);
  for (const key of members) away(room, key);
  const view = publicBank(room, room.host);
  assert.equal(view.activeConnected, false);
  assert.equal(view.canPass, true);
  assert.match(view.passWarning, /^End the \w+’ disconnected turn/);
  assert.deepEqual(passBank(room, room.host, {...command('pass'), confirm:true}, publish), [204]);
  assert.equal(room.bank.latestEvent.type, 'passed');
});

test('Bank crews: views carry crew names only (no deck, receipts or session keys) and survive a sealed handover', () => {
  const {room, command} = bankFixture();
  const members = crewKeys(room, room.bank.currentPlayerId);
  submitBank(room, members[0], command('predict', {direction:'higher'}), publish);
  for (const key of [room.host, ...room.players.keys()]) {
    const view = publicBank(room, key);
    const text = JSON.stringify(view);
    assert.doesNotMatch(text, /secret-key|secret-tv/);
    for (const field of ['deck', 'cursor', 'receipts', 'calls']) assert.ok(!text.includes(`"${field}"`), field);
    assert.equal(view.crews.length, 6);
    assert.ok(view.crews.every(crew => crew.members.every(member => /^Player \d+$/.test(member.name))));
  }
  assert.equal(publicBank(room, room.host).crew, undefined, 'the TV belongs to no crew');
  const copy = decodeRoom(JSON.parse(JSON.stringify(encodeRoom(room).data)));
  assert.deepEqual(copy.tableCrews, room.tableCrews);
  assert.equal(bankCallerKey(copy), members[1]);
});

// ---- Colour Circuit and Relic Riot ----
function tableFixture(mode, count = 30) {
  const room = bigRoom(mode, count);
  const options = {trustedRandomInt:seeded(11), gameId:`crew-${mode}`};
  startCardTable(room, publish, options);
  let sequence = 0;
  const command = (type, extra = {}) => ({game:room.game, gameId:room.cardTable.gameId, turnId:room.cardTable.turnId,
    revision:room.cardTable.revision, actionId:`crew-${++sequence}`, type, ...extra});
  return {room, options, command};
}

test('card tables seat their balanced number and deal the rest into crews: Colour Circuit 8, Relic Riot 12', () => {
  assert.deepEqual(CARD_TABLE_SEATS, {colourcircuit:8, relicriot:12});
  for (const [mode, seats] of Object.entries(CARD_TABLE_SEATS)) {
    const at = tableFixture(mode, seats).room;
    assert.equal(at.cardTable.players.length, seats);
    assert.equal(at.tableCrews, undefined);
    for (const count of [seats + 1, 20, 30]) {
      const {room} = tableFixture(mode, count);
      assert.equal(room.cardTable.players.length, seats);
      assert.ok(room.cardTable.players.every(player => /^crew-\d+$/.test(player.id)));
    }
    assert.throws(() => tableFixture(mode, 31), TypeError);
  }
});

test('Colour Circuit crews share one private hand: every crewmate sees it, no other phone or the TV does', () => {
  const {room} = tableFixture('colourcircuit');
  const handOf = seatId => room.cardTable.players.find(player => player.id === seatId).hand.map(card => card.id);
  const tv = JSON.stringify(publicCardTable(room, room.host));
  for (const seat of room.cardTable.players) {
    const own = handOf(seat.id);
    for (const key of crewKeys(room, seat.id)) {
      const view = publicCardTable(room, key);
      assert.deepEqual(view.hand.map(card => card.id), own, 'crewmates share the hand');
      assert.equal(view.crew.seatId, seat.id);
      const text = JSON.stringify(view);
      for (const other of room.cardTable.players) if (other.id !== seat.id) {
        for (const id of handOf(other.id)) assert.ok(!text.includes(`"${id}"`), 'another crew’s card never reaches this phone');
      }
      assert.doesNotMatch(text, /secret-key|secret-tv/);
    }
    for (const id of own) assert.ok(!tv.includes(`"${id}"`), 'no hand reaches the TV');
  }
  assert.equal(publicCardTable(room, room.host).hand, undefined);
  assert.ok(publicCardTable(room, room.host).players.every(player => player.members.length >= 3));
});

test('Colour Circuit crews: only the member whose turn it is plays, and the turn passes along the crew each turn', () => {
  const {room, options, command} = tableFixture('colourcircuit');
  const seat = room.cardTable.currentPlayerId;
  const members = crewKeys(room, seat);
  assert.equal(cardTableCallerKey(room), members[0]);
  const caller = publicCardTable(room, members[0]);
  const watcher = publicCardTable(room, members[1]);
  assert.equal(caller.canDraw, true);
  assert.equal(watcher.canDraw, false);
  assert.deepEqual(watcher.legalCardIds, []);
  assert.ok(watcher.hand.every(card => card.legal === false));
  assert.deepEqual(watcher.hand.map(card => card.id), caller.hand.map(card => card.id));
  assert.equal(watcher.players.find(player => player.id === seat).callerName, room.players.get(members[0]).name);
  assert.equal(submitCardTable(room, members[1], command('draw'), publish, options)[0], 403);
  const draw = command('draw');
  assert.deepEqual(submitCardTable(room, members[0], draw, publish, options), [204]);
  if (room.cardTable.currentPlayerId === seat) {
    // A playable draw: the same caller finishes the turn.
    assert.equal(cardTableCallerKey(room), members[0]);
    assert.deepEqual(submitCardTable(room, members[0], command('keep'), publish, options), [204]);
  }
  assert.notEqual(room.cardTable.currentPlayerId, seat);
  assert.equal(callerKey(room, seat), members[1], 'the next member plays the crew’s next turn');
  assert.deepEqual(submitCardTable(room, members[0], draw, publish, options), [204], 'a retry still answers quietly');
});

test('Colour Circuit crews: a whole game to the finish gives every member their crew’s place', () => {
  const {room, options, command} = tableFixture('colourcircuit');
  for (let guard = 0; room.cardTable.phase !== 'finished' && guard < 3000; guard++) {
    const key = cardTableCallerKey(room);
    const view = publicCardTable(room, key);
    const legal = view.hand.find(card => card.legal);
    const body = view.canKeep ? (legal ? command('play', {cardId:legal.id, ...(['wild', 'draw4'].includes(legal.kind) && {colour:'coral'})}) : command('keep'))
      : legal ? command('play', {cardId:legal.id, ...(['wild', 'draw4'].includes(legal.kind) && {colour:'teal'})}) : command('draw');
    assert.deepEqual(submitCardTable(room, key, body, publish, options), [204]);
  }
  assert.equal(room.cardTable.phase, 'finished');
  const ranks = cardTableRanks(room);
  assert.equal(ranks.size, 30, 'every player has a place');
  for (const crew of room.tableCrews.list) {
    const places = new Set(crew.members.map(id => ranks.get(id)));
    assert.equal(places.size, 1, 'a crew shares one place');
    const scores = new Set(crew.members.map(id => room.players.get(keyOf(room, id)).score));
    assert.equal(scores.size, 1);
  }
  assert.ok(room.tableCrews.list.every(crew => crew.calls > 0), 'every crew passed its turn along');
});

test('Relic Riot crews: anyone in a crew picks its character, the caller plays it, and a wholly away crew can be passed', () => {
  const {room, options, command} = tableFixture('relicriot');
  assert.equal(room.cardTable.players.length, 12);
  // Any member may ask for the crew's character; the cards are dealt once every crew has asked.
  for (const crew of room.tableCrews.list) {
    const key = keyOf(room, crew.members.at(-1));
    assert.deepEqual(submitCardTable(room, key, command('pick', {characterId:null}), publish, options), [204]);
  }
  assert.equal(room.cardTable.phase, 'playing');
  const seat = room.cardTable.currentPlayerId;
  const members = crewKeys(room, seat);
  const watcher = publicCardTable(room, members[1]);
  assert.deepEqual(watcher.legalCardIds, []);
  assert.deepEqual(watcher.targetIds, []);
  assert.equal(watcher.canEnd, false);
  assert.deepEqual(watcher.hand.map(card => card.id), publicCardTable(room, members[0]).hand.map(card => card.id));
  const caller = publicCardTable(room, members[0]);
  assert.ok(caller.legalCardIds.length > 0);
  for (const key of members) away(room, key);
  assert.equal(publicCardTable(room, room.host).canPass, true);
  assert.deepEqual(passCardTable(room, room.host, {...command('pass'), confirm:true}, publish, options), [204]);
  assert.notEqual(room.cardTable.currentPlayerId, seat);
  assert.equal(callerKey(room, seat), members[1], 'the crew’s next turn belongs to its next member');
});

test('shelf and guide distinguish individual seats from shared controls at the engine thresholds', async () => {
  const {sharedSeats} = await import('../public/game-config.js');
  for (const [mode, size] of Object.entries({...CARD_TABLE_SEATS, bank: BANK_SEATS, slamdeck: 8})) {
    assert.equal(sharedSeats(mode, size), 0);
    assert.equal(sharedSeats(mode, size + 1), mode === 'bank' ? BANK_CREW_SEATS : size);
  }
  assert.equal(sharedSeats('quizrace', 30), 0);
});
