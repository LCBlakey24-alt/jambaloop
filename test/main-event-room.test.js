// Turnbuckle Tussle · Main Event through the real server (stage 2, 17 December 2026): setup validation, privacy of
// every snapshot, authenticated exactly-once actions, timers and autopilot, a sealed handover, computer players, and
// the TV-only house collection store. Build record: docs/MAIN_EVENT_STAGE2_BUILD_2026-12-17.md.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as pause} from 'node:timers/promises';
import {test} from 'node:test';
import {keepRoom, openKept, sealingKey} from '../room-handover.js';
import {WRESTLERS} from '../main-event-roster.js';
import {HOUSE_KEY, loadHouse, nextStep, saveMatch} from '../public/main-event-house.js';
import {mainEventMove} from '../computer-players.js';
import {createGame, publicView} from '../main-event-game.js';

const secret = 'main-event-http-handover-test-key';
const sealKey = sealingKey(secret);
const pendingIds = WRESTLERS.filter(item => item.clearance === 'pending').map(item => item.id);
const base = {mode:'slamdeck', category:'mixed', format:'choice', count:1, seconds:0, playStyle:'individual', slamFormat:'main-event'};
const rules = (extra = {}) => ({mode:'free-for-all', teamFormat:'two-teams', selection:'pick', reaction:false, pace:'standard',
  openAllTogether:false, announcer:false, bell:false, ...extra});

async function startServer(t, env = {}) {
  const child = spawn(process.execPath, ['server.js'], {cwd:new URL('..', import.meta.url).pathname,
    env:{...process.env, PORT:'0', PUBLIC_URL:'', ROOM_SEAL_KEY:secret, ROOM_HANDOVER_URL:'', RENDER_EXTERNAL_URL:'',
      MAIN_EVENT_TIME_SCALE:'0.05', COMPUTER_TIME_SCALE:'0.05', ...env},
    stdio:['ignore', 'pipe', 'pipe']});
  let errors = '';
  let output = '';
  child.stderr.on('data', chunk => { errors += String(chunk); });
  const [line] = await Promise.race([once(child.stdout, 'data'),
    once(child, 'exit').then(([status]) => { throw new Error('Main Event test server exited ' + status + ': ' + errors); })]);
  child.stdout.on('data', chunk => { output += String(chunk); });
  const origin = String(line).match(/http:\/\/localhost:\d+/)?.[0];
  assert.ok(origin, errors);
  let stopping;
  const stop = () => stopping ??= (async () => {
    if (child.exitCode !== null) return;
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  })();
  t.after(stop);
  async function api(path, key, body, status = body === undefined ? 200 : 204) {
    const response = await fetch(origin + '/api/rooms' + path, {
      method:body === undefined ? 'GET' : 'POST', headers:{'content-type':'application/json', ...(key && {'x-game-key':key})},
      ...(body === undefined ? {} : {body:JSON.stringify(body)}), signal:AbortSignal.timeout(10000),
    });
    assert.equal(response.status, status, path + ': ' + (response.ok ? '' : await response.clone().text()));
    return status === 204 ? undefined : response.json();
  }
  return {origin, api, stop, errors:() => errors, logs:() => output + errors};
}

async function makeRoom(server, settings = {}, names = ['Alex', 'Sam', 'Lin']) {
  const {api} = server;
  const {code, host} = await api('', undefined, {...base, mainEventRules:rules(), ...settings}, 201);
  const path = '/' + code;
  const keys = [];
  for (const name of names) keys.push((await api(path + '/join', undefined, {name}, 201)).key);
  const state = (key = host) => api(path, key);
  const advance = (key, at, status = 204) => api(path + '/advance', key, {game:at.game, phase:at.phase, index:at.index}, status);
  return {code, path, host, keys, state, advance, api, server};
}

async function until(read, predicate, message, ms = 15000) {
  const deadline = Date.now() + ms;
  for (;;) {
    const value = await read();
    if (predicate(value)) return value;
    if (Date.now() > deadline) assert.fail(message + ' (last phase ' + value?.mainEvent?.phase + ')');
    await pause(40);
  }
}

let sequence = 0;
const command = (s, type, extra = {}) => ({game:s.game, gameId:s.mainEvent.gameId, turnId:s.mainEvent.turnId,
  actionId:'me-http-' + (++sequence), type, ...extra});

