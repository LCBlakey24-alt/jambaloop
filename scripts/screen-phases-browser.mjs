// Real game screens, not loading screens: question, reveal and results for the question-led games, on a
// 1280x720 TV, a 1920x1080 TV, a small 320x568 phone, a 390x844 phone, a phone held sideways (844x390), and a 1024x768 player tablet.
// Each screen is captured after its transitions settle (reduced motion) and checked for horizontal scrolling,
// text cut off at the edges, controls outside the screen, text below the size floor, phone buttons under 44px
// and content scrolled out of sight inside a panel (the same checks as screen-phases-party-browser.mjs, with
// the same accepted findings in screen-allowances.mjs). Screenshots go to browser-screenshots/phases/.
//   CHROME_BIN=... SITE=http://127.0.0.1:PORT node scripts/screen-phases-browser.mjs [mode ...] [--verbose] [--players=12]
// --players=N seats N players with long names (up to the 24 characters the join form allows) instead of the four
// short ones, so a large room and long names are checked on the same screens. A leaderboard checkpoint
// (score-break) met on the way is captured too.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { queuedSettings } from '../public/night-settings.js';
import { hasProblem, inspectCovered, inspectScreen } from './screen-checks.mjs';
import { allowed } from './screen-allowances.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const only = process.argv.slice(2).filter(arg => !arg.startsWith('--'));
const roomSize = Number(process.argv.find(arg => arg.startsWith('--players='))?.slice(10)) || 0;
const longNames = ['Bartholomew Featherstone', 'Persephone Wyndham-Hayes', 'Maximilian Ashworth-Reid', 'Gwendolyn Fairweather', 'Jo', 'Christopher Wainwrights', 'Anastasia Bellweather',
  'Montgomery Tattersall', 'Theodora Blackwood', 'Evangeline Rosencrantz', 'Al', 'Fitzwilliam Cavendish', 'Rosalind Hetherington', 'Leopold Pemberton-Smythe'];
