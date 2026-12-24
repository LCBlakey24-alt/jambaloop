// Symbol Dash with a big group: a lane each up to sixteen, then the leaders and one shared lane. At 720p and 1080p every
// lane is on the screen and its name is readable, and a 320px phone still shows all sixteen symbols without scrolling
// sideways. The results of a big race are in crowded-finals-browser.mjs.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { LANE_LIMIT, LEADERS } from '../public/dash-lanes.js';
import { keepTestSeatsOnline } from './keep-test-seats.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000', sizes = (process.env.SIZES || '12,16,30').split(',').map(Number);
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
await mkdir('browser-screenshots', { recursive: true });

async function race(size) {
  const streams = new AbortController(), errors = [], api = await browser.newContext();
  const send = (path, data, key) => api.request.post(site + '/api/rooms' + path, { data, headers: key ? { 'x-game-key': key } : {} });
  const see = async key => (await api.request.get(`${site}/api/rooms/${code}`, { headers: { 'x-game-key': key } })).json();
  const open = async (options, session) => {
    const context = await browser.newContext(options);
    await context.addInitScript(session => { sessionStorage.setItem('quizmas-session', JSON.stringify(session)); sessionStorage.setItem('jambaloop-welcomed', session.code); if (session.host) sessionStorage.setItem('jambaloop-screen', 'tv'); }, session);
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(site, { waitUntil: 'domcontentloaded' });
    return page;
  };
  const made = await send('', { mode: 'quizrace', category: 'mixed', count: 5, seconds: 0, format: 'choice', raceLength: 'long', raceDifficulty: 'expert', raceQuestionSeconds: 0 });
  assert.equal(made.status(), 201);
  const { code, host } = await made.json(), players = [];
  for (let n = 1; n <= size; n++) players.push(await (await send(`/${code}/join`, { name: n % 5 === 1 ? 'Alexandra-Louise ' + n : 'Racer ' + n })).json());
  // The real phone has the second seat.
  await keepTestSeatsOnline(site, code, players.filter((_, seat) => seat !== 1), streams.signal);
  const [tv, phone] = await Promise.all([open({ viewport: { width: 1280, height: 720 } }, { code, key: host, host: true }),
    open({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }, { code, key: players[1].key, host: false })]);
  await Promise.all([tv, phone].map(page => page.locator('.game[data-mode="quizrace"]').waitFor({ timeout: 20000 })));
  const lobby = await see(host);
  assert.equal((await send(`/${code}/advance`, { game: lobby.game, phase: lobby.phase, index: lobby.index, lobbyVersion: lobby.lobbyVersion }, host)).status(), 204);
  await tv.waitForFunction(() => document.querySelector('.game')?.dataset.phase === 'race', null, { timeout: 20000 });
  // A third of the field passes its symbol, so the cars spread out along the lanes.
  await Promise.all(players.filter((_, seat) => seat % 3 === 0).map(async ({ key }) => {
    const seen = await see(key), question = seen.race?.own?.question;
    if (question) await send(`/${code}/race-answer`, { game: seen.game, questionId: question.id, pass: true }, key);
  }));
  // The next grid can replace this one at any moment, so one whole grid is measured at once.
  const symbols = await (await phone.waitForFunction(() => {
    const tiles = [...document.querySelectorAll('.race-answer')].map(tile => tile.getBoundingClientRect());
    return tiles.length === 16 && { shown: tiles.filter(box => box.width > 0 && box.left >= -1 && box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1).length, sideways: document.documentElement.scrollWidth > innerWidth + 1 };
  }, null, { timeout: 20000 })).jsonValue();
  assert.deepEqual(symbols, { shown: 16, sideways: false }, 'all sixteen symbols fit a 320px phone');
  const lanes = size > LANE_LIMIT ? LEADERS + 1 : size;
  for (const [width, height] of [[1280, 720], [1920, 1080]]) {
    await tv.setViewportSize({ width, height });
    await tv.waitForTimeout(700);
    const seen = await tv.evaluate(() => {
      const shown = [...document.querySelectorAll('.dash-lanes .dash-lane')].filter(lane => getComputedStyle(lane).visibility !== 'hidden' && Number(getComputedStyle(lane).opacity) && lane.getBoundingClientRect().height);
      const boxes = shown.map(lane => lane.getBoundingClientRect());
      return { lanes: shown.length, off: boxes.filter(box => box.top < -1 || box.bottom > innerHeight + 1 || box.right > innerWidth + 1).length,
        type: Math.min(...shown.map(lane => parseFloat(getComputedStyle(lane.querySelector('.dash-name')).fontSize))), cars: document.querySelectorAll('.dash-rest .dash-car').length };
    });
    const where = `${size} racers at ${width}x${height}: ${JSON.stringify(seen)}`;
    await tv.screenshot({ path: `browser-screenshots/quiz-race-crowd-${size}-${height}.png` });
    assert.equal(seen.lanes, lanes, where);
    assert.equal(seen.off, 0, where);
    assert.ok(seen.type >= height / 45 - .5, where);
    if (size > LANE_LIMIT) assert.equal(seen.cars, size, where);
  }
  assert.deepEqual(errors, []);
  streams.abort();
  await Promise.all([api.close(), tv.context().close(), phone.context().close()]);
  console.log(`PASS: ${size} racers in ${lanes} lanes, every name readable at 720p and 1080p, and sixteen symbols on a 320px phone`);
}

try { await Promise.all(sizes.map(race)); } finally { await browser.close(); }
