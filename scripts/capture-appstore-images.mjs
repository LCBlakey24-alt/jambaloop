// Amazon Appstore (Fire TV) store screenshots, captured from the real game (docs/appstore/SUBMISSION_PACK_2026-12-13.md).
// Amazon asks for 3 to 10 Fire TV screenshots at 1920x1080, landscape, JPG or 24-bit PNG with no transparency.
// The TV is drawn at its usual 1280x720 layout with deviceScaleFactor 1.5, so each image is a crisp 1920x1080.
// Every room is a throwaway one on the server it is pointed at, and every player name is invented.
//   (PORT=33610 node server.js &) ; CHROME_BIN=/opt/pw-browsers/chromium SITE=http://127.0.0.1:33610 node scripts/capture-appstore-images.mjs [name ...]
// Writes docs/appstore/images/screenshot-<n>-<name>.jpg (JPEG, quality 90). Look at every image before uploading it.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { questionCounts } from '../public/game-config.js';

const site = process.env.SITE || 'http://127.0.0.1:33610';
const only = process.argv.slice(2);
const folder = new URL('../docs/appstore/images/', import.meta.url);
mkdirSync(folder, { recursive: true });
const agent = 'Mozilla/5.0 (Linux; Android 9; AFTKA Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 JambaloopTV/1.5';
const players = ['Maya', 'Theo', 'Priya', 'Sam', 'Jules', 'Ravi'];
const pause = ms => new Promise(done => setTimeout(done, ms));
const errors = [];

async function api(path, { body, key, status } = {}) {
  const response = await fetch(site + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { ...(key ? { 'x-game-key': key } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  if (status) assert.equal(response.status, status, path + ': ' + text);
  return text ? JSON.parse(text) : undefined;
}

async function room(settings, names = players.slice(0, 4)) {
  const made = await api('', { body: { seenQuestions: [], ...settings }, status: 201 });
  const seats = [];
  for (const name of names) seats.push(await api(`/${made.code}/join`, { body: { name, seenQuestions: [] }, status: 201 }));
  const state = key => api('/' + made.code, { key: key ?? made.host });
  return { ...made, seats, state };
}

const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });

async function tv({ code, host } = {}, { motion = false } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5, userAgent: agent, reducedMotion: motion ? 'no-preference' : 'reduce' });
  await context.addInitScript(({ code, key }) => {
    sessionStorage.setItem('jambaloop-brand-intro-v1', 'seen');
    localStorage.setItem('jambaloop-returning', '1');
    localStorage.setItem('jambaloop-screen', 'tv');
    if (code) { sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: true })); sessionStorage.setItem('jambaloop-welcomed', code); }
  }, { code, key: host });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(site + '/', { waitUntil: 'load' });
  return page;
}

async function shoot(page, file) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1200);
  // Hide the remote's focus ring so the image shows the screen, not a highlighted button.
  await page.evaluate(() => document.activeElement?.blur?.());
  await page.waitForTimeout(200);
  await page.screenshot({ path: new URL(file, folder).pathname, type: 'jpeg', quality: 90 });
  console.log('docs/appstore/images/' + file);
}

