// The host's ready screen on a TV and in a laptop browser window: everything on it is whole and on the screen.
// Found on 9 December 2026: lines sliced through the middle, Board Race's Start button cut off at 1280x720 and the
// room code wrapped onto two lines on a 16:10 laptop. Since 23 December 2026 it is one simple screen, checked down to
// a Fire Stick that reports 960x540 and up to a room of thirty.
//   CHROME_BIN=... SITE=http://127.0.0.1:PORT node scripts/host-lobby-fit-browser.mjs [mode ...]
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { queuedSettings } from '../public/night-settings.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const only = process.argv.slice(2).filter(arg => !arg.startsWith('--'));
// An empty room, a plain quiz, teams, a game short of players, twelve (two rows of faces) and thirty (three rows).
const rooms = [
  ['classic', 0], ['classic', 3], ['board', 4], ['showdown', 12], ['wheel', 3], ['catchup', 1], ['wayoff', 6], ['knockout', 12], ['potato', 30],
].filter(([mode]) => !only.length || only.includes(mode));
// 16:9 TVs, a 16:9 laptop, and the 16:10 laptops (1280x800, 1440x900) where height is spare and width is not.
const sizes = [[960, 540, true], [1280, 720, true], [1920, 1080, true], [1366, 768, false], [1440, 900, false], [1280, 800, false], [1536, 864, false]];
await mkdir('browser-screenshots', { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const api = async (path, { body, key } = {}) => {
  const response = await fetch(site + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { ...(key ? { 'x-game-key': key } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
};
const names = [...Array.from({ length: 18 }, (_, index) => 'Player ' + (index + 1)), 'Ada', 'Bo', 'Cy', 'Di', 'Eve', 'Flo', 'Gus', 'Hal', 'Ivy', 'Jo', 'Kit', 'Maximilian-Alexander'];
const problems = [];

for (const [mode, players] of rooms) {
  const settings = { ...queuedSettings(mode, 'club'), seenQuestions: [] };
  const created = await api('', { body: settings });
  assert.equal(created.status, 201, 'room for ' + mode);
  const { code, host } = created.body;
  for (const name of players ? names.slice(-players) : []) assert.equal((await api('/' + code + '/join', { body: { name, seenQuestions: [] } })).status, 201);
  for (const [width, height, tv] of sizes) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    await context.addInitScript(({ code, key, tv }) => {
      sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: true })); sessionStorage.setItem('jambaloop-welcomed', code);
      if (tv) localStorage.setItem('jambaloop-screen', 'tv');
    }, { code, key: host, tv });
    const page = await context.newPage();
    await page.goto(site + (tv ? '/?tv' : '/'));
    await page.locator('.host-screen[data-phase="lobby"] .ready-tv [data-action="advance"]').waitFor({ timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    const label = `${mode} with ${players} players, ${tv ? 'TV' : 'laptop'} ${width}x${height}`;
    const found = await page.evaluate(() => {
      const out = [];
      const visible = element => { const box = element.getBoundingClientRect(); const style = getComputedStyle(element); return box.width > 1 && box.height > 1 && style.visibility !== 'hidden' && !element.closest('[hidden],[aria-hidden="true"]'); };
      const text = element => (String(element.className || element.tagName).split(' ')[0]) + ' "' + element.textContent.trim().replace(/\s+/g, ' ').slice(0, 32) + '"';
      // Every control, heading and line of text in the lobby is inside the screen and inside whatever clips it.
      for (const element of document.querySelectorAll('.game :is(button, select, a[href], h1, h2, p, small, strong, .room-code, .qr, li)')) {
        if (!visible(element)) continue;
        const box = element.getBoundingClientRect();
        if (box.bottom > innerHeight + 1 || box.right > innerWidth + 1 || box.top < -1 || box.left < -1) { out.push('off the screen: ' + text(element)); continue; }
        for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
          const style = getComputedStyle(node);
          if (![style.overflowY, style.overflowX].some(value => ['hidden', 'clip', 'auto', 'scroll'].includes(value))) continue;
          const clip = node.getBoundingClientRect();
          const over = Math.max(box.bottom - clip.bottom, clip.top - box.top, box.right - clip.right, clip.left - box.left);
          if (over > 2) { out.push(`cut off by ${String(node.className).split(' ').slice(0, 2).join('.')} (${Math.round(over)}px): ${text(element)}`); break; }
        }
      }
      const codeBox = document.querySelector('.room-code');
      const line = parseFloat(getComputedStyle(codeBox).lineHeight) || parseFloat(getComputedStyle(codeBox).fontSize) * 1.2;
      if (codeBox.getBoundingClientRect().height > line * 1.5) out.push('the room code wraps onto a second line');
      if (codeBox.scrollWidth > codeBox.clientWidth + 1) out.push('the room code is wider than its column');
      for (const part of ['.ready-tv h1', '.ready-how', '.lobby-settings-line', '.ready-join .qr', '.ready-room', '.ready-bar']) if (![...document.querySelectorAll(part)].some(visible)) out.push('missing: ' + part);
      // The parts keep clear of one another.
      const parts = ['.ready-tv > header', '.ready-join', '.ready-room', '.ready-bar'].map(part => [part, document.querySelector(part).getBoundingClientRect()]);
      for (const [a, one] of parts) for (const [b, two] of parts) if (a < b && Math.min(one.right, two.right) - Math.max(one.left, two.left) > 2 && Math.min(one.bottom, two.bottom) - Math.max(one.top, two.top) > 2) out.push(a + ' runs into ' + b);
      if (document.scrollingElement.scrollWidth > innerWidth + 1 || document.scrollingElement.scrollHeight > innerHeight + 1) out.push('the page scrolls');
      return [...new Set(out)];
    });
    // The buttons a host needs are really pressable: nothing lies over them.
    // (Start is disabled while the seats joined over the API count as away, so this asks what is on top of each
    // button rather than pressing it.)
    found.push(...await page.evaluate(() => ['advance', 'configure', 'picker-open', 'lobby-page'].flatMap(action => {
      const button = document.querySelector(`.host-screen [data-action="${action}"]`);
      if (!button) return [];
      const box = button.getBoundingClientRect();
      // The middle of each edge and the centre: a pill-shaped button has no corners to test.
      const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
      const corners = [[box.left + 3, cy], [box.right - 3, cy], [cx, box.top + 3], [cx, box.bottom - 3], [cx, cy]];
      return corners.every(([x, y]) => button.contains(document.elementFromPoint(x, y))) ? [] : ['covered or off the screen: ' + action];
    })));
    if (found.length) { problems.push({ label, found }); await page.screenshot({ path: `browser-screenshots/host-lobby-${mode}-${players}-${width}x${height}.png` }); }
    await context.close();
  }
}
await browser.close();
for (const problem of problems) console.log('PROBLEM', problem.label + '\n   ' + problem.found.join('\n   '));
assert.equal(problems.length, 0, 'the ready screen fits on every screen');
console.log('PASS: the ready screen is whole for ' + rooms.map(([mode, players]) => `${mode} (${players})`).join(', ') + ' at ' + sizes.map(([w, h, tv]) => `${w}x${h}${tv ? ' TV' : ''}`).join(', '));
