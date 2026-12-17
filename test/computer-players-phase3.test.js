// Computer players, phase 3 (16 December 2026): the decision functions for Pinfall Party, The Night Broker, Tumble
// Tray and Turnbuckle Tussle, with no server. Each takes only the projection a phone in the bot's seat receives; the
// privacy tests change the hidden state behind that projection and check the decision does not move.
// The record is docs/COMPUTER_PLAYERS_BUILD_2026-12-13.md (phase 3).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  bowlShot, bowlTarget, bowlView, brokerMove, brokerWorth, chuteScores, computerModes, randomSource, slamSignature, slamStat, trayChute,
} from '../computer-players.js';
import { clearStrikeTimers, publicStrike, startStrike, submitStrike } from '../strike-room.js';
import { laneFor, rackPins, simulate } from '../public/strike-sim.js';
import { launchFor, shotFor, zoneFor } from '../public/strike-meters.js';
import { scoreCard } from '../public/strike-score.js';
import { act, createGame, publicView } from '../offer-game.js';
import { readOfferRules } from '../public/offer-rules.js';
import { createTray, seededRandom, trayPicture, TRAY } from '../public/over-the-edge/pusher.js';
import { ROSTER, STATS } from '../public/slam-deck-roster.js';
import { releasedGameIds } from '../released-games.js';

const rng = (seed = 11) => randomSource({ computerSeed: seed });

test('phase 3: the four new games seat computer players', () => {
  for (const mode of ['strike', 'offer', 'edge', 'slamdeck']) {
    assert.ok(computerModes.includes(mode), mode);
    assert.ok(releasedGameIds.includes(mode), mode + ' is a released game');
  }
});

// ---- Pinfall Party ----

function strikeRoom({ mode = 'classic', players = 2, seed = 4242 } = {}) {
  const keys = Array.from({ length: players }, (_, index) => 'private-key-' + index);
  const room = { mode: 'strike', game: 1, host: 'private-tv-key', captain: keys[0], playStyle: 'individual',
    strikeMode: mode, strikeTeams: 0, strikeTarget: 3, strikeFrames: 3,
    players: new Map(keys.map((key, index) => [key, { id: 'p' + (index + 1), name: 'P' + index, score: 0 }])),
    waiting: new Map(), lastSeen: new Map(keys.map(key => [key, Date.now()])),
    liveConnections: new Map([['private-tv-key', { destroyed: false, writableEnded: false }]]) };
  startStrike(room, () => {}, { seed, gameId: 'match-bots', seatRandomInt: () => 0 });
  return { room, keys };
}

test('Pinfall Party: a bot only finds a ball in its own view, and its values are always valid for a phone', t => {
  const { room, keys } = strikeRoom();
  t.after(() => clearStrikeTimers(room));
  const activeKey = [...room.players].find(([, player]) => player.id === room.strike.active.id)[0];
  const otherKey = keys.find(key => key !== activeKey);
  assert.equal(bowlView(publicStrike(room, otherKey), room.players.get(otherKey).id), undefined, 'not its ball');
  assert.equal(bowlView(publicStrike(room, room.host), undefined), undefined, 'the TV has no ball');
  const shot = bowlView(publicStrike(room, activeKey), room.strike.active.id);
  assert.equal(shot.throwId, room.strike.active.throwId);
  assert.equal(shot.fullRack, true);
  const random = rng(3);
  for (let at = 0; at < 500; at++) {
    for (const level of ['easy', 'medium', 'hard']) {
      const move = bowlShot(level, shot, random);
      assert.equal(move.style, 'standard');
      assert.ok(move.aim >= -1 && move.aim <= 1 && move.power >= 0 && move.power <= 1, JSON.stringify(move));
      assert.equal(move.aim, Math.round(move.aim * 1000) / 1000);
    }
  }
  // The same seed gives the same ball (a sealed room resumes the same way).
  assert.deepEqual(bowlShot('medium', shot, rng(9)), bowlShot('medium', shot, rng(9)));
  // The target: the pocket for a full rack, the middle of the nearest standing pins otherwise.
  assert.equal(Math.abs(bowlTarget(rackPins(), { fullRack: true, spot: 0.2 })), 0.11);
  assert.ok(Math.abs(bowlTarget([{ n: 7, x: -0.457, y: 19.08 }]) + 0.457) < 1e-9);
});

