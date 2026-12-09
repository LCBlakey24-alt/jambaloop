// Someone who joins part-way through waits for the next lobby. Found on 9 December 2026:
//  - joining while the results were on the TV, their phone still said "The current game is underway";
//  - joining during a Quiz Race, their phone threw on every update: the race track was mounted from the race view's
//    code, which a waiting phone never fetches (lazy game views), so nothing after that point of the draw ran;
//  - on a laptop the finale's "Game night standings" label wrapped to three lines and ran over the panel's edge.
// scripts/finale-shell-browser.mjs checks the real screens; this covers the server's field and pins the rest.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';

let server;
let origin;
before(async () => {
  server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: '0', PUBLIC_URL: '' }, stdio: ['ignore', 'pipe', 'inherit'] });
  const [output] = await once(server.stdout, 'data');
  origin = String(output).match(/http:\/\/localhost:\d+/)[0];
});
after(() => { server?.kill(); });

async function request(path, key, body, status = 200) {
  const response = await fetch(origin + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { ...(key && { 'x-game-key': key }), 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const data = response.status === 204 ? undefined : await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
}

test('a late joiner is told when the game they are waiting on has finished', async () => {
  const room = await request('', undefined, { mode: 'classic', category: 'mixed', count: 5, seconds: 0 }, 201);
  const path = '/' + room.code;
  for (const name of ['Ada', 'Bo']) await request(path + '/join', undefined, { name }, 201);
  const state = (key = room.host) => request(path, key);
  const advance = async () => { const s = await state(); await request(path + '/advance', room.host, { game: s.game, index: s.index, phase: s.phase, lobbyVersion: s.lobbyVersion }, 204); };
  await advance();
  const during = await request(path + '/join', undefined, { name: 'Mid-game' }, 201);
  const midGame = await state(during.key);
  assert.equal(midGame.phase, 'waiting');
  assert.equal(midGame.waitingAtResults, undefined, 'the game is still being played');
  for (let i = 0; i < 40 && (await state()).phase !== 'finished'; i++) await advance();
  assert.equal((await state()).phase, 'finished');
  assert.equal((await state(during.key)).waitingAtResults, true, 'the same phone, once the results are up');
  const late = await request(path + '/join', undefined, { name: 'After the end' }, 201);
  const waiting = await state(late.key);
  assert.equal(waiting.phase, 'waiting');
  assert.equal(waiting.waitingAtResults, true);
  // Nothing else about the finished game reaches them.
  assert.equal(waiting.review, undefined);
  assert.equal(waiting.awards, undefined);
  assert.deepEqual(waiting.players, [], 'no scores');
  // The players and the TV are not told they are waiting.
  assert.equal((await state()).waitingAtResults, undefined);
});

const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

test('the waiting phone says the game has finished, not that it is underway', () => {
  const panel = app.slice(app.indexOf('class="game-panel waiting-panel"'), app.indexOf('class="game-panel waiting-panel"') + 700);
  assert.match(panel, /s\.waitingAtResults \? '[^']*finished[^']*' : 'The current game is underway\.'/);
  assert.match(panel, /you’ll join the next lobby automatically/);
});

test('a waiting phone does not mount the race track, whose code it never fetched', () => {
  // viewModeFor is undefined in the lobby and while waiting: only then is the race view's module missing.
  assert.match(app, /const viewModeFor = s => \['lobby', 'waiting'\]\.includes\(s\.phase\) \? undefined : s\.mode;/);
  assert.match(app, /const racing = s\.mode === 'quizrace' && s\.race && s\.phase !== 'waiting';/);
  assert.match(app, /if \(racing\) \{\n\s*raceTrackView\?\.dispose\(\);\n\s*const svgTrack=mountQuizRaceTrack\(app\);/);
  assert.equal(app.includes("if(s.mode==='quizrace' && s.race){"), false, 'the unguarded mount is gone');
});

test('the finale’s Game Night standings label stays on one line', () => {
  const css = readFileSync(new URL('../public/host-viewport.css', import.meta.url), 'utf8');
  const rule = css.match(/\.night-panel \.night-standings > div \.eyebrow \{([^}]*)\}/)?.[1] ?? '';
  assert.match(rule, /white-space: nowrap;/);
  assert.equal(/max-width: 7em/.test(rule), false, 'seven ems broke the label into three lines');
});

test('the browser check runs in CI', () => {
  const workflow = readFileSync(new URL('../.github/workflows/launcher-browser.yml', import.meta.url), 'utf8');
  assert.match(workflow, /suites: [^\n]*\bfinale-shell\b/);
  assert.match(workflow, /- 'scripts\/finale-shell-browser\.mjs'/);
});
