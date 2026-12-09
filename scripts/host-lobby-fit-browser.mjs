// The host's lobby on a TV and in a laptop browser window: everything in it is whole and on the screen.
// Found on 9 December 2026: the game summary's lines were sliced through the middle at every size, Board Race's
// Start button was cut off at 1280x720 and 1366x768, and on a 16:10 laptop (1440x900) the room code wrapped onto
// two lines. Nothing in the lobby scrolls on a TV, so a control or a line of text is either whole or missing.
//   CHROME_BIN=... SITE=http://127.0.0.1:PORT node scripts/host-lobby-fit-browser.mjs [mode ...]
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { queuedSettings } from '../public/night-settings.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const only = process.argv.slice(2).filter(arg => !arg.startsWith('--'));
// One of each shape of lobby: a plain quiz, the two with a team preview, the longest summaries, and a party
// of twelve (two rows of faces).
const rooms = [
  ['classic', 3], ['board', 4], ['showdown', 4], ['wheel', 3], ['quizrace', 3], ['wayoff', 3], ['knockout', 12], ['board', 12],
].filter(([mode]) => !only.length || only.includes(mode));
// 16:9 TVs, a 16:9 laptop, and the 16:10 laptops (1280x800, 1440x900) where height is spare and width is not.
const sizes = [[1280, 720, true], [1920, 1080, true], [1366, 768, false], [1440, 900, false], [1280, 800, false], [1536, 864, false]];
await mkdir('browser-screenshots', { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const api = async (path, { body, key } = {}) => {
  const response = await fetch(site + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { ...(key ? { 'x-game-key': key } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
};
const names = ['Ada', 'Bo', 'Cy', 'Di', 'Eve', 'Flo', 'Gus', 'Hal', 'Ivy', 'Jo', 'Kit', 'Maximilian-Alexander'];
const problems = [];

for (const [mode, players] of rooms) {
  const settings = { ...queuedSettings(mode, 'club'), seenQuestions: [] };
  const created = await api('', { body: settings });
  assert.equal(created.status, 201, 'room for ' + mode);
  const { code, host } = created.body;
  for (const name of names.slice(-players)) assert.equal((await api('/' + code + '/join', { body: { name, seenQuestions: [] } })).status, 201);
  for (const [width, height, tv] of sizes) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    await context.addInitScript(({ code, key, tv }) => {
      sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: true })); sessionStorage.setItem('jambaloop-welcomed', code);
      if (tv) localStorage.setItem('jambaloop-screen', 'tv');
    }, { code, key: host, tv });
    const page = await context.newPage();
    await page.goto(site + (tv ? '/?tv' : '/'));
    await page.locator('.host-screen[data-phase="lobby"] .roster-panel [data-action="advance"]').waitFor({ timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    const label = `${mode} with ${players} players, ${tv ? 'TV' : 'laptop'} ${width}x${height}`;
    const found = await page.evaluate(() => {
      const out = [];
      const visible = element => { const box = element.getBoundingClientRect(); const style = getComputedStyle(element); return box.width > 1 && box.height > 1 && style.visibility !== 'hidden' && !element.closest('[hidden],[aria-hidden="true"]'); };
      const text = element => (String(element.className || element.tagName).split(' ')[0]) + ' "' + element.textContent.trim().replace(/\s+/g, ' ').slice(0, 32) + '"';
      // Every control, heading and line of text in the lobby is inside the screen and inside whatever clips it.
      for (const element of document.querySelectorAll('.game :is(button, select, a[href], h2, p, small, strong, .room-code, .qr, .lobby-team, .eyebrow)')) {
        if (!visible(element)) continue;
        const box = element.getBoundingClientRect();
        // A summary line that did not fit is moved wholly outside its card and hidden: it is absent, not cut.
        const copy = element.closest('.lobby-game-copy');
        if (copy && element !== copy && (box.left >= copy.getBoundingClientRect().right - 1 || box.top >= copy.getBoundingClientRect().bottom - 1)) continue;
        if (box.bottom > innerHeight + 1 || box.right > innerWidth + 1 || box.top < -1 || box.left < -1) { out.push('off the screen: ' + text(element)); continue; }
        for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
          const style = getComputedStyle(node);
          // The wall of faces is the one part meant to scroll when a big party does not fit.
          if (node.matches('.players')) break;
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
      const summary = document.querySelector('.lobby-game');
      if (!summary || ![...summary.querySelectorAll('strong')].some(visible)) out.push('the game summary has no title');
      if (summary && ![...summary.querySelectorAll('small')].some(element => visible(element) && element.getBoundingClientRect().right <= summary.getBoundingClientRect().right + 1 && element.getBoundingClientRect().bottom <= summary.getBoundingClientRect().bottom + 1)) out.push('the game summary shows no line about the game');
      const facts = summary?.querySelector('.facts-checked');
      if (facts && (facts.getBoundingClientRect().right > summary.getBoundingClientRect().right + 1 || facts.getBoundingClientRect().bottom > summary.getBoundingClientRect().bottom + 1)) out.push('the date the facts were checked is not shown');
      if (document.scrollingElement.scrollWidth > innerWidth + 1 || document.scrollingElement.scrollHeight > innerHeight + 1) out.push('the page scrolls');
      return [...new Set(out)];
    });
    // The buttons a host needs are really pressable: nothing lies over them.
    // (Start is disabled while the seats joined over the API count as away, so this asks what is on top of each
    // button rather than pressing it.)
    found.push(...await page.evaluate(() => ['advance', 'configure', 'picker-open', 'night'].flatMap(action => {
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
assert.equal(problems.length, 0, 'the host lobby fits on every screen');
console.log('PASS: host lobby is whole for ' + rooms.map(([mode, players]) => `${mode} (${players})`).join(', ') + ' at ' + sizes.map(([w, h, tv]) => `${w}x${h}${tv ? ' TV' : ''}`).join(', '));