/** No snapshot carries a session key, another phone's moves, an unopened pack, an engine field or a pending Contender. */
function assertPrivate(s, keys, viewerId, {host = false} = {}) {
  const text = JSON.stringify(s);
  for (const key of keys) assert.ok(!text.includes(key), 'a session credential must not be in a snapshot');
  const view = s.mainEvent;
  if (!view) return;
  for (const field of ['rng', 'seed', 'receipts', 'pending', 'deck', 'packOrder', 'log']) assert.equal(view[field], undefined, field + ' must not be public');
  for (const id of pendingIds) assert.ok(!text.includes('"' + id + '"'), 'a pending Contender must not leave the server: ' + id);
  if (viewerId) assert.equal(view.me?.id, viewerId, 'a phone sees only its own controls');
  else assert.equal(view.me, undefined, 'the TV has no private controls');
  if (!host) { assert.equal(view.unlocks ?? null, null, 'unlocks are for the TV only'); assert.equal(view.house, undefined, 'the house is the TV\'s'); }
  for (const pack of view.packs ?? []) if (!pack.opened) assert.equal(pack.wrestlerId ?? null, null, 'a sealed pack hides its wrestler');
  if (view.me?.pendingMoveId) assert.equal(view.pending ?? undefined, undefined);
}

/** One step from whoever must act, as their own phone would. Returns false when nobody can act. */
async function playStep(g, ids) {
  for (const [index, key] of g.keys.entries()) {
    const s = await g.state(key);
    const me = s.mainEvent?.me;
    if (!me) continue;
    assertPrivate(s, g.keys.filter((_, i) => i !== index).concat(g.host), ids[index]);
    if (me.canPick) {
      const free = s.mainEvent.pool.find(item => !item.takenBy);
      await g.api(g.path + '/main-event', key, command(s, 'pick', {wrestlerId:free.id}));
      return true;
    }
    if (me.canSpin) { await g.api(g.path + '/main-event', key, command(s, 'spin')); return true; }
    if (me.canReact) { await g.api(g.path + '/main-event', key, command(s, 'react', {reaction:'brace'})); return true; }
    if (me.canCall) {
      const bout = s.mainEvent.bracket.rounds.flatMap(round => round.bouts).find(item => item.id === s.mainEvent.boutId);
      await g.api(g.path + '/main-event', key, command(s, 'call', {winnerId:bout.players[0]}));
      return true;
    }
    if (me.canAct) {
      const targetId = me.targets[0];
      const move = me.moves[targetId].find(item => item.ok);
      await g.api(g.path + '/main-event', key, command(s, 'attack', {targetId, moveId:move.id}));
      return true;
    }
  }
  return false;
}

test('Main Event setup validates its rules, and Tag Team needs four players', async t => {
  const server = await startServer(t);
  await server.api('', undefined, {...base, mainEventRules:rules({mode:'cage'})}, 400);
  await server.api('', undefined, {...base, slamFormat:'other'}, 400);
  const g = await makeRoom(server, {mainEventRules:rules({mode:'tag'})});
  const lobby = await g.state();
  assert.equal(lobby.slamFormat, 'main-event');
  assert.equal(lobby.mainEventRules.mode, 'tag');
  assert.equal(lobby.mainEvent, undefined);
  const refused = await g.advance(g.host, lobby, 409);
  assert.match(refused.error, /Tag Team needs at least 4 players/);
  const classic = await server.api('', undefined, {...base, slamFormat:'classic'}, 201);
  assert.equal((await server.api('/' + classic.code, classic.host)).slamFormat, 'classic');
  const fresh = await server.api('', undefined, {...base, slamFormat:undefined}, 201);
  const ordinary = await server.api('/' + fresh.code, fresh.host);
  assert.equal(ordinary.slamFormat, 'main-event');
  assert.equal(ordinary.mainEventRules.ruleset, 'move-match');
});