// The question-led games that this generic driver can play end to end. Party, card and racing games use their
// own phases: screen-phases-party-browser.mjs plays those.
const games = (only.length ? only : ['classic', 'showdown', 'soclose', 'wayoff', 'knockout', 'wheel', 'board', 'dice', 'quizrace']);
const out = 'browser-screenshots/phases' + (roomSize ? '-' + roomSize : '');
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const problems = [];
const accepted = [];
const record = (name, kind, detail) => (allowed(name, kind, detail) ? accepted : problems).push({ name, [kind]: detail });
const api = async (path, { body, key } = {}) => {
  const response = await fetch(site + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { ...(key ? { 'x-game-key': key } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
};
const pause = ms => new Promise(done => setTimeout(done, ms));

// The checks themselves live in screen-checks.mjs, shared with screen-phases-party-browser.mjs.
async function screen(page, name, kind) {
  await page.waitForTimeout(900);
  const report = await inspectScreen(page, { kind, extra: true });
  if (hasProblem(report)) for (const field of ['overlaps', 'offscreen', 'clipped']) for (const item of report[field]) record(name, field, item);
  if (report.sideways) record(name, 'sideways', 'the page scrolls sideways');
  for (const item of report.small) record(name, 'small', `${item.size}px (floor ${report.floor}px) ${item.where}: ${item.text}`);
  for (const item of report.short) record(name, 'short', `${item.height}px tall ${item.where}`);
  for (const item of report.cut) record(name, 'cut', `${item.over}px hidden in ${item.where}`);
  await page.screenshot({ path: `${out}/${name}.png` });
}

for (const mode of games) {
  const settings = { ...queuedSettings(mode, 'club'), seenQuestions: [] };
  if (Array.isArray(settings.count)) settings.count = settings.count[0];
  const created = await api('', { body: settings });
  if (created.status !== 201) { problems.push({ name: mode, error: 'create ' + JSON.stringify(created.body) }); continue; }
  const { code, host } = created.body;
  // --verbose: the room code and host key, to open the room by hand after the run.
  if (process.argv.includes('--verbose')) console.log(mode, 'room', code, 'host key', host);
  const keys = [];
  // Board Race needs four players; keep its fourth seat API-driven and use a fifth seat for the tablet.
  const seated = roomSize ? longNames.slice(0, Math.max(roomSize, 5)) : mode === 'board' ? ['Ada', 'Bo', 'Cy', 'Di', 'Eli'] : ['Ada', 'Bo', 'Cy', 'Di'];
  for (const name of seated) keys.push((await api('/' + code + '/join', { body: { name, seenQuestions: [] } })).body.key);
  const tvs = [];
  for (const [width, height] of [[1280, 720], [1920, 1080]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    await context.addInitScript(({ code, key }) => { sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: true })); sessionStorage.setItem('jambaloop-welcomed', code); localStorage.setItem('jambaloop-screen', 'tv'); }, { code, key: host });
    const page = await context.newPage();
    page.on('pageerror', error => problems.push({ name: `${mode}-tv${width}`, error: error.message }));
    await page.goto(site + '/?tv');
    tvs.push([page, width]);
  }
  // One phone per seat: the server allows one live connection per player.
  const phones = [];
  for (const [seat, [width, height]] of [[320, 568], [390, 844], [844, 390], [1024, 768]].entries()) {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const playerIndex = mode === 'board' && seat === 3 ? 4 : seat;
    await context.addInitScript(({ code, key }) => { sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: false })); sessionStorage.setItem('jambaloop-welcomed', code); }, { code, key: keys[playerIndex] });
    const page = await context.newPage();
    page.on('pageerror', error => problems.push({ name: `${mode}-phone${width}`, error: error.message }));
    await page.goto(site + '/');
    phones.push([page, `phone${width}x${height}`]);
  }
  await pause(1500);
  const state = async () => (await api('/' + code, { key: host })).body;
  let s = await state();
  const started = await api('/' + code + '/advance', { key: host, body: { game: s.game, phase: s.phase, index: s.index, lobbyVersion: s.lobbyVersion } });
  if (started.status !== 204) { problems.push({ name: mode, error: 'start ' + JSON.stringify(started.body) }); continue; }
  // Wheel, Dice and Board Race roll before each question (Board Race picks a path at its fork); Quiz Race counts
  // down and then runs its own race phase, where each player answers their own questions.
  const question = mode === 'quizrace' ? 'race' : 'question';
  const roll = async s => {
    const body = { game: s.game, index: s.index };
    const rolled = await api('/' + code + '/roll', { key: host, body });
    if (rolled.status === 409) { await api('/' + code + '/board-path', { key: host, body: { ...body, path: 'power' } }); await api('/' + code + '/roll', { key: host, body }); }
    await pause(3200);
  };
  const step = async s => {
    if (s.phase === 'ready') return roll(s);
    if (['rolling', 'score-break', 'race-countdown'].includes(s.phase)) return pause(s.phase === 'race-countdown' ? 1000 : 3200);
    return api('/' + code + '/advance', { key: host, body: { game: s.game, phase: s.phase, index: s.index } });
  };
  const raceAnswers = async () => {
    for (const key of keys) {
      const mine = (await api('/' + code, { key })).body;
      const own = mine.race?.own?.question;
      if (own) await api('/' + code + '/race-answer', { key, body: { game: mine.game, raceRound: mine.league?.round ?? 0, questionId: own.id, option: 0 } });
    }
  };
  // Some games open on a briefing or roll first: step until a question is open.
  for (let i = 0; i < 12 && (s = await state()).phase !== question; i++) await step(s);
  const shots = async label => {
    for (const [page, width] of tvs) await screen(page, `${mode}-${label}-tv${width}`, 'tv');
    for (const [page, size] of phones) await screen(page, `${mode}-${label}-${size}`, 'phone');
  };
  if (s.phase !== question) { problems.push({ name: mode, error: 'never reached a question: ' + s.phase }); await shots('stuck'); continue; }
  await shots('question');
  // Everyone answers: the first choice, or a middling estimate.
  if (mode === 'quizrace') await raceAnswers();
  else for (const key of keys) {
    const mine = (await api('/' + code, { key })).body;
    const question = mine.question ?? {};
    const option = question.type === 'estimate' ? Math.round(((question.min ?? 0) + (question.max ?? 100)) / 2)
      : question.type === 'order' ? question.options.map((_, index) => index) : 0;
    await api('/' + code + '/answer', { key, body: { option, index: mine.index, game: mine.game, questionVersion: mine.questionVersion ?? 0 } });
  }
  await shots('answered');
  s = await state();
  if (s.phase === 'question') await api('/' + code + '/advance', { key: host, body: { game: s.game, phase: 'question', index: s.index } });
  if (mode === 'quizrace') for (let i = 0; i < 20 && (await state()).phase === 'race'; i++) await raceAnswers();
  await pause(mode === 'soclose' || mode === 'wayoff' ? 9000 : 1500);
  await shots('reveal');
  // Play on to the end: reveal → next, answering as we go, until finished.
  let shotBreak = false;
  for (let i = 0; i < 80 && (s = await state()).phase !== 'finished'; i++) {
    if (s.phase === 'score-break' && !shotBreak) { shotBreak = true; await pause(2500); await shots('score-break'); }
    if (s.phase === 'question') {
      for (const [seat, key] of keys.entries()) {
        const mine = (await api('/' + code, { key })).body;
        const question = mine.question ?? {};
        // Different guesses per player: in Way Off, equally far guesses knock nobody out, so the game would never end.
        // Knockout: different choices per seat, so players drop out at different times and the game can end.
        const option = question.type === 'estimate' ? Math.round(((question.min ?? 0) + (question.max ?? 100)) / 2) + seat * 7 : question.type === 'order' ? question.options.map((_, index) => index)
          : mode === 'knockout' ? seat % Math.max(1, question.options?.length ?? 1) : 0;
        await api('/' + code + '/answer', { key, body: { option, index: mine.index, game: mine.game, questionVersion: mine.questionVersion ?? 0 } });
      }
    } else if (s.phase === 'race') {
      // The race runs until someone crosses the line; the first answer is right only some of the time.
      for (let j = 0; j < 600 && (await state()).phase === 'race'; j++) { await raceAnswers(); await pause(150); }
      continue;
    }
    else if (['ready', 'rolling', 'race-countdown'].includes(s.phase)) { await step(s); continue; }
    if (s.phase === 'reveal' && (mode === 'soclose' || mode === 'wayoff')) await pause(9000);
    await api('/' + code + '/advance', { key: host, body: { game: s.game, phase: s.phase, index: s.index } });
  }
  s = await state();
  // Knockout runs until one player is left; everyone answering the same way can keep it going, so its results
  // screen is checked only when it does finish.
  if (s.phase !== 'finished' && mode !== 'knockout') problems.push({ name: mode, error: 'did not finish: ' + s.phase });
  await pause(6000);
  await shots('results');
  // A remote key press brings the host controls down: they must not cover the winner. (During play the bar sits
  // over the top of the game by design, so this is checked only on a finished game.)
  if (s.phase === 'finished') for (const [page, width] of tvs) {
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(450);
    const covered = await inspectCovered(page);
    if (covered.length) problems.push({ name: `${mode}-results-tv${width}-remote`, covered });
    await page.screenshot({ path: `${out}/${mode}-results-tv${width}-remote.png` });
  }
  for (const [page] of tvs) await page.context().close();
  for (const [page] of phones) await page.context().close();
  console.log('captured', mode, s.phase);
}
await browser.close();
for (const problem of problems) console.log('PROBLEM', JSON.stringify(problem));
console.log(`${accepted.length} accepted findings (see scripts/screen-allowances.mjs)`);
assert.deepEqual(problems, [], 'no layout problems on real game screens');
console.log('PASS: question, reveal and results screens for ' + games.join(', ') + ' at 1280x720, 1920x1080, 320x568, 390x844, 844x390 and 1024x768 player tablet');
