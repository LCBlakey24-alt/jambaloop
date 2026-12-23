// Racing is Symbol Dash only (owner, 22 December 2026; docs/SYMBOL_DASH_ONLY_2026-12-22.md). A new race is always
// Symbol Dash, whatever asks for it: the form, an old tab, a saved playlist, "play again" or a restored lobby. A
// question race that was already running when its room was sealed still finishes as it began.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { setTimeout as pause } from 'node:timers/promises';
import { after, before, test } from 'node:test';
import { offeredRaceSettings, raceCallsAllowed, symbolGridChoices, symbolGridSize, symbolGridSummary } from '../public/play-controls.js';
import { nightSettingsSummary, settingsForNightEntry } from '../public/night-settings.js';
import { raceCalls } from '../public/duo-scripts.js';
import { quizRaceView, raceAlert } from '../public/quiz-race-view.js';
import { modes } from '../public/game-config.js';
import { createQuizRace, advanceQuizRace, publicRaceState, raceDifficulties, submitRaceAnswer } from '../quiz-race.js';
import { keepRoom, openKept, sealingKey } from '../room-handover.js';

const secret = 'symbol-dash-only-seal-key-0123456789';
const names = ['Ada', 'Bo'];
let server;
async function startServer() {
  const child = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, PORT: '0', PUBLIC_URL: '', ROOM_SEAL_KEY: secret, RACE_LENGTH_SCALE: '0.05', ROOMS_PER_MINUTE: '5000', JOINS_PER_ROOM_PER_MINUTE: '5000' }, stdio: ['ignore', 'pipe', 'inherit'] });
  const [line] = await Promise.race([once(child.stdout, 'data'), once(child, 'exit').then(() => assert.fail('server exited before listening'))]);
  child.stdout.resume();
  const origin = String(line).match(/http:\/\/localhost:\d+/)[0];
  const call = async (path, { body, key } = {}) => {
    const response = await fetch(origin + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
      headers: { ...(key ? { 'x-game-key': key } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : undefined };
  };
  return { call, stop: async () => { child.kill(); await once(child, 'exit'); } };
}
before(async () => { server = await startServer(); });
after(() => server?.stop());

async function openRoom(settings, players = names) {
  const made = await server.call('', { body: { mode: 'quizrace', category: 'mixed', count: 5, seconds: 0, raceLength: 'short', ...settings } });
  assert.equal(made.status, 201, JSON.stringify(made.body));
  const path = '/' + made.body.code;
  const keys = [];
  for (const name of players) keys.push((await server.call(path + '/join', { body: { name } })).body.key);
  const state = async (key = made.body.host) => (await server.call(path, { key })).body;
  const press = async () => { const at = await state(); return (await server.call(path + '/advance', { key: made.body.host, body: { game: at.game, phase: at.phase, index: at.index, lobbyVersion: at.lobbyVersion } })).status; };
  return { ...made.body, path, keys, state, press };
}
async function until(check, what, timeout = 25_000) {
  for (const end = Date.now() + timeout; Date.now() < end; await pause(100)) { const value = await check(); if (value) return value; }
  assert.fail('Timed out waiting for ' + what);
}

test('old race settings become Symbol Dash: the host’s own timer is kept, a question-length default is not', () => {
  const seconds = value => offeredRaceSettings({ mode: 'quizrace', raceStyle: 'quiz', category: 'history', includeChristmas: true, raceQuestionSeconds: value });
  assert.deepEqual(seconds(20), { mode: 'quizrace', raceStyle: 'symbols', category: 'mixed', includeChristmas: false, raceQuestionSeconds: 4 });
  assert.equal(seconds(12).raceQuestionSeconds, 4, 'the default before 21 December');
  assert.equal(seconds(undefined).raceQuestionSeconds, 4);
  assert.equal(seconds(0).raceQuestionSeconds, 0, 'untimed play stays untimed');
  assert.equal(seconds(45).raceQuestionSeconds, 45, 'a time somebody chose is kept');
  const current = { mode: 'quizrace', raceStyle: 'symbols', raceQuestionSeconds: 20 };
  assert.equal(offeredRaceSettings(current), current, 'a Symbol Dash host may choose twenty seconds');
  for (const [mode] of modes) if (mode !== 'quizrace') {
    const settings = { mode, category: 'history', includeChristmas: true, seconds: 20 };
    assert.equal(offeredRaceSettings(settings), settings, mode + ' is untouched');
  }
  assert.equal(offeredRaceSettings(undefined), undefined);
});

test('the server makes every new race Symbol Dash, including one an old tab asks to be a quiz', async () => {
  for (const settings of [{}, { raceStyle: 'quiz' }, { raceStyle: 'quiz', category: 'science', includeChristmas: true, raceQuestionSeconds: 20 }, { raceStyle: 'symbols' }]) {
    const room = await openRoom(settings);
    const lobby = await room.state();
    assert.deepEqual([lobby.mode, lobby.raceStyle, lobby.category, lobby.raceQuestionSeconds], ['quizrace', 'symbols', 'mixed', 4], JSON.stringify(settings));
    assert.equal(await room.press(), 204);
    assert.equal((await room.state()).race.style, 'symbols');
  }
  assert.equal((await openRoom({ raceStyle: 'quiz', raceQuestionSeconds: 0 }).then(room => room.state())).raceQuestionSeconds, 0);
  assert.equal((await server.call('', { body: { mode: 'quizrace', category: 'mixed', count: 5, raceStyle: 'karaoke' } })).status, 400, 'an unknown style is still refused');
  // The question games keep their topics and clocks.
  const quiz = await server.call('', { body: { mode: 'classic', category: 'science', count: 5, seconds: 20 } });
  const classic = (await server.call('/' + quiz.body.code, { key: quiz.body.host })).body;
  assert.deepEqual([classic.category, classic.seconds], ['science', 30], 'lifted to the 30-second minimum');
});

test('a playlist saved with a question race reads and loads as Symbol Dash', async () => {
  const entry = { id: 'old', mode: 'quizrace', settings: { raceStyle: 'quiz', category: 'history', raceLength: 'long', raceQuestionSeconds: 20 } };
  const settings = settingsForNightEntry(entry);
  assert.deepEqual([settings.raceStyle, settings.category, settings.raceLength, settings.raceQuestionSeconds], ['symbols', 'mixed', 'long', 4]);
  assert.match(nightSettingsSummary(entry), /long race · Single race.*4s a symbol/);
  assert.match(nightSettingsSummary(entry, 'relaxed'), /No answer timer/);
  assert.doesNotMatch(nightSettingsSummary(entry), /quiz|answers/i);
  // A Symbol Dash entry saved before the symbol timer was a setting plays, and says, 4 seconds.
  assert.match(nightSettingsSummary({ mode: 'quizrace', settings: { raceStyle: 'symbols' } }), /Single race · 4s a symbol/);

  const room = await openRoom({}, ['Ada', 'Bo', 'Cy']);
  const at = await room.state();
  const saved = await server.call(room.path + '/playlist', { key: room.host, body: { game: at.game, version: at.night.version, entries: [entry] } });
  assert.equal(saved.status, 204, JSON.stringify(saved.body));
  assert.equal(await room.press(), 204);
  const over = await until(async () => { const now = await room.state(); return now.phase === 'finished' && now; }, 'the first race to finish');
  assert.equal((await server.call(room.path + '/playlist/next', { key: room.host, body: { game: over.game, version: over.night.version } })).status, 204);
  const next = await room.state();
  assert.deepEqual([next.phase, next.mode, next.raceStyle, next.raceLength, next.raceQuestionSeconds], ['lobby', 'quizrace', 'symbols', 'long', 4]);
});

const question = { type: 'choice', prompt: 'Which planet is closest to the Sun?', options: ['Venus', 'Mercury', 'Mars', 'Earth'], correct: 1, category: 'Science' };
/** The room's sealed copy, as a server from before this change would have sealed it. */
async function oldCopy(room, change, old = { raceStyle: 'quiz', category: 'science', raceQuestionSeconds: 20 }) {
  const copy = (await server.call(room.path + '/keep', { key: room.host })).body;
  const key = sealingKey(secret);
  const kept = openKept(key, copy.room, copy.faces).room;
  change(kept);
  Object.assign(kept.settings, old);
  Object.assign(kept, old);
  const sealed = keepRoom(key, kept);
  return { room: sealed.room, faces: sealed.faces };
}

test('a restored question race: one in the lobby starts as Symbol Dash, one under way finishes as it began', async () => {
  const waiting = await openRoom({});
  const racing = await openRoom({});
  assert.equal(await racing.press(), 204);
  const lobbyCopy = await oldCopy(waiting, () => {});
  const raceCopy = await oldCopy(racing, kept => {
    kept.race = createQuizRace([...kept.players], [question], { length: 'short', style: 'quiz', questionSeconds: 20, scale: .05 }, performance.now());
    advanceQuizRace(kept.race, performance.now() + 3200);
    kept.phase = 'race';
  });
  await server.stop();
  server = await startServer();
  for (const [room, copy] of [[waiting, lobbyCopy], [racing, raceCopy]]) assert.equal((await server.call('/restore', { key: room.host, body: copy })).status, 201);

  const lobby = await waiting.state();
  assert.deepEqual([lobby.phase, lobby.raceStyle, lobby.category, lobby.raceQuestionSeconds, lobby.playerCount], ['lobby', 'symbols', 'mixed', 4, 2]);
  assert.equal(await waiting.press(), 204);
  assert.equal((await waiting.state()).race.style, 'symbols');

  const mine = await racing.state(racing.keys[0]);
  assert.deepEqual([mine.phase, mine.race.style, mine.race.own.question.prompt], ['race', 'quiz', question.prompt], 'the same question is still on the phone');
  assert.equal((await server.call(racing.path + '/race-answer', { key: racing.keys[0], body: { game: mine.game, questionId: mine.race.own.question.id, option: 1 } })).status, 204);
  assert.equal((await racing.state(racing.keys[0])).race.own.correct, 1);
  const over = await until(async () => { const now = await racing.state(); return now.phase === 'finished' && now; }, 'the restored race to finish');
  assert.equal(over.race.style, 'quiz', 'its result and replay keep the name it ran under');
  // Play again: the next game in that room is Symbol Dash.
  assert.equal((await server.call(racing.path + '/rematch', { key: racing.host, body: { game: over.game, sameGame: true } })).status, 204);
  const again = await racing.state();
  assert.deepEqual([again.phase, again.raceStyle, again.category, again.raceQuestionSeconds], ['lobby', 'symbols', 'mixed', 4]);
});

test('the setup form asks nothing about questions or a track theme, and offers the timer, the off switch and sixteen symbols', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const form = app.slice(app.indexOf('<fieldset id="race-setup"'), app.indexOf('</fieldset>', app.indexOf('<fieldset id="race-setup"')));
  assert.match(form, /<legend>Symbol Dash<\/legend>/);
  assert.doesNotMatch(form.replaceAll('raceQuestionSeconds', '').replace(/defaultRaceAnswerSeconds/g, ''), /raceStyle"|Race type|question|answer|quiz/i);
  for (const name of ['raceDifficulty', 'raceTimerEnabled', 'raceQuestionSeconds', 'raceLength', 'raceLeague']) assert.match(form, new RegExp(`name="${name}"`));
  assert.doesNotMatch(form, /raceTrack|[Tt]rack theme/, 'there is one look: the lanes');
  assert.match(form, /'off','Off · race continues'/);
  assert.match(app, /categoryField\.hidden = \(!supportsCustom && !soClose && game !== 'edge'\)/, 'the topic is hidden for a race');
  assert.match(app, /christmasField\.hidden = race \|\|/);
  assert.deepEqual(symbolGridChoices.map(([id]) => id).sort(), [...raceDifficulties].sort(), 'every choice is one the server accepts');
  for (const [id, label] of symbolGridChoices) if (id !== 'mixed') assert.match(label, new RegExp(`${symbolGridSize(id)} symbols`));
  assert.equal(symbolGridSummary('mixed'), '6 to 16 symbols');
  assert.equal(symbolGridSummary('expert'), '16 symbols');
});

test('nothing a player reads before a race calls it a quiz', async () => {
  const [, name, blurb] = modes.find(([id]) => id === 'quizrace');
  const { launcherPreview } = await import('../public/home-launcher.js');
  const { shelfSteps } = await import('../public/game-carousel.js');
  const { gameGuides } = await import('../public/guide-scripts.js');
  const { duoIntros } = await import('../public/duo-intros.js');
  const { narration } = await import('../public/narration-scripts.js');
  assert.equal(name, 'Symbol Dash');
  const words = [blurb, launcherPreview('quizrace').replace(/<[^>]+>/g, ' '), shelfSteps.quizrace.join(' '), gameGuides.quizrace.map(([, text]) => text).join(' '),
    duoIntros.quizrace.map(([, text]) => text).join(' '), narration.quizrace].join(' ');
  assert.doesNotMatch(words, /quiz|question|answer|nudge/i);
});

test('the recorded race calls that count to three or five, or talk about answers, are skipped in Symbol Dash only', () => {
  for (const [kind, lines] of Object.entries(raceCalls)) {
    const allowed = raceCallsAllowed(lines, 'symbols');
    assert.ok(allowed.some(Boolean), kind + ' always has a call left');
    lines.forEach(([, text], index) => { if (allowed[index]) assert.doesNotMatch(text, /\b(three|five)\b|answer/i, `${kind} ${index + 1}`); });
    assert.ok(raceCallsAllowed(lines, 'quiz').every(Boolean), kind + ': a restored question race keeps them all');
  }
  assert.ok(Object.values(raceCalls).some(lines => raceCallsAllowed(lines, 'symbols').includes(false)), 'and some are skipped');
});

test('a wrong symbol and a missed one each say what happened, for as long as the kart is slowed', () => {
  const kit = { host: false, canControl: false, icons: () => '', replayButtons: () => '', sending: false };
  const race = createQuizRace([['a', { id: 'A', name: 'Ada' }], ['b', { id: 'B', name: 'Bo' }]], [], { length: 'short', style: 'symbols', difficulty: 'expert' }, 0);
  advanceQuizRace(race, 3200);
  const view = () => quizRaceView({ mode: 'quizrace', phase: 'race', playerCount: 2, player: { id: 'A' }, teams: [], race: publicRaceState(race, 'a', false) }, kit);
  assert.equal((view().match(/data-action="race-answer"/g) ?? []).length, 16);
  const alert = () => raceAlert(publicRaceState(race, 'a', false));
  assert.doesNotMatch(alert(), /slowing down/);
  const racer = race.racers.get('a');
  submitRaceAnswer(race, 'a', { questionId: racer.question.id, option: (racer.question.item.correct + 1) % 16 }, race.time);
  assert.match(view(), /WRONG ONE/);
  assert.equal(alert(), '✖ Wrong symbol: slowing down');
  // The next grid is already up; the reason is still showing.
  advanceQuizRace(race, race.time + 300);
  assert.match(view(), /TAP THE/);
  assert.equal(alert(), '✖ Wrong symbol: slowing down');
  // Nobody taps this one: it runs out, and says so.
  let timedOut = false;
  for (let step = 0; step < 30 && !timedOut; step++) { advanceQuizRace(race, race.time + 250); timedOut = alert() === '⏱ Out of time: slowing down'; }
  assert.ok(timedOut);
});

test('Pass, offered when the timer is off, names the symbol it passes and waits between symbols', () => {
  const race = createQuizRace([['a', { id: 'A', name: 'Ada' }], ['b', { id: 'B', name: 'Bo' }]], [], { style: 'symbols', difficulty: 'expert', questionSeconds: 0 }, 0);
  advanceQuizRace(race, 3200);
  const draw = () => {
    const shown = publicRaceState(race, 'a');
    return { shown, html: quizRaceView({ race: shown, mode: 'quizrace', phase: 'race', player: { id: 'A' }, playerCount: 2, teams: [] }, { host: false, canControl: false, icons: () => '', sending: false }) };
  };
  const pass = html => html.match(/<button[^>]*data-action="race-pass"[^>]*>/)?.[0];
  const { shown, html } = draw();
  // The phone sends the number on the button (or around it). Without one the tap was dropped and Pass did nothing.
  assert.match(pass(html), new RegExp(`data-question-id="${shown.own.question.id}"`));
  assert.doesNotMatch(pass(html), /disabled/);
  assert.equal(submitRaceAnswer(race, 'a', { questionId: shown.own.question.id, pass: true }).status, 204);
  const between = draw();
  assert.equal(between.shown.own.passed, 1);
  assert.equal(between.shown.own.question, undefined);
  assert.match(pass(between.html), /disabled/, 'Pass keeps its place, switched off, until the next symbol');
});

test('the server lifts a 15 or 20 second question time to 30, and still refuses one it never offered', async () => {
  for (const [seconds, kept] of [[15, 30], [20, 30], [30, 30], [60, 60], [0, 0]]) {
    const made = (await server.call('', { body: { mode: 'classic', category: 'mixed', count: 5, seconds } })).body;
    assert.equal((await server.call('/' + made.code, { key: made.host })).body.seconds, kept, String(seconds));
  }
  assert.equal((await server.call('', { body: { mode: 'classic', category: 'mixed', count: 5, seconds: 10 } })).status, 400);
});

test('a room kept through a deploy with a 15 second question time comes back at 30, and so does the game after it', async () => {
  const room = await openRoom({ mode: 'classic', seconds: 60 });
  const copy = await oldCopy(room, () => {}, { seconds: 15 });
  await server.stop();
  server = await startServer();
  assert.equal((await server.call('/restore', { key: room.host, body: copy })).status, 201);
  const lobby = await room.state();
  assert.deepEqual([lobby.phase, lobby.seconds], ['lobby', 30]);
  assert.equal(await room.press(), 204);
  const asked = await room.state();
  assert.deepEqual([asked.phase, asked.seconds], ['question', 30]);
  assert.ok(asked.ends - asked.now > 28_000, 'the first question opens with the full time');
  assert.equal((await server.call(room.path + '/end-game', { key: room.host, body: { game: asked.game, phase: asked.phase, index: asked.index, confirm: true } })).status, 204);
  const again = await room.state();
  assert.deepEqual([again.phase, again.seconds], ['lobby', 30], 'the saved settings behind the next game are lifted too');
});