test('a Pick match keeps every view private, takes each action exactly once and ends with places', async t => {
  const server = await startServer(t);
  const g = await makeRoom(server);
  const ids = [];
  for (const key of g.keys) ids.push((await g.state(key)).me?.id ?? (await g.state(key)).player?.id);
  await g.advance(g.host, await g.state());
  const pick = await until(() => g.state(), s => s.mainEvent?.phase === 'pick', 'picking opens');
  assertPrivate(pick, g.keys, null, {host:true});
  assert.equal(pick.phase, 'main-event');
  // Exactly once: a retry of the same action is accepted and changes nothing; a new action on an old step is stale.
  const chooserKey = g.keys[ids.indexOf(pick.mainEvent.currentSeatId)];
  const phone = await g.state(chooserKey);
  const free = phone.mainEvent.pool.find(item => !item.takenBy);
  const first = command(phone, 'pick', {wrestlerId:free.id});
  await g.api(g.path + '/main-event', chooserKey, first);
  const after = await g.state();
  await g.api(g.path + '/main-event', chooserKey, first, 204);
  assert.equal((await g.state()).mainEvent.turnId, after.mainEvent.turnId, 'a duplicate changes nothing');
  await g.api(g.path + '/main-event', chooserKey, {...first, actionId:'stale-' + sequence}, 409);
  // Nobody may act for someone else, or without a key.
  const other = g.keys.find(key => key !== g.keys[ids.indexOf(after.mainEvent.currentSeatId)]);
  const otherView = await g.state(other);
  await g.api(g.path + '/main-event', other, command(otherView, 'pick', {wrestlerId:otherView.mainEvent.pool.find(item => !item.takenBy).id}), 409);
  await g.api(g.path + '/main-event', undefined, command(otherView, 'spin'), 403);
  // Play it out.
  for (let guard = 0; guard < 600; guard++) {
    const tv = await g.state();
    assertPrivate(tv, g.keys, null, {host:true});
    if (tv.mainEvent.phase === 'finished') break;
    if (tv.mainEvent.phase === 'rolloff') { await g.advance(g.host, tv, 204); continue; }
    if (!(await playStep(g, ids))) await pause(30);
  }
  const done = await g.state();
  assert.equal(done.mainEvent.phase, 'finished');
  assert.equal(done.phase, 'finished');
  assert.ok(done.mainEvent.results.length === 3);
  assert.ok(done.mainEvent.unlocks, 'the TV gets the house unlocks at the end');
  for (const [index, key] of g.keys.entries()) assertPrivate(await g.state(key), [g.host], ids[index]);
  // The house collection is the TV host's alone.
  await g.api(g.path + '/main-event-house', g.keys[0], {house:{matches:3}}, 403);
  await g.api(g.path + '/main-event-house', g.host, {house:{v:1, matches:3, unlocked:[], rares:[], extras:[]}}, 204);
  assert.doesNotMatch(server.logs(), new RegExp(g.keys.join('|')));
  assert.doesNotMatch(server.errors(), /error/i);
});

test('a Pack-wheel match keeps sealed packs hidden until opened, and the clock spins for an idle phone', async t => {
  const server = await startServer(t);
  const g = await makeRoom(server, {mainEventRules:rules({selection:'pack'})}, ['Alex', 'Sam']);
  await g.advance(g.host, await g.state());
  const pack = await until(() => g.state(), s => s.mainEvent?.phase === 'pack', 'the pack wheel opens');
  assert.ok(pack.mainEvent.packs.length >= 2);
  assertPrivate(pack, g.keys, null, {host:true});
  // Nobody spins: the 15 s clock (scaled) opens a pack for each phone in turn.
  const rolled = await until(() => g.state(), s => s.mainEvent?.phase === 'rolloff', 'the clock opens every pack', 20000);
  assert.ok(rolled.mainEvent.packs.filter(item => item.opened).length >= 2);
  assert.ok(rolled.mainEvent.players.every(player => player.wrestlerId));
});

test('an idle turn moves on by itself: the timer plays the autopilot move', async t => {
  const server = await startServer(t);
  const g = await makeRoom(server, {}, ['Alex', 'Sam']);
  await g.advance(g.host, await g.state());
  const ring = await until(() => g.state(), s => s.mainEvent?.phase === 'turn', 'the clock picks and rings the bell', 25000);
  const turn = ring.mainEvent.turnNumber;
  const moved = await until(() => g.state(), s => s.mainEvent.turnNumber > turn || s.mainEvent.phase === 'finished', 'the autopilot moves', 20000);
  const attack = moved.mainEvent.lastTurn.events.find(event => event.type === 'attack');
  assert.ok(attack?.autopilot, 'the timed-out move is marked as autopilot');
});

