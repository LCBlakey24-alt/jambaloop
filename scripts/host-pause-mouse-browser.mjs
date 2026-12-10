// A laptop host can click Pause timer. Found on 9 December 2026: in the games whose timer sits in a strip across
// the top of the host's screen (Catch Up, Top Answers, Rare Find, Brain Ladder, More or Less and the party games),
// moving the mouse brings the room's controls down over that strip. They covered Pause timer: all but 24px of it
// in a 1280px window and more than half at 1366px, for as long as the mouse kept moving.
//   CHROME_BIN=... SITE=http://127.0.0.1:PORT node scripts/host-pause-mouse-browser.mjs [mode ...]
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { queuedSettings } from '../public/night-settings.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const only = process.argv.slice(2);
await mkdir('browser-screenshots', { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const api = async (path, { body, key } = {}) => {
  const response = await fetch(site + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { ...(key ? { 'x-game-key': key } : {}), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
};
const pause = ms => new Promise(done => setTimeout(done, ms));
const sizes = [[1280, 720], [1366, 768], [1440, 900]];
const problems = [];
let checked = 0;

// Catch Up's leg is always timed; the others have optional timers, switched on here as a host would in the settings.
const timers = { catchup: undefined, topanswers: { poll: 30, guess: 30 }, brain: { answer: 30 }, moreless: { answer: 30 }, rare: { write: 30 } };
for (const mode of Object.keys(timers).filter(mode => !only.length || only.includes(mode))) {
  for (const [width, height] of sizes) {
    // A room of its own for each size: the click really pauses the game.
    const created = await api('', { body: { ...queuedSettings(mode, 'club'), ...(timers[mode] ? { phaseTimers: timers[mode] } : {}), seenQuestions: [] } });
    assert.equal(created.status, 201, 'room for ' + mode + ': ' + JSON.stringify(created.body));
    const { code, host } = created.body;
    for (const name of ['Ada', 'Bo', 'Cy']) assert.equal((await api('/' + code + '/join', { body: { name, seenQuestions: [] } })).status, 201);
    const state = async () => (await api('/' + code, { key: host })).body;
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    await context.addInitScript(({ code, key }) => { sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: true })); sessionStorage.setItem('jambaloop-welcomed', code); }, { code, key: host });
    const page = await context.newPage();
    await page.goto(site + '/');
    const button = page.locator('.host-screen.immersive > .phase-timer-bar [data-action="clock"]');
    // Step on from the lobby until the timer strip, with its Pause timer, is on the screen.
    let found = false;
    for (let i = 0; i < 12 && !found; i++) {
      const s = await state();
      if (s.phase === 'finished') break;
      found = await button.waitFor({ timeout: 2500 }).then(() => true, () => false);
      if (!found) await api('/' + code + '/advance', { key: host, body: { game: s.game, index: s.index, phase: s.phase, lobbyVersion: s.lobbyVersion } });
    }
    const label = `${mode}, laptop ${width}x${height}`;
    if (!found) { problems.push({ label, found: ['no Pause timer strip was shown'] }); await context.close(); continue; }
    checked++;
    // Bring the mouse to the button the way a hand does: across the screen, in steps. Each move shows the room's bar.
    const box = await button.boundingBox();
    const target = { x: box.x + box.width * 0.3, y: box.y + box.height / 2 };
    await page.mouse.move(width / 2, height / 2);
    await page.mouse.move(target.x, target.y, { steps: 12 });
    await page.waitForTimeout(500);
    const seen = await page.evaluate(({ x, y }) => {
      const out = [];
      const button = document.querySelector('.host-screen.immersive > .phase-timer-bar [data-action="clock"]');
      const bar = document.querySelector('.host-screen.immersive > .game-top');
      if (!document.body.classList.contains('tv-chrome-visible')) out.push('moving the mouse did not show the room’s controls');
      const b = button.getBoundingClientRect();
      for (const px of [b.left + 6, b.left + b.width * 0.3, b.left + b.width / 2, b.right - 6]) {
        const top = document.elementFromPoint(px, b.top + b.height / 2);
        if (!button.contains(top)) { out.push(`Pause timer is covered at ${Math.round(px - b.left)}px of ${Math.round(b.width)}px by ${String(top?.className || top?.tagName).split(' ').slice(0, 2).join('.')}`); break; }
      }
      // The room's own controls stay whole and on the screen too.
      const r = bar.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) out.push('the room’s controls are off the screen');
      for (const control of bar.querySelectorAll('button')) {
        const c = control.getBoundingClientRect();
        if (c.width < 2) continue;
        const top = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2);
        if (!control.contains(top)) { out.push('a room control is covered: ' + control.textContent.trim()); break; }
      }
      return out;
    }, target);
    await page.mouse.click(target.x, target.y);
    const paused = await (async () => { for (let i = 0; i < 20; i++) { if ((await state()).pausedAt) return true; await pause(150); } return false; })();
    if (!paused) seen.push('a click on Pause timer did not pause the game');
    if (seen.length) { problems.push({ label, found: seen }); await page.screenshot({ path: `browser-screenshots/host-pause-mouse-${mode}-${width}x${height}.png` }); }
    await context.close();
  }
}
await browser.close();
for (const problem of problems) console.log('PROBLEM', problem.label + '\n   ' + problem.found.join('\n   '));
assert.equal(problems.length, 0, 'a mouse reaches Pause timer on the host');
assert.ok(checked >= 3, 'the strip was found and checked');
console.log(`PASS: a mouse reaches and clicks Pause timer under the room’s controls (${checked} screens)`);
