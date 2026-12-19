// The Night Broker's authoritative engine (offer-game.js): ladders, the Broker's published formula, the opening
// schedule, decisions, Helper/Spoiler shares, ranking, the per-viewer whitelist and action authority.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
  ASK_MS, FACTORS, LADDERS, REVEAL_STEP_MS, SCHEDULES, SPOT_BONUS, WOBBLE_LIMIT, act, bandOf, brokerMood, brokerOffer,
  createGame, nextDeadline, publicView, ranks, readOfferRules, round2sf, scores, shiftDeadlines, teamHand, tick,
} from '../offer-game.js';
import {offerSummary, resolvedOfferFormat} from '../public/offer-rules.js';

const sum = values => values.reduce((a, b) => a + b, 0);
/** A small seeded generator in place of node:crypto randomInt, so each scenario is repeatable. */
function seeded(seed = 7) {
  let value = seed >>> 0;
  return max => { value = (Math.imul(value, 1664525) + 1013904223) >>> 0; return value % max; };
}
const players = (count = 3) => Array.from({length:count}, (_, index) => ({id:'p' + (index + 1), name:['Alex', 'Sam', 'Jo', 'Kai', 'Rae', 'Lin', 'Max', 'Ola', 'Pat', 'Quin', 'Ros', 'Tam'][index]}));

function game({count = 3, rules = {}, seed = 'seed-for-tests-0001', randomInt = seeded(), contestants, now = 1_000_000} = {}) {
  const state = createGame({gameId:'offer-test-1', players:players(count), rules:{size:'quick', ...rules}, contestants}, {randomInt, seed, now});
  let counter = 0;
  const run = {state, randomInt, now};
  run.do = (actor, type, extra = {}, options = {}) => {
    const command = {gameId:run.state.gameId, turnId:run.state.turnId, revision:run.state.revision, actionId:'a' + (++counter), type, ...extra};
    const result = act(run.state, actor === 'host' ? {role:'host'} : {role:'player', playerId:actor}, command, {randomInt, now:run.now, ...options});
    if (result.ok) run.state = result.state;
    return {...result, command};
  };
  run.contestant = () => run.state.turn.contestant.slice(2);
  run.tipsters = () => Object.keys(run.state.turn.leans);
  /** Open lockers (lowest index first, never the contestant's own) until an offer arrives. */
  run.openRound = () => {
    const id = run.contestant();
    while (run.state.turn.stage === 'open') {
      const turn = run.state.turn;
      const index = turn.lockers.findIndex((_, i) => i !== turn.own && !turn.opened.includes(i));
      assert.equal(run.do(id, 'open', {locker:index}).ok, true);
    }
  };
  run.finishReveal = () => {
    run.now += REVEAL_STEP_MS * 3;
    tick(run.state, {now:run.now});
  };
  return run;
}

test('ladders: 20 full and 12 quick values, ascending and distinct, with the published totals', () => {
  assert.equal(LADDERS.full.length, 20);
  assert.equal(LADDERS.quick.length, 12);
  assert.equal(sum(LADDERS.full), 30068);
  assert.equal(sum(LADDERS.quick), 27056);
  for (const ladder of Object.values(LADDERS)) {
    assert.deepEqual([...ladder].sort((a, b) => a - b), [...ladder]);
    assert.equal(new Set(ladder).size, ladder.length);
  }
  assert.deepEqual([bandOf(1), bandOf(75), bandOf(100), bandOf(750), bandOf(1000), bandOf(10000)], ['low', 'low', 'middle', 'middle', 'high', 'high']);
});

