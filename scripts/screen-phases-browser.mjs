// Real game screens, not loading screens: question, reveal and results for the question-led games, on a
// 1280x720 TV, a 1920x1080 TV and a small 320x568 phone. Each screen is captured after its transitions settle
// (reduced motion) and checked for horizontal scrolling, text cut off at the edges and controls outside the
// screen. Screenshots go to browser-screenshots/phases/ for visual review.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { queuedSettings } from '../public/night-settings.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const only = process.argv.slice(2).filter(arg => !arg.startsWith('--'));
// The question-led games that this generic driver can play end to end. Party, card and racing games use their
// own phases and have their own browser checks.
const games = (only.length ? only : ['classic', 'showdown', 'soclose', 'wayoff', 'knockout']);
const out = 'browser-screenshots/phases';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const problems = [];
const api = async (path, { body, key } = {}) => {
  const response = await fetch(site + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { ...(key ? { 'x-game-key': key } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
};
const pause = ms => new Promise(done => setTimeout(done, ms));

async function screen(page, name) {
  await page.waitForTimeout(900);
  const report = await page.evaluate(() => {
    const root = document.scrollingElement;
    const sideways = root.scrollWidth > innerWidth + 1;
    const visible = element => { const box = element.getBoundingClientRect(); const style = getComputedStyle(element); return box.width > 1 && box.height > 1 && style.clipPath === 'none' && style.visibility !== 'hidden' && !element.closest('[hidden],[aria-hidden="true"]'); };
    const offscreen = [...document.querySelectorAll('button, [role="button"], h1, h2, .question, .prompt')].filter(visible)
      .filter(element => { const box = element.getBoundingClientRect(); return box.right > innerWidth + 1 || box.left < -1 || (element.tagName === 'BUTTON' && box.bottom > innerHeight + 1 && !element.closest('.game.player-only')); })
      .map(element => (element.className || element.tagName) + ':' + element.textContent.trim().slice(0, 30));
    const clipped = [...document.querySelectorAll('button, h1, h2, p, li, .question, .prompt, .option')].filter(visible)
      .filter(element => getComputedStyle(element).overflowX !== 'visible' && element.scrollWidth > element.clientWidth + 2 && getComputedStyle(element).textOverflow !== 'ellipsis')
      .map(element => (element.className || element.tagName) + ':' + element.textContent.trim().slice(0, 30));
    const boxes = [...document.querySelectorAll('.host-screen button, .host-screen .tv-clock, .host-screen .response-pill, .host-screen [class*="answer-meter"]')].filter(visible).map(element => [element, element.getBoundingClientRect()]);
    const overlaps = [];
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const [ea, a] = boxes[i], [eb, b] = boxes[j];
      if (ea.contains(eb) || eb.contains(ea)) continue;
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (w > 4 && h > 4) overlaps.push((ea.className || ea.tagName) + ' × ' + (eb.className || eb.tagName));
    }
    return { sideways, overlaps: overlaps.slice(0, 5), offscreen: offscreen.slice(0, 5), clipped: clipped.slice(0, 5), phase: document.querySelector('[data-phase]')?.dataset.phase ?? '' };
  });
  if (report.sideways || report.overlaps.length || report.offscreen.length || report.clipped.length) problems.push({ name, ...report });
  await page.screenshot({ path: `${out}/${name}.png` });
}

for (const mode of games) {
  const settings = { ...queuedSettings(mode, 'club'), seenQuestions: [] };
  if (Array.isArray(settings.count)) settings.count = settings.count[0];
  const created = await api('', { body: settings });
  if (created.status !== 201) { problems.push({ name: mode, error: 'create ' + JSON.stringify(created.body) }); continue; }
  const { code, host } = created.body;
  const keys = [];
  for (const name of ['Ada', 'Bo', 'Cy']) keys.push((await api('/' + code + '/join', { body: { name, seenQuestions: [] } })).body.key);
  const tvs = [];
  for (const [width, height] of [[1280, 720], [1920, 1080]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    await context.addInitScript(({ code, key }) => { sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: true })); sessionStorage.setItem('jambaloop-welcomed', code); localStorage.setItem('jambaloop-screen', 'tv'); }, { code, key: host });
    const page = await context.newPage();
    page.on('pageerror', error => problems.push({ name: `${mode}-tv${width}`, error: error.message }));
    await page.goto(site + '/?tv');
    tvs.push([page, width]);
  }
  const phoneContext = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await phoneContext.addInitScript(({ code, key }) => { sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: false })); sessionStorage.setItem('jambaloop-welcomed', code); }, { code, key: keys[0] });
  const phone = await phoneContext.newPage();
  phone.on('pageerror', error => problems.push({ name: `${mode}-phone`, error: error.message }));
  await phone.goto(site + '/');
  await pause(1500);
  const state = async () => (await api('/' + code, { key: host })).body;
  let s = await state();
  const started = await api('/' + code + '/advance', { key: host, body: { game: s.game, phase: s.phase, index: s.index, lobbyVersion: s.lobbyVersion } });
  if (started.status !== 204) { problems.push({ name: mode, error: 'start ' + JSON.stringify(started.body) }); continue; }
  // Some games open on a briefing or roll first: step until a question is open.
  for (let i = 0; i < 12 && (s = await state()).phase !== 'question'; i++) {
    if (['rolling', 'score-break'].includes(s.phase)) await pause(3200);
    else await api('/' + code + '/advance', { key: host, body: { game: s.game, phase: s.phase, index: s.index } });
  }
  const shots = async label => { for (const [page, width] of tvs) await screen(page, `${mode}-${label}-tv${width}`); await screen(phone, `${mode}-${label}-phone320`); };
  if (s.phase !== 'question') { problems.push({ name: mode, error: 'never reached a question: ' + s.phase }); await shots('stuck'); continue; }
  await shots('question');
  // Everyone answers: the first choice, or a middling estimate.
  for (const key of keys) {
    const mine = (await api('/' + code, { key })).body;
    const question = mine.question ?? {};
    const option = question.type === 'estimate' ? Math.round(((question.min ?? 0) + (question.max ?? 100)) / 2)
      : question.type === 'order' ? question.options.map((_, index) => index) : 0;
    await api('/' + code + '/answer', { key, body: { option, index: mine.index, game: mine.game, questionVersion: mine.questionVersion ?? 0 } });
  }
  await shots('answered');
  s = await state();
  if (s.phase === 'question') await api('/' + code + '/advance', { key: host, body: { game: s.game, phase: 'question', index: s.index } });
  await pause(mode === 'soclose' || mode === 'wayoff' ? 9000 : 1500);
  await shots('reveal');
  // Play on to the end: reveal → next, answering as we go, until finished.
  for (let i = 0; i < 80 && (s = await state()).phase !== 'finished'; i++) {
    if (s.phase === 'question') {
      for (const [seat, key] of keys.entries()) {
        const mine = (await api('/' + code, { key })).body;
        const question = mine.question ?? {};
        // Different guesses per player: in Way Off, equally far guesses knock nobody out, so the game would never end.
        const option = question.type === 'estimate' ? Math.round(((question.min ?? 0) + (question.max ?? 100)) / 2) + seat * 7 : question.type === 'order' ? question.options.map((_, index) => index) : 0;
        await api('/' + code + '/answer', { key, body: { option, index: mine.index, game: mine.game, questionVersion: mine.questionVersion ?? 0 } });
      }
    } else if (['rolling'].includes(s.phase)) { await pause(3200); continue; }
    if (s.phase === 'reveal' && (mode === 'soclose' || mode === 'wayoff')) await pause(9000);
    await api('/' + code + '/advance', { key: host, body: { game: s.game, phase: s.phase, index: s.index } });
  }
  s = await state();
  // Knockout runs until one player is left; everyone answering the same way can keep it going, so its results
  // screen is checked only when it does finish.
  if (s.phase !== 'finished' && mode !== 'knockout') problems.push({ name: mode, error: 'did not finish: ' + s.phase });
  await pause(6000);
  await shots('results');
  for (const [page] of tvs) await page.context().close();
  await phoneContext.close();
  console.log('captured', mode, s.phase);
}
await browser.close();
for (const problem of problems) console.log('PROBLEM', JSON.stringify(problem));
assert.deepEqual(problems, [], 'no layout problems on real game screens');
console.log('PASS: question, reveal and results screens for ' + games.join(', ') + ' at 1280x720, 1920x1080 and 320x568');
