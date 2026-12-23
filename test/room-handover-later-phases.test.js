// These checks use real room APIs, sealed copies and replacement processes.
// The key belongs only to this test; production room secrets are never read.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {get} from 'node:http';
import {setTimeout as pause} from 'node:timers/promises';
import test from 'node:test';
import {keepRoom, openKept, sealingKey} from '../room-handover.js';
import {FORK_REVEAL_MS} from '../fork-game.js';
import {revealPlan} from '../public/so-close-reveal.js';
import {createRoomKeeper} from '../public/room-keeper.js';

const secret = 'test-later-phase-room-recovery-2026';
const fixtureKey = sealingKey(secret);

async function until(check, message, timeout = 10000) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() >= end) assert.fail(message);
    await pause(25);
  }
}

async function startServer(t, env = {}) {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url).pathname,
    env: {...process.env, PORT:'0', PUBLIC_URL:'', ROOM_SEAL_KEY:secret, ...env},
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  let stopped;
  const stop = () => stopped ??= (async () => {
    if (child.exitCode !== null) return;
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  })();
  t.after(stop);
  const [output] = await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(([code]) => assert.fail('Server exited before listening: ' + code)),
  ]);
  child.stdout.resume();
  const origin = String(output).match(/http:\/\/localhost:\d+/)[0];
  const api = async (path, key, body, expected = body === undefined ? 200 : 204) => {
    const response = await fetch(origin + '/api/rooms' + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {'content-type':'application/json', ...(key ? {'x-game-key':key} : {})},
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const result = response.status === 204 ? undefined : await response.json();
    assert.equal(response.status, expected, path + ': ' + (result?.error ?? response.status));
    return result;
  };
  return {origin, api, stop};
}

async function openLive(t, server, code, key) {
  const lines = [];
  let buffer = '';
  const request = get(server.origin + '/api/rooms/' + code + '/live', {headers:{'x-game-key':key}});
  t.after(() => request.destroy());
  const [response] = await once(request, 'response');
  assert.equal(response.statusCode, 200);
  response.setEncoding('utf8');
  response.on('data', chunk => {
    buffer += chunk;
    let newline;
    while ((newline = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line) lines.push(JSON.parse(line));
    }
  });
  await until(() => lines.length, 'Initial live state did not arrive');
  return {lines, close:() => request.destroy()};
}

async function createGame(t, server, mode, players, settings = {}) {
  const {code, host} = await server.api('', undefined, {mode, category:'mixed', count:1, seconds:0, ...settings}, 201);
  const path = '/' + code;
  const keys = [];
  for (let i = 0; i < players; i++) keys.push((await server.api(path + '/join', undefined, {name:'Seat ' + i}, 201)).key);
  const state = (key = host) => server.api(path, key);
  const advance = async () => {
    const {game, phase, index, lobbyVersion, clockVersion, party} = await state();
    return server.api(path + '/advance', host, {game, phase, index, lobbyVersion, clockVersion, punchlineVersion:party?.show?.version});
  };
  const tv = await openLive(t, server, code, host);
  await advance();
  return {code, host, path, keys, state, advance, tv};
}

const decode = copy => openKept(fixtureKey, copy.room, copy.faces).room;
const keep = (server, room) => server.api(room.path + '/keep', room.host);

// Wait for the ordinary presence tick before measuring private notifications.
// Otherwise its unrelated initial broadcast could mask stale cache behaviour.
async function settledKeep(server, room) {
  return until(async () => {
    const copy = await keep(server, room);
    const held = decode(copy);
    const expected = [...held.players.values()].map(player => player.id).join('/');
    return held.presence === expected ? copy : undefined;
  }, 'The room presence did not settle');
}

async function nightGame(t, server, players = 5) {
  const room = await createGame(t, server, 'bloodmoon', players, {phaseTimers:{roles:0, night:0, discussion:0, vote:0}});
  await room.advance();
  assert.equal((await room.state()).phase, 'blood-night');
  return room;
}