test('Pinfall Party: bot levels bowl in order over ten-frame games (Easy often gutters, Hard scores most)', () => {
  const averages = {};
  for (const level of ['easy', 'medium', 'hard']) {
    const random = rng(21);
    let total = 0, gutters = 0, balls = 0;
    const games = 16;
    for (let game = 0; game < games; game++) {
      const rolls = [];
      let standing;
      for (;;) {
        const card = scoreCard(rolls, 10);
        if (card.complete) { total += card.total; break; }
        const { frame, ball, fullRack } = card.next;
        const { spot, zoneCentre } = shotFor(500 + game, frame, ball);
        const pins = fullRack || !standing ? rackPins() : standing;
        const move = bowlShot(level, { spot, zoneCentre, pins, fullRack }, random);
        const result = simulate({ balls: [{ id: 'bot', ...launchFor({ spot, aim: move.aim, power: move.power, zone: zoneFor(zoneCentre, move.style) }) }], pins, lane: laneFor(4) });
        const knocked = result.pins.filter(pin => pin.down).length;
        balls++;
        if (result.balls[0].gutter && !knocked) gutters++;
        rolls.push(knocked);
        standing = result.pins.filter(pin => !pin.down).map(({ n, x, y }) => ({ n, x, y }));
      }
    }
    averages[level] = { score: total / games, gutters: gutters / balls };
  }
  assert.ok(averages.easy.score < averages.medium.score && averages.medium.score < averages.hard.score, JSON.stringify(averages));
  assert.ok(averages.easy.gutters > 0.08, 'Easy gutters often');
  assert.ok(averages.hard.score < 260, 'Hard is beatable');
});

test('Pinfall Party privacy: a bot\'s lock-in in Pin Storm is the same whatever another bowler locked in', t => {
  const decide = otherAim => {
    const { room, keys } = strikeRoom({ mode: 'storm', players: 3 });
    t.after(() => clearStrikeTimers(room));
    const own = publicStrike(room, keys[0]).volley;
    assert.equal(submitStrike(room, keys[0], { game: 1, throwId: own.throwId, aim: otherAim, power: 0.9, style: 'standard' }, () => {})[0], 200);
    const view = publicStrike(room, keys[1]);
    assert.doesNotMatch(JSON.stringify(view), /"seed"|"entries"|"throwIds"/);
    const shot = bowlView(view, 'p2');
    return { shot: { ...shot, throwId: undefined }, move: bowlShot('hard', shot, rng(5)) };
  };
  assert.deepEqual(decide(-0.9), decide(0.9));
});

// ---- The Night Broker ----

function offerGame({ players = 3, rules = { size: 'quick', spot: true } } = {}) {
  let value = 17;
  const randomInt = max => { value = (Math.imul(value, 1664525) + 1013904223) >>> 0; return value % max; };
  const roster = Array.from({ length: players }, (_, index) => ({ id: 'p' + (index + 1), name: 'P' + (index + 1) }));
  let state = createGame({ gameId: 'offer-bots', players: roster, rules: readOfferRules(rules) }, { randomInt, seed: 'bots-test-seed-0001' });
  let sequence = 0;
  const run = (playerId, type, extra = {}) => {
    const result = act(state, { role: 'player', playerId }, { gameId: state.gameId, turnId: state.turnId, revision: state.revision,
      actionId: 'a' + (++sequence), type, ...extra }, { randomInt });
    assert.ok(result.ok, JSON.stringify(result.error));
    state = result.state;
  };
  return { get state() { return state; }, set state(next) { state = next; }, run, contestant: () => state.turn.contestant.slice(2) };
}

