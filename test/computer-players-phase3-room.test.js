// Computer players, phase 3 (16 December 2026), through the real server: Pinfall Party (every mode and Teams), The
// Night Broker (everyone and Teams), Tumble Tray (Counters, Pot and Teams) and Turnbuckle Tussle, each played to
// the final scores by one person (Ada) and computer players that act only through the validated submit paths. Also
// a sealed handover mid-game per game with the bots carrying on, and checks that nothing a bot holds reaches a phone
// or the TV. COMPUTER_TIME_SCALE (and each game's own test scale) shortens the waits for these runs only.
// The record is docs/COMPUTER_PLAYERS_BUILD_2026-12-13.md (phase 3).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openKept, sealingKey } from '../room-handover.js';
import { openLive, secret, startServer, until } from './stuck-rooms-helpers.js';

const fast = { COMPUTER_TIME_SCALE: '0.05', STRIKE_REPLAY_SCALE: '0.05', STRIKE_WINDOW_MS: '4000', EDGE_REPLAY_SCALE: '0.05', SLAM_TIME_SCALE: '0.3' };
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function lobby(t, server, settings) {
  const { code, host } = await server.ok('', undefined, settings, 201);
  const path = '/' + code;
  const tv = openLive(t, server, code, host);
  await tv.ready;
  const phone = (await server.ok(path + '/join', undefined, { name: 'Ada' }, 201)).key;
  const live = openLive(t, server, code, phone);
  await live.ready;
  return { code, host, path, phone, tv, live };
}
const add = (server, room, level = 'medium') => server.ok(room.path + '/computer', room.host, { game: 1, action: 'add', level });
const start = async (server, room) => {
  const state = await server.ok(room.path, room.host);
  return server.call(room.path + '/advance', room.host, { game: state.game, phase: 'lobby', index: 0, lobbyVersion: state.lobbyVersion });
};
const botIds = state => new Set(state.roster.filter(entry => entry.computer).map(entry => entry.id));
let action = 0;
const nextId = () => 'ada-' + (++action);

