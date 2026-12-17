// Abandoned Marble picks (owner audit, 11 December 2026, P0 item 2). A player who picked a marble and then left
// the lobby could hold that marble for ever, and the TV could still start the heat with their marble on the grid.
// A pick is now released once its phone has been away for a while (the room's longAwayMs, two minutes), or sooner
// when the TV host or captain frees an away player's marble. Nothing about a heat that has started ever changes.
// The record is docs/MARBLE_ABANDONED_PICKS_2026-12-12.md.
//
// Requests go through the real server. Time is driven by the test: the race clock (performance.now) and the wall
// clock (Date.now, which presence uses) are both set from here, with wide margins either side of each limit.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import test from 'node:test';
import * as marbleRoom from '../marble-room.js';
import { createHeat, marbles, resolveCourse, standings } from '../public/marble-preview/heat.js';
import { longAwayMs, reconnectWindow } from '../room-presence.js';

const minute = 60_000;
// Well inside the grace (and past the 18-second reconnect window), and well past it.
const AWAY_INSIDE_GRACE = 60_000;
const AWAY_PAST_GRACE = 150_000;

function seeded(value = 17) {
  return () => ((value = Math.imul(value, 1664525) + 1013904223 >>> 0) / 4294967296);
}

async function startServer(t, env = {}) {
  const harness = `let now=0;
    Object.defineProperty(performance,'now',{value:()=>now});
    const readTime=Date.now;
    process.on('message',value=>{
      if (typeof value === 'number') now=value;
      else Date.now=()=>readTime()+value.wallOffset;
      process.send(value);
    });`;
  const child = spawn(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(harness), 'server.js'], {
    cwd: new URL('../', import.meta.url),
    env: { ...process.env, PORT: '0', PUBLIC_URL: 'https://games.example', ROOM_HANDOVER_URL: '', RENDER_EXTERNAL_URL: '', ...env },
    stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
  t.after(() => { child.kill('SIGKILL'); });
  const [banner] = await once(child.stdout, 'data', { signal: AbortSignal.timeout(20_000) });
  child.stdout.resume();
  const base = 'http://127.0.0.1:' + String(banner).match(/localhost:(\d+)/)[1] + '/api/rooms';
  const api = async (url, key, body) => {
    const response = await fetch(base + url, { method: body === undefined ? 'GET' : 'POST',
      headers: { 'content-type': 'application/json', 'accept-encoding': 'identity', ...(key ? { 'x-game-key': key } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    return { status: response.status, body: response.status === 204 ? null : await response.json() };
  };
  const tell = async value => {
    const ack = once(child, 'message', { signal: AbortSignal.timeout(3000) });
    child.send(value);
    await ack;
  };
  return { api, race: at => tell(at), wall: offset => tell({ wallOffset: offset }) };
}

async function grid(server, names, picks) {
  const { body: { code, host } } = await server.api('', null, { mode: 'classic', category: 'mixed', count: 5, seconds: 20, marblePreview: true });
  const path = '/' + code;
  // These tests are about the players' own picks: Fill the grid (17 December 2026) is switched off, so no house
  // marbles join the small fields here. It is covered in marble-house-fill.test.js.
  assert.equal((await server.api(path + '/marble/fill', host, { heat: 1, fill: false })).status, 200);
  const keys = [];
  for (const [index, name] of names.entries()) {
    const key = (await server.api(path + '/join', null, { name })).body.key;
    keys.push(key);
    if (picks[index] !== undefined) assert.equal((await server.api(path + '/marble/pick', key, { heat: 1, id: picks[index] })).status, 200);
  }
  const call = (suffix, key, body) => server.api(path + '/marble' + suffix, key, body);
  return { code, path, host, keys, call };
}

const pickIds = view => view.picks.map(pick => pick.id);

// Phones that stay keep asking (every 750 ms in the real client). The test moves the wall clock in steps of
// half a minute and has each staying phone ask once per step, so only the departed phones fall behind.
async function stay(server, call, keys, from, to) {
  for (let at = from; at <= to; at += 30_000) {
    await server.wall(at);
    for (const key of keys) await call('', key);
  }
}

test('the audit case: one of two locked racers leaves; after the grace the pick is freed and the start is refused', async t => {
  const server = await startServer(t);
  const { host, keys: [iris, rowan], call } = await grid(server, ['Iris', 'Rowan'], [6, 10]);
  assert.deepEqual(pickIds((await call('', host)).body), [6, 10]);
  // Rowan's phone goes. Iris stays (her phone keeps asking); the TV waits past the grace.
  await server.wall(AWAY_PAST_GRACE);
  assert.equal((await call('', iris)).body.own, 6);
  const tv = (await call('', host)).body;
  assert.deepEqual(pickIds(tv), [6], 'the departed pick no longer holds the grid');
  const refused = await call('/start', host, { heat: 1 });
  assert.equal(refused.status, 409, 'one racer left cannot start a heat');
  assert.match(refused.body.error, /Start with 2 to 12 locked marbles\./);
  assert.equal((await call('', host)).body.phase, 'lobby');
  // Rowan comes back later: he is a player in the room again and may pick a free marble.
  const back = (await call('', rowan)).body;
  assert.equal(back.own, null);
  assert.equal(back.canPick, true);
  assert.equal((await call('/pick', rowan, { heat: 1, id: 10 })).status, 200);
  assert.equal((await call('/start', host, { heat: 1 })).status, 200);
});

test('with more racers left, the heat starts with only the racers still here', async t => {
  const server = await startServer(t);
  const { host, keys: [iris, rowan, jude], call } = await grid(server, ['Iris', 'Rowan', 'Jude'], [6, 10, 2]);
  await stay(server, call, [iris, jude], 30_000, AWAY_PAST_GRACE);
  const started = await call('/start', host, { heat: 1 });
  assert.equal(started.status, 200);
  assert.deepEqual(started.body.racers.map(row => row.id).sort((a, b) => a - b), [2, 6]);
  assert.equal(started.body.phase, 'racing');
  assert.equal((await call('', rowan)).body.spectating, true, 'the returning player watches this heat');
});

test('a player who reconnects inside the grace keeps their pick, and an away pick is marked on the starting grid', async t => {
  const server = await startServer(t);
  const { host, keys: [iris, rowan], call } = await grid(server, ['Iris', 'Rowan'], [6, 10]);
  await server.wall(AWAY_INSIDE_GRACE);
  await call('', iris);
  const waiting = (await call('', host)).body;
  assert.deepEqual(waiting.picks, [{ id: 6, player: 'Iris' }, { id: 10, player: 'Rowan', away: true }]);
  // Rowan's phone wakes inside the grace.
  const back = (await call('', rowan)).body;
  assert.equal(back.own, 10);
  assert.deepEqual((await call('', host)).body.picks, [{ id: 6, player: 'Iris' }, { id: 10, player: 'Rowan' }]);
  // The grace runs from his last sign of life, not from when he first left.
  await server.wall(AWAY_INSIDE_GRACE + 100_000);
  await call('', iris);
  assert.deepEqual(pickIds((await call('', host)).body), [6, 10]);
  const started = await call('/start', host, { heat: 1 });
  assert.equal(started.status, 200);
  assert.deepEqual(started.body.racers.map(row => row.id).sort((a, b) => a - b), [6, 10]);
});

test('a freed marble can be claimed by a different player', async t => {
  const server = await startServer(t);
  const { path, host, keys: [iris], call } = await grid(server, ['Iris', 'Rowan'], [6, 10]);
  await server.wall(AWAY_PAST_GRACE);
  await call('', iris);
  const kit = (await server.api(path + '/join', null, { name: 'Kit' })).body.key;
  const view = (await call('', kit)).body;
  assert.equal(view.canPick, true);
  assert.equal((await call('/pick', kit, { heat: 1, id: 10 })).status, 200, 'Rowan’s old marble is free');
  assert.deepEqual((await call('', host)).body.picks, [{ id: 6, player: 'Iris' }, { id: 10, player: 'Kit' }]);
  assert.equal((await call('/start', host, { heat: 1 })).status, 200);
});

test('the TV or captain can free an away player’s marble before the start, and nobody else can', async t => {
  const server = await startServer(t);
  const { host, keys: [iris, rowan, jude, kit], call } = await grid(server, ['Iris', 'Rowan', 'Jude', 'Kit'], [6, 10, 2, 3]);
  const lobby = (await server.api('/' + (await call('', host)).body.code, iris)).body;
  assert.equal(lobby.isCaptain, true, 'the first phone to join is the captain');
  // Just gone (inside the reconnect window): not away yet, so it cannot be freed.
  assert.equal((await call('/release', host, { heat: 1, id: 10 })).status, 409);
  await server.wall(AWAY_INSIDE_GRACE);
  for (const key of [iris, jude]) await call('', key);
  // Only the TV host or captain.
  assert.equal((await call('/release', jude, { heat: 1, id: 10 })).status, 403);
  assert.equal((await call('/release', jude, { heat: 1, id: 3 })).status, 403);
  // Never a connected player's marble.
  const connected = await call('/release', host, { heat: 1, id: 2 });
  assert.equal(connected.status, 409);
  assert.match(connected.body.error, /Jude’s phone is connected/);
  // A stale heat number is refused like every other marble command.
  assert.equal((await call('/release', host, { heat: 2, id: 10 })).status, 409);
  // The TV frees Rowan; a repeated press does nothing more.
  const freed = await Promise.all([call('/release', host, { heat: 1, id: 10 }), call('/release', host, { heat: 1, id: 10 })]);
  assert.deepEqual(freed.map(reply => reply.status), [200, 200]);
  assert.deepEqual(pickIds(freed[1].body), [6, 2, 3]);
  // The captain frees Kit (also away).
  assert.equal((await call('/release', iris, { heat: 1, id: 3 })).status, 200);
  const after = (await call('', host)).body;
  assert.deepEqual(pickIds(after), [6, 2]);
  // Kit is still in the room and can pick again when back.
  const kitBack = (await call('', kit)).body;
  assert.equal(kitBack.own, null);
  assert.equal(kitBack.canPick, true);
  assert.equal((await call('/pick', kit, { heat: 1, id: 3 })).status, 200);
  // A retried release for a marble someone has since claimed never takes it from them.
  assert.equal((await call('/pick', jude, { heat: 1, id: 10 })).status, 409, 'Jude already has a marble');
  const late = (await server.api('/' + after.code + '/join', null, { name: 'Lee' })).body.key;
  assert.equal((await call('/pick', late, { heat: 1, id: 10 })).status, 200);
  assert.equal((await call('/release', host, { heat: 1, id: 10 })).status, 409);
  assert.deepEqual(pickIds((await call('', host)).body), [6, 2, 3, 10]);
  // Once the heat has started nothing can be freed, away or not.
  assert.equal((await call('/start', host, { heat: 1 })).status, 200);
  await server.wall(AWAY_INSIDE_GRACE + 2 * minute);
  const racing = await call('/release', host, { heat: 1, id: 3 });
  assert.equal(racing.status, 409);
  assert.match(racing.body.error, /once the heat starts/);
});

test('a player going away after the start changes nothing: same entrants, same results on the TV and every phone', async t => {
  const server = await startServer(t);
  const { host, keys: [iris, rowan, jude], call } = await grid(server, ['Iris', 'Rowan', 'Jude'], [6, 10, 2]);
  await server.race(1000);
  const started = (await call('/start', host, { heat: 1 })).body;
  const entrants = started.racers.map(row => row.id).sort((a, b) => a - b);
  assert.deepEqual(entrants, [2, 6, 10]);
  const course = started.course;
  // Rowan's phone goes for good. The heat is watched to the end by the TV and the others.
  await server.wall(10 * minute);
  await server.race(1000 + 5000);
  const middle = await Promise.all([host, iris, jude].map(key => call('', key)));
  for (const { body } of middle) assert.deepEqual(body.racers, middle[0].body.racers, 'every viewer sees the same world');
  await server.race(1000 + 300_000);
  const views = (await Promise.all([host, iris, jude].map(key => call('', key)))).map(reply => reply.body);
  assert.equal(views[0].phase, 'finished');
  for (const view of views) {
    assert.deepEqual(view.racers, views[0].racers);
    assert.deepEqual(view.winners, views[0].winners);
    assert.equal(view.course, course);
    assert.deepEqual(view.picks, [{ id: 6, player: 'Iris' }, { id: 10, player: 'Rowan' }, { id: 2, player: 'Jude' }]);
  }
  assert.deepEqual(views[0].racers.map(row => row.id).sort((a, b) => a - b), entrants);
  // Rowan's phone comes back after the finish and sees his own marble in the same results.
  const back = (await call('', rowan)).body;
  assert.equal(back.own, 10);
  assert.deepEqual(back.racers, views[0].racers);
});

test('repeated start requests start one heat, and a release cannot race a start', async t => {
  const server = await startServer(t);
  const { host, keys: [iris, , jude], call } = await grid(server, ['Iris', 'Rowan', 'Jude'], [6, 10, 2]);
  await server.wall(AWAY_INSIDE_GRACE);
  for (const key of [iris, jude]) await call('', key);
  const replies = await Promise.all([
    call('/start', host, { heat: 1 }), call('/start', host, { heat: 1 }), call('/release', host, { heat: 1, id: 10 }),
  ]);
  const starts = replies.slice(0, 2).map(reply => reply.status).sort();
  assert.deepEqual(starts, [200, 409], 'a double press starts one race');
  const final = (await call('', host)).body;
  assert.equal(final.phase, 'racing');
  // Whichever request the server handled first, the grid and the race agree.
  assert.deepEqual(final.racers.map(row => row.id).sort((a, b) => a - b),
    final.picks.map(pick => pick.id).sort((a, b) => a - b));
});

test('the starting grid survives a sealed handover: away picks keep their grace, freed picks stay freed', async t => {
  const env = { ROOM_SEAL_KEY: randomBytes(32).toString('hex') };
  const old = await startServer(t, env);
  const fresh = await startServer(t, env);
  const carry = async (path, host) => {
    const copy = (await old.api(path + '/keep', host)).body;
    assert.equal((await fresh.api('/restore', host, { room: copy.room, faces: copy.faces })).status, 201);
  };

  // A copy taken while Rowan is away but inside the grace: the new server gives everyone its restore grace.
  const waiting = await grid(old, ['Iris', 'Rowan'], [6, 10]);
  await old.wall(AWAY_INSIDE_GRACE);
  await waiting.call('', waiting.keys[0]);
  assert.equal((await waiting.call('', waiting.host)).body.picks[1].away, true);
  await fresh.wall(AWAY_INSIDE_GRACE);
  await carry(waiting.path, waiting.host);
  const moved = (call, key) => fresh.api(waiting.path + '/marble' + call, key);
  assert.deepEqual((await moved('', waiting.host)).body.picks, [{ id: 6, player: 'Iris' }, { id: 10, player: 'Rowan' }]);
  // Rowan never returns: past the restore grace and the away grace, his pick goes and the start is refused.
  await fresh.wall(AWAY_INSIDE_GRACE + 30_000 + reconnectWindow + longAwayMs + 30_000);
  await moved('', waiting.keys[0]);
  assert.deepEqual(pickIds((await moved('', waiting.host)).body), [6]);
  assert.equal((await fresh.api(waiting.path + '/marble/start', waiting.host, { heat: 1 })).status, 409);

  // A copy taken after a release never brings the freed pick back.
  await old.wall(0);
  const freed = await grid(old, ['Iris', 'Rowan'], [6, 10]);
  const first = (await old.api(freed.path + '/keep', freed.host)).body;
  await old.wall(AWAY_PAST_GRACE);
  await freed.call('', freed.keys[0]);
  assert.deepEqual(pickIds((await freed.call('', freed.host)).body), [6]);
  const second = (await old.api(freed.path + '/keep?revision=' + first.revision + '&faces=' + first.digest, freed.host));
  assert.equal(second.status, 200, 'the release earns a fresh copy');
  assert.ok(second.body.revision > first.revision);
  await fresh.wall(AWAY_PAST_GRACE);
  assert.equal((await fresh.api('/restore', freed.host, { room: second.body.room, faces: first.faces })).status, 201);
  const restored = (await fresh.api(freed.path + '/marble', freed.host)).body;
  assert.deepEqual(restored.picks, [{ id: 6, player: 'Iris' }]);
  assert.equal(restored.phase, 'lobby');
});

// ---- The rules on their own, with a fixed clock ----

function room(seenAt) {
  // `seenAt` gives each phone's last sign of life on the test's wall clock; none has a live stream open.
  return { code: '543210', host: 'tv', captain: 'a', players: new Map(Object.keys(seenAt).map(key => [key, { id: 'p-' + key, name: key.toUpperCase() }])),
    lastSeen: new Map(Object.entries(seenAt)), liveConnections: new Map(), marble: marbleRoom.newMarbleRoom(3, 'random', false) };
}

test('rules: a pick is released only after the grace, only in the lobby, and only once', () => {
  assert.equal(typeof marbleRoom.releaseAbandonedPicks, 'function');
  const wall = 1_000_000;
  const r = room({ a: wall, b: wall, c: wall });
  for (const [key, id] of [['a', 0], ['b', 1], ['c', 2]]) assert.equal(marbleRoom.marbleAction(r, key, 'pick', { heat: 3, id }, 0, Math.random, wall), undefined);
  // B goes. Just before the grace ends the pick is kept; at the grace it is released.
  assert.equal(marbleRoom.releaseAbandonedPicks(r, wall + longAwayMs - 1), false);
  r.lastSeen.set('a', wall + longAwayMs); r.lastSeen.set('c', wall + longAwayMs);
  assert.equal(marbleRoom.releaseAbandonedPicks(r, wall + longAwayMs), true);
  assert.equal(marbleRoom.releaseAbandonedPicks(r, wall + longAwayMs), false, 'a second sweep does nothing');
  assert.deepEqual([...r.marble.picks.values()], [0, 2]);
  // Started: a racer who leaves keeps their place for good.
  assert.equal(marbleRoom.marbleAction(r, 'tv', 'start', { heat: 3 }, 0, seeded(), wall + longAwayMs), undefined);
  assert.equal(marbleRoom.releaseAbandonedPicks(r, wall + 10 * longAwayMs), false);
  assert.deepEqual([...r.marble.picks.values()], [0, 2]);
});

test('rules: after the start the shared world matches the seeded reference whoever has gone', () => {
  const wall = 5_000_000;
  const r = room({ a: wall, b: wall, c: wall });
  const ids = [marbles.at(-1).id, marbles[1].id, marbles[2].id];
  for (const [index, key] of ['a', 'b', 'c'].entries()) marbleRoom.marbleAction(r, key, 'pick', { heat: 3, id: ids[index] }, 0, Math.random, wall);
  const draw = seeded(), reference = createHeat(draw, ids, resolveCourse('random', draw));
  assert.equal(marbleRoom.marbleAction(r, 'tv', 'start', { heat: 3 }, 1000, seeded(), wall), undefined);
  const later = wall + 20 * minute; // everyone's phone long gone
  for (let ms = 0; ms <= 300_000; ms += 2500) {
    const views = ['tv', 'a', 'b', 'c'].map(key => marbleRoom.marbleSnapshot(r, key, 1000 + ms, later));
    for (const view of views) assert.deepEqual(view.racers, views[0].racers);
    const visible = rows => rows.map(({ id, progress, finished }) => ({ id, progress, finished }));
    assert.deepEqual(visible(views[0].racers), visible(standings(reference, ms)));
    assert.ok(views[0].picks.every(pick => !pick.away), 'no away marks once the heat is on');
    if (views[0].phase === 'finished') break;
  }
  assert.equal(r.marble.phase, 'finished');
  assert.equal(marbleRoom.marbleSnapshot(r, 'b', 400_000, later).own, ids[1]);
});