test('private Night Cipher locks refresh the sealed keep without a public revision or broadcast', async t => {
  const first = await startServer(t);
  const room = await nightGame(t, first);
  const [solver, rival] = room.keys;
  const ownLive = await openLive(t, first, room.code, solver);
  const rivalLive = await openLive(t, first, room.code, rival);
  const held = await settledKeep(first, room);
  const before = await room.state();
  await until(() => room.tv.lines.at(-1)?.revision === before.revision,
    'Presence state did not arrive before the private action');
  const tvFrames = room.tv.lines.length, rivalFrames = rivalLive.lines.length;
  const draw = decode(held).party.ciphers.get(solver);
  const action = {game:before.game, night:before.party.night, action:'night-cipher', option:draw.options.indexOf(draw.puzzle.solution)};
  await first.api(room.path + '/party', solver, action);
  await until(() => ownLive.lines.at(-1)?.party?.you?.nightCipher?.locked, 'The solver did not receive their private lock');
  const after = await room.state();
  assert.equal(after.revision, before.revision, 'A private puzzle must not change the public revision');
  assert.deepEqual(after.party, before.party);
  assert.equal(room.tv.lines.length, tvFrames, 'The neutral TV receives no private-action notification');
  assert.equal(rivalLive.lines.length, rivalFrames, 'Another phone receives no private-action notification');

  const fresh = await first.api(room.path + '/keep?revision=' + held.revision + '&faces=' + held.digest, room.host);
  assert.ok(fresh.revision > held.revision, 'Keep revisions advance independently of the public revision');
  assert.equal(decode(fresh).party.ciphers.get(solver).correct, true, 'The kept copy includes the accepted private answer');
  await first.api(room.path + '/keep?revision=' + fresh.revision + '&faces=' + fresh.digest, room.host, undefined, 204);
  await first.stop();

  const second = await startServer(t);
  await second.api('/restore', room.host, {room:fresh.room, faces:fresh.faces ?? held.faces}, 201);
  const restored = await second.api(room.path, solver);
  assert.equal(restored.party.you.nightCipher.locked, true);
  assert.equal(restored.party.you.nightCipher.correct, true);
  await second.api(room.path + '/party', solver, action, 409);
  const other = await second.api(room.path, rival);
  assert.equal(other.party.you.nightCipher.locked, false);
  assert.equal(other.party.you.nightCipher.solution, undefined);
  assert.equal((await second.api(room.path, room.host)).party.you, undefined);
  const rekept = await keep(second, room);
  assert.ok(rekept.revision > fresh.revision, 'A replacement server cannot send an older keep revision to the TV');
  await second.api(room.path + '/keep?revision=' + rekept.revision + '&faces=' + rekept.digest, room.host, undefined, 204);
});