// Nothing a bot holds, and no part of the server's private state, ever reaches a phone or the TV.
const SECRET_FIELDS = /computer:|computerPlans|computerSeed|"seed"|"tips":\{|"leans":\{|"wobble":\[|"throwIds"|"entries":\{|"boutCards"|"signatures"|"tray":\[|"lockers":\[\d/;
function assertPrivate(state, who) {
  const text = JSON.stringify(state);
  assert.ok(!/computer:|computerPlans|computerSeed/.test(text), 'no bot key or plan in the ' + who + ' state');
  if (who === 'phone') assert.doesNotMatch(text, SECRET_FIELDS, 'no private game state on a phone');
}

/** Ada's own move in whichever game is running, or false when she has nothing to do. */
async function adaMoves(server, room, state) {
  const body = { game: state.game };
  const strike = state.strike;
  if (strike?.phase === 'aim') {
    const throwId = strike.volley?.throwId ?? (strike.active?.id === state.player?.id ? strike.active.throwId : undefined);
    if (throwId) { await server.call(room.path + '/strike', room.phone, { ...body, throwId, aim: 0.2, power: 0.7, style: 'standard' }); return true; }
  }
  const offer = state.offer;
  if (offer?.availableActions?.length) {
    const actions = new Set(offer.availableActions);
    const turn = offer.turn;
    const base = { ...body, gameId: offer.gameId, turnId: offer.turnId, revision: offer.revision, actionId: nextId() };
    const closed = turn?.lockers.filter(locker => !locker.opened && !locker.own) ?? [];
    let move;
    if (actions.has('claim')) move = { type: 'claim', band: offer.mine?.band ?? 'none', round: turn.ask.round };
    else if (actions.has('pick')) move = { type: 'pick', locker: closed[0].number - 1 };
    else if (actions.has('open')) move = { type: 'open', locker: closed[0].number - 1 };
    else if (actions.has('decide')) move = { type: 'decide', choice: turn.stage === 'offer' ? (turn.offers.length >= 2 ? 'take' : 'play') : 'keep' };
    else if (actions.has('vote') && offer.myVote === undefined) move = { type: 'vote', choice: turn.stage === 'offer' ? (turn.offers.length >= 2 ? 'take' : 'play') : 'keep', stage: turn.stage, offerNumber: turn.offers.length };
    else if (actions.has('spot')) move = { type: 'spot', target: 'none' };
    if (move) { await server.call(room.path + '/offer', room.phone, { ...base, ...move }); return true; }
  }
  const me = state.slam?.me;
  if (me) {
    const base = { ...body, gameId: state.slam.gameId, boutId: state.slam.boutId, actionId: nextId() };
    if (me.canAnswer) { await server.call(room.path + '/slam', room.phone, { ...base, type: 'answer', choice: 0 }); return true; }
    if (me.canChoose) { await server.call(room.path + '/slam', room.phone, { ...base, type: 'choose', stat: 'power' }); return true; }
    if (me.canSignature) { await server.call(room.path + '/slam', room.phone, { ...base, type: 'signature', use: false }); return true; }
  }
  const party = state.party;
  if (party?.type === 'edge') {
    if (party.canAnswer) { await server.call(room.path + '/party', room.phone, { ...body, index: state.index, action: 'answer', option: 0 }); return true; }
    if (party.yourDrop) { await server.call(room.path + '/party', room.phone, { ...body, index: state.index, action: 'drop', chute: 1, drop: party.drop, dropId: nextId() + '-drop' }); return true; }
  }
  return false;
}

/** The TV moves on whatever waits for it: a replay, a reveal, a turn's result. */
async function tvMoves(server, room, tv) {
  const at = { game: tv.game, phase: tv.phase, index: tv.index };
  const wants = tv.strike?.canSkip || tv.offer?.canAdvance || tv.slam?.phase === 'reveal'
    || (tv.party?.type === 'edge' && ['edge-reveal', 'edge-watch', 'edge-verdict'].includes(tv.phase));
  if (wants) await server.call(room.path + '/advance', room.host, at);
  return Boolean(wants);
}

/** Plays a game to the end as Ada and the TV; counts each bot action seen on the way. */
async function play(server, room, { onState, steps = 6000 } = {}) {
  const seen = { botThrows: 0, botTurns: new Set(), botDrops: 0, botAnswers: 0, botChoices: 0, phases: new Set(), last: new Set() };
  let state;
  for (let step = 0; step < steps; step++) {
    state = await server.ok(room.path, room.phone);
    assertPrivate(state, 'phone');
    seen.phases.add(state.phase);
    const tv = await server.ok(room.path, room.host);
    assertPrivate(tv, 'TV');
    const bots = botIds(state);
    // Bot actions as the TV shows them, each counted once.
    const mark = (id, label) => { if (!seen.last.has(label)) { seen.last.add(label); return bots.has(id); } return false; };
    if (tv.strike?.last && mark(tv.strike.last.id ?? tv.strike.last.balls?.find(ball => bots.has(ball.id))?.id, 'strike:' + tv.strike.last.throwId)) seen.botThrows++;
    if (tv.offer?.turn) for (const id of tv.offer.turn.contestant.members) if (bots.has(id)) seen.botTurns.add(tv.offer.turnId);
    // Every drop waits in edge-watch for the TV, so its replay (with the drop's own index) is always seen here;
    // lastDrop alone is hidden during edge-watch and could miss drops made back to back.
    if (tv.party?.replay && mark(tv.party.replay.dropper.id, 'drop:' + tv.party.replay.index)) seen.botDrops++;
    else if (tv.party?.lastDrop && mark(tv.party.lastDrop.dropper.id, 'last-drop:' + tv.party.drop)) seen.botDrops++;
    if (tv.slam?.answers && mark([...bots].find(id => id in tv.slam.answers), 'answer:' + tv.slam.boutId)) seen.botAnswers++;
    if (tv.slam?.statBy === 'player' && mark(tv.slam.chooserId, 'choose:' + tv.slam.boutId)) seen.botChoices++;
    await onState?.(state, tv, seen);
    if (state.phase === 'finished') {
      // Nothing about a bot is written to the server's log either.
      assert.doesNotMatch(server.errors(), /computer:|computerPlans/);
      return { state, tv, seen };
    }
    if (!(await adaMoves(server, room, state))) await tvMoves(server, room, tv);
    await pause(30);
  }
  assert.fail('the game did not finish: ' + JSON.stringify({ phase: state?.phase, strike: state?.strike?.phase, offer: state?.offer?.turn?.stage }));
}

async function practiceRecorded(server, room) {
  const recap = await server.ok(room.path + '/recap', room.host);
  assert.deepEqual(recap.night.results.at(-1).outcome, { kind: 'unscored', practice: true }, 'one person and bots is practice');
  assert.deepEqual(recap.night.standings, [], 'nobody earns stars from practice');
}

const strikeSetup = { mode: 'strike', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual', strikeFrames: 3 };

for (const [label, settings, bots] of [
  ['Classic', { strikeMode: 'classic' }, ['easy', 'hard']],
  ['Classic Teams', { strikeMode: 'classic', strikeTeams: 2 }, ['easy', 'medium', 'hard']],
  ['Pin Storm', { strikeMode: 'storm' }, ['easy', 'hard']],
  ['Pin Storm Teams', { strikeMode: 'storm', strikeTeams: 2 }, ['medium', 'hard', 'easy']],
  ['Last Pin Standing', { strikeMode: 'lastpin', strikeTarget: 3 }, ['easy', 'hard']],
  ['Last Pin Standing Teams', { strikeMode: 'lastpin', strikeTarget: 1, strikeTeams: 2 }, ['medium', 'hard', 'easy']],
  ['Final Pin', { strikeMode: 'finalpin', strikeTarget: 1 }, ['easy', 'hard']],
  ['Final Pin Teams', { strikeMode: 'finalpin', strikeTarget: 1, strikeTeams: 2 }, ['medium', 'hard', 'easy']],
]) {
  test(`Pinfall Party ${label}: one person and computer players bowl to the final scores`, { timeout: 240_000 }, async t => {
    const server = await startServer(t, fast);
    const room = await lobby(t, server, { ...strikeSetup, ...settings });
    for (const level of bots) await add(server, room, level);
    assert.equal((await start(server, room)).status, 204);
    const { state, tv, seen } = await play(server, room, {
      onState: (view) => {
        // A phone never sees anyone else's throwId, nor a bot's values before the shared roll.
        if (view.strike?.active && view.strike.active.id !== view.player?.id) assert.equal(view.strike.active.throwId, undefined);
        for (const bowler of view.strike?.volley?.bowlers ?? []) assert.deepEqual(Object.keys(bowler).filter(field => ['aim', 'power', 'style'].includes(field)), []);
      },
    });
    assert.equal(state.phase, 'finished');
    assert.ok(seen.botThrows > 0, 'the bots bowled');
    assert.ok(tv.strike.results.length >= 1, 'final places');
    await practiceRecorded(server, room);
  });
}

const offerSetup = { mode: 'offer', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual' };
for (const [label, rules, bots] of [
  ['everyone takes a turn', { size: 'quick', spot: true }, ['easy', 'hard']],
  ['Teams', { size: 'quick', format: 'teams', teams: 2, spot: true }, ['easy', 'medium', 'hard']],
  ['contestant draw', { size: 'quick', format: 'draw', draw: 2 }, ['medium', 'hard']],
]) {
  test(`The Night Broker (${label}): one person and computer players play every turn to the final scores`, { timeout: 240_000 }, async t => {
    const server = await startServer(t, fast);
    const room = await lobby(t, server, { ...offerSetup, offerRules: rules });
    for (const level of bots) await add(server, room, level);
    assert.equal((await start(server, room)).status, 204);
    const { state, tv, seen } = await play(server, room, {
      onState: (view, screen) => {
        // A tipster's told locker and lean are its own: Ada sees only hers, the TV none until the turn's last reveal.
        if (screen.offer?.turn && screen.offer.turn.stage !== 'done') assert.equal(screen.offer.mine, undefined);
        if (view.offer?.mine) assert.deepEqual(Object.keys(view.offer.mine).filter(field => !['lean', 'locker', 'value', 'band', 'opened', 'claimed'].includes(field)), []);
      },
    });
    assert.equal(state.phase, 'finished');
    assert.ok(seen.botTurns.size >= 1, 'a bot (or a team with bots) was contestant');
    assert.ok(tv.offer.standings.length >= 1);
    await practiceRecorded(server, room);
  });
}

const edgeSetup = { mode: 'edge', category: 'mixed', format: 'choice', count: 6, seconds: 0, playStyle: 'individual' };
for (const [label, settings, bots] of [
  ['Counters', { edgeStyle: 'counters' }, ['easy', 'hard']],
  ['Pot', { edgeStyle: 'pot' }, ['easy', 'hard']],
  ['Counters Teams', { edgeStyle: 'counters', playStyle: 'teams', teamCount: 2 }, ['easy', 'medium', 'hard']],
  ['Pot Teams', { edgeStyle: 'pot', playStyle: 'teams', teamCount: 2 }, ['easy', 'medium', 'hard']],
]) {
  test(`Tumble Tray ${label}: one person and computer players answer and drop to the final scores`, { timeout: 240_000 }, async t => {
    const server = await startServer(t, fast);
    const room = await lobby(t, server, { ...edgeSetup, ...settings });
    for (const level of bots) await add(server, room, level);
    assert.equal((await start(server, room)).status, 204);
    const { state, seen } = await play(server, room, {
      onState: (view) => {
        // The answer key reaches a phone only with the reveal, and a phone never gets the exact tray.
        if (['edge-question', 'edge-pot'].includes(view.phase)) assert.equal(view.party.correct, undefined);
        assert.equal(view.party?.tray, undefined);
      },
    });
    assert.equal(state.phase, 'finished');
    assert.ok(seen.botDrops > 0, 'the bots dropped counters');
    await practiceRecorded(server, room);
  });
}

test('Turnbuckle Tussle: one person and computer players answer the bell, call stats and play the timed match out', { timeout: 300_000 }, async t => {
  const server = await startServer(t, fast);
  const room = await lobby(t, server, { mode: 'slamdeck', slamFormat: 'classic', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual', slamMatch: 'timed' });
  await add(server, room, 'easy'); await add(server, room, 'hard');
  assert.equal((await start(server, room)).status, 204);
  const { state, tv, seen } = await play(server, room, {
    onState: (view) => {
      // Ada sees only her own card and her own answer; no other answer before the bell closes.
      if (view.slam?.phase === 'bell') assert.equal(view.slam.answers, undefined);
      assert.equal(view.slam?.question?.correct !== undefined && view.slam.phase === 'bell', false);
    },
  });
  assert.equal(state.phase, 'finished');
  assert.ok(seen.botAnswers > 0, 'the bots answered bells');
  assert.ok(tv.slam.results.length === 3);
  await practiceRecorded(server, room);
});

// A sealed handover mid-game: the bot's plan travels as plain data, the timer is re-armed, and the bot carries on.
async function handover(t, settings, ready, carriedOn, { bots = ['medium'], env = {} } = {}) {
  const first = await startServer(t, { ...fast, ...env });
  const room = await lobby(t, first, settings);
  for (const level of bots) await add(first, room, level);
  assert.equal((await start(first, room)).status, 204);
  const at = await until(async () => {
    const [phone, tv] = [await first.ok(room.path, room.phone), await first.ok(room.path, room.host)];
    if (await ready(phone, tv)) return tv;
    if (!(await adaMoves(first, room, phone))) await tvMoves(first, room, tv);
    return false;
  }, 'a bot to have a move waiting', 60_000);
  const kept = await first.ok(room.path + '/keep', room.host);
  const sealed = openKept(sealingKey(secret), kept.room, kept.faces).room;
  assert.ok(sealed.computerPlans?.size >= 1, 'the bot plan is in the sealed copy');
  assert.equal(sealed.computerTimer, undefined, 'the timer itself never travels');
  await first.stop();
  const second = await startServer(t, { ...fast, ...env });
  assert.equal((await second.call('/restore', room.host, { room: kept.room, faces: kept.faces })).status, 201);
  const live = openLive(t, second, room.code, room.phone);
  await live.ready;
  await until(async () => carriedOn(await second.ok(room.path, room.host), at), 'the restored bot to carry on', 30_000);
}

test('handover: a bot whose Pinfall Party ball is waiting bowls it on the new server', { timeout: 120_000 }, async t => {
  await handover(t, { ...strikeSetup, strikeMode: 'classic' },
    (phone, tv) => tv.strike?.phase === 'aim' && botIds(phone).has(tv.strike.active?.id),
    (tv, before) => tv.strike?.throws > before.strike.throws, { env: { COMPUTER_TIME_SCALE: '0.5' } });
});

test('handover: a bot contestant in The Night Broker carries on with its turn', { timeout: 120_000 }, async t => {
  await handover(t, { ...offerSetup, offerRules: { size: 'quick' } },
    (phone, tv) => tv.offer?.turn && ['pick', 'open', 'offer'].includes(tv.offer.turn.stage) && botIds(phone).has(tv.offer.turn.contestant.id),
    (tv, before) => tv.offer?.revision > before.offer.revision, { env: { COMPUTER_TIME_SCALE: '0.5' } });
});

test('handover: a bot dropping in Tumble Tray drops on the new server', { timeout: 120_000 }, async t => {
  await handover(t, { ...edgeSetup, edgeStyle: 'pot' },
    (phone, tv) => tv.phase === 'edge-drop' && botIds(phone).has(tv.party.dropper?.id),
    (tv, before) => tv.party?.drop > before.party.drop && !(tv.party.replay ?? tv.party.lastDrop)?.auto, { env: { COMPUTER_TIME_SCALE: '0.5' } });
});

test('handover: Turnbuckle Tussle bots answer the bell on the new server', { timeout: 120_000 }, async t => {
  await handover(t, { mode: 'slamdeck', slamFormat: 'classic', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual', slamBell: 'relaxed' },
    (phone, tv) => tv.slam?.phase === 'bell' && !tv.slam.players.some(player => botIds(phone).has(player.id) && player.answered),
    (tv, before) => tv.slam?.boutId === before.slam.boutId && (tv.slam.players.some(player => botIds(tv).has(player.id) && player.answered)
      || Object.keys(tv.slam.answers ?? {}).some(id => botIds(tv).has(id))), { bots: ['medium', 'hard'], env: { COMPUTER_TIME_SCALE: '1', SLAM_TIME_SCALE: '1' } });
});
