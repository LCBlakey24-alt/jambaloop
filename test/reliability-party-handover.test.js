// Connection reliability sweep for the party and social games, 1 December 2026: the sealed room copy the TV
// holds, taken in the middle of a phase and given back to a new server after the old one has died. Every
// phase with a clock must run it on by itself afterwards (resumeTimers in server.js), every phone must have
// exactly what it had, and nothing may be scored twice. See docs/CONNECTION_RELIABILITY_2026-12-01_PARTY.md.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { get } from 'node:http';
import { setTimeout as pause } from 'node:timers/promises';
import { test } from 'node:test';
import { partySettings } from '../public/game-night.js';

const base = mode => ({ ...partySettings(mode), seconds: 0 });
const env = { ROOM_SEAL_KEY: 'a-long-test-secret-for-party-room-keeps', BLUFF_UNMASK_MS: '8000', DONT_LOOK_SECONDS: '12' };

async function startServer() {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, PORT: '0', PUBLIC_URL: '', ROOMS_PER_MINUTE: '5000', MAX_ROOMS: '5000', JOINS_PER_ROOM_PER_MINUTE: '5000', ...env },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const [output] = await Promise.race([once(child.stdout, 'data'), once(child, 'exit').then(([code]) => assert.fail('server exited before listening: ' + code))]);
  child.stdout.resume();
  const origin = String(output).match(/http:\/\/localhost:\d+/)[0];
  const call = async (path, key, data) => {
    const response = await fetch(origin + '/api/rooms' + path, { method: data === undefined ? 'GET' : 'POST',
      headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) },
      ...(data === undefined ? {} : { body: JSON.stringify(data) }), signal: AbortSignal.timeout(10000) });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
  // The TV's live stream: every state the server sends without being asked.
  const watch = (path, key) => {
    const lines = [];
    let buffer = '';
    const request = get(origin + '/api/rooms' + path + '/live', { headers: { 'x-game-key': key } });
    request.on('error', () => {});
    request.on('response', response => {
      response.setEncoding('utf8');
      response.on('error', () => {});
      response.on('data', chunk => {
        buffer += chunk;
        let newline;
        while ((newline = buffer.indexOf('\n')) !== -1) {
          const text = buffer.slice(0, newline).trim();
          buffer = buffer.slice(newline + 1);
          if (text) lines.push(JSON.parse(text));
        }
      });
    });
    return { lines, last: () => lines.at(-1), close: () => request.destroy() };
  };
  return { child, call, watch };
}

async function game(server, settings, players) {
  const { call } = server;
  const made = await call('', undefined, settings);
  assert.equal(made.status, 201, JSON.stringify(made.body));
  const path = '/' + made.body.code, host = made.body.host, keys = [];
  for (let i = 0; i < players; i++) {
    const joined = await call(path + '/join', undefined, { name: 'Player ' + (i + 1), ...(settings.afterDark ? { adultConfirmed: true } : {}) });
    assert.equal(joined.status, 201, JSON.stringify(joined.body));
    keys.push(joined.body.key);
  }
  const state = async (key = host) => (await call(path, key)).body;
  const press = async () => { const at = await state(); return call(path + '/advance', host, { game: at.game, phase: at.phase, index: at.index }); };
  const party = async (key, data) => { const at = await state(key); return call(path + '/party', key, { game: at.game, index: at.index, ...data }); };
  const ok = async (key, data) => { const sent = await party(key, data); assert.equal(sent.status, 204, `${settings.mode} ${data.action}: ${sent.status} ${sent.body?.error}`); };
  const who = async wanted => { for (const key of keys) if (wanted(await state(key))) return key; assert.fail(settings.mode + ': nobody has that role'); };
  const lobby = await state();
  assert.equal((await call(path + '/advance', host, { game: lobby.game, phase: lobby.phase, index: lobby.index, lobbyVersion: lobby.lobbyVersion })).status, 204, settings.mode + ' starts');
  return { path, host, keys, state, press, party, ok, who };
}

