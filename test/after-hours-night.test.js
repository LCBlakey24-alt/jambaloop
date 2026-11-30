// After Hours for the night, from the game carousel (owner request, 28 November 2026): one switch before any
// game is picked. Games with grown-up prompts (afterHoursModes) then start in After Hours; quizzes, Bloodmoon
// and every other game are unchanged. A game's own setup form still decides when it sends a choice.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import { afterHoursModes, modes } from '../public/game-config.js';
import { partySettings, queuedSettings } from '../public/game-night.js';
import { nightNote } from '../public/lobby-picker.js';

async function withServer(run) {
  const child = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, PORT: '0', PUBLIC_URL: '', ROOMS_PER_MINUTE: '5000', MAX_ROOMS: '5000', JOINS_PER_ROOM_PER_MINUTE: '5000' }, stdio: ['ignore', 'pipe', 'inherit'] });
  try {
    const [line] = await once(child.stdout, 'data');
    const origin = String(line).match(/http:\/\/localhost:\d+/)[0];
    const call = async (path, key, data) => {
      const response = await fetch(origin + '/api/rooms' + path, { method: data === undefined ? 'GET' : 'POST',
        headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) }, ...(data === undefined ? {} : { body: JSON.stringify(data) }) });
      return { status: response.status, body: response.status === 204 ? null : await response.json() };
    };
    await run(call);
  } finally { child.kill(); }
}

// A party opened on the game carousel, with five players (the first is the captain).
async function party(call) {
  const made = (await call('', undefined, { mode: 'classic', category: 'mixed', count: 5, seconds: 20, format: 'choice' })).body;
  const path = '/' + made.code, host = made.host, keys = [];
  for (let i = 0; i < 5; i++) keys.push((await call(path + '/join', undefined, { name: 'P' + i })).body.key);
  const state = async (key = host) => (await call(path, key)).body;
  assert.equal((await call(path + '/browse', host, { open: true, skipIntro: true, game: (await state()).game })).status, 204);
  return { path, host, captain: keys[0], guest: keys[1], state };
}

test('only the TV host or captain flips the switch, and only between games', async () => {
  await withServer(async call => {
    const room = await party(call);
    const game = (await room.state()).game;
    assert.equal((await call(room.path + '/after-hours', room.guest, { on: true, adultConfirmed: true, game })).status, 403, 'another phone cannot');
    assert.equal((await call(room.path + '/after-hours', room.captain, { on: 'yes', game })).status, 400);
    assert.equal((await call(room.path + '/after-hours', room.captain, { on: true, adultConfirmed: true, game: game + 1 })).status, 409, 'a stale tap is refused');
    assert.equal((await room.state()).afterHoursNight, undefined, 'off unless someone switches it on');
    assert.equal((await call(room.path + '/after-hours', room.captain, { on: true, adultConfirmed: true, game })).status, 204);
    assert.equal((await room.state(room.guest)).afterHoursNight, true, 'every phone can see it is on');
    assert.equal((await call(room.path + '/after-hours', room.host, { on: false, game })).status, 204);
    assert.equal((await room.state()).afterHoursNight, undefined);
  });
});

test('with it on, every game with grown-up prompts starts in After Hours and nothing else changes', async () => {
  await withServer(async call => {
    const checked = new Set();
    for (const [mode] of modes) {
      const room = await party(call);
      let now = await room.state();
      await call(room.path + '/after-hours', room.captain, { on: true, adultConfirmed: true, game: now.game });
      now = await room.state();
      // The carousel's "Choose this game" sends the game's quick settings, with no After Hours choice of its own.
      const picked = await call(room.path + '/configure', room.captain, { ...queuedSettings(mode), game: now.game, lobbyVersion: now.lobbyVersion });
      if (picked.status !== 204) continue; // a game this group cannot play is covered elsewhere
      assert.equal(Boolean((await room.state()).afterDark), afterHoursModes.includes(mode), mode);
      checked.add(mode);
    }
    for (const mode of [...afterHoursModes, 'classic', 'bloodmoon', 'quizrace']) assert.ok(checked.has(mode), mode + ' was checked');
    assert.ok(!afterHoursModes.includes('bloodmoon') && !afterHoursModes.includes('classic'), 'Bloodmoon and quizzes have no After Hours version');
  });
});

test('a game’s own setting wins, and a chosen lobby and the playlist’s next game follow the switch', async () => {
  await withServer(async call => {
    const room = await party(call);
    let now = await room.state();
    await call(room.path + '/after-hours', room.captain, { on: true, adultConfirmed: true, game: now.game });
    now = await room.state();
    // The setup form turned it off for this one game.
    assert.equal((await call(room.path + '/configure', room.host, { ...partySettings('samepage'), afterDark: false, game: now.game, lobbyVersion: now.lobbyVersion })).status, 204);
    assert.equal((await room.state()).afterDark, undefined, 'an explicit Off is respected');
    // Switching the night off and on again updates the game waiting in the lobby, and bumps its version.
    now = await room.state();
    await call(room.path + '/after-hours', room.captain, { on: true, adultConfirmed: true, game: now.game });
    const followed = await room.state();
    assert.equal(followed.afterDark, true, 'the chosen game follows the switch');
    assert.ok(followed.lobbyVersion > now.lobbyVersion, 'an open setup form sees the change');
    // Queue Punchline Party next, finish this game, and load it from the playlist.
    await call(room.path + '/playlist', room.host, { game: followed.game, version: followed.night.version, queue: ['punchline'] });
    await call(room.path + '/advance', room.host, { game: followed.game, phase: followed.phase, index: followed.index, lobbyVersion: followed.lobbyVersion });
    for (let i = 0; i < 40; i++) {
      const s = await room.state();
      if (s.phase === 'finished') break;
      for (const key of [room.captain, room.guest]) await call(room.path + '/party', key, { game: s.game, index: s.index, action: 'answer', reply: 'pub' });
      await call(room.path + '/advance', room.host, { game: s.game, phase: s.phase, index: s.index });
    }
    let done = await room.state();
    assert.equal(done.phase, 'finished');
    await call(room.path + '/after-hours', room.captain, { on: false, game: done.game });
    await call(room.path + '/after-hours', room.captain, { on: true, adultConfirmed: true, game: done.game });
    assert.equal((await call(room.path + '/playlist/next', room.host, { game: done.game, version: (await room.state()).night.version })).status, 204);
    const next = await room.state();
    assert.equal(next.mode, 'punchline');
    assert.equal(next.afterDark, true, 'the playlist’s next game follows the night');
    // Play again with the same settings, after switching the night off between games.
    await call(room.path + '/after-hours', room.captain, { on: false, game: next.game });
    assert.equal((await room.state()).afterDark, undefined, 'the lobby game follows it off too');
  });
});

test('the carousel says what the centred game will do with After Hours on', () => {
  assert.equal(nightNote('punchline', false), '');
  assert.match(nightNote('punchline', true), /Plays with After Hours 18\+ prompts/);
  for (const mode of ['classic', 'bloodmoon', 'quizrace', 'soclose']) assert.match(nightNote(mode, true), /No After Hours version · plays as normal/, mode);
});
