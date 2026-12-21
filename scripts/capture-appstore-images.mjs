// Amazon Appstore (Fire TV) store screenshots, captured from the real game (docs/appstore/SUBMISSION_PACK_2026-12-13.md).
// Amazon asks for 3 to 10 Fire TV screenshots at 1920x1080, landscape, JPG or 24-bit PNG with no transparency.
// The TV is drawn at its usual 1280x720 layout with deviceScaleFactor 1.5, so each image is a crisp 1920x1080.
// Every room is a throwaway one on the server it is pointed at, and every player name is invented.
//   (PORT=33610 node server.js &) ; CHROME_BIN=/opt/pw-browsers/chromium SITE=http://127.0.0.1:33610 node scripts/capture-appstore-images.mjs [name ...]
// Writes docs/appstore/images/screenshot-<n>-<name>.jpg (JPEG, quality 90). Look at every image before uploading it.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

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
    await page.locator('.carousel-card[aria-current="true"]').waitFor();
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
    const s = await game.state();
    for (const [i, seat] of game.seats.slice(0, 2).entries()) {
      await api(`/${game.code}/answer`, { key: seat.key, body: { option: i === 0 ? 2 : 0, index: s.index, game: s.game, questionVersion: s.questionVersion }, status: 204 });
    }
    const page = await tv(game);
    await page.locator('.host-screen .question-panel').waitFor({ timeout: 15000 });
    await shoot(page, 'screenshot-3-quiz-question.jpg');
  },
  async punchline() {
    const game = await room({ mode: 'punchline', category: 'mixed', format: 'choice', count: 3, seconds: 0 }, players.slice(0, 5));
    const live = new AbortController();
    for (const seat of game.seats) fetch(`${site}/api/rooms/${game.code}/live`, { headers: { 'x-game-key': seat.key }, signal: live.signal }).catch(() => {});
    await reach(game, s => s.phase !== 'lobby');
    const s = await game.state();
    const replies = ['A goldfish with a very small briefcase.', 'Grandma, but on roller skates.', 'Seventeen pigeons in a trench coat.', 'The sat nav, finally admitting it was lost.', 'My uncle’s karaoke version of the weather forecast.'];
    for (const [i, seat] of game.seats.entries()) await api(`/${game.code}/party`, { key: seat.key, body: { game: s.game, index: s.index, action: 'write', text: replies[i] }, status: 204 });
    const page = await tv(game);
    await page.locator('.party-vote-card').first().waitFor({ timeout: 15000 });
    await shoot(page, 'screenshot-4-punchline-party.jpg');
    live.abort();
  },
  async bank() {
    // Ordinary authenticated turns only (the deck stays private): keep an extreme card, swap a middling one once,
    // call higher on a low card and lower on a high one. A table that loses its run early is simply dealt again.
    let game, s;
    for (let attempt = 0; attempt < 12; attempt++) {
      game = await room({ mode: 'bank', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual', bankTarget: 20, bankJokerCount: 2 }, players.slice(0, 4));
      await reach(game, state => state.phase !== 'lobby');
      const ids = new Map();
      for (const seat of game.seats) ids.set((await game.state(seat.key)).player.id, seat.key);
      for (let n = 0; n < 8; n++) {
        s = await game.state();
        const bank = s.bank;
        if (!bank?.currentCard || bank.currentCard.suit === 'joker' || bank.run >= 3) break;
        const rank = bank.currentCard.rank;
        const extreme = rank <= 5 || rank >= 10;
        const type = bank.phase === 'opening' ? (extreme || bank.replaced ? 'keep' : 'replace') : 'predict';
        if (type === 'predict' && !extreme) break;
        const response = await fetch(`${site}/api/rooms/${game.code}/bank`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-game-key': ids.get(bank.currentPlayerId) },
          body: JSON.stringify({ game: s.game, gameId: bank.gameId, turnId: bank.turnId, revision: bank.revision, actionId: 'store-' + n, type,
            ...(type === 'predict' ? { direction: rank <= 5 ? 'higher' : 'lower' } : {}) }) });
        await response.text();
        if (!response.ok) break;
      }
      s = await game.state();
      if (s.bank?.run >= 2 && s.bank.currentCard?.suit !== 'joker') break;
    }
    const page = await tv(game);
    await page.locator('.bank-stage .bank-card img').first().waitFor({ timeout: 15000 });
    await page.locator('.bank-card img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
    await shoot(page, 'screenshot-5-bank.jpg');
  },
  async relic() {
    const game = await room({ mode: 'relicriot', category: 'mixed', format: 'choice', count: 1, seconds: 0 }, players.slice(0, 4));
    await reach(game, s => s.phase !== 'lobby');
    const page = await tv(game);
    await page.waitForTimeout(4000);
    await shoot(page, 'screenshot-7-relic-riot.jpg');
  },
  async marble() {
    const game = await room({ mode: 'classic', category: 'mixed', count: 5, seconds: 0, format: 'choice' }, players);
    let s = await game.state();
    let race = await api(`/${game.code}/marble/enter`, { key: game.host, body: { game: s.game, lobbyVersion: s.lobbyVersion } });
    const heat = race.heat ?? race.marble?.heat;
    for (const [i, seat] of game.seats.entries()) await api(`/${game.code}/marble/pick`, { key: seat.key, body: { heat, id: [1, 3, 5, 6, 8, 10][i] } });
    await api(`/${game.code}/marble/course`, { key: game.host, body: { heat, course: 'whirlpool' } });
    // With motion allowed the TV draws the 3D course (reduced motion shows the flat map instead).
    const page = await tv(game, { motion: true });
    await page.goto(site + '/marble-preview/room.html?host=1', { waitUntil: 'load' });
    await page.locator('#start').waitFor({ timeout: 15000 });
    await page.waitForTimeout(1500);
    await page.locator('#start').click();
    await page.waitForTimeout(Number(process.env.MARBLE_WAIT || 7000));
    await shoot(page, 'screenshot-6-marble-race.jpg');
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