test('opening schedule: 18 of 19 others in six rounds (full), 10 of 11 in four (quick), one offer per round', () => {
  assert.deepEqual([...SCHEDULES.full], [5, 4, 3, 3, 2, 1]);
  assert.deepEqual([...SCHEDULES.quick], [4, 3, 2, 1]);
  assert.equal(sum(SCHEDULES.full), 18);
  assert.equal(sum(SCHEDULES.quick), 10);
  assert.equal(FACTORS.full.length, SCHEDULES.full.length);
  assert.equal(FACTORS.quick.length, SCHEDULES.quick.length);
  for (const size of ['full', 'quick']) {
    const run = game({rules:{size}, count:2});
    assert.equal(run.do(run.contestant(), 'pick', {locker:0}).ok, true);
    const offersAfter = [];
    for (let round = 0; round < SCHEDULES[size].length; round++) {
      const before = run.state.turn.opened.length;
      run.openRound();
      offersAfter.push(run.state.turn.opened.length - before);
      assert.equal(run.state.turn.offers.length, round + 1);
      if (round < SCHEDULES[size].length - 1) assert.equal(run.do(run.contestant(), 'decide', {choice:'play'}).ok, true);
    }
    assert.deepEqual(offersAfter, [...SCHEDULES[size]]);
    assert.equal(run.state.turn.lockers.length - run.state.turn.opened.length, 2, 'two lockers remain for the last decision');
  }
});

test('the Broker formula: published, deterministic, rising and clamped; the brief example gives 340', () => {
  // Brief example: unopened average 1,000, factor 0.34 → 340.
  assert.equal(brokerOffer({size:'full', offerIndex:1, unopened:[1, 1999], temperament:'even', wobble:[0, 0, 0, 0, 0, 0]}), 340);
  assert.equal(round2sf(339), 340);
  assert.equal(round2sf(1234), 1200);
  assert.equal(round2sf(57.4), 57);
  const board = [1, 5, 25, 300, 5000, 10000];
  const offers = FACTORS.full.map((_, index) => brokerOffer({size:'full', offerIndex:index, unopened:board, temperament:'even', wobble:[0, 0, 0, 0, 0, 0]}));
  for (let i = 1; i < offers.length; i++) assert.ok(offers[i] > offers[i - 1], 'the factor rises offer by offer');
  // Temperament moves the factor by four hundredths either way.
  const at = temperament => brokerOffer({size:'full', offerIndex:2, unopened:board, temperament, wobble:[0, 0, 0, 0, 0, 0]});
  assert.ok(at('cautious') < at('even') && at('even') < at('generous'));
  // Clamped to the unopened range.
  assert.equal(brokerOffer({size:'quick', offerIndex:3, unopened:[10000, 10000], temperament:'generous', wobble:[6, 6, 6, 6]}), 10000);
  // Same seed, same mood; wobble stays within ±6 hundredths.
  assert.deepEqual(brokerMood('a-private-seed-1', 'full'), brokerMood('a-private-seed-1', 'full'));
  for (let n = 0; n < 40; n++) {
    const mood = brokerMood('seed-' + n + '-xxxxxxxx', 'full');
    assert.ok(['cautious', 'even', 'generous'].includes(mood.temperament));
    assert.equal(mood.wobble.length, 6);
    for (const value of mood.wobble) assert.ok(Number.isInteger(value) && Math.abs(value) <= WOBBLE_LIMIT);
  }
  assert.throws(() => brokerMood('short', 'full'));
  // Identical play with the same seed and randomness gives identical offers.
  const play = () => {
    const run = game({seed:'repeatable-seed-42', randomInt:seeded(99), count:2});
    run.do(run.contestant(), 'pick', {locker:3});
    run.openRound();
    return run.state.turn.offers;
  };
  assert.deepEqual(play(), play());
});

test('host rules: defaults follow the brief; unknown keys and out-of-range values are refused', () => {
  assert.deepEqual(readOfferRules(undefined), {size:'full', finalSwap:true, ranking:'total', spot:false, format:'auto', teams:3, draw:4});
  for (const bad of [{size:'huge'}, {finalSwap:'yes'}, {ranking:'sum'}, {format:'chaos'}, {teams:5}, {draw:1}, {draw:7}, {extra:true}, [], 'full']) {
    assert.equal(readOfferRules(bad), undefined, JSON.stringify(bad));
  }
  assert.equal(resolvedOfferFormat(readOfferRules({}), 8), 'everyone');
  assert.equal(resolvedOfferFormat(readOfferRules({}), 9), 'teams');
  assert.match(offerSummary({}, 4), /Fictional points only/);
});