// Each moment: the settings, how to reach it, the step the room must reach BY ITSELF after the restore, and
// what must be true then. `clock` is false where the step has a beat of its own instead of a countdown.
const moments = {
  'Punchline Party, writing': { settings: { ...base('punchline'), count: 3, phaseTimers: { write: 15, vote: 0 } }, players: 3,
    reach: g => g.ok(g.keys[0], { action: 'write', text: 'kept entry' }), then: 'party-vote',
    check: tv => assert.deepEqual(tv.party.ballot.map(entry => entry.text), ['kept entry'], 'the entry sent before the restart is on the ballot') },
  'Punchline Party, After Hours': { settings: { ...base('punchline'), count: 3, afterDark: true, adultConfirmed: true, phaseTimers: { write: 15 } }, players: 3,
    reach: () => {}, then: 'party-reveal', check: (tv, before) => assert.deepEqual([tv.afterDark, tv.party.prompt], [true, before.party.prompt], 'still After Hours, same prompt, no second declaration') },
  'Fill the Blank, writing after a redraw': { settings: { ...base('cards'), count: 3, phaseTimers: { write: 15 } }, players: 3,
    reach: async g => { await g.ok(g.keys[0], { action: 'redraw' }); await g.ok(g.keys[1], { action: 'card', option: 2, handVersion: 0 }); }, then: 'party-vote', check: tv => assert.equal(tv.party.ballot.length, 1) },
  'Same Page, writing': { settings: { ...base('samepage'), count: 3, phaseTimers: { write: 15 } }, players: 3,
    reach: g => g.ok(g.keys[0], { action: 'write', text: 'daffodil' }), then: 'party-reveal',
    check: tv => assert.deepEqual(tv.party.groups.map(group => group.answer), ['daffodil']) },
  'Spot the Bluff, writing': { settings: { ...base('bluff'), count: 3, phaseTimers: { write: 15 } }, players: 3,
    reach: async g => { await g.ok(g.keys[0], { action: 'write', text: 'first reply' }); await g.ok(g.keys[1], { action: 'write', text: 'second reply' }); }, then: 'party-vote',
    check: tv => assert.deepEqual([tv.party.replies.length, tv.party.liarId, tv.party.prompt], [2, undefined, undefined]) },
  'Spot the Bluff, the count before the unmasking': { settings: { ...base('bluff'), count: 3 }, players: 3, clock: false,
    reach: async g => {
      for (const key of g.keys) await g.ok(key, { action: 'write', text: 'reply ' + g.keys.indexOf(key) });
      const ids = await Promise.all(g.keys.map(async key => (await g.state(key)).player.id));
      for (const [i, key] of g.keys.entries()) await g.ok(key, { action: 'vote', id: ids[(i + 1) % 3] });
      const tv = await g.state();
      assert.deepEqual([tv.phase, tv.party.stage, tv.party.liarId], ['party-reveal', 'count', undefined], 'sealed during the count, with the bluffer still hidden');
      assert.ok(tv.players.every(player => player.score === 0), 'and no points added yet');
    },
    then: tv => tv.party.stage === 'unmask',
    // One vote each: the bluffer escapes a tie (100) having fooled one player (50); one player spotted them (100).
    check: tv => { assert.ok(tv.party.liarId); assert.deepEqual(tv.players.map(player => player.score).sort((a, b) => a - b), [0, 100, 150], 'the points land once, at the unmasking'); } },
  'Fork in the Tracks, finding the teams': { settings: { ...base('tracks'), phaseTimers: { teams: 15 } }, players: 3,
    reach: async g => { const tv = await g.state(); assert.equal(tv.phase, 'party-teams'); assert.equal(tv.party.sides.flat().length, 2); }, then: 'party-build',
    check: tv => assert.equal(tv.party.step, 0, 'the first cards open when the time to move seats is up') },
  'Fork in the Tracks, the card vote': { settings: { ...base('tracks'), phaseTimers: { choose: 15 } }, players: 3,
    reach: async g => { await g.press(); const member = await g.who(view => view.party.team === 0); await g.ok(member, { action: 'card', step: 0, option: 2 }); }, then: 'party-placed',
    check: (tv, before, g, views) => assert.equal(tv.party.placements[0][0], views.find(view => view.party.team === 0).party.hand[2], 'the vote cast before the restart chose the card') },
  'Fork in the Tracks, the reveal beat': { settings: base('tracks'), players: 3, clock: false,
    reach: async g => { for (let i = 0; i < 3; i++) assert.equal((await g.press()).status, 204); const tv = await g.state(); assert.deepEqual([tv.phase, tv.party.showing], ['party-placed', 1]); }, then: 'party-build',
    check: tv => assert.equal(tv.party.step, 1, 'the next placement opens by itself') },
  'Bloodmoon, reading roles': { settings: { ...base('bloodmoon'), phaseTimers: { roles: 15 } }, players: 5,
    reach: g => g.ok(g.keys[0], { action: 'ready' }), then: 'blood-night', check: tv => assert.equal(tv.party.night, 1) },
  'Bloodmoon, the night': { settings: { ...base('bloodmoon'), phaseTimers: { night: 15 } }, players: 5,
    reach: async g => {
      for (const key of g.keys) await g.ok(key, { action: 'ready' });
      const vampire = await g.who(view => view.party.you.role === 'vampire');
      const view = await g.state(vampire);
      await g.ok(vampire, { action: 'night', night: 1, id: view.party.seats.find(seat => seat.id !== view.player.id).id });
      assert.ok((await g.state(vampire)).party.you.pick, 'the bite is chosen and private');
    },
    then: 'blood-dawn',
    check: tv => { assert.ok(tv.party.dawn.victim, 'the bite chosen before the restart lands'); assert.equal(tv.party.aliveCount, 4); } },
  'Hot Potato, mid-potato': { settings: { ...base('potato'), potatoRounds: 3, potatoSeconds: 60 }, players: 3, clock: 'long', reach: () => {} },
  'Hot Potato, finding a symbol': { settings: { ...base('potato'), potatoStyle: 'symbols', potatoRounds: 3, potatoSeconds: 60 }, players: 3, clock: 'long', reach: () => {} },
  'Shade, the first clue': { settings: { ...base('shade'), phaseTimers: { clue: 15 } }, players: 3,
    reach: async g => { const guesser = await g.who(view => !view.party.giving); await g.ok(guesser, { action: 'guess', step: 1, square: [4, 4] }); }, then: 'shade-clue2',
    check: tv => assert.deepEqual(tv.party.guesses.map(row => row.squares), [[[4, 4]]], 'the guess placed before the restart is still on the board') },
  'Don\'t Look!, a turn': { settings: base('dontlook'), players: 4,
    reach: async g => {
      assert.equal((await g.press()).status, 204);
      const mate = await g.who(view => view.party.canMark);
      await g.ok(mate, { action: 'mark', step: (await g.state(mate)).party.step, result: 'correct' });
    },
    then: 'look-result', check: tv => assert.equal(tv.party.result.correct, 1, 'the word marked before the restart counts once') },
  'Sketch Sprint, drawing': { settings: { ...base('sketch'), count: 3, phaseTimers: { draw: 15 } }, players: 3,
    reach: async g => {
      const artist = await g.who(view => view.party.drawing);
      await g.ok(artist, { action: 'stroke', colour: '#17223d', weight: 4, points: [[1, 1], [50, 50]] });
      const guesser = g.keys.find(key => key !== artist);
      await g.ok(guesser, { action: 'guess', text: (await g.state(artist)).party.prompt });
    },
    then: 'sketch-reveal',
    check: tv => { assert.equal(tv.party.strokes.length, 1); assert.deepEqual(tv.players.map(player => player.score).sort((a, b) => a - b), [0, 50, 150], 'the guess and the artist\'s share are each scored once'); } },
  'Floor Time, the first speech': { settings: { ...base('debate'), phaseTimers: { speech: 15, vote: 0 } }, players: 4, reach: () => {}, then: 'debate-second', check: () => {} },
  'Floor Time, the vote': { settings: { ...base('debate'), phaseTimers: { speech: 0, vote: 15 } }, players: 4,
    reach: async g => { await g.press(); await g.press(); const voter = await g.who(view => view.party.mySide < 0); await g.ok(voter, { action: 'vote', option: 1 }); },
    then: 'debate-reveal', check: tv => assert.deepEqual(tv.party.counts, [0, 1], 'the ballot cast before the restart is counted once') },
};