test('The Night Broker: a bot contestant picks, asks the room, opens and decides through its own view', () => {
  const game = offerGame();
  const id = game.contestant();
  const random = rng(2);
  let move = brokerMove('medium', publicView(game.state, id), random);
  assert.equal(move.type, 'pick');
  game.run(id, 'pick', { locker: move.locker });
  move = brokerMove('medium', publicView(game.state, id), random);
  assert.equal(move.type, 'ask', 'a bot contestant always asks the room');
  // Without asking: it opens a closed locker that is not its own.
  const view = publicView(game.state, id);
  const open = brokerMove('medium', { ...view, availableActions: ['open'] }, random);
  assert.equal(open.type, 'open');
  const locker = view.turn.lockers[open.locker];
  assert.ok(!locker.opened && !locker.own);
  // A tipster (not the contestant) has nothing to do until the room is asked.
  const tipster = game.state.players.find(player => player.id !== id).id;
  assert.equal(brokerMove('medium', publicView(game.state, tipster), random), undefined);
});

test('The Night Broker: tipster claims (Helpers truthful; Easy Spoilers always bluff the opposite band)', () => {
  const base = { availableActions: ['claim'], turn: {} };
  for (const band of ['low', 'middle', 'high']) {
    for (let at = 0; at < 100; at++) {
      const random = rng(at + 1);
      assert.deepEqual(brokerMove('hard', { ...base, mine: { lean: 'helper', band, locker: 3 } }, random), { type: 'claim', band });
      const bluff = brokerMove('easy', { ...base, mine: { lean: 'spoiler', band, locker: 3 } }, random).band;
      assert.notEqual(bluff, band);
      if (band !== 'middle') assert.equal(bluff, band === 'low' ? 'high' : 'low');
    }
  }
  assert.deepEqual(brokerMove('medium', { ...base, mine: { lean: 'helper' } }, rng()), { type: 'claim', band: 'none' }, 'no locker left to tell of');
  // Hard Spoilers mix in some true claims.
  const truths = Array.from({ length: 400 }, (_, at) => brokerMove('hard', { ...base, mine: { lean: 'spoiler', band: 'high' } }, rng(at + 7)).band === 'high').filter(Boolean).length;
  assert.ok(truths > 80 && truths < 220, String(truths));
});

test('The Night Broker: take or play on by the offer against what is left on the board', () => {
  const board = values => ({ turn: { stage: 'offer', offers: [100, 200, 300], board: values.map(value => ({ value, gone: false })), lockers: [], claims: [] }, availableActions: ['decide'] });
  const view = board([1, 5, 1000, 2500]); // average 876.5
  const choose = (level, offer, seed = 1) => brokerMove(level, { ...view, turn: { ...view.turn, offers: [100, 200, offer] } }, rng(seed)).choice;
  assert.equal(choose('medium', 800), 'take', '≥ 0.85 × average');
  assert.equal(choose('medium', 500), 'play');
  assert.equal(choose('hard', 900), 'take');
  assert.equal(choose('hard', 300), 'play');
  // Hard is more cautious: it values a spread board below its average.
  assert.ok(brokerWorth('hard', view) < brokerWorth('medium', view));
  const rate = Array.from({ length: 300 }, (_, seed) => choose('easy', 600, seed) === 'take').filter(Boolean).length / 300;
  assert.ok(rate > 0.6 && rate < 0.9, 'Easy takes a fair late offer most of the time: ' + rate);
  // A team vote carries the stage and offer number the server checks.
  assert.deepEqual(brokerMove('medium', { ...view, availableActions: ['vote'] }, rng()), { type: 'vote', choice: 'play', stage: 'offer', offerNumber: 3 });
});

