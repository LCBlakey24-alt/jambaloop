// The question comes first (owner, 23 December 2026): for five seconds the TV and every phone show the question on its
// own; then the answers open on all of them together and the timer starts. This starts its own server, with a real lead.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { queuedSettings } from '../public/night-settings.js';
import { hasLead } from '../public/question-lead.js';

const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: '0', PUBLIC_URL: '', JAMBALOOP_QUESTION_LEAD_MS: '5000' }, stdio: ['ignore', 'pipe', 'inherit'] });
const site = String((await once(server.stdout, 'data'))[0]).match(/http:\/\/localhost:\d+/)[0].replace('localhost', '127.0.0.1');
server.stdout.resume();
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const call = async (path, body, key) => {
  const response = await fetch(site + '/api/rooms' + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) }, body: body && JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : {} };
};
const errors = [];
async function open(code, key, host, viewport) {
  const context = await browser.newContext({ viewport, ...(host ? {} : { isMobile: true, hasTouch: true }) });
  await context.addInitScript(([code, key, host]) => sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host })), [code, key, host]);
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(site + (host ? '/?tv' : '/'));
  await page.waitForSelector('section.game');
  return page;
}
const look = page => page.evaluate(() => {
  const seen = selector => [...document.querySelectorAll(selector)].filter(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true })).length;
  const answers = '.answers .answer, .moreless-option, .brain-answer, .edge-options > li, .edge-answer';
  return { lead: document.querySelector('section.game').dataset.lead, answers: seen(answers), clock: seen('#timer'),
    text: document.querySelector('#timer')?.textContent, next: document.querySelector('[data-action="advance"]')?.textContent.trim() };
});

async function check(mode) {
  const { body: { code, host } } = await call('', { ...queuedSettings(mode, 'club'), seconds: 30 }), keys = [];
  for (const name of ['Ada', 'Bo', 'Cy']) keys.push((await call(`/${code}/join`, { name })).body.key);
  const pages = await Promise.all([open(code, host, true, { width: 1280, height: 720 }), open(code, keys[0], false, { width: 390, height: 844 }), open(code, keys[1], false, { width: 360, height: 640 })]);
  // Each page writes down when its own answers opened.
  for (const page of pages) await page.evaluate(() => { new MutationObserver(() => {
    const game = document.querySelector('section.game');
    if (game?.dataset.lead) window.led = true;
    else if (window.led && !window.openedAt) window.openedAt = Date.now();
  }).observe(document.querySelector('#app'), { attributes: true, childList: true, subtree: true, attributeFilter: ['data-lead'] }); });
  const view = async () => (await call('/' + code, undefined, host)).body;
  const advance = async s => call(`/${code}/advance`, { game: s.game, phase: s.phase, index: s.index, lobbyVersion: s.lobbyVersion }, host);
  let s = await view();
  for (let i = 0; i < 10 && !hasLead(s.phase); i++) { await advance(s); await new Promise(resolve => setTimeout(resolve, 300)); s = await view(); }
  assert.ok(s.opened - s.now > 3000, `${mode}: the question has its five seconds`);
  await pages[0].waitForSelector('section.game[data-lead]');
  await new Promise(resolve => setTimeout(resolve, 900));
  for (const [index, page] of pages.entries()) {
    const seen = await look(page), who = `${mode}, ${index ? 'phone ' + index : 'TV'}`;
    assert.match(seen.lead ?? '', /^Answers in [1-5]$/, who);
    assert.equal(seen.answers, 0, `${who}: no answer shows during the lead`);
    assert.equal(seen.clock, 0, `${who}: no clock during the lead`);
    if (seen.next) assert.equal(seen.next, 'Show answers', who);
  }
  for (const page of pages) await page.waitForFunction(() => window.openedAt, undefined, { timeout: 8000 });
  const times = await Promise.all(pages.map(page => page.evaluate(() => window.openedAt)));
  assert.ok(Math.max(...times) - Math.min(...times) < 700, `${mode}: the answers open together (${times.map(t => t - Math.min(...times)).join(', ')} ms)`);
  assert.ok(Math.abs(Math.min(...times) - s.opened) < 700, `${mode}: they open when the server's timer starts`);
  await new Promise(resolve => setTimeout(resolve, 900));
  for (const [index, page] of pages.entries()) {
    const seen = await look(page), who = `${mode}, ${index ? 'phone ' + index : 'TV'}`;
    assert.equal(seen.lead, undefined, who);
    assert.ok(seen.answers >= 2, `${who}: the answers are in`);
    assert.match(seen.text ?? '', /^(30|29|28|27)s$/, `${who}: the timer has only just started`);
    assert.notEqual(seen.next, 'Show answers', who);
  }
  // The clock stands clear of the question, in the corner.
  const [clock, plate] = await pages[0].evaluate(() => ['#timer', '.question-panel > h2, .moreless-stage > h1, .brain-readout > h1, .edge-question'].map(selector => {
    const box = (document.querySelector(selector).closest('.tv-clock') ?? document.querySelector(selector)).getBoundingClientRect();
    return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
  }));
  assert.ok(clock.left >= plate.right - 1, `${mode}: the clock is beside the question, not over it`);
  assert.ok(clock.right <= 1280 && clock.top >= 0 && clock.top < 160, `${mode}: the clock is in the top right corner`);
  await Promise.all(pages.map(page => page.context().close()));
  console.log('PASS:', mode);
}
try {
  for (const pair of [['classic', 'moreless'], ['knockout', 'brain'], ['edge']]) await Promise.all(pair.map(check));
  assert.deepEqual(errors, []);
  console.log('PASS: the question comes first, then the answers and the timer together');
} finally { await browser.close(); server.kill(); }
