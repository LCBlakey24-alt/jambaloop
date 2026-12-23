// The end of a game, and the phone of someone who joined part-way through. Found on 9 December 2026:
//  1. on the host's finale the "Game night standings" label wrapped to three lines on a laptop (1366x768, 1440x900)
//     and ran over the bottom edge of its panel;
//  2. a phone that joined while the results were showing still said "The current game is underway";
//  3. a phone that joined during a Symbol Dash race threw on every update ("could not draw a room update"): the race track
//     was mounted from view code a waiting phone never fetches.
//   CHROME_BIN=... SITE=http://127.0.0.1:PORT node scripts/finale-shell-browser.mjs
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { rollKeys } from './wheel-spinners.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
await mkdir('browser-screenshots', { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const api = async (path, { body, key } = {}) => {
  const response = await fetch(site + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { ...(key ? { 'x-game-key': key } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
};
const pause = ms => new Promise(done => setTimeout(done, ms));
const sizes = [[1280, 720, true], [1920, 1080, true], [1366, 768, false], [1440, 900, false]];
const problems = [];

async function room(mode, names = ['Ada', 'Bo', 'Cy']) {
  const created = await api('', { body: { mode, category: 'mixed', count: 5, seconds: 0, format: 'choice', seenQuestions: [] } });
  assert.equal(created.status, 201, 'room for ' + mode + ': ' + JSON.stringify(created.body));
  const { code, host } = created.body;
  const keys = [];
  for (const name of names) { const joined = await api('/' + code + '/join', { body: { name, seenQuestions: [] } }); assert.equal(joined.status, 201); keys.push(joined.body.key); }
  const state = async (key = host) => (await api('/' + code, { key })).body;
  const until = async wanted => {
    for (let i = 0; i < 80; i++) {
      const s = await state();
      if (wanted(s)) return s;
      const body = { game: s.game, index: s.index };
      if (s.phase === 'ready') { for (const key of await rollKeys(site, code, host, keys, s)) await api('/' + code + '/roll', { key, body }); await pause(3400); }
      else if (s.phase === 'rolling') await pause(1200);
      else {
        // Everyone answers (each a different option), so Knockout takes lives and the game reaches its end.
        if (s.phase === 'question') for (const [seat, key] of keys.entries()) await api('/' + code + '/answer', { key, body: { ...body, option: seat % 4, questionVersion: s.questionVersion } });
        await api('/' + code + '/advance', { key: host, body: { ...body, phase: s.phase, lobbyVersion: s.lobbyVersion } });
      }
      await pause(200);
    }
    throw new Error(mode + ' never reached the wanted screen');
  };
  const join = async name => { const joined = await api('/' + code + '/join', { body: { name, seenQuestions: [] } }); assert.equal(joined.status, 201, JSON.stringify(joined.body)); return joined.body.key; };
  return { code, host, keys, state, until, join };
}
async function open({ code }, key, { width, height, tv = false, host = false }) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...(host ? {} : { isMobile: true, hasTouch: true }) });
  await context.addInitScript(({ code, key, tv, host }) => {
    sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host })); sessionStorage.setItem('jambaloop-welcomed', code);
    if (tv) localStorage.setItem('jambaloop-screen', 'tv');
  }, { code, key, tv, host });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
  await page.goto(site + (tv ? '/?tv' : '/'));
  return { page, errors, close: () => context.close() };
}