test('a revised vampire choice reaches the final handover copy and stays private on the replacement server', async t => {
  const first = await startServer(t);
  const room = await nightGame(t, first, 8);
  const seats = await Promise.all(room.keys.map(async key => ({key, state:await room.state(key)})));
  const vampires = seats.filter(seat => seat.state.party.you.role === 'vampire');
  const targets = seats.filter(seat => seat.state.party.you.role === 'villager');
  const [vampire, mate] = vampires;
  const ownLive = await openLive(t, first, room.code, vampire.key);
  const mateLive = await openLive(t, first, room.code, mate.key);
  const rivalLive = await openLive(t, first, room.code, targets[0].key);
  await settledKeep(first, room);
  const start = await room.state();
  const choose = id => first.api(room.path + '/party', vampire.key, {game:start.game, night:start.party.night, action:'night', id});
  await choose(targets[0].state.player.id);
  const held = await keep(first, room);
  const before = await room.state();
  await until(() => room.tv.lines.at(-1)?.revision === before.revision && rivalLive.lines.at(-1)?.revision === before.revision,
    'The first public completion count did not arrive');
  const tvFrames = room.tv.lines.length, rivalFrames = rivalLive.lines.length;
  await choose(targets[1].state.player.id);
  await until(() => ownLive.lines.at(-1)?.party?.you?.pick === targets[1].state.player.id
    && mateLive.lines.at(-1)?.party?.you?.mates.some(seat => seat.id === vampire.state.player.id && seat.pick === targets[1].state.player.id),
  'The vampire pack did not receive its revised private target');
  const after = await room.state();
  assert.equal(after.revision, before.revision);
  assert.deepEqual(after.party, before.party);
  assert.equal(room.tv.lines.length, tvFrames);
  assert.equal(rivalLive.lines.length, rivalFrames);
  // No new keep request: the orderly shutdown itself must capture the revision.
  await first.stop();
  const final = room.tv.lines.find(line => line.$keep)?.$keep;
  assert.ok(final?.room, 'The TV receives the final sealed copy');
  assert.equal(decode({...final, faces:final.faces ?? held.faces}).party.picks.get(vampire.key), targets[1].key,
    'The final copy must retain the revised target rather than the first choice');
  assert.ok(final.revision > held.revision);

  const second = await startServer(t);
  await second.api('/restore', room.host, {room:final.room, faces:final.faces ?? held.faces}, 201);
  assert.equal((await second.api(room.path, vampire.key)).party.you.pick, targets[1].state.player.id);
  assert.equal((await second.api(room.path, mate.key)).party.you.mates.find(seat => seat.id === vampire.state.player.id).pick, targets[1].state.player.id);
  const neutral = await second.api(room.path, room.host);
  const rival = await second.api(room.path, targets[0].key);
  assert.equal(neutral.party.you, undefined);
  assert.ok(neutral.party.seats.every(seat => seat.role === undefined));
  assert.equal(rival.party.you.pick, undefined);
  assert.deepEqual(rival.party.you.mates, []);
});

// Reach each phase through the public APIs, then shorten only its remaining
// presentation delay in the fixture's sealed copy. This keeps the real restore
// path and timers without making the suite wait through full show durations.
function prepareCopy(copy, edit) {
  const room = decode(copy);
  const now = Date.now();
  edit(room, now);
  return {state:room, copy:keepRoom(fixtureKey, room, {now})};
}

test('a restored Fork placement reveals its next private hands automatically, including a legacy keep revision', async t => {
  const first = await startServer(t);
  const room = await createGame(t, first, 'tracks', 5, {count:3, phaseTimers:{choose:15}});
  assert.equal((await room.state()).phase, 'party-teams');
  await room.advance();
  const initial = await room.state();
  for (const key of room.keys) {
    const own = await room.state(key);
    if (own.party.driverTurn) continue;
    await first.api(room.path + '/party', key, {game:initial.game, index:initial.index, step:own.party.step, action:'card', option:1});
  }
  const first0 = await room.state();
  assert.deepEqual([first0.party.showing, first0.party.placements[1][0]], [0, null], 'Track B is not in anyone’s state while Track A has the TV');
  await room.advance();
  const placed = await room.state();
  assert.equal(placed.phase, 'party-placed');
  assert.equal(placed.party.showing, 1);
  assert.ok(placed.party.placements.every(track => track[0]));
  const prepared = prepareCopy(await keep(first, room), (held, now) => {
    held.party.placedAt = now - FORK_REVEAL_MS + 1000;
    // Copies made before the independent keep sequence still restore in order.
    delete held.keepRevision;
  });
  await first.stop();
  const second = await startServer(t);
  await second.api('/restore', room.host, prepared.copy, 201);
  const tv = await openLive(t, second, room.code, room.host);
  assert.equal(tv.lines[0].phase, 'party-placed');
  assert.deepEqual(tv.lines[0].party.placements, placed.party.placements);
  assert.equal(tv.lines[0].party.hand, undefined);
  const built = await until(() => tv.lines.find(line => line.phase === 'party-build' && line.party?.step === 1),
    'The restored placement timer did not move on without an HTTP poll');
  assert.equal(built.party.hand, undefined);
  assert.deepEqual(built.party.placements, placed.party.placements);
  assert.ok(built.ends > built.now, 'The next card-choice deadline starts normally');
  for (const key of room.keys) {
    const own = await second.api(room.path, key);
    if (own.party.driverTurn) assert.equal(own.party.hand, undefined);
    else assert.equal(own.party.hand.length, 3);
    assert.equal(own.party.voted, false, 'Previous placement ballots do not carry into a fresh hand');
  }
  const rekept = await keep(second, room);
  assert.ok(rekept.revision > prepared.state.revision, 'A legacy TV copy is followed by a newer ordered copy');
  assert.equal(decode(rekept).keepRevision, rekept.revision);
});