test('deal, play on, final keep/swap and no-swap endings settle the right result', () => {
  // Deal at the first offer.
  let run = game({count:2});
  run.do(run.contestant(), 'pick', {locker:2});
  run.openRound();
  const first = run.state.turn.offers[0];
  assert.equal(run.do(run.contestant(), 'decide', {choice:'take'}).ok, true);
  assert.equal(run.state.turn.stage, 'reveal');
  run.finishReveal();
  assert.equal(run.state.phase, 'turn-result');
  assert.equal(run.state.results[run.state.turn.contestant].result, first);
  assert.equal(run.state.results[run.state.turn.contestant].kind, 'deal');

  // Play to the end with the final swap.
  for (const choice of ['keep', 'swap']) {
    run = game({count:2});
    run.do(run.contestant(), 'pick', {locker:5});
    for (let round = 0; round < 4; round++) {
      run.openRound();
      assert.equal(run.do(run.contestant(), 'decide', {choice:'play'}).ok, true);
    }
    assert.equal(run.state.turn.stage, 'final');
    assert.equal(run.do(run.contestant(), 'decide', {choice:'take'}).ok, false, 'the offer is gone at the final swap');
    assert.equal(run.do(run.contestant(), 'decide', {choice}).ok, true);
    const turn = run.state.turn;
    const other = turn.lockers.findIndex((_, i) => i !== turn.own && !turn.opened.includes(i));
    run.finishReveal();
    assert.equal(run.state.results[turn.contestant].result, turn.lockers[choice === 'keep' ? turn.own : other]);
  }

  // Final swap off: playing past the last offer opens the contestant's own locker.
  run = game({count:2, rules:{finalSwap:false}});
  run.do(run.contestant(), 'pick', {locker:1});
  for (let round = 0; round < 4; round++) { run.openRound(); run.do(run.contestant(), 'decide', {choice:'play'}); }
  assert.equal(run.state.turn.stage, 'reveal');
  assert.equal(run.state.turn.decision.kind, 'keep');
  run.finishReveal();
  assert.equal(run.state.results[run.state.turn.contestant].result, run.state.turn.lockers[1]);
});

test('Helpers earn 10% of the result, Spoilers 10% of what was missed below the best offer; ranking Total and Best', () => {
  const run = game({count:4, randomInt:seeded(3)});
  const first = run.contestant();
  run.do(first, 'pick', {locker:0});
  run.openRound();
  const best = run.state.turn.offers[0];
  run.do(first, 'decide', {choice:'play'});
  run.openRound();
  run.do(first, 'decide', {choice:'play'});
  run.openRound();
  run.do(first, 'decide', {choice:'play'});
  run.openRound();
  run.do(first, 'decide', {choice:'play'});
  run.do(first, 'decide', {choice:'keep'});
  run.finishReveal();
  const turn = run.state.turn;
  const result = turn.lockers[0];
  const bestOffer = Math.max(...turn.offers);
  assert.ok(bestOffer >= best);
  for (const [id, lean] of Object.entries(turn.leans)) {
    const expected = lean === 'helper' ? Math.round(result / 10) : Math.round(Math.max(0, bestOffer - result) / 10);
    assert.equal(turn.earnings[id], expected, lean);
    assert.equal(run.state.earnings[id], expected);
  }
  assert.ok(Object.values(turn.leans).includes('helper') && Object.values(turn.leans).includes('spoiler'), 'both leans are dealt among three tipsters');
});