test('a sealed handover mid-turn keeps the match, its receipts and its clock, and re-arms the timer', async t => {
  const source = await startServer(t, {MAIN_EVENT_TIME_SCALE:'0.2'});
  const g = await makeRoom(source, {}, ['Alex', 'Sam']);
  const ids = [];
  for (const key of g.keys) ids.push((await g.state(key)).mainEvent?.me?.id ?? (await g.state(key)).player?.id);
  await g.advance(g.host, await g.state());
  await until(() => g.state(), s => s.mainEvent?.phase === 'pick', 'picking opens');
  const pickView = await g.state(g.keys[0]);
  const chooser = pickView.mainEvent.me.canPick ? g.keys[0] : g.keys[1];
  const mine = await g.state(chooser);
  const first = command(mine, 'pick', {wrestlerId:mine.mainEvent.pool[0].id});
  await g.api(g.path + '/main-event', chooser, first);
  const before = await g.state();
  const sealed = await g.api(g.path + '/keep', g.host);
  const {room} = openKept(sealKey, sealed.room, sealed.faces);
  assert.equal(room.mainEventTimer, undefined, 'the timer is process-only and never sealed');
  assert.equal(room.mainEvent.state.phase, 'pick');
  const prepared = keepRoom(sealKey, room);
  await source.stop();
  const server = await startServer(t, {MAIN_EVENT_TIME_SCALE:'0.2'});
  await server.api('/restore', g.host, {room:prepared.room, faces:prepared.faces}, 201);
  const state = key => server.api(g.path, key ?? g.host);
  const restored = await state();
  assert.equal(restored.mainEvent.turnId, before.mainEvent.turnId);
  assert.equal(restored.mainEvent.gameId, before.mainEvent.gameId);
  // The receipt survived: a retry of the first pick is still a duplicate.
  await server.api(g.path + '/main-event', chooser, first, 204);
  // Nobody acts: the re-armed timer must pick for the second phone.
  await until(() => state(), s => s.mainEvent.phase !== 'pick', 'the restored timer fires', 20000);
});

test('a phone that joins mid-match watches until the next match and cannot act', async t => {
  const server = await startServer(t);
  const g = await makeRoom(server, {}, ['Alex', 'Sam']);
  await g.advance(g.host, await g.state());
  const pick = await until(() => g.state(), s => s.mainEvent?.phase === 'pick', 'picking opens');
  const late = (await g.api(g.path + '/join', undefined, {name:'Late Lou'}, 201)).key;
  const seen = await g.state(late);
  assert.equal(seen.mainEvent, undefined, 'a waiting phone gets no match view');
  assert.ok(!pick.mainEvent.players.some(player => player.name === 'Late Lou'));
  await g.api(g.path + '/main-event', late, command(pick, 'spin'), 403);
});

test('computer players pick, fight and react through the same checks until the match ends', async t => {
  const server = await startServer(t);
  const g = await makeRoom(server, {mainEventRules:rules({reaction:true})}, ['Alex']);
  const lobby = await g.state();
  for (const level of ['easy', 'medium', 'hard']) await g.api(g.path + '/computer', g.host, {game:lobby.game, action:'add', level});
  const myId = (await g.state(g.keys[0])).mainEvent?.me?.id ?? (await g.state(g.keys[0])).player?.id;
  await g.advance(g.host, await g.state());
  for (let guard = 0; guard < 2000; guard++) {
    const tv = await g.state();
    if (tv.mainEvent?.phase === 'finished') break;
    if (tv.mainEvent?.phase === 'rolloff') { await g.advance(g.host, tv, 204); continue; }
    if (!(await playStep(g, [myId]))) await pause(25);
  }
  const done = await g.state();
  assert.equal(done.mainEvent.phase, 'finished');
  const bots = new Set(done.mainEvent.players.filter(player => player.computer).map(player => player.id));
  assert.equal(bots.size, 3);
  assert.ok(done.mainEvent.players.filter(player => bots.has(player.id)).every(player => player.wrestlerId), 'every bot picked');
  assert.doesNotMatch(server.errors(), /error/i);
});

test('computer choices come from the simulation strategies and the bot\'s own view', () => {
  const state = createGame({gameId:'bot', players:[{id:'a', name:'A'}, {id:'b', name:'B'}, {id:'c', name:'C'}], seed:7});
  const view = publicView(state, state.seatOrder[0]);
  const choice = mainEventMove('hard', view, state, () => 0.3);
  assert.equal(choice.type, 'pick');
  assert.ok(view.pool.some(item => item.id === choice.wrestlerId && !item.takenBy));
  assert.equal(mainEventMove('easy', publicView(state, state.seatOrder[1]), state, Math.random), undefined, 'not its step');
});