test('a restored Bluff count keeps the prompt and scores hidden until one automatic unmask', async t => {
  const first = await startServer(t);
  const room = await createGame(t, first, 'bluff', 4, {count:3});
  const initial = await room.state();
  for (const [index, key] of room.keys.entries()) {
    await first.api(room.path + '/party', key, {game:initial.game, index:initial.index, action:'write', text:'Recovery reply ' + index});
  }
  assert.equal((await room.state()).phase, 'party-vote');
  const ballot = decode(await keep(first, room));
  const liar = ballot.party.liar;
  const liarId = ballot.players.get(liar).id;
  const otherId = [...ballot.players].find(([key]) => key !== liar)[1].id;
  for (const key of room.keys) {
    await first.api(room.path + '/party', key, {game:initial.game, index:initial.index, action:'vote', id:key === liar ? otherId : liarId});
  }
  const prepared = prepareCopy(await keep(first, room), (held, now) => { held.party.unmaskAt = now + 1000; });
  assert.equal(prepared.state.phase, 'party-reveal');
  assert.equal(prepared.state.party.settled, undefined);
  const expectedScores = [...prepared.state.players].map(([key, player]) => [player.id, player.score + (prepared.state.party.earned.get(key) ?? 0)]).sort();
  await first.stop();
  const second = await startServer(t);
  await second.api('/restore', room.host, prepared.copy, 201);
  const tv = await openLive(t, second, room.code, room.host);
  const bluffer = await openLive(t, second, room.code, liar);
  for (const state of [tv.lines[0], bluffer.lines[0]]) {
    assert.equal(state.party.stage, 'count');
    assert.equal(state.party.prompt, undefined);
    assert.equal(state.party.liarId, undefined);
    assert.ok(state.players.every(player => player.score === 0));
  }
  const revealed = await until(() => tv.lines.find(line => line.party?.stage === 'unmask'),
    'The restored Bluff unmask timer did not settle and publish on its own');
  assert.equal(revealed.party.liarId, liarId);
  assert.equal(revealed.party.prompt, prepared.state.party.prompt);
  assert.deepEqual(revealed.players.map(player => [player.id, player.score]).sort(), expectedScores);
  const duplicate = await second.api('/restore', room.host, prepared.copy, 200);
  assert.equal(duplicate.restored, false);
  await second.api(room.path + '/advance', room.host, {game:revealed.game, phase:revealed.phase, index:revealed.index});
  const next = await second.api(room.path, room.host);
  assert.equal(next.phase, 'party-write');
  assert.equal(next.index, revealed.index + 1);
  assert.deepEqual(next.players.map(player => [player.id, player.score]).sort(), expectedScores, 'Recovery and the next round do not award points twice');
});