test('ranking: equal totals share a place; Best result only breaks ties on tips and ignores the spot bonus', () => {
  const base = game({count:3});
  const state = structuredClone(base.state);
  state.phase = 'finished';
  state.turn = null;
  state.played = ['p:p1', 'p:p2', 'p:p3'];
  state.results = {'p:p1':{result:500, spotBonus:0}, 'p:p2':{result:450, spotBonus:SPOT_BONUS}, 'p:p3':{result:500, spotBonus:0}};
  state.earnings = {p1:50, p2:0, p3:60};
  state.rules = {...state.rules, ranking:'total'};
  assert.deepEqual(Object.fromEntries(scores(state).map(row => [row.id, row.score])), {p1:550, p2:550, p3:560});
  assert.deepEqual(Object.fromEntries(ranks(state)), {p3:1, p1:2, p2:2});
  state.rules = {...state.rules, ranking:'best'};
  assert.deepEqual(Object.fromEntries(scores(state).map(row => [row.id, row.score])), {p1:500, p2:450, p3:500});
  assert.deepEqual(Object.fromEntries(ranks(state)), {p3:1, p1:2, p2:3}, 'equal best results split on tips');
  state.earnings = {p1:60, p2:0, p3:60};
  assert.deepEqual(Object.fromEntries(ranks(state)), {p1:1, p3:1, p2:3});
  // A contestant draw ranks its contestants by result, whatever the ranking setting.
  state.rules = {...state.rules, ranking:'total'};
  state.format = 'draw';
  assert.deepEqual(Object.fromEntries(scores(state).map(row => [row.id, row.score])), {p1:500, p2:450, p3:500});
  assert.equal(publicView(state, null).ranking, 'best');
});

test('the whitelist: the TV and other phones never see an unopened value, another tipster’s locker or any lean', () => {
  const run = game({count:4, randomInt:seeded(11)});
  const contestant = run.contestant();
  run.do(contestant, 'pick', {locker:4});
  const turn = run.state.turn;
  const tipsters = run.tipsters();
  const scan = (view, viewer) => {
    // The viewer's own `mine` is checked separately below; everything else must be free of secrets.
    const text = JSON.stringify({...view, mine:undefined});
    for (const key of ['seed', 'wobble', '"temperament"', 'receipts', 'leanBag', '"tips"', '"leans"', 'suspended', 'helper', 'spoiler']) assert.ok(!text.includes(key), viewer + ' must not see ' + key);
    for (const [index, value] of turn.lockers.entries()) {
      const locker = view.turn.lockers[index];
      if (!turn.opened.includes(index)) assert.equal('value' in locker, false, viewer + ': unopened locker ' + (index + 1));
      else assert.equal(locker.value, value);
      void value;
    }
    assert.equal(view.turn.leans, undefined, viewer + ' sees no leans before the reveal');
  };
  const tv = publicView(run.state, null);
  scan(tv, 'tv');
  assert.equal(tv.mine, undefined);
  assert.deepEqual(tv.availableActions, []);
  const own = publicView(run.state, contestant);
  scan(own, contestant);
  assert.equal(own.mine, undefined, 'the contestant is told nothing');
  for (const id of tipsters) {
    const view = publicView(run.state, id);
    scan(view, id);
    assert.equal(view.mine.lean, run.state.turn.leans[id]);
    assert.equal(view.mine.locker, run.state.turn.tips[id] + 1);
    assert.equal(view.mine.value, turn.lockers[run.state.turn.tips[id]]);
    // Nobody else's told locker or value appears in this phone's view.
    for (const other of tipsters.filter(entry => entry !== id)) {
      const index = run.state.turn.tips[other];
      if (index !== run.state.turn.tips[id]) assert.equal('value' in view.turn.lockers[index], false);
    }
  }
  // Opened lockers become public to everyone.
  const index = turn.lockers.findIndex((_, i) => i !== turn.own);
  run.do(contestant, 'open', {locker:index});
  assert.equal(publicView(run.state, null).turn.lockers[index].value, run.state.turn.lockers[index]);
  assert.equal(publicView(run.state, null).latestEvent.locker, index + 1);
});