test('the house collection lives in the TV\'s storage only, counts each match once and survives broken storage', () => {
  const store = new Map();
  const storage = {getItem:key => store.get(key) ?? null, setItem:(key, value) => store.set(key, String(value))};
  assert.equal(loadHouse(storage), null, 'a new house');
  const unlocks = {house:{v:1, matches:1, unlocked:['a'], rares:[{id:'a', rarity:'foil'}], extras:[]}};
  saveMatch(unlocks, 'game-1', storage);
  saveMatch(unlocks, 'game-1', storage);
  assert.equal(loadHouse(storage).matches, 1, 'the same match is kept once');
  assert.ok(store.has(HOUSE_KEY));
  saveMatch({house:{...unlocks.house, matches:2}}, 'game-2', storage);
  assert.equal(loadHouse(storage).matches, 2);
  assert.equal(nextStep(2), 3);
  assert.equal(nextStep(20), null);
  const broken = {getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }};
  assert.doesNotThrow(() => saveMatch(unlocks, 'game-3', broken));
  assert.equal(loadHouse(broken), null, 'a blocked store plays as a new house');
  store.set(HOUSE_KEY, '{not json');
  assert.equal(loadHouse(storage), null, 'a damaged store plays as a new house');
});

// ---------- Match types (17 December 2026) ----------

/** Play a match to the end through the phones and the TV's own advance (roll-offs and the Tournament's bout ends). */
async function playOut(g, ids, guardLimit = 3000) {
  for (let guard = 0; guard < guardLimit; guard++) {
    const tv = await g.state();
    assertPrivate(tv, g.keys, null, {host:true});
    if (tv.mainEvent?.phase === 'finished') return tv;
    if (['rolloff', 'bout-end'].includes(tv.mainEvent?.phase)) { await g.advance(g.host, tv, 204); continue; }
    if (!(await playStep(g, ids))) await pause(25);
  }
  return g.state();
}

const idsOf = async g => {
  const ids = [];
  for (const key of g.keys) ids.push((await g.state(key)).mainEvent?.me?.id ?? (await g.state(key)).player?.id);
  return ids;
};

test('match types: the server checks the type and each type\'s player count before the bell', async t => {
  const server = await startServer(t);
  await server.api('', undefined, {...base, mainEventRules:rules({matchType:'cage-match'})}, 400);
  await server.api('', undefined, {...base, mainEventRules:rules({mode:'tag', matchType:'battle-royal'})}, 400);
  const pair = await makeRoom(server, {mainEventRules:rules({matchType:'battle-royal'})}, ['Alex', 'Sam']);
  const lobby = await pair.state();
  assert.equal(lobby.mainEventRules.matchType, 'battle-royal');
  // Big groups (19 December 2026): every type takes up to 30, in eight stables from nine players.
  assert.match((await pair.advance(pair.host, lobby, 409)).error, /Battle Royal needs 3 to 30 players/);
  const three = await makeRoom(server, {mainEventRules:rules({matchType:'tournament'})});
  assert.match((await three.advance(three.host, await three.state(), 409)).error, /Tournament needs 4 to 30 players/);
  const standard = await makeRoom(server);
  assert.equal((await standard.state()).mainEventRules.matchType, 'standard', 'Standard stays the default');
});

test('Battle Royal through the server: lock-ins stay on their own phone until the round plays, and it ends with places', async t => {
  const server = await startServer(t, {MAIN_EVENT_TIME_SCALE:'0.5'});
  const g = await makeRoom(server, {mainEventRules:rules({matchType:'battle-royal'})});
  const ids = await idsOf(g);
  await g.advance(g.host, await g.state());
  const round = await until(() => g.state(), s => s.mainEvent?.phase === 'round', 'the bell rings for round one', 25000);
  assert.equal(round.mainEvent.matchType, 'battle-royal');
  const s0 = await g.state(g.keys[0]);
  const targetId = s0.mainEvent.me.targets[0];
  const moveId = s0.mainEvent.me.moves[targetId].find(item => item.ok).id;
  await g.api(g.path + '/main-event', g.keys[0], command(s0, 'attack', {targetId, moveId}));
  const mine = await g.state(g.keys[0]);
  assert.deepEqual(mine.mainEvent.me.locked, {targetId, moveId});
  const tv = await g.state();
  assert.deepEqual(tv.mainEvent.lockedIn, [ids[0]]);
  for (const view of [tv, await g.state(g.keys[1]), await g.state(g.keys[2])]) {
    const text = JSON.stringify(view);
    assert.equal(text.includes('"locked":{'), false, 'nobody else sees the lock-in');
    assert.doesNotMatch(text, /"choices"/);
  }
  assert.doesNotMatch(server.logs(), /choices|"moveId"/, 'lock-ins never reach the server log');
  const done = await playOut(g, ids);
  assert.equal(done.mainEvent.phase, 'finished');
  assert.equal(done.mainEvent.results.length, 3);
  assert.ok(done.mainEvent.lastTurn.events.some(event => event.type === 'round-order'), 'the last round played in a D100 order');
  assert.doesNotMatch(server.errors(), /error/i);
});