for (const mode of ['soclose', 'wayoff']) test(`${mode}: restored reveal clocks publish the answer and scores in separate stages`, async t => {
  const first = await startServer(t);
  const room = await createGame(t, first, mode, 3, {count:5, format:'estimate'});
  const initial = await room.state();
  const raw = decode(await keep(first, room));
  const correct = raw.questions[raw.index].correct;
  for (const [index, key] of room.keys.entries()) {
    await first.api(room.path + '/answer', key, {game:initial.game, index:initial.index, option:correct + index});
  }
  await room.advance();
  const prepared = prepareCopy(await keep(first, room), (held, now) => {
    const plan = revealPlan(held.estimateReveal);
    held.estimateReveal.starts = now - (plan.duration - plan.actual) + 1000;
  });
  assert.equal(prepared.state.phase, 'reveal');
  const expectedScores = [...prepared.state.players.values()].map(player => [player.id, player.score]).sort();
  await first.stop();
  const second = await startServer(t);
  await second.api('/restore', room.host, prepared.copy, 201);
  const tv = await openLive(t, second, room.code, room.host);
  const phone = await openLive(t, second, room.code, room.keys[0]);
  for (const state of [tv.lines[0], phone.lines[0]]) {
    assert.equal(state.estimateReveal.stage, 'guesses');
    assert.equal(state.question.correct, undefined);
    assert.equal(state.earned, undefined);
    assert.ok(state.players.every(player => player.score === 0));
  }
  // Observe only streams: GET requests can expire ordinary game clocks, and
  // would hide a missing re-arm. Both automatic reveal publications must arrive.
  const answer = await until(() => tv.lines.find(line => line.estimateReveal?.stage === 'answer'), 'Restored answer stage was not published');
  assert.equal(answer.question.correct, correct);
  assert.ok(answer.players.every(player => player.score === 0));
  const results = await until(() => tv.lines.find(line => line.estimateReveal?.stage === 'results'), 'Restored result stage was not published');
  assert.deepEqual(results.players.map(player => [player.id, player.score]).sort(), expectedScores);
  await until(() => phone.lines.some(line => line.estimateReveal?.stage === 'results'), 'The phone did not receive the final stage');
  for (const state of phone.lines) {
    assert.equal(state.estimateGuesses, undefined, 'Other guesses are never sent to a phone');
    assert.equal(state.liveGuesses, undefined);
    if (state.estimateReveal.stage !== 'results') assert.equal(state.earned, undefined);
    if (state.estimateReveal.stage === 'guesses') assert.equal(state.question.correct, undefined);
  }
  const repeated = await second.api('/restore', room.host, prepared.copy, 200);
  assert.equal(repeated.restored, false);
  assert.deepEqual((await second.api(room.path, room.host)).players.map(player => [player.id, player.score]).sort(), expectedScores);
});