// 1. The host's finale: the night's standings are one line above the bottom bar, clear of the scores, the awards and the
//    buttons, in games with different lettering.
for (const mode of ['classic', 'knockout', 'wheel', 'dice']) {
  const game = await room(mode);
  await game.until(s => s.phase === 'finished');
  for (const [width, height, tv] of sizes) {
    const host = await open(game, game.host, { width, height, tv, host: true });
    const label = host.page.locator('.host-screen[data-phase="finished"] .night-panel .night-standings .eyebrow');
    await host.page.locator('[data-action="ceremony-skip"]').click({ timeout: 4000 }).catch(() => {});
    await label.waitFor({ timeout: 20000 });
    await host.page.evaluate(() => document.fonts.ready);
    await host.page.waitForTimeout(500);
    const found = await label.evaluate(element => {
      const style = getComputedStyle(element), box = element.getBoundingClientRect(), strip = element.closest('.night-standings');
      const lines = Math.round(box.height / parseFloat(style.lineHeight));
      const out = [];
      if (lines > 1) out.push(`"${element.textContent}" is on ${lines} lines`);
      const parts = [['the label', element], ...[...strip.querySelectorAll('li')].map(chip => ['a standing', chip])].map(([name, part]) => [name, part.getBoundingClientRect()]);
      if (parts.some(([, at]) => at.top < 0 || at.left < 0 || at.right > innerWidth || at.bottom > innerHeight)) out.push('the standings run off the screen');
      const shown = [...document.querySelectorAll('.host-screen .results h1, .host-screen .results > .ranking > li, .host-screen .awards-panel li, .host-screen .actions .button, .host-screen .room-code')]
        .filter(other => !strip.contains(other) && other.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && other.getBoundingClientRect().width);
      for (const [name, at] of parts) for (const other of shown) { const o = other.getBoundingClientRect();
        if (at.left < o.right - 1 && at.right > o.left + 1 && at.top < o.bottom - 1 && at.bottom > o.top + 1) out.push(`${name} lies over "${other.textContent.trim().slice(0, 30)}"`); }
      if (shown.length < 5) out.push('the scores and buttons were not there to compare with');
      const list = strip.querySelector('ol').getBoundingClientRect();
      if (box.right > list.left + 1) out.push('the label runs into the standings');
      return [...new Set(out)];
    });
    const name = `${mode} finale, ${tv ? 'TV' : 'laptop'} ${width}x${height}`;
    if (host.errors.length) found.push('errors: ' + host.errors.join(' | ').slice(0, 300));
    if (found.length) { problems.push({ label: name, found }); await host.page.screenshot({ path: `browser-screenshots/finale-shell-${mode}-${width}x${height}.png` }); }
    await host.close();
  }
  // 2. A phone that joins now is told the game has finished; one that joined earlier was told it was underway.
  if (mode === 'classic') {
    const phone = await open(game, await game.join('Latecomer'), { width: 390, height: 844 });
    const panel = phone.page.locator('.waiting-panel');
    await panel.waitFor({ timeout: 15000 });
    const text = (await panel.innerText()).replace(/\s+/g, ' ');
    const found = [];
    if (/underway/i.test(text)) found.push('still says the game is underway: ' + text);
    if (!/finished/i.test(text) || !/next lobby/i.test(text)) found.push('does not say the game has finished and what happens next: ' + text);
    if (phone.errors.length) found.push('errors: ' + phone.errors.join(' | ').slice(0, 300));
    if (found.length) { problems.push({ label: 'late joiner on the results', found }); await phone.page.screenshot({ path: 'browser-screenshots/finale-shell-late-results.png' }); }
    await phone.close();
  }
}

// 2b. While the game is still being played the same screen says so.
{
  const game = await room('classic');
  await game.until(s => s.phase === 'question');
  const phone = await open(game, await game.join('Latecomer'), { width: 390, height: 844 });
  await phone.page.locator('.waiting-panel').waitFor({ timeout: 15000 });
  const text = (await phone.page.locator('.waiting-panel').innerText()).replace(/\s+/g, ' ');
  if (!/underway/i.test(text)) problems.push({ label: 'late joiner mid-game', found: ['does not say the game is underway: ' + text] });
  await phone.close();
}

// 3. A phone that joins during a Symbol Dash race waits quietly while the race goes on.
{
  const game = await room('quizrace');
  await game.until(s => ['race-countdown', 'race'].includes(s.phase));
  const phone = await open(game, await game.join('Latecomer'), { width: 390, height: 844 });
  await phone.page.locator('.waiting-panel').waitFor({ timeout: 15000 });
  // Racers answer, so updates keep arriving while the late joiner waits.
  for (let i = 0; i < 6; i++) {
    const s = await game.state(game.keys[i % game.keys.length]);
    if (s.phase === 'race' && s.race?.question) await api('/' + game.code + '/race-answer', { key: game.keys[i % game.keys.length], body: { game: s.game, questionId: s.race.question.id, option: 0 } });
    await pause(700);
  }
  const found = [];
  if (phone.errors.length) found.push('errors: ' + [...new Set(phone.errors)].join(' | ').slice(0, 400));
  if (!(await phone.page.locator('.waiting-panel').count())) found.push('the waiting screen went away');
  if (found.length) { problems.push({ label: 'late joiner during a Symbol Dash race', found }); await phone.page.screenshot({ path: 'browser-screenshots/finale-shell-late-race.png' }); }
  await phone.close();
}

await browser.close();
for (const problem of problems) console.log('PROBLEM', problem.label + '\n   ' + problem.found.join('\n   '));
assert.equal(problems.length, 0, 'the finale and the late joiner’s waiting screen are right');
console.log('PASS: the standings label is one line on every host screen; a late joiner reads the right message and waits through a Symbol Dash race without errors');