test('a sealed handover mid-round keeps the lock-ins private and sealed, and the re-armed clock plays the round', async t => {
  const source = await startServer(t, {MAIN_EVENT_TIME_SCALE:'0.2'});
  const g = await makeRoom(source, {mainEventRules:rules({matchType:'battle-royal'})});
  await g.advance(g.host, await g.state());
  await until(() => g.state(), s => s.mainEvent?.phase === 'round', 'round one', 40000);
  const s0 = await g.state(g.keys[0]);
  const targetId = s0.mainEvent.me.targets[0];
  const moveId = s0.mainEvent.me.moves[targetId].find(item => item.ok).id;
  const lock = command(s0, 'attack', {targetId, moveId});
  await g.api(g.path + '/main-event', g.keys[0], lock);
  const before = await g.state();
  const sealed = await g.api(g.path + '/keep', g.host);
  const {room} = openKept(sealKey, sealed.room, sealed.faces);
  assert.equal(room.mainEventTimer, undefined, 'the timer is process-only');
  assert.equal(room.mainEvent.state.phase, 'round');
  assert.equal(Object.keys(room.mainEvent.state.choices).length, 1, 'the lock-in travels inside the sealed room');
  const prepared = keepRoom(sealKey, room);
  await source.stop();
  const server = await startServer(t, {MAIN_EVENT_TIME_SCALE:'0.2'});
  await server.api('/restore', g.host, {room:prepared.room, faces:prepared.faces}, 201);
  const state = key => server.api(g.path, key ?? g.host);
  const restored = await state();
  assert.equal(restored.mainEvent.turnId, before.mainEvent.turnId);
  assert.deepEqual(restored.mainEvent.lockedIn, before.mainEvent.lockedIn);
  assert.deepEqual((await state(g.keys[0])).mainEvent.me.locked, {targetId, moveId});
  assert.equal(JSON.stringify(await state(g.keys[1])).includes('"locked":{'), false);
  await server.api(g.path + '/main-event', g.keys[0], lock, 204);
  // Nobody else acts: the re-armed round clock plays the round with autopilot for the other two.
  await until(() => state(), s => s.mainEvent.round > before.mainEvent.round || s.mainEvent.phase === 'finished', 'the restored round clock fires', 30000);
});

for (const [matchType, humans, bots] of [['gauntlet', ['Alex'], ['easy', 'medium', 'hard']], ['tournament', ['Alex', 'Sam'], ['easy', 'medium', 'hard']]]) {
  test(`computer players play a whole ${matchType} through the same checks`, async t => {
    const server = await startServer(t);
    const g = await makeRoom(server, {mainEventRules:rules({matchType})}, humans);
    const lobby = await g.state();
    for (const level of bots) await g.api(g.path + '/computer', g.host, {game:lobby.game, action:'add', level});
    const ids = await idsOf(g);
    await g.advance(g.host, await g.state());
    const done = await playOut(g, ids, 4000);
    assert.equal(done.mainEvent.phase, 'finished', matchType + ' finishes');
    assert.equal(done.mainEvent.results.length, humans.length + bots.length);
    assert.equal(done.mainEvent.matchType, matchType);
    if (matchType === 'gauntlet') assert.equal(done.mainEvent.gauntlet.entered, humans.length + bots.length);
    if (matchType === 'tournament') {
      const bouts = done.mainEvent.bracket.rounds.flatMap(round => round.bouts);
      assert.ok(bouts.every(bout => bout.status === 'done' && bout.winnerId));
      assert.ok(bouts.some(bout => bout.calls > 0), 'ringside calls were made');
    }
    assert.doesNotMatch(server.errors(), /error/i);
  });
}
