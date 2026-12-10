// The end of a game, and the phone of someone who joined part-way through. Found on 9 December 2026:
//  1. on the host's finale the "Game night standings" label wrapped to three lines on a laptop (1366x768, 1440x900)
//     and ran over the bottom edge of its panel;
//  2. a phone that joined while the results were showing still said "The current game is underway";
//  3. a phone that joined during a Quiz Race threw on every update ("could not draw a room update"): the race track
//     was mounted from view code a waiting phone never fetches.
//   CHROME_BIN=... SITE=http://127.0.0.1:PORT node scripts/finale-shell-browser.mjs
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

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
      if (s.phase === 'ready') { await api('/' + code + '/roll', { key: host, body }); await pause(3400); }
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

// 1. The host's finale: the standings label is one line, inside its panel, in games with different lettering.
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
      const style = getComputedStyle(element), box = element.getBoundingClientRect(), panel = element.closest('.night-panel').getBoundingClientRect();
      const lines = Math.round(box.height / parseFloat(style.lineHeight));
      const out = [];
      if (lines > 1) out.push(`"${element.textContent}" is on ${lines} lines`);
      if (box.bottom > panel.bottom + 1 || box.top < panel.top - 1) out.push('the label runs over the edge of its panel');
      const list = element.closest('.night-standings').querySelector('ol').getBoundingClientRect();
      if (box.right > list.left + 1) out.push('the label runs into the standings');
      for (const chip of element.closest('.night-standings').querySelectorAll('li')) { const c = chip.getBoundingClientRect(); if (c.bottom > panel.bottom + 1) { out.push('a standing runs over the edge of its panel'); break; } }
      return out;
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
    if (!/finished/i.test(text) || !/results are being shown/i.test(text) || !/next lobby/i.test(text)) found.push('does not say the game has finished and what happens next: ' + text);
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

// 3. A phone that joins during a Quiz Race waits quietly while the race goes on.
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
  if (found.length) { problems.push({ label: 'late joiner during a Quiz Race', found }); await phone.page.screenshot({ path: 'browser-screenshots/finale-shell-late-race.png' }); }
  await phone.close();
}

// 4. The host's question review (10 December 2026): a full-size "Review N questions" control, wholly inside the
//    results panel even with long names (a three-line headline) or Board Race's team cards; Board Race's list says
//    it ranks people by their own quiz points, beside a headline that names the winning team.
{
  const long = ['Alexandria Greensborough', 'Bartholomew Winterbottom', 'Christopher Montgomery', 'Dorothea Wetherington'];
  for (const [mode, settings] of [['classic', {}], ['knockout', {}], ['board', { playStyle: 'teams', teamCount: 2, count: 12, boardLength: 16 }]]) {
    const created = await api('', { body: { mode, category: 'mixed', count: 5, seconds: 0, format: 'choice', seenQuestions: [], ...settings } });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const { code, host } = created.body;
    const keys = [];
    for (const name of long) { const joined = await api('/' + code + '/join', { body: { name, seenQuestions: [] } }); assert.equal(joined.status, 201); keys.push(joined.body.key); }
    // Board Race counts connected phones before it starts.
    const feeds = keys.map(key => fetch(site + '/api/rooms/' + code + '/live', { headers: { 'x-game-key': key } }).catch(() => null));
    await pause(500);
    for (let i = 0; i < 150; i++) {
      const s = (await api('/' + code, { key: host })).body;
      if (s.phase === 'finished') break;
      const body = { game: s.game, index: s.index };
      if (s.phase === 'ready') { if (mode === 'board') await api('/' + code + '/board-path', { key: host, body: { ...body, path: 'power' } }); await api('/' + code + '/roll', { key: host, body }); await pause(3400); }
      else if (s.phase === 'rolling') await pause(1200);
      else {
        if (s.phase === 'question') for (const [seat, key] of keys.entries()) await api('/' + code + '/answer', { key, body: { ...body, option: seat % 4, questionVersion: s.questionVersion } });
        await api('/' + code + '/advance', { key: host, body: { ...body, phase: s.phase, lobbyVersion: s.lobbyVersion } });
      }
      await pause(150);
    }
    for (const [width, height, tv] of sizes) {
      const hostScreen = await open({ code }, host, { width, height, tv, host: true });
      await hostScreen.page.locator('[data-action="ceremony-skip"]').click({ timeout: 4000 }).catch(() => {});
      await hostScreen.page.locator('.host-screen[data-phase="finished"] .results > .review-details').waitFor({ timeout: 20000 });
      await hostScreen.page.evaluate(() => document.fonts.ready);
      await hostScreen.page.waitForTimeout(500);
      const found = await hostScreen.page.evaluate(board => {
        const out = [];
        const panel = document.querySelector('.host-screen[data-phase="finished"] .game-panel.results').getBoundingClientRect();
        const review = document.querySelector('.results > .review-details'), summary = review.querySelector('summary').getBoundingClientRect(), box = review.getBoundingClientRect();
        if (summary.height < 43.5) out.push('the review control is ' + summary.height.toFixed(1) + 'px tall');
        if (box.bottom > Math.min(panel.bottom, innerHeight) + 1) out.push('the review box is cut by ' + Math.round(box.bottom - Math.min(panel.bottom, innerHeight)) + 'px');
        for (const control of document.querySelectorAll('.results > .actions button')) if (control.getBoundingClientRect().bottom > panel.bottom + 1) out.push('a replay button is cut');
        if (board) {
          const label = document.querySelector('.results > h2.ranking-label'), list = document.querySelector('.results > .ranking');
          const l = label?.getBoundingClientRect(), r = list?.getBoundingClientRect();
          if (!label || label.textContent !== 'Individual quiz points' || l.width < 2 || l.bottom > r.top + 1 || Math.abs(l.left - r.left) > 40) out.push('the individual list is not labelled above it: ' + label?.textContent);
        }
        return out;
      }, mode === 'board');
      const name = `${mode} finale review, ${tv ? 'TV' : 'laptop'} ${width}x${height}`;
      if (hostScreen.errors.length) found.push('errors: ' + hostScreen.errors.join(' | ').slice(0, 300));
      if (found.length) { problems.push({ label: name, found }); await hostScreen.page.screenshot({ path: `browser-screenshots/finale-review-${mode}-${width}x${height}.png` }); }
      await hostScreen.close();
    }
    for (const feed of await Promise.all(feeds)) feed?.body?.cancel().catch(() => {});
  }
}

await browser.close();
for (const problem of problems) console.log('PROBLEM', problem.label + '\n   ' + problem.found.join('\n   '));
assert.equal(problems.length, 0, 'the finale and the late joiner’s waiting screen are right');
console.log('PASS: the standings label is one line on every host screen; a late joiner reads the right message and waits through a Quiz Race without errors');