test('Floor Time preserves a paused second speech and resumes a partly completed private vote deadline', async t => {
  const first = await startServer(t);
  const speech = await createGame(t, first, 'debate', 4, {phaseTimers:{speech:15, vote:15}});
  await speech.advance();
  const speaking = await speech.state();
  assert.equal(speaking.phase, 'debate-second');
  const clockCommand = (state, paused) => ({game:state.game, phase:state.phase, index:state.index, clockVersion:state.clockVersion, paused});
  await first.api(speech.path + '/pause', speech.host, clockCommand(speaking, true));
  const pausedCopy = prepareCopy(await keep(first, speech), held => { held.ends = held.pausedAt + 1000; });

  const vote = await createGame(t, first, 'debate', 4, {phaseTimers:{speech:0, vote:15}});
  await vote.advance();
  await vote.advance();
  const voting = await vote.state();
  assert.equal(voting.phase, 'debate-vote');
  const jury = [];
  for (const key of vote.keys) if ((await vote.state(key)).party.mySide === -1) jury.push(key);
  assert.equal(jury.length, 2);
  await first.api(vote.path + '/party', jury[0], {game:voting.game, index:voting.index, action:'vote', option:0});
  const votedCopy = prepareCopy(await keep(first, vote), (held, now) => { held.opened = now - 14000; held.ends = now + 1000; });
  await first.stop();

  const second = await startServer(t);
  await second.api('/restore', speech.host, pausedCopy.copy, 201);
  const speechLive = await openLive(t, second, speech.code, speech.host);
  await second.api('/restore', vote.host, votedCopy.copy, 201);
  const voteLive = await openLive(t, second, vote.code, vote.host);
  const firstVote = voteLive.lines[0];
  assert.equal(firstVote.phase, 'debate-vote');
  assert.equal(firstVote.party.voted, 1);
  assert.equal(firstVote.party.counts, undefined, 'A partial ballot stays private');
  assert.equal(firstVote.party.votes, undefined);
  assert.equal((await second.api(vote.path, jury[0])).party.locked, true);
  assert.equal((await second.api(vote.path, jury[1])).party.locked, false);
  const verdict = await until(() => voteLive.lines.find(line => line.phase === 'debate-reveal'),
    'The restored vote deadline did not close without another ballot');
  assert.deepEqual(verdict.party.counts, [1, 0]);
  assert.equal(verdict.players.reduce((sum, player) => sum + player.score, 0), 1);

  const stillPaused = await second.api(speech.path, speech.host);
  assert.equal(stillPaused.phase, 'debate-second');
  assert.ok(stillPaused.pausedAt, 'The other clock expiring does not resume a paused speech');
  assert.equal(stillPaused.ends - stillPaused.pausedAt, 1000, 'Paused remaining time survives the restart');
  await second.api(speech.path + '/pause', speech.host, clockCommand(stillPaused, false));
  const ballot = await until(() => speechLive.lines.find(line => line.phase === 'debate-vote'),
    'The resumed second-speech deadline did not open the audience vote');
  assert.equal(ballot.ends - ballot.opened, 15000, 'The following optional vote gets its configured timer');
  assert.equal(ballot.pausedAt, undefined);
  assert.equal(ballot.party.voted, 0);
});

test('a content reset preserves the keep sequence so an old private copy cannot displace the cleaned lobby', async t => {
  const first = await startServer(t);
  const room = await nightGame(t, first);
  let held = await settledKeep(first, room);
  const night = await room.state();
  for (const key of room.keys) {
    await first.api(room.path + '/party', key, {game:night.game, night:night.party.night, action:'night-cipher', option:1});
    const next = await keep(first, room);
    assert.ok(next.revision > held.revision);
    held = next;
  }
  assert.ok(held.revision > (await room.state()).revision + 2, 'Private keeps have moved ahead of the public revision');
  const {reportId} = await first.api(room.path + '/content-report', room.keys[0], {game:night.game, target:'room', reason:'other'}, 201);
  await first.api(room.path + '/content-resolve', room.host, {game:night.game, reportId, action:'clear-game'});
  const cleaned = await keep(first, room);
  assert.ok(cleaned.revision > held.revision, 'Clearing a game must not rewind the TV keep sequence');
  const cleanRoom = decode(cleaned);
  assert.equal(cleanRoom.phase, 'lobby');
  assert.equal(cleanRoom.mode, 'classic');
  assert.equal(cleanRoom.game, night.game + 1);
  assert.equal(cleanRoom.afterDark, false);
  assert.equal(cleanRoom.party, undefined, 'Cleared private night data is absent from the new copy');
  await first.stop();

  // The actual browser keeper must accept the cleaned snapshot and refuse a
  // late response containing the superseded night, using numeric keep order.
  const session = {code:room.code, key:room.host, host:true};
  const keeper = createRoomKeeper(() => session);
  keeper.hold(room.code, held);
  keeper.hold(room.code, cleaned);
  keeper.hold(room.code, held);
  t.mock.method(globalThis, 'fetch', async (_url, request) => {
    assert.equal(JSON.parse(request.body).room, cleaned.room);
    return new Response(null, {status:201});
  });
  const restored = await new Promise(resolve => assert.equal(keeper.restore(session, resolve), true));
  assert.equal(restored, 'restored');
});