const scenes = {
  async home() {
    const page = await tv();
    await page.locator('[data-home-shell]').waitFor();
    await page.locator('.brand-intro').waitFor({ state: 'detached' }).catch(() => {});
    await shoot(page, 'screenshot-1-home-shelf.jpg');
  },
  async lobby() {
    const game = await room({ mode: 'classic', category: 'mixed', count: 10, seconds: 20, format: 'choice', picker: true }, players);
    const page = await tv(game);
    await page.locator('img.qr').first().waitFor({ timeout: 15000 });
    await shoot(page, 'screenshot-2-lobby-qr.jpg');
  },
  async quiz() {
    // A short quiz of our own keeps the question on the screen predictable; the room's normal quizzes look the same.
    const customQuiz = { title: 'Around the world', questions: [
      { type: 'choice', prompt: 'Which is the largest ocean on Earth?', options: ['Atlantic', 'Indian', 'Pacific', 'Arctic'], correct: 2 },
      { type: 'choice', prompt: 'Which country is home to the city of Kyoto?', options: ['China', 'Japan', 'Korea', 'Vietnam'], correct: 1 },
      { type: 'boolean', prompt: 'Mount Everest is in the Himalayas.', correct: 0 },
      { type: 'choice', prompt: 'Which river flows through Cairo?', options: ['Nile', 'Niger', 'Congo', 'Zambezi'], correct: 0 },
      { type: 'choice', prompt: 'What is the capital city of Canada?', options: ['Toronto', 'Vancouver', 'Ottawa', 'Montreal'], correct: 2 },
    ] };
    const game = await room({ mode: 'classic', category: 'mixed', count: 5, seconds: 30, format: 'choice', customQuiz });
    await reach(game, s => s.phase === 'question');
    await pause(6000); // the question has the screen to itself for five seconds before anybody can answer
    const s = await game.state();
    for (const [i, seat] of game.seats.slice(0, 3).entries()) {
      await api(`/${game.code}/answer`, { key: seat.key, body: { option: i === 0 ? 2 : 0, index: s.index, game: s.game, questionVersion: s.questionVersion }, status: 204 });
    }
    const page = await tv(game);
    await page.locator('.host-screen .question-panel').waitFor({ timeout: 15000 });
    await shoot(page, 'screenshot-3-quiz-question.jpg');
  },
  async wheel() {
    const game = await room({ mode: 'wheel', category: 'mixed', format: 'choice', count: 5, seconds: 30, playStyle: 'individual' }, players);
    await reach(game, s => s.phase !== 'lobby');
    const page = await tv(game);
    await page.locator('.game.host-screen').waitFor({ timeout: 15000 });
    await pause(1500);
    await shoot(page, 'screenshot-4-spin-the-wheel.jpg');
  },
  async soclose() {
    // Six guesses at one number, then the reveal played through to its winner. New rooms until a mountain comes up.
    let game, s;
    for (let i = 0; i < 150 && !/^How high is Ben Nevis/.test(s?.question?.prompt); i++) {
      game = await room({ mode: 'soclose', category: 'mixed', format: 'estimate', count: 5, seconds: 0 }, players);
      s = await reach(game, state => state.phase === 'question');
    }
    await pause(6000);
    for (const [i, seat] of game.seats.entries()) {
      await api(`/${game.code}/answer`, { key: seat.key, body: { game: s.game, index: s.index, questionVersion: s.questionVersion, option: [900, 1200, 1340, 1400, 1650, 2000][i] }, status: 204 });
    }
    const page = await tv(game);
    if ((await game.state()).phase === 'question') await api(`/${game.code}/advance`, { key: game.host, body: { game: s.game, index: s.index, phase: 'question', lobbyVersion: s.lobbyVersion } });
    for (let i = 0; i < 80 && (await game.state()).estimateReveal?.stage !== 'results'; i++) await pause(500);
    await pause(3000);
    await shoot(page, 'screenshot-5-so-close.jpg');
  },
  async potato() {
    const game = await room({ mode: 'potato', category: 'mixed', format: 'choice', count: questionCounts('potato', 'choice', 'mixed')[0], seconds: 30, playStyle: 'individual' }, players);
    await reach(game, s => s.phase !== 'lobby');
    const page = await tv(game);
    await page.locator('.game.host-screen').waitFor({ timeout: 15000 });
    await pause(1500);
    await shoot(page, 'screenshot-6-hot-potato.jpg');
  },
  async catchup() {
    const game = await room({ mode: 'catchup', category: 'mixed', format: 'choice', count: questionCounts('catchup', 'choice', 'mixed')[0], seconds: 30, playStyle: 'individual' }, players);
    await reach(game, s => s.phase !== 'lobby');
    const page = await tv(game);
    await page.locator('.game.host-screen').waitFor({ timeout: 15000 });
    await pause(1500);
    await shoot(page, 'screenshot-7-catch-up.jpg');
  },
  // The Fire TV background: the home page's arcs with twelve of the players' mascots, all inside Amazon's centred
  // safe area (x 353 to 1567, y 125 to 955). No logo or title, as Amazon asks.
  async background() {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const cast = ['bear', 'unicorn', 'robot', 'fox', 'alien', 'lion', 'octopus', 'penguin', 'panda', 'dragon', 'cloud', 'owl'];
    const rings = ['#17c7ae', '#ffb020', '#9747ff', '#ff6a55'];
    await page.goto(site + '/', { waitUntil: 'load' });
    await page.setContent(`<style>body{margin:0;width:1920px;height:1080px;background:url(${site}/branding/fire-tv-home.webp) center/cover;position:relative}
      i{position:absolute;box-sizing:border-box;width:220px;height:220px;border-radius:50%;border:8px solid;background:#fffaf0 center/92% no-repeat;box-shadow:0 6px 18px #0009}</style>` +
      cast.map((name, i) => `<i style="left:${427 + (i % 4) * 246 + (Math.floor(i / 4) % 2 ? 61 : -61)}px;top:${184 + Math.floor(i / 4) * 246}px;border-color:${rings[i % 4]};background-image:url(${site}/mascots/${name}.svg)"></i>`).join(''), { waitUntil: 'networkidle' });
    await page.screenshot({ path: new URL('fire-tv-background-1920x1080.jpg', folder).pathname, type: 'jpeg', quality: 90 });
    console.log('docs/appstore/images/fire-tv-background-1920x1080.jpg');
  },
};

// Start a room, then step past its briefing or opening until the wanted screen.
async function reach(game, wanted) {
  for (let i = 0; i < 30; i++) {
    const s = await game.state();
    if (wanted(s)) return s;
    await api(`/${game.code}/advance`, { key: game.host, body: { game: s.game, index: s.index, phase: s.phase, lobbyVersion: s.lobbyVersion, punchlineVersion: s.party?.show?.version } });
    await pause(300);
  }
  throw new Error('never reached the wanted screen');
}

for (const [name, scene] of Object.entries(scenes)) {
  if (only.length && !only.includes(name)) continue;
  await scene();
}
await browser.close();
if (errors.length) throw new Error('page errors: ' + errors.join('; '));
