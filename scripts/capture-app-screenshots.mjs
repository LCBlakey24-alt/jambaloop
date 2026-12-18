// The phone screenshots in the app manifest (public/manifest.webmanifest), which Chrome on Android shows in its
// richer install sheet: the phone home and a phone in a room's lobby, in the current look (PR #230).
// Re-run after a visible change to either screen:
//   (PORT=32180 node server.js &) ; SITE=http://127.0.0.1:32180 node scripts/capture-app-screenshots.mjs
// Writes public/app-icons/screenshots/phone-home.jpg and phone-lobby.jpg: 390x844 at twice the pixels (780x1688), as JPEG
// to keep each near 100 KB.
// The room is a throwaway one on the server it is pointed at; the names are invented.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32180';
const executablePath = process.env.CHROME_BIN || '/usr/bin/google-chrome';
const folder = new URL('../public/app-icons/screenshots/', import.meta.url);
mkdirSync(folder, { recursive: true });

const browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
try {
  const errors = [];
  // A phone browser that makes no install offer, so the screenshot shows the screen itself.
  const phone = () => browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const settle = async page => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
  };

  const homeContext = await phone();
  await homeContext.addInitScript(() => sessionStorage.setItem('jambaloop-brand-intro-v1', 'seen'));
  const home = await homeContext.newPage();
  home.on('pageerror', error => errors.push(error.message));
  await home.goto(site, { waitUntil: 'networkidle' });
  await home.locator('.phone-home').waitFor();
  await settle(home);
  await home.screenshot({ path: new URL('phone-home.jpg', folder).pathname, type: 'jpeg', quality: 82 });

  const api = await browser.newContext();
  const made = await (await api.request.post(site + '/api/rooms', { data: { mode: 'classic', category: 'mixed', count: 10, seconds: 20 } })).json();
  const [first, ...others] = ['Maya', 'Theo', 'Priya', 'Sam'];
  const joined = await (await api.request.post(`${site}/api/rooms/${made.code}/join`, { data: { name: first } })).json();
  for (const name of others) await api.request.post(`${site}/api/rooms/${made.code}/join`, { data: { name } });
  const lobbyContext = await phone();
  await lobbyContext.addInitScript(({ code, key }) => sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: false })), { code: made.code, key: joined.key });
  const lobby = await lobbyContext.newPage();
  lobby.on('pageerror', error => errors.push(error.message));
  await lobby.goto(site, { waitUntil: 'load' });
  await lobby.locator('.phone-lobby').waitFor({ timeout: 15000 });
  await settle(lobby);
  await lobby.screenshot({ path: new URL('phone-lobby.jpg', folder).pathname, type: 'jpeg', quality: 82 });

  if (errors.length) throw new Error('page errors: ' + errors.join('; '));
  console.log('public/app-icons/screenshots/phone-home.jpg, phone-lobby.jpg');
} finally {
  await browser.close();
}
