import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { modes } from '../public/game-config.js';
import { launcherSteps } from '../public/home-launcher.js';
import { lobbyView } from '../public/game-views.js';

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const icons = name => `<span data-icon="${name}"></span>`;

test('all game modes have three original, readable player-lobby steps', () => {
  for (const [id, label] of modes) {
    const steps = launcherSteps(id);
    assert.equal(steps.length, 3, label + ' should have three useful tutorial steps');
    assert.ok(steps.every(text => text.length >= 22 && text.length <= 240), label + ' instructions must be concise');
    assert.equal(new Set(steps).size, steps.length, label + ' must not repeat a step');
  }
});

test('player lobby offers optional rules without hiding the Ready control', () => {
  const state = {
    code: '654321', game: 1, mode: 'samepage', total: 5,
    connected: 3, playerCount: 3, readyCount: 1, isCaptain: false,
    playStyle: 'individual', player: { name: 'Test Player', ready: false },
  };
  const html = lobbyView(state, { host: false, escape, icons, modeName: () => 'Same Page' });
  assert.match(html, /<details class="player-game-guide">/);
  assert.match(html, /How to play <strong>Same Page<\/strong>/);
  for (const step of launcherSteps('samepage')) assert.ok(html.includes(escape(step)));
  assert.match(html, /data-action="ready-toggle"/);
  assert.match(html, /1 of 3 ready/);
  // The phone lobby is kept simple: practice rounds are on the TV, not the phone.
  assert.doesNotMatch(html, /data-action="practice"/);
  assert.doesNotMatch(html, /<details class="player-game-guide" open/);
});

test('phone lobby keeps content dates in the optional guide and age/minimum notices in view', () => {
  const base = { code: '654321', game: 1, total: 5, connected: 1, playerCount: 1, readyCount: 0,
    isCaptain: true, playStyle: 'individual', player: { name: 'Maya', ready: false } };
  const draw = mode => lobbyView({ ...base, mode, afterDark: mode === 'cards' },
    { host: false, escape, icons, modeName: () => mode });
  const quiz = draw('classic');
  const guide = quiz.match(/<details class="player-game-guide">[\s\S]*?<\/details>/)?.[0];
  assert.match(guide, /class="phone-content-notes"/);
  assert.match(guide, /class="facts-checked"/);
  assert.doesNotMatch(quiz.replace(guide, ''), /class="facts-checked"/);
  const cards = draw('cards');
  const visible = cards.replace(/<details class="player-game-guide">[\s\S]*?<\/details>/, '');
  assert.match(visible, /After Hours · adults only \(18\+\)/);
  assert.match(visible, /Needs at least \d+ players/);
  assert.match(visible, /data-action="ready-toggle"/);
});

test('join screen collects only a room code and nickname as required fields', async () => {
  const app = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
  const section = app.split("} else if (mode === 'join') {")[1]?.split("} else {")[0];
  assert.ok(section, 'Join dialog should exist');
  assert.match(section, /id="join-form"/);
  assert.match(section, /id="join-room-code"/);
  assert.match(section, /pattern="\[0-9\]\{6\}"/);
  assert.match(section, /id="join-player-name"/);
  assert.match(section, /\$\{mascotPicker\(\)\}/, 'a mascot is picked on the same screen');
  assert.doesNotMatch(section, /type="file"|capture=/, 'no photo can be added');
  // The camera scanner is an extra way to fill in the code, never a requirement.
  assert.match(section, /data-action="scan-start"/);
  assert.match(section, /canScan\(\) && !roomCode \?/, 'the scan button only appears where a camera can be used and the room is not known yet');
  assert.match(app, /if \(!code\) \{ status\.textContent = 'That is not a Jambaloop room code/, 'anything that is not a room code is ignored');
  assert.match(section, /class="button primary join-room-submit" type="submit"/);
  assert.match(app, /document\.addEventListener\('paste', event =>/);
});

test('a player’s mascot follows them: the roster gives every view a face for a name or an id', async () => {
  const { face, setRoster } = await import('../public/player-face.js');
  setRoster([{ id: 'p1', name: 'Maya', avatar: '/mascots/fox.svg' }, { id: 'p2', name: 'Bo' }]);
  // Known by name only, by id only, or already carrying an avatar.
  assert.match(face('Maya'), /data-room-avatar="\/mascots\/fox\.svg"/);
  assert.match(face({ id: 'p1' }), /data-room-avatar=/);
  assert.match(face({ name: 'Zed', avatar: '/x' }), /data-room-avatar="\/x"/);
  // No mascot: the initial, never a broken image.
  assert.doesNotMatch(face('Bo'), /data-room-avatar/);
  assert.match(face('Bo'), />B<\/span>$/);
  assert.match(face('Stranger'), />S<\/span>$/);
  // Names are escaped.
  assert.doesNotMatch(face({ name: '<img src=x>' }), /<img/);
  const views = ['quiz-race-view', 'so-close-view', 'spotlight-view', 'sketch-view', 'fork-view', 'brain-ladder-view', 'rare-find-view', 'same-page-view', 'top-answers-view'];
  for (const view of views) assert.match(await readFile(new URL(`../public/${view}.js`, import.meta.url), 'utf8'), /face\(/, view + ' shows faces');
});