test('the staged reveal: other lockers at stage 1, the contestant’s own at stage 2, leans and earnings at stage 3', () => {
  const run = game({count:3});
  run.do(run.contestant(), 'pick', {locker:0});
  run.openRound();
  run.do(run.contestant(), 'decide', {choice:'take'});
  let tv = publicView(run.state, null);
  assert.equal(tv.turn.reveal.stage, 1);
  assert.equal('value' in tv.turn.lockers[0], false, 'own locker still sealed at stage 1');
  assert.ok(tv.turn.lockers.filter((_, i) => i !== 0).every(locker => 'value' in locker));
  assert.equal(tv.turn.leans, undefined);
  assert.equal(nextDeadline(run.state), run.now + REVEAL_STEP_MS);
  run.now += REVEAL_STEP_MS;
  assert.equal(tick(run.state, {now:run.now}), true);
  tv = publicView(run.state, null);
  assert.equal(tv.turn.lockers[0].value, run.state.turn.lockers[0]);
  assert.equal(tv.turn.leans, undefined);
  run.now += REVEAL_STEP_MS;
  tick(run.state, {now:run.now});
  tv = publicView(run.state, null);
  assert.equal(tv.phase, 'turn-result');
  assert.equal(tv.turn.leans.length, 2);
  assert.equal(nextDeadline(run.state), undefined);
  // An early Next completes the reveal at once.
  const early = game({count:3});
  early.do(early.contestant(), 'pick', {locker:0});
  early.openRound();
  early.do(early.contestant(), 'decide', {choice:'take'});
  assert.equal(early.do('host', 'advance').ok, true);
  assert.equal(early.state.phase, 'turn-result');
});

test('Ask the room: once per round before opening; claims are hidden until the window closes, then checked when lockers open', () => {
  const run = game({count:3, randomInt:seeded(5)});
  const contestant = run.contestant();
  run.do(contestant, 'pick', {locker:0});
  const [one, two] = run.tipsters();
  const present = new Set([contestant, one, two]);
  assert.equal(run.do(one, 'ask').ok, false, 'only the contestant asks');
  assert.equal(run.do(contestant, 'ask', {}, {present}).ok, true);
  assert.equal(run.state.turn.stage, 'ask');
  assert.equal(run.do(contestant, 'open', {locker:1}).ok, false, 'no opening while the room answers');
  const round = run.state.turn.ask.round;
  const claimed = run.do(one, 'claim', {band:'high', round}, {present});
  assert.equal(claimed.ok, true);
  let tv = publicView(run.state, null);
  assert.equal(tv.turn.ask.answered, 1);
  assert.deepEqual(tv.turn.claims, [], 'claims stay hidden until everyone has answered');
  assert.ok(!JSON.stringify(publicView(run.state, two)).includes('"high"'), 'another tipster cannot see the claim yet');
  assert.equal(run.do(one, 'claim', {band:'low', round}, {present}).ok, false, 'one claim per tipster');
  assert.equal(run.do(contestant, 'claim', {band:'low', round}, {present}).ok, false, 'the contestant does not claim');
  assert.equal(run.do(two, 'claim', {band:'nonsense', round}, {present}).ok, false);
  assert.equal(run.do(two, 'claim', {band:'none', round}, {present}).ok, true);
  tv = publicView(run.state, null);
  assert.equal(run.state.turn.stage, 'open');
  assert.equal(tv.turn.claims.length, 2);
  const high = tv.turn.claims.find(claim => claim.playerId === one);
  assert.equal(high.band, 'high');
  assert.equal(high.locker, run.state.turn.tips[one] + 1);
  assert.equal(tv.turn.claims.find(claim => claim.playerId === two).band, null);
  assert.equal(run.do(contestant, 'ask', {}, {present}).ok, false, 'once per round');
  // Opening the claimed locker marks the claim true or bluff.
  const tipIndex = run.state.turn.tips[one];
  assert.equal(run.do(contestant, 'open', {locker:tipIndex}).ok, true);
  const verdict = publicView(run.state, null).turn.claims.find(claim => claim.playerId === one).verdict;
  assert.equal(verdict, bandOf(run.state.turn.lockers[tipIndex]) === 'high' ? 'honest' : 'bluff');
  assert.equal(run.state.honesty[one].checked, 1);
  // A tipster whose locker opened is dealt a new one with the next offer.
  run.openRound();
  assert.ok(!run.state.turn.opened.includes(run.state.turn.tips[one]));
});