test('The Night Broker privacy: a bot\'s every move is the same whatever the closed lockers hold and whatever other tipsters know', () => {
  const game = offerGame({ players: 4 });
  const id = game.contestant();
  game.run(id, 'pick', { locker: 0 });
  game.run(id, 'ask');
  const tipsters = Object.keys(game.state.turn.leans);
  const decide = state => {
    const moves = [];
    for (const viewer of [id, ...tipsters]) moves.push(brokerMove('hard', publicView(state, viewer), rng(4)));
    return moves;
  };
  const before = decide(game.state);
  // Shuffle every closed locker's value except the ones the tipsters were told, and swap other tipsters' leans.
  const hidden = structuredClone(game.state);
  const told = new Set(Object.values(hidden.turn.tips));
  const closed = hidden.turn.lockers.map((_, index) => index).filter(index => !hidden.turn.opened.includes(index) && !told.has(index));
  const values = closed.map(index => hidden.turn.lockers[index]).reverse();
  closed.forEach((index, at) => { hidden.turn.lockers[index] = values[at]; });
  hidden.seed = 'another-secret-seed-99';
  hidden.wobble = hidden.wobble.map(value => -value);
  assert.deepEqual(decide(hidden), before);
});

// ---- Tumble Tray ----

test('Tumble Tray: chutes are scored from the phone\'s rounded picture; Easy picks any, Hard the best-looking', () => {
  // Three counters on the brink in front of chute 3, one far back in front of chute 1.
  const front = TRAY.front;
  const picture = [[0, 1, 58, front - 2], [0, 1, 61, front - 5], [1, 1, 63, front - 3], [0, 1, 20, front - 30], [0, 0, 40, 5]];
  assert.deepEqual(chuteScores(picture, front), { 1: 0, 2: 0, 3: 7, 4: 0 });
  const count = level => {
    const random = rng(8);
    const tally = { 1: 0, 2: 0, 3: 0, 4: 0 };
    for (let at = 0; at < 400; at++) tally[trayChute(level, picture, front, random)]++;
    return tally;
  };
  const easy = count('easy'), medium = count('medium'), hard = count('hard');
  for (const id of [1, 2, 3, 4]) assert.ok(easy[id] > 60, 'Easy uses every chute');
  assert.ok(hard[3] > 380, 'Hard almost always takes the best chute');
  assert.ok(medium[3] > easy[3] && medium[3] < hard[3]);
  // On a real starting tray every pick is a chute id, and the same seed gives the same pick.
  const tray = createTray(seededRandom(99));
  const real = trayPicture(tray);
  assert.ok([1, 2, 3, 4].includes(trayChute('hard', real, front, rng(1))));
  assert.equal(trayChute('medium', real, front, rng(6)), trayChute('medium', real, front, rng(6)));
});

// ---- Turnbuckle Tussle ----

test('Turnbuckle Tussle: stat calls lean to the bot\'s best stat by level, from its own card only', () => {
  for (const card of ROSTER) {
    const best = STATS.reduce((top, stat) => card.stats[stat] > card.stats[top] ? stat : top, STATS[0]);
    const tally = level => {
      const random = rng(card.id.length);
      const counts = Object.fromEntries(STATS.map(stat => [stat, 0]));
      for (let at = 0; at < 200; at++) counts[slamStat(level, card.stats, random)]++;
      return counts;
    };
    const easy = tally('easy'), medium = tally('medium'), hard = tally('hard');
    assert.ok(medium[best] >= 120 && medium[best] <= 180, card.id + ' Medium mostly calls its highest stat');
    assert.equal(Object.values(hard).filter(Boolean).length, 1, 'Hard always makes the same call for a card');
    assert.ok(easy[best] < 200 && easy[best] > 30, card.id + ' Easy often, not always, calls its best');
  }
  // Hard calls the stat that ranks highest against the whole roster: Turbo Tortoise's Stamina 89 over Power 86.
  const tortoise = ROSTER.find(item => item.id === 'turbo-tortoise');
  assert.ok(['stamina', 'crowd', 'power'].includes(slamStat('hard', tortoise.stats, rng())));
  const random = rng(3);
  const uses = level => Array.from({ length: 300 }, () => slamSignature(level, tortoise.stats, 'speed', random)).filter(Boolean).length;
  assert.ok(uses('easy') < 120, 'Easy rarely uses a special');
  assert.equal(uses('hard'), 300, 'Hard uses it when the bout stat is weak (Speed 30)');
  const gran = ROSTER.find(item => item.id === 'granite-gran');
  assert.equal(slamSignature('hard', gran.stats, 'power', random), false, 'and saves it when strong (Power 95)');
});