// A view with the fields that move with the wall clock or with who is connected taken out.
const steady = view => JSON.stringify(view.party, (name, value) => ['unmaskIn', 'connected', 'holderConnected', 'driverConnected', 'canRescue', 'canJudge'].includes(name) ? undefined : value);

test('every party game comes back mid-phase from the TV\'s copy after a crash, with its clock running and nothing scored twice', { timeout: 120_000 }, async t => {
  const first = await startServer();
  t.after(() => first.child.kill('SIGKILL'));
  const rooms = [];
  // The moments with the shortest clocks are set up last, so they are sealed with time to spare on a busy machine.
  const short = name => /Don't Look|reveal beat|unmasking/.test(name);
  for (const [name, moment] of Object.entries(moments).sort(([a], [b]) => short(a) - short(b))) {
    const g = await game(first, moment.settings, moment.players);
    await moment.reach(g);
    rooms.push({ name, moment, g });
  }
  // The TV's copy, as it asks for it every few seconds, and what every screen held at that moment.
  for (const room of rooms) {
    const { g } = room;
    room.views = await Promise.all(g.keys.map(key => g.state(key)));
    room.before = await g.state();
    const copy = await first.call(g.path + '/keep', g.host);
    assert.equal(copy.status, 200, room.name);
    assert.ok(!copy.body.room.includes('kept entry') && !copy.body.room.includes('vampire'), 'the copy is sealed');
    room.copy = copy.body;
    room.left = room.before.ends ? room.before.ends - room.before.now : 0;
    if (room.moment.clock === undefined) assert.ok(room.left > 2000, room.name + ': sealed with time still on its clock');
  }
  // The server dies without warning. The TV gives its copy to the new one.
  first.child.kill('SIGKILL');
  await once(first.child, 'exit');
  await pause(1500);
  const second = await startServer();
  t.after(() => second.child.kill('SIGKILL'));
  for (const room of rooms) {
    const { g } = room;
    assert.equal((await second.call(g.path, g.keys[0])).status, 503, room.name + ': a phone is told to wait, not that the room has gone');
    const restored = await second.call('/restore', g.host, room.copy);
    assert.equal(restored.status, 201, room.name + ': ' + JSON.stringify(restored.body));
    room.tv = second.watch(g.path, g.host);
    t.after(room.tv.close);
    const state = async (key = g.host) => (await second.call(g.path, key)).body;
    const tv = await state();
    assert.deepEqual([tv.phase, tv.index, tv.game, tv.total], [room.before.phase, room.before.index, room.before.game, room.before.total], room.name + ': the same step');
    assert.ok(tv.revision > room.before.revision, room.name + ': screens accept the restored room');
    const left = tv.ends ? tv.ends - tv.now : 0;
    assert.ok(left <= room.left + 250 && left >= room.left - 1500, `${room.name}: the clock did not run while the room was away (${room.left} then ${left})`);
    assert.equal(steady(tv), steady(room.before), room.name + ': the TV shows what it showed');
    const views = await Promise.all(g.keys.map(key => state(key)));
    assert.deepEqual(views.map(steady), room.views.map(steady), room.name + ': every phone has its own role, hand, draft submission and ballot back, and nothing more');
    assert.deepEqual(views.map(view => view.player.score), room.views.map(view => view.player.score));
  }
  // From here nobody asks the server anything: only the TVs listen. Each step must move on by its own clock.
  const failures = [];
  await Promise.all(rooms.filter(room => room.moment.then).map(async room => {
    const arrived = line => typeof room.moment.then === 'function' ? room.moment.then(line) : line.phase === room.moment.then;
    const end = Date.now() + room.left + 6000 + (room.moment.clock === false ? 10_000 : 0);
    while (Date.now() < end && !(room.tv.last() && arrived(room.tv.last()))) await pause(100);
    const tv = room.tv.last();
    try {
      assert.ok(tv && arrived(tv), `still at ${tv?.phase}; the clock was not running after the restore`);
      room.moment.check(tv, room.before, room.g, room.views);
    } catch (error) { failures.push(room.name + ': ' + error.message); }
  }));
  assert.deepEqual(failures, []);
  // Settled scores stay as they are (no timer fires a second time), and Hot Potato is still on its long clock.
  await pause(1200);
  for (const room of rooms) {
    const tv = (await second.call(room.g.path, room.g.host)).body;
    if (room.moment.clock === 'long') {
      assert.deepEqual([tv.phase, tv.party.step, tv.party.holder.id], ['party-potato', room.before.party.step, room.before.party.holder.id], 'Hot Potato: same holder and question');
      const holder = (await Promise.all(room.g.keys.map(async key => (await second.call(room.g.path, key)).body))).find(view => view.party.holding);
      const held = room.views.find(view => view.party.holding).party;
      assert.ok(held.question ?? held.symbols);
      assert.deepEqual([holder.party.question?.prompt, holder.party.symbols], [held.question?.prompt, held.symbols], 'and the same grid when finding symbols');
      assert.ok(tv.ends > tv.now, 'Hot Potato: the potato is still live');
    } else assert.deepEqual(tv.players.map(player => player.score), room.tv.last().players.map(player => player.score), room.name + ': scores are final');
  }
});