test('the claim window closes on its clock, or at once when no tipster is connected; deadlines move with a restore', () => {
  const run = game({count:3});
  const contestant = run.contestant();
  run.do(contestant, 'pick', {locker:0});
  run.do(contestant, 'ask', {}, {present:new Set([contestant, ...run.tipsters()])});
  assert.equal(nextDeadline(run.state), run.now + ASK_MS);
  shiftDeadlines(run.state, 5000);
  assert.equal(nextDeadline(run.state), run.now + ASK_MS + 5000);
  assert.equal(tick(run.state, {now:run.now + ASK_MS}), false);
  assert.equal(tick(run.state, {now:run.now + ASK_MS + 5000}), true);
  assert.equal(run.state.turn.stage, 'open');
  assert.ok(run.state.turn.claims.every(claim => claim.band === null));
  const alone = game({count:3});
  alone.do(alone.contestant(), 'pick', {locker:0});
  alone.do(alone.contestant(), 'ask', {}, {present:new Set([alone.contestant()])});
  assert.equal(alone.state.turn.stage, 'open', 'nobody to hear the question');
});

test('authority: only the contestant picks, opens and decides; stale, reused and out-of-turn actions are refused', () => {
  const run = game({count:3});
  const contestant = run.contestant();
  const other = run.state.players.find(player => player.id !== contestant).id;
  assert.equal(run.do(other, 'pick', {locker:0}).error.code, 'NOT_YOUR_TURN');
  assert.equal(run.do('host', 'pick', {locker:0}).error.code, 'NOT_YOUR_TURN');
  assert.equal(act(run.state, {role:'player', playerId:'stranger'}, {actionId:'x1'}, {randomInt:run.randomInt}).error.code, 'FORBIDDEN');
  assert.equal(run.do(contestant, 'pick', {locker:12}).error.code, 'INVALID_LOCKER');
  assert.equal(run.do(contestant, 'open', {locker:1}).error.code, 'WRONG_PHASE');
  const picked = run.do(contestant, 'pick', {locker:3});
  assert.equal(picked.ok, true);
  // The same request again is a harmless duplicate; the same ID with different content is refused.
  const again = act(run.state, {role:'player', playerId:contestant}, picked.command, {randomInt:run.randomInt});
  assert.equal(again.duplicate, true);
  assert.equal(act(run.state, {role:'player', playerId:contestant}, {...picked.command, locker:4}, {randomInt:run.randomInt}).error.code, 'ACTION_ID_REUSED');
  // A stale revision is refused.
  const stale = act(run.state, {role:'player', playerId:contestant}, {...picked.command, actionId:'fresh-1', type:'open', locker:0}, {randomInt:run.randomInt});
  assert.equal(stale.error.code, 'STALE_ACTION');
  assert.equal(run.do(contestant, 'open', {locker:3}).error.code, 'INVALID_LOCKER', 'not your own locker');
  assert.equal(run.do(contestant, 'decide', {choice:'take'}).error.code, 'WRONG_PHASE');
  assert.equal(run.do('host', 'advance').error.code, 'WRONG_PHASE');
  assert.equal(run.do(contestant, 'advance').error.code, 'FORBIDDEN');
  assert.equal(run.do('host', 'pass').error.code, 'PLAYER_CONNECTED', 'only the adapter allows a pass, once the contestant is away');
});

