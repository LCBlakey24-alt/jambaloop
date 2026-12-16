// The Night Broker through the real server: setup validation, a complete Quick game for three phones with every
// snapshot and the TV stream checked for leaks, a sealed handover in the middle of Ask the room, and clean logs.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {get} from 'node:http';
import {setTimeout as pause} from 'node:timers/promises';
import {test} from 'node:test';
import {openKept, sealingKey} from '../room-handover.js';

const secret = 'offer-http-handover-test-key-2026';
const sealKey = sealingKey(secret);
const setup = {mode:'offer', category:'mixed', format:'choice', count:1, seconds:0, playStyle:'individual'};

async function startServer(t) {
  const child = spawn(process.execPath, ['server.js'], {cwd:new URL('..', import.meta.url).pathname,
    env:{...process.env, PORT:'0', PUBLIC_URL:'', ROOM_SEAL_KEY:secret, ROOM_HANDOVER_URL:'', RENDER_EXTERNAL_URL:''},
    stdio:['ignore', 'pipe', 'pipe']});
  let output = '';
  child.stderr.on('data', chunk => { output += String(chunk); });
  const [line] = await Promise.race([once(child.stdout, 'data'),
    once(child, 'exit').then(([status]) => { throw new Error('The Night Broker test server exited ' + status + ': ' + output); })]);
  output += String(line);
  child.stdout.on('data', chunk => { output += String(chunk); });
  const origin = String(line).match(/http:\/\/localhost:\d+/)?.[0];
  assert.ok(origin, output);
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
  return {origin, api, stop, logs:() => output};
}

async function makeRoom(server, settings = {}, names = ['Alex', 'Sam', 'Jo']) {
  const {api} = server;
  const {code, host} = await api('', undefined, {...setup, ...settings}, 201);
  const path = '/' + code;
  const keys = [];
  for (const name of names) keys.push((await api(path + '/join', undefined, {name}, 201)).key);
  const state = (key = host) => api(path, key);
  const advance = (key, at, status = 204) => api(path + '/advance', key, {game:at.game, phase:at.phase, index:at.index}, status);
  return {code, path, host, keys, state, advance, api, server};
}

async function openLive(t, server, code, key) {
  const lines = [];
  const request = get(server.origin + '/api/rooms/' + code + '/live', {headers:{'x-game-key':key}});
  request.on('error', () => {});
  t.after(() => request.destroy());
  const [response] = await once(request, 'response');
  assert.equal(response.statusCode, 200);
  response.setEncoding('utf8');
  let buffer = '';
  response.on('data', chunk => {
    buffer += chunk;
    let newline;
    while ((newline = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line) lines.push(line);
    }
  });
  return {lines, close:() => request.destroy()};
}

let sequence = 0;
const command = (state, type, extra = {}) => ({game:state.game, gameId:state.offer.gameId, turnId:state.offer.turnId,
  revision:state.offer.revision, actionId:'http-' + (++sequence), type, ...extra});

/** The server's private room, read the way a restoring server would, to check snapshots against the truth. */
async function privateOffer(g) {
  const sealed = await g.api(g.path + '/keep', g.host);
  return openKept(sealKey, sealed.room, sealed.faces).room.offer;
}

/** Every viewer's snapshot: no unopened value before its reveal stage, no tip or lean but the viewer's own. */
async function assertPrivate(g, truth, keyById) {
  const snapshots = new Map([[g.host, await g.state(g.host)], ...await Promise.all(g.keys.map(async key => [key, await g.state(key)]))]);
  const turn = truth.turn;
  for (const [key, snapshot] of snapshots) {
    const viewer = key === g.host ? 'tv' : snapshot.player.id;
    const offer = snapshot.offer;
    const rest = JSON.stringify({...snapshot, offer:{...offer, mine:undefined}});
    const stage = !turn ? 3 : turn.stage === 'done' ? 3 : turn.stage === 'reveal' ? turn.reveal.stage : 0;
    for (const word of [g.host, ...g.keys, truth.seed, '"tips"', 'leanBag', 'receipts', 'wobble', ...(stage < 3 ? ['"leans"'] : [])]) assert.ok(!rest.includes(word), viewer + ' snapshot leaks ' + word.slice(0, 12));
    if (!turn) continue;
    if (stage < 3) assert.ok(!/helper|spoiler/.test(rest), viewer + ' sees a lean before the reveal');
    turn.lockers.forEach((value, index) => {
      const shown = offer.turn.lockers[index];
      const allowed = turn.opened.includes(index) || (stage >= 1 && index !== turn.own) || (stage >= 2 && index === turn.own);
      if (allowed) assert.equal(shown.value, value);
      else assert.equal('value' in shown, false, viewer + ' sees unopened locker ' + (index + 1));
    });
    if (viewer !== 'tv' && viewer in turn.leans) {
      assert.equal(offer.mine.lean, turn.leans[viewer]);
      if (Number.isInteger(turn.tips[viewer])) assert.equal(offer.mine.value, turn.lockers[turn.tips[viewer]]);
    } else assert.equal(offer.mine, undefined, viewer + ' has no secret card');
  }
  void keyById;
  return snapshots;
}

