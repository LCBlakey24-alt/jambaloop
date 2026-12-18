// Connection reliability for Marble Race's TV/phone heat (1 December 2026): reloads, double taps, late
// joiners, a driver who leaves for good, the captain or the TV going away, and a crash mid-race.
// Requests go through the real server; only the race clock is driven by the test, as in marble-room.test.js.
// The record is docs/CONNECTION_RELIABILITY_2026-12-01_ROOMS.md.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import test from 'node:test';

// A key for these tests only. The live key is never read or printed.
const secret = 'reliability-marble-test-seal-key-2026';

async function startServer(t, startAt = 0) {
  // The same controllable race clock as marble-room.test.js: the server reads performance.now() from here.
  const harness = `let now=${startAt};
    Object.defineProperty(performance,'now',{value:()=>now});
    process.on('message',value=>{ now=value; process.send(value); });`;
  const child = spawn(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(harness), 'server.js'], {
    cwd: new URL('../', import.meta.url),
    env: { ...process.env, PORT: '0', PUBLIC_URL: '', ROOM_SEAL_KEY: secret, ROOM_HANDOVER_URL: '', RENDER_EXTERNAL_URL: '', RENDER_GIT_COMMIT: '' },
    stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
  t.after(() => { child.kill('SIGKILL'); });
  const [banner] = await once(child.stdout, 'data', { signal: AbortSignal.timeout(20_000) });
  child.stdout.resume();
  const base = 'http://127.0.0.1:' + String(banner).match(/localhost:(\d+)/)[1] + '/api/rooms';
  const api = async (url, key, body) => {
    const response = await fetch(base + url, { method: body === undefined ? 'GET' : 'POST',
      headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    return { status: response.status, body: response.status === 204 ? null : await response.json() };
  };
  async function clock(at) {
    const ack = once(child, 'message', { signal: AbortSignal.timeout(3000) });
    child.send(at);
    await ack;
  }
  // A crash: the process is killed with no chance to hand the TV a final copy.
  const crash = async () => { const exited = once(child, 'exit'); child.kill('SIGKILL'); await exited; };
  return { api, clock, crash };
}

async function grid(server, names) {
  const { body: { code, host } } = await server.api('', null, { mode: 'classic', category: 'mixed', count: 5, seconds: 20, marblePreview: true });
  const path = '/' + code;
  const keys = [];
  for (const name of names) keys.push((await server.api(path + '/join', null, { name })).body.key);
  return { code, path, host, keys };
}

test('a Marble heat with reloads, double taps, late joiners, a driver who never returns and the captain asleep', async t => {
  const server = await startServer(t);
  const room = await grid(server, ['Iris', 'Rowan', 'Jude']);
  const [iris, rowan, jude] = room.keys;
  const call = (suffix, key, body) => server.api(room.path + suffix, key, body);
  const heat = (await call('/marble', room.host)).body.heat;

  // The starting grid. A double tap takes one marble; a marble already taken is refused.
  const taps = await Promise.all([call('/marble/pick', iris, { heat, id: 0 }), call('/marble/pick', iris, { heat, id: 0 })]);
  assert.deepEqual(taps.map(tap => tap.status).sort(), [200, 409]);
  assert.equal((await call('/marble/pick', rowan, { heat, id: 0 })).status, 409);
  assert.equal((await call('/marble/pick', rowan, { heat, id: 1 })).status, 200);
  // A reload is asking again: the same marble, and one entry each.
  for (let reload = 0; reload < 2; reload++) {
    const own = (await call('/marble', iris)).body;
    assert.equal(own.own, 0);
    assert.deepEqual(own.picks, [{ id: 0, player: 'Iris' }, { id: 1, player: 'Rowan' }]);
  }
  // A phone that joins while the grid is open can take a marble.
  const kit = (await call('/join', null, { name: 'Kit' })).body.key;
  assert.equal((await call('/marble', kit)).body.canPick, true);
  assert.equal((await call('/marble/pick', kit, { heat, id: 2 })).status, 200);
  // The captain (Iris, the first to join) is asleep: another phone cannot start, the TV can.
  // This heat is about the players' own marbles: Fill the grid is switched off (it is on by default).
  assert.equal((await call('/marble/fill', rowan, { heat, fill: false })).status, 403, 'only the TV or captain');
  assert.equal((await call('/marble/fill', room.host, { heat, fill: false })).status, 200);
  assert.equal((await call('/marble/start', rowan, { heat })).status, 403);
  const starts = await Promise.all([call('/marble/start', room.host, { heat }), call('/marble/start', room.host, { heat })]);
  assert.deepEqual(starts.map(start => start.status).sort(), [200, 409], 'a double press starts one race');

  // Racing. A phone that joins now watches; it cannot pick or drive, and gets a marble next heat.
  await server.clock(8000);
  const late = (await call('/join', null, { name: 'Late Lee' })).body.key;
  const watching = (await call('/marble', late)).body;
  assert.equal(watching.spectating, true);
  assert.equal(watching.canPick, false);
  assert.equal((await call('/marble/pick', late, { heat, id: 3 })).status, 409);
  // Gravity edition (6 December 2026): nobody drives. Old phones that still send
  // boost or jump presses (double taps, stale screens) are refused and change nothing.
  const beforeTaps = (await call('/marble', rowan)).body.racers;
  assert.equal((await call('/marble/boost', late, { heat, remaining: 3 })).status, 400);
  assert.equal((await call('/marble/boost', jude, { heat, remaining: 3 })).status, 400, 'a member with no marble cannot drive');
  const presses = await Promise.all([call('/marble/boost', rowan, { heat, remaining: 3 }), call('/marble/jump', rowan, { heat, remaining: 3 })]);
  assert.deepEqual(presses.map(press => press.status), [400, 400]);
  assert.equal((await call('/marble/boost', rowan, { heat: heat + 1, remaining: 2 })).status, 409, 'a press for another heat is refused');
  assert.deepEqual((await call('/marble', rowan)).body.racers, beforeTaps, 'refused presses leave the race alone');
  // A driver's phone reloads mid-race: its marble, the same race.
  await server.clock(12000);
  const reloaded = (await call('/marble', rowan)).body;
  assert.equal(reloaded.own, 1);
  assert.equal(reloaded.phase, 'racing');
  assert.ok(reloaded.racers.some(racer => racer.id === 1));

  // Iris and Kit never touch their phones again, and the TV page is closed. The marbles still roll, and
  // the heat finishes for whoever asks next.
  await server.clock(600_000);
  const finished = (await call('/marble', rowan)).body;
  assert.equal(finished.phase, 'finished');
  assert.equal(finished.racers.length, 3);
  // Driven or not, every marble races on to the line or to the cut-off after the winner (17 December 2026).
  const crossed = finished.racers.filter(racer => racer.finished);
  assert.ok(crossed.length >= 1 && crossed.every(racer => Number.isFinite(racer.finish)), 'the winner crosses the line, driven or not');
  assert.deepEqual(finished.racers.slice(0, crossed.length), crossed, 'finishers first, then anyone still rolling at the cut-off');
  assert.ok(finished.winners.length >= 1);
  assert.equal((await call('/marble/boost', rowan, { heat, remaining: 2 })).status, 400, 'nothing to press after the finish either');
  // The absent driver comes back to the result, still theirs.
  const irisBack = (await call('/marble', iris)).body;
  assert.equal(irisBack.own, 0);
  assert.equal(irisBack.phase, 'finished');
  assert.equal(irisBack.canControl, true, 'and still the captain');
  // The captain and the TV press "race again" together: one new grid.
  const again = await Promise.all([call('/marble/rematch', iris, { heat }), call('/marble/rematch', room.host, { heat })]);
  assert.deepEqual(again.map(press => press.status).sort(), [200, 409]);
  const next = (await call('/marble', late)).body;
  assert.equal(next.heat, heat + 1, 'one new heat, not two');
  assert.equal(next.phase, 'lobby');
  assert.equal(next.canPick, true, 'the late joiner can take a marble now');
  assert.equal((await call('/marble/pick', late, { heat, id: 3 })).status, 409, 'a pick for the old heat is refused');
  assert.equal((await call('/marble/pick', late, { heat: heat + 1, id: 3 })).status, 200);
  // Leaving: a double press closes it once, and the whole group is back in the same lobby.
  assert.equal((await call('/marble/exit', rowan, { heat: heat + 1 })).status, 403);
  const exits = await Promise.all([call('/marble/exit', room.host, { heat: heat + 1 }), call('/marble/exit', iris, { heat: heat + 1 })]);
  assert.deepEqual(exits.map(exit => exit.status).sort(), [200, 409]);
  const lobby = (await call('', room.host)).body;
  assert.equal(lobby.phase, 'lobby');
  assert.equal(lobby.marblePreview, undefined);
  assert.deepEqual(lobby.roster.map(entry => entry.name), ['Iris', 'Rowan', 'Jude', 'Kit', 'Late Lee']);
  assert.equal((await call('', late)).body.player.name, 'Late Lee');
});

test('a crash mid-race rolls the heat back to the TV’s last copy; drivers keep their marbles and the same race finishes', async t => {
  const first = await startServer(t);
  const room = await grid(first, ['Iris', 'Rowan']);
  const [iris, rowan] = room.keys;
  const path = room.path + '/marble';
  await first.api(path + '/pick', iris, { heat: 1, id: 6 });
  await first.api(path + '/pick', rowan, { heat: 1, id: 10 });
  await first.clock(1000);
  await first.api(path + '/start', room.host, { heat: 1 });
  await first.clock(10_000);
  // The TV's last copy, nine seconds into the race.
  const copy = (await first.api(room.path + '/keep', room.host)).body;
  const checkpoint = (await first.api(path, iris)).body;
  // The race carries on for three more seconds. The TV never receives this.
  await first.clock(13_000);
  const lastSeen = (await first.api(path, iris)).body;
  assert.ok(lastSeen.elapsed > checkpoint.elapsed);
  // Where the same heat stands at 90 s, run on the first server (the reference).
  await first.clock(91_000);
  const reference = (await first.api(path, iris)).body;
  await first.crash();

  const second = await startServer(t, 500_000);   // A new process has a different clock altogether.
  assert.equal((await second.api(path, iris)).body.restoring, true, 'phones wait for the TV');
  assert.equal((await second.api('/restore', room.host, { room: copy.room, faces: copy.faces })).status, 201);
  const back = (await second.api(path, iris)).body;
  assert.equal(back.phase, 'racing');
  assert.equal(back.own, 6, 'the old phone key still drives its marble');
  assert.equal(back.elapsed, checkpoint.elapsed, 'the race resumes from the copy the TV held');
  assert.deepEqual(back.racers, checkpoint.racers);
  // The phone page drops an older race time unless the clock version has changed (room-client.js, sync).
  assert.ok(back.clockVersion > lastSeen.clockVersion, 'so a restored heat always carries a newer clock version');
  // A stale press from an old phone build is refused; the restored heat replays exactly.
  assert.equal((await second.api(path + '/boost', iris, { heat: 1, remaining: 1 })).status, 400);
  await second.clock(500_000 + (90_000 - checkpoint.elapsed));
  const replayed = (await second.api(path, iris)).body;
  assert.equal(replayed.elapsed, reference.elapsed);
  assert.deepEqual(replayed.racers, reference.racers, 'same crossings and places after the handover');
  assert.deepEqual(replayed.winners, reference.winners);
  assert.equal((await second.api(path, rowan)).body.own, 10);
  // The main room's update number is also ahead of anything a screen held before the crash.
  const before = copy.revision;
  assert.ok((await second.api(room.path + '/keep', room.host)).body.revision > before);
  await second.clock(500_000 + 600_000);
  const finish = (await second.api(path, room.host)).body;
  assert.equal(finish.phase, 'finished');
  assert.ok(finish.racers[0].finished, 'the heat ends with a winner (the rest finish or are placed at the cut-off)');
});

// Several courses (7 December 2026): the TV host or captain chooses the course in the lobby; the
// choice and the course drawn for the heat are plain data inside the sealed copy.
test('the lobby course choice and the course a heat runs on survive a crash and a rematch', async t => {
  const first = await startServer(t);
  const room = await grid(first, ['Iris', 'Rowan']);
  const [iris, rowan] = room.keys;
  const path = room.path + '/marble';
  assert.equal((await first.api(path, rowan)).body.courseChoice, 'random', 'Random is the default');
  assert.equal((await first.api(path + '/course', rowan, { heat: 1, course: 'cascade' })).status, 403, 'only the TV or captain chooses');
  assert.equal((await first.api(path + '/course', room.host, { heat: 1, course: 'nowhere' })).status, 400);
  assert.equal((await first.api(path + '/course', iris, { heat: 1, course: 'whirlpool' })).status, 200, 'the captain can choose');
  assert.equal((await first.api(path + '/course', room.host, { heat: 1, course: 'cascade' })).status, 200);
  const lobby = (await first.api(path, rowan)).body;
  assert.equal(lobby.courseChoice, 'cascade');
  assert.equal(lobby.course, null, 'no course is raced until the gun');
  const lobbyCopy = (await first.api(room.path + '/keep', room.host)).body;
  await first.crash();

  const second = await startServer(t, 1000);
  assert.equal((await second.api('/restore', room.host, { room: lobbyCopy.room, faces: lobbyCopy.faces })).status, 201);
  assert.equal((await second.api(path, rowan)).body.courseChoice, 'cascade', 'the choice survives the handover');
  await second.api(path + '/pick', iris, { heat: 1, id: 3 });
  await second.api(path + '/pick', rowan, { heat: 1, id: 8 });
  await second.clock(2000);
  assert.equal((await second.api(path + '/start', room.host, { heat: 1 })).status, 200);
  assert.equal((await second.api(path + '/course', room.host, { heat: 1, course: 'switchback' })).status, 409, 'the course is fixed once racing');
  await second.clock(12_000);
  const copy = (await second.api(room.path + '/keep', room.host)).body;
  const checkpoint = (await second.api(path, iris)).body;
  assert.equal(checkpoint.course, 'cascade');
  await second.clock(92_000);
  const reference = (await second.api(path, iris)).body;
  await second.crash();

  const third = await startServer(t, 700_000);
  assert.equal((await third.api('/restore', room.host, { room: copy.room, faces: copy.faces })).status, 201);
  const back = (await third.api(path, rowan)).body;
  assert.equal(back.course, 'cascade', 'the heat keeps its course after the handover');
  assert.deepEqual(back.racers, checkpoint.racers);
  await third.clock(700_000 + (90_000 - checkpoint.elapsed));
  assert.deepEqual((await third.api(path, iris)).body.racers, reference.racers, 'the same race on the same course');
  await third.clock(700_000 + 600_000);
  assert.equal((await third.api(path, room.host)).body.phase, 'finished');
  assert.equal((await third.api(path + '/rematch', room.host, { heat: 1 })).status, 200);
  const next = (await third.api(path, rowan)).body;
  assert.equal(next.heat, 2);
  assert.equal(next.courseChoice, 'cascade', 'a rematch keeps the chosen course');
  assert.equal(next.course, null);
});