test('everyone takes one turn in a fair shuffled order; the game finishes with standings and the sharpest tipster', () => {
  const run = game({count:3, randomInt:seeded(21)});
  const order = run.state.order.map(key => key.slice(2));
  assert.deepEqual([...order].sort(), ['p1', 'p2', 'p3']);
  for (let turn = 0; turn < 3; turn++) {
    assert.equal(run.contestant(), order[turn]);
    run.do(run.contestant(), 'pick', {locker:turn});
    run.openRound();
    run.do(run.contestant(), 'decide', {choice:'take'});
    run.finishReveal();
    assert.equal(run.do('host', 'advance').ok, true);
  }
  assert.equal(run.state.phase, 'finished');
  const view = publicView(run.state, 'p1');
  assert.equal(view.standings.length, 3);
  assert.ok(view.standings.every(row => Number.isInteger(row.rank)));
  assert.ok(Array.isArray(view.sharpest));
  assert.ok(!JSON.stringify(view).includes('seed'));
});

test('an away contestant: Move on suspends the turn to the end with no penalty; finishing without them marks did not play', () => {
  const run = game({count:3});
  const first = run.contestant();
  run.do(first, 'pick', {locker:2});
  const savedLockers = [...run.state.turn.lockers];
  assert.equal(run.do('host', 'pass', {}, {allowDisconnectedPass:true}).ok, true);
  assert.equal(run.state.latestEvent.after.type, 'moved-on');
  assert.notEqual(run.contestant(), first);
  assert.equal(run.state.queue.at(-1), 'p:' + first);
  // The next two play normally.
  for (let n = 0; n < 2; n++) {
    run.do(run.contestant(), 'pick', {locker:0});
    run.openRound();
    run.do(run.contestant(), 'decide', {choice:'take'});
    run.finishReveal();
    run.do('host', 'advance');
  }
  // The away player's turn comes back exactly as it was.
  assert.equal(run.contestant(), first);
  assert.deepEqual(run.state.turn.lockers, savedLockers);
  assert.equal(run.state.turn.own, 2);
  assert.equal(run.state.latestEvent.type, 'turn-resume');
  // Still away and everyone else has played: they did not play, and have no place.
  assert.equal(run.do('host', 'pass', {}, {allowDisconnectedPass:true}).ok, true);
  assert.equal(run.state.phase, 'finished');
  assert.deepEqual(run.state.didNotPlay, ['p:' + first]);
  assert.equal(ranks(run.state).has(first), false);
  assert.equal(publicView(run.state, null).didNotPlay[0].name, run.state.players.find(player => player.id === first).name);
});