test('The Night Broker setup accepts its rules and refuses bad rules, teams play style, quizzes and After Hours', async t => {
  const server = await startServer(t);
  for (const invalid of [{offerRules:{size:'huge'}}, {offerRules:{teams:9}}, {offerRules:{extra:1}}, {offerRules:'full'},
    {playStyle:'teams'}, {format:'estimate'}, {privateQuestions:true}, {afterDark:true}]) {
    await server.api('', undefined, {...setup, ...invalid}, 400);
  }
  const g = await makeRoom(server, {offerRules:{size:'quick', ranking:'best', finalSwap:false}}, ['Alex']);
  const lobby = await g.state();
  assert.deepEqual(lobby.offerRules, {size:'quick', finalSwap:false, ranking:'best', spot:false, format:'auto', teams:3, draw:4});
  await g.advance(g.host, lobby, 409);
});

test('three phones play a complete Quick game over HTTP; no snapshot, stream line or log line leaks a secret', async t => {
  const server = await startServer(t);
  const g = await makeRoom(server, {offerRules:{size:'quick'}});
  const tv = await openLive(t, server, g.code, g.host);
  await g.advance(g.host, await g.state());
  let lobbyOver = await g.state();
  assert.equal(lobbyOver.phase, 'offer-turn');
  assert.equal(lobbyOver.question, undefined, 'no quiz content');
  const idByKey = new Map();
  for (const key of g.keys) idByKey.set(key, (await g.state(key)).player.id);
  const keyById = new Map([...idByKey].map(([key, id]) => [id, key]));
  for (let turnNumber = 1; turnNumber <= 3; turnNumber++) {
    let truth = await privateOffer(g);
    const contestant = keyById.get(truth.turn.contestant.slice(2));
    const others = g.keys.filter(key => key !== contestant);
    await assertPrivate(g, truth, keyById);
    // Someone else cannot pick for the contestant.
    await g.api(g.path + '/offer', others[0], command(await g.state(others[0]), 'pick', {locker:0}), 403);
    await g.api(g.path + '/offer', contestant, command(await g.state(contestant), 'pick', {locker:turnNumber}));
    truth = await privateOffer(g);
    await assertPrivate(g, truth, keyById);
    // Ask the room: both tipsters answer, so the claims appear together.
    await g.api(g.path + '/offer', contestant, command(await g.state(contestant), 'ask'));
    let asking = await g.state(others[0]);
    assert.equal(asking.offer.turn.stage, 'ask');
    assert.deepEqual(asking.offer.availableActions, ['claim']);
    await g.api(g.path + '/offer', others[0], command(asking, 'claim', {band:'high', round:asking.offer.turn.ask.round}));
    const midway = await g.state(g.host);
    assert.equal(midway.offer.turn.ask.answered, 1);
    assert.deepEqual(midway.offer.turn.claims, []);
    asking = await g.state(others[1]);
    await g.api(g.path + '/offer', others[1], command(asking, 'claim', {band:'none', round:asking.offer.turn.ask.round}));
    const claimed = await g.state(g.host);
    assert.equal(claimed.offer.turn.stage, 'open');
    assert.equal(claimed.offer.turn.claims.length, 2);
    // Open the round.
    for (;;) {
      const at = await g.state(contestant);
      if (at.offer.turn.stage !== 'open') break;
      const locker = at.offer.turn.lockers.find(entry => !entry.opened && !entry.own).number - 1;
      await g.api(g.path + '/offer', contestant, command(at, 'open', {locker}));
    }
    truth = await privateOffer(g);
    await assertPrivate(g, truth, keyById);
    const atOffer = await g.state(contestant);
    assert.equal(atOffer.offer.turn.stage, 'offer');
    assert.deepEqual(atOffer.offer.availableActions, ['decide']);
    await g.api(g.path + '/offer', contestant, command(atOffer, 'decide', {choice:'take'}));
    // A retry of an old request is refused as stale rather than applied twice.
    await g.api(g.path + '/offer', contestant, command(atOffer, 'decide', {choice:'play'}), 409);
    truth = await privateOffer(g);
    await assertPrivate(g, truth, keyById);
    const reveal = await g.state();
    assert.equal(reveal.offer.turn.stage, 'reveal');
    await g.advance(g.host, reveal);
    truth = await privateOffer(g);
    await assertPrivate(g, truth, keyById);
    const result = await g.state();
    assert.equal(result.phase, 'offer-result');
    assert.equal(result.offer.turn.leans.length, 2);
    // The captain (the first phone to join) can move on as well as the TV.
    await g.advance(turnNumber === 2 ? g.keys[0] : g.host, result);
  }
  const finished = await g.state();
  assert.equal(finished.phase, 'finished');
  assert.equal(finished.offer.standings.length, 3);
  const phone = await g.state(g.keys[1]);
  assert.equal(phone.offer.standings.length, 3);
  // The TV stream carried only neutral views.
  await pause(100);
  assert.ok(tv.lines.length > 5);
  for (const line of tv.lines) {
    const view = JSON.parse(line).offer;
    if (!view) continue;
    assert.equal(view.mine, undefined, 'the TV never has a secret card');
    assert.ok(!/"tips"|leanBag|wobble/.test(JSON.stringify(view)));
    if (view.turn && view.phase === 'turn') assert.ok(!/helper|spoiler/.test(JSON.stringify(view)), 'no lean on the TV before the result');
  }
  // Logs hold no secret.
  const logs = server.logs();
  assert.ok(!/helper|spoiler|lockers|"tips"/.test(logs), 'server logs must not describe the game');
});

