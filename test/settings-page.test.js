// The settings page before every game (22 December 2026): what the shared rules decide. How the page looks and works
// on a phone, a TV and with a remote is checked in scripts/settings-page-browser.mjs.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { buttonsFit, choiceParts } from '../public/settings-page.js';
import { pageClosedNote, settingsSnapshot, settingUpLine } from '../public/lobby-picker.js';
import { lobbyView, settingsLine } from '../public/game-views.js';
import { modes, partyModes } from '../public/game-config.js';
import { partySettings, queuedSettings } from '../public/game-night.js';
import { updatePlayControls } from '../public/play-controls-form.js';

let server;
let origin;
before(async () => {
  server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: '0', PUBLIC_URL: '' }, stdio: ['ignore', 'pipe', 'inherit'] });
  const [output] = await once(server.stdout, 'data');
  origin = String(output).match(/http:\/\/localhost:\d+/)[0];
});
after(() => server?.kill());

const call = async (path, key, body) => {
  const response = await fetch(origin + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { ...(key && { 'x-game-key': key }), 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: response.status, data: response.status === 204 ? undefined : await response.json() };
};

test('up to six choices are buttons, and so are a few more very short ones; a long list stays a list', () => {
  assert.ok(buttonsFit(['Mixed · levels 1–6', 'Easy · levels 1–2', 'Medium · levels 3–4', 'Hard · levels 5–6']));
  assert.ok(buttonsFit(['12', '18', '24', '36', '48', '60', '72', '96', '120']));
  assert.ok(buttonsFit(['2 teams', '3 teams', '4 teams', '5 teams', '6 teams', '7 teams', '8 teams']));
  assert.equal(buttonsFit(Array.from({ length: 11 }, (_, index) => String(index))), false);
  assert.equal(buttonsFit(['Mixed Bag', 'Film & TV', 'Music', 'Sport', 'History', 'Geography', 'Science & Nature']), false);
  assert.equal(buttonsFit([]), false);
});

test('a choice is a big word with its detail under it', () => {
  assert.deepEqual(choiceParts('Easy · objects and places'), ['Easy', 'objects and places']);
  assert.deepEqual(choiceParts('Classic: first to 30'), ['Classic', 'first to 30']);
  assert.deepEqual(choiceParts('45 seconds'), ['45 seconds', '']);
});

test('other screens say who is choosing; the one choosing does not', () => {
  const captain = { settingUp: { by: 'captain', mode: 'potato' }, captainName: 'Alex' };
  assert.equal(settingUpLine(captain, 'tv'), 'Alex is choosing the settings');
  assert.equal(settingUpLine(captain, undefined), 'Alex is choosing the settings');
  assert.equal(settingUpLine(captain, 'captain'), '');
  const tv = { settingUp: { by: 'tv', mode: 'potato' }, captainName: 'Alex' };
  assert.equal(settingUpLine(tv, 'captain'), 'The settings are being chosen on the TV');
  assert.equal(settingUpLine(tv, 'tv'), '');
  assert.equal(settingUpLine({}, 'tv'), '');
});

test('an open page closes, with a reason, when it can no longer be used; people joining do not close it', () => {
  const room = { phase: 'lobby', game: 1, mode: 'classic', category: 'mixed', total: 10, seconds: 30, isCaptain: true, captainName: 'Alex', playerCount: 2, lobbyVersion: 4 };
  const page = { snapshot: settingsSnapshot(room) };
  assert.equal(pageClosedNote(page, room, { host: false }), '');
  assert.equal(pageClosedNote(page, { ...room, playerCount: 3, lobbyVersion: 5 }, { host: false }), '');
  assert.equal(pageClosedNote(page, { ...room, isCaptain: false, captainName: 'Sam' }, { host: false }),
    'Sam is the captain now, so your settings page has closed. Nothing was changed.');
  assert.equal(pageClosedNote(page, { ...room, isCaptain: false, captainName: 'Sam' }, { host: true }), '', 'the TV may still choose');
  assert.match(pageClosedNote(page, { ...room, total: 5 }, { host: false }), /changed on another screen/);
  assert.match(pageClosedNote(page, { ...room, mode: 'wheel' }, { host: true }), /changed by the captain/);
  assert.match(pageClosedNote(page, { ...room, phase: 'question' }, { host: true }), /game has started/);
});

test('the lobby shows one line of settings and Change settings, for the captain and the TV', () => {
  const base = { mode: 'classic', category: 'mixed', isCaptain: true, players: [], playerCount: 2, connected: 2, code: '123456', game: 1, joinUrl: 'https://example.test/?join=123456', teamPreview: [],
    player: { name: 'Ada', ready: false }, scoring: { base: 500 }, total: 5, seconds: 60, questionDifficulty: 'hard', playStyle: 'teams', teamCount: 4, phoneView: 'answers' };
  assert.equal(settingsLine(base), 'Mixed Bag · Hard · 5 questions · 60s each · 4 teams');
  assert.equal(settingsLine({ ...base, seconds: 0, questionDifficulty: 'mixed', playStyle: 'individual' }), 'Mixed Bag · 5 questions · No timer');
  const helpers = { host: false, escape: String, icons: () => '', modeName: id => modes.find(([key]) => key === id)?.[1] ?? id };
  for (const host of [false, true]) {
    const view = lobbyView(base, { ...helpers, host });
    assert.equal(view.match(/class="lobby-settings-line"/g)?.length, 1);
    assert.match(view, /class="button outline change-settings" data-action="configure"[^>]*>[^<]*Change settings/);
    assert.match(view, /data-setting-up role="status" hidden/);
  }
  const guest = lobbyView({ ...base, isCaptain: false }, helpers);
  assert.doesNotMatch(guest, /data-action="configure"/);
  assert.match(lobbyView({ ...base, isCaptain: false, captainName: 'Alex', settingUp: { by: 'captain', mode: 'classic' } }, helpers), /Alex is choosing the settings/);
  // Every game can say its settings in one line, with nothing missing from it.
  for (const [mode] of modes) {
    const settings = partyModes.includes(mode) ? partySettings(mode) : queuedSettings(mode, 'club');
    // (The server fills in the race's own choices.)
    const line = settingsLine({ ...base, raceLength: 'medium', raceTrack: 'neon', ...settings, mode, total: settings.count ?? 5, connected: 4, playerCount: 4 });
    assert.ok(line.length > 3, mode);
    assert.doesNotMatch(line, /undefined|NaN|null|\n/, `${mode}: ${line}`);
  }
});

test('a game without a timer of its own does not offer a time that does nothing', () => {
  // The smallest form these controls work on.
  const form = mode => {
    const field = value => { const label = { hidden: false, classList: { toggle() {} } }; return { value, closest: () => label, label }; };
    const elements = Object.fromEntries(['timerEnabled', 'seconds', 'quiz', 'questionDifficulty', 'sketchDifficulty', 'potatoTimerEnabled', 'potatoSeconds', 'raceTimerEnabled', 'raceQuestionSeconds']
      .map(name => [name, field(name === 'seconds' ? '30' : '')]));
    const slot = { dataset: { mode }, hidden: false, querySelector: () => ({}) };
    for (const id of ['answer', 'turn', 'pot']) elements[`phase-${id}-enabled`] = field('on');
    const handler = { get: (target, name) => target[name] ?? (target[name] = field('on')) };
    return { elements: new Proxy(elements, handler), querySelector: selector => selector === '[data-phase-controls]' ? slot : {} };
  };
  const shown = mode => { const fields = form(mode); updatePlayControls(fields, mode); return !fields.elements.seconds.label.hidden; };
  for (const mode of ['classic', 'wheel', 'board', 'dice']) assert.equal(shown(mode), true, mode);
  for (const mode of ['bank', 'strike', 'offer', 'relicriot', 'colourcircuit', 'slamdeck', 'potato', 'quizrace']) assert.equal(shown(mode), false, mode);
});

test('the room is told who is choosing; it locks nothing and clears itself', async () => {
  const { data: room } = await call('', undefined, { mode: 'classic', category: 'mixed', count: 10, seconds: 30, format: 'mixed', picker: true });
  const path = '/' + room.code;
  const { data: captain } = await call(path + '/join', undefined, { name: 'Alex' });
  const { data: guest } = await call(path + '/join', undefined, { name: 'Sam' });
  const state = async key => (await call(path, key)).data;
  const { game } = await state(room.host);
  const setting = (key, body) => call(path + '/setting-up', key, { game, ...body }).then(reply => reply.status);

  assert.equal(await setting(captain.key, { open: true, mode: 'wheel' }), 409, 'not before the party has started');
  assert.equal((await call(path + '/browse', room.host, { open: true, skipIntro: true, game })).status, 204);
  assert.equal(await setting(guest.key, { open: true, mode: 'wheel' }), 403, 'only the captain or the TV');
  assert.equal(await setting(captain.key, { open: true, mode: 'nope' }), 400);
  assert.equal(await setting(captain.key, { open: 'yes', mode: 'wheel' }), 400);
  assert.equal(await setting(captain.key, { open: true, mode: 'wheel', game: game + 1 }), 409, 'an old game');

  const before = await state(room.host);
  assert.equal(await setting(captain.key, { open: true, mode: 'wheel', settings: { secret: 1 } }), 204);
  for (const key of [room.host, captain.key, guest.key]) assert.deepEqual((await state(key)).settingUp, { by: 'captain', mode: 'wheel' }, 'who and which game, nothing else');
  const during = await state(room.host);
  assert.equal(during.mode, before.mode, 'opening the page chooses nothing');
  assert.deepEqual(during.picker, before.picker);
  assert.equal(during.lobbyVersion, before.lobbyVersion);
  // The TV closing a page it does not have open leaves the captain's alone.
  assert.equal(await setting(room.host, { open: false }), 204);
  assert.equal((await state(room.host)).settingUp.by, 'captain');
  // Back.
  assert.equal(await setting(captain.key, { open: false }), 204);
  assert.equal((await state(guest.key)).settingUp, undefined);
  assert.equal((await state(guest.key)).mode, 'classic');

  // A new captain: the old captain's page is no longer the room's, and they cannot open another.
  await setting(captain.key, { open: true, mode: 'wheel' });
  const sam = (await state(guest.key)).player.id;
  assert.equal((await call(path + '/captain', room.host, { player: sam, game })).status, 204);
  assert.equal((await state(room.host)).settingUp, undefined);
  assert.equal(await setting(captain.key, { open: true, mode: 'wheel' }), 403);
  assert.equal(await setting(guest.key, { open: true, mode: 'wheel' }), 204, 'the new captain can');

  // Choosing the game with its settings ends it, and the lobby holds what was chosen.
  const lobby = await state(room.host);
  assert.equal((await call(path + '/configure', guest.key, { ...queuedSettings('wheel', 'club'), count: 5, seconds: 60, game, lobbyVersion: lobby.lobbyVersion })).status, 204);
  const chosen = await state(room.host);
  assert.equal(chosen.settingUp, undefined);
  assert.deepEqual([chosen.mode, chosen.total, chosen.seconds], ['wheel', 5, 60]);
});

test('the page is a way of showing the one setup form, and the check runs in CI', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.equal(app.match(/<form id="\$\{mode\}-form"/g)?.length, 1, 'one setup form');
  assert.match(app, /const page = mode === 'configure' \|\| launch;/);
  assert.match(app, /layout\?\.dressSettingsPage\(form/);
  const page = readFileSync(new URL('../public/settings-page.js', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /fetch\(|\/configure|localStorage/, 'the page sends and saves nothing itself');
  assert.match(page, /:scope > :is\(label, fieldset, div, p\)/, 'a setting it has never heard of still appears');
  const workflow = readFileSync(new URL('../.github/workflows/launcher-browser.yml', import.meta.url), 'utf8');
  assert.match(workflow, /suites: [^\n]*\bsettings-page\b/);
  assert.match(workflow, /- 'scripts\/settings-page-browser\.mjs'/);
});