test('teams: the locker hand rotates round the playing team, everyone votes, majority decides, a tie goes to the captain; other teams tip', () => {
  const run = game({count:9, rules:{format:'auto', teams:3}, randomInt:seeded(8)});
  assert.equal(run.state.format, 'teams');
  assert.equal(run.state.teams.length, 3);
  const team = run.state.teams.find(entry => 't:' + entry.id === run.state.turn.contestant);
  assert.equal(team.members.length, 3);
  const [captain, second, third] = team.members;
  assert.equal(team.captainId, captain);
  assert.equal(run.tipsters().length, 6);
  assert.ok(team.members.every(id => !(id in run.state.turn.leans)));
  // Big groups (19 December 2026): one member at a time holds the lockers, starting with the first, and the hand
  // moves along after every pick and open, so a big team takes turns instead of racing to tap.
  assert.equal(teamHand(run.state), captain);
  assert.equal(run.do(second, 'pick', {locker:1}).error.code, 'NOT_YOUR_TURN', 'only the member holding the lockers picks');
  assert.deepEqual(publicView(run.state, second).availableActions, []);
  assert.deepEqual(publicView(run.state, captain).availableActions, ['pick']);
  assert.equal(publicView(run.state, null).turn.handName, run.state.players.find(player => player.id === captain).name);
  assert.equal(run.do(captain, 'pick', {locker:1}).ok, true);
  const openers = [];
  run.openRound = () => {
    while (run.state.turn.stage === 'open') {
      const turn = run.state.turn;
      const hand = teamHand(run.state);
      openers.push(hand);
      run.do(hand, 'open', {locker:turn.lockers.findIndex((_, i) => i !== turn.own && !turn.opened.includes(i))});
    }
  };
  run.openRound();
  assert.deepEqual(openers.slice(0, 3), [second, third, captain], 'the hand rotates round the team');
  // An away member is skipped.
  assert.equal(teamHand({...run.state, turn:{...run.state.turn, stage:'open', moves:1}}, new Set([captain, third])), third);
  assert.equal(run.do(captain, 'decide', {choice:'take'}).error.code, 'INVALID_ACTION', 'teams vote');
  const vote = (id, choice, present) => run.do(id, 'vote', {choice, offerNumber:run.state.turn.offers.length, stage:run.state.turn.stage}, {present});
  const everyone = new Set(run.state.players.map(player => player.id));
  assert.equal(vote(captain, 'play', everyone).ok, true);
  assert.equal(run.state.turn.stage, 'offer', 'waits for every present member');
  assert.equal(publicView(run.state, null).turn.votes.count, 1);
  vote(second, 'take', everyone);
  vote(third, 'take', everyone);
  assert.equal(run.state.turn.decision.kind, 'deal', 'majority takes it');
  // A tie with one member away: the captain's vote wins.
  const tied = game({count:9, rules:{format:'teams', teams:3}, randomInt:seeded(8)});
  const tteam = tied.state.teams.find(entry => 't:' + entry.id === tied.state.turn.contestant);
  assert.equal(tied.do(teamHand(tied.state), 'pick', {locker:0}).ok, true);
  while (tied.state.turn.stage === 'open') {
    const turn = tied.state.turn;
    assert.equal(tied.do(teamHand(tied.state), 'open', {locker:turn.lockers.findIndex((_, i) => i !== turn.own && !turn.opened.includes(i))}).ok, true);
  }
  const present = new Set(tied.state.players.map(player => player.id).filter(id => id !== tteam.members[2]));
  const tvote = (id, choice) => tied.do(id, 'vote', {choice, offerNumber:tied.state.turn.offers.length, stage:tied.state.turn.stage}, {present});
  tvote(tteam.members[1], 'take');
  tvote(tteam.members[0], 'play');
  assert.equal(tied.state.turn.stage, 'open', 'the captain’s Play on wins the tie');
});

test('contestant draw: only the drawn players take turns; everyone else tips', () => {
  const run = game({count:6, rules:{format:'draw', draw:2}, contestants:['p4', 'p2']});
  assert.deepEqual(run.state.order, ['p:p4', 'p:p2']);
  assert.equal(run.tipsters().length, 5);
  assert.throws(() => createGame({gameId:'g1', players:players(4), rules:{format:'draw'}}, {randomInt:seeded(), seed:'seed-1234567'}));
});

test('Spot the Spoiler (optional): the contestant names a tipster; a correct Spoiler guess adds 100 to their result', () => {
  const run = game({count:3, rules:{spot:true}, randomInt:seeded(4)});
  const contestant = run.contestant();
  run.do(contestant, 'pick', {locker:0});
  run.openRound();
  run.do(contestant, 'decide', {choice:'take'});
  assert.equal(run.state.turn.stage, 'spot');
  const spoiler = Object.entries(run.state.turn.leans).find(([, lean]) => lean === 'spoiler')?.[0];
  assert.ok(spoiler, 'a spoiler is dealt');
  assert.equal(run.do(contestant, 'spot', {target:'nobody'}).error.code, 'INVALID_TARGET');
  assert.equal(run.do(contestant, 'spot', {target:spoiler}).ok, true);
  run.finishReveal();
  assert.equal(run.state.results[run.state.turn.contestant].spotBonus, SPOT_BONUS);
});