test('a sealed handover in the middle of Ask the room restores every secret to its owner and the window carries on', async t => {
  const source = await startServer(t);
  const g = await makeRoom(source, {offerRules:{size:'quick'}});
  await g.advance(g.host, await g.state());
  const tv = await openLive(t, source, g.code, g.host);
  let truth = await privateOffer(g);
  const byId = new Map();
  for (const key of g.keys) byId.set((await g.state(key)).player.id, key);
  const contestant = byId.get(truth.turn.contestant.slice(2));
  const [one, two] = g.keys.filter(key => key !== contestant);
  await g.api(g.path + '/offer', contestant, command(await g.state(contestant), 'pick', {locker:0}));
  await g.api(g.path + '/offer', contestant, command(await g.state(contestant), 'ask'));
  const asking = await g.state(one);
  await g.api(g.path + '/offer', one, command(asking, 'claim', {band:'middle', round:asking.offer.turn.ask.round}));
  const before = new Map(await Promise.all([g.host, ...g.keys].map(async key => [key, (await g.state(key)).offer])));
  await source.stop();
  const deadline = Date.now() + 4000;
  while (!tv.lines.some(line => line.includes('"$keep"'))) {
    if (Date.now() > deadline) assert.fail('TV did not receive its sealed copy');
    await pause(20);
  }
  const final = JSON.parse(tv.lines.find(line => line.includes('"$keep"'))).$keep;
  const server = await startServer(t);
  await server.api('/restore', g.host, {room:final.room, faces:final.faces}, 201);
  const api = server.api;
  for (const [key, view] of before) {
    const after = (await api(g.path, key)).offer;
    // The claim window's clock moves on by the time the room was away; everything else is identical.
    assert.ok(after.turn.ask.endsAt >= view.turn.ask.endsAt);
    const steady = offer => ({...offer, awayIds:undefined, contestantAway:undefined, turn:{...offer.turn, ask:{...offer.turn.ask, endsAt:0}}});
    assert.deepEqual(steady(after), steady(view), 'the same private projection after the restore');
    if (key !== g.host && view.mine) assert.equal(after.mine.lean, view.mine.lean);
  }
  const second = await api(g.path, two);
  await api(g.path + '/offer', two, command(second, 'claim', {band:'low', round:second.offer.turn.ask.round}));
  const closed = await api(g.path, g.host);
  assert.equal(closed.offer.turn.stage, 'open');
  assert.equal(closed.offer.turn.claims.length, 2);
  truth = openKept(sealKey, (await api(g.path + '/keep', g.host)).room).room.offer;
  assert.equal(truth.turn.claims.find(claim => claim.band === 'middle').locker, truth.turn.tips[(await api(g.path, one)).player.id]);
});
