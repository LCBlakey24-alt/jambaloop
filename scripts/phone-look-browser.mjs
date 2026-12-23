// The shared phone screens beside the TV's own (phone look audit, 16 December 2026).
//
// Captures the screens every game shares on a phone at 320x568, 390x844 and 844x390, and the matching TV at
// 1280x720: the phone home, the join pop-up (code and name), a wrong code, the player's and the captain's lobby,
// the captain's Settings, the lobby of a game with its own colours, and the reconnecting strip. Each phone
// capture is checked: no sideways scroll, every visible button inside the screen's width, the lobby's main
// buttons on screen, and every enabled button, link or summary in the room at least 44px tall.
//
//   CHROME_BIN=... SITE=http://127.0.0.1:PORT node scripts/phone-look-browser.mjs [--out=dir]
// Screenshots go to browser-screenshots/phone-look/ (ignored by git).
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const out = process.argv.find(arg => arg.startsWith('--out='))?.slice(6) || 'browser-screenshots/phone-look';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const problems = [];
const sizes = [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 844, height: 390 }];
const tag = size => size.width + 'x' + size.height;

const api = await browser.newContext();
const call = async (path, key, data) => {
  const response = data === undefined ? await api.request.get(site + '/api/rooms' + path, { headers: key ? { 'x-game-key': key } : {} })
    : await api.request.post(site + '/api/rooms' + path, { headers: key ? { 'x-game-key': key } : {}, data });
  assert.ok(response.ok(), path + ': ' + response.status() + ' ' + await response.text());
  return response.status() === 204 ? undefined : response.json();
};
const newRoom = async (settings = { mode: 'classic', category: 'mixed', count: 5, seconds: 20, format: 'choice' }) => {
  const room = await call('', undefined, settings);
  const players = [];
  for (const name of ['Bartholomew Featherstone', 'Jo', 'Persephone Wyndham-Hayes']) players.push(await call('/' + room.code + '/join', undefined, { name }));
  const snaps = await Promise.all(players.map(p => call('/' + room.code, p.key)));
  const captain = players[snaps.findIndex(s => s.isCaptain)] ?? players[0];
  const ordinary = players.find(p => p !== captain);
  return { ...room, captain, ordinary };
};

// What a phone screen shows: a sideways scroll, controls past the edges, main controls below the fold, small targets.
async function check(page, name, { fold = [] } = {}) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const report = await page.evaluate(fold => {
    const shown = el => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; for (let n = el; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return false; } return !el.closest('[hidden],[aria-hidden="true"]'); };
    const label = el => (el.getAttribute('aria-label') || el.textContent).trim().replace(/\s+/g, ' ').slice(0, 30) || el.id || el.tagName;
    const scope = document.querySelector('dialog[open]') ?? document.querySelector('section.game') ?? document.querySelector('.phone-home') ?? document.body;
    const controls = [...scope.querySelectorAll('button:not([disabled]), a[href], summary, input:not([type="hidden"]), select')].filter(shown);
    return {
      sideways: document.scrollingElement.scrollWidth > innerWidth + 1,
      outside: controls.filter(el => { const r = el.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1; }).map(label),
      // This server opens every game, twice as many as a player's wall holds: that wall is measured in lobby-picker-browser.mjs.
      small: controls.filter(el => !el.matches('input[type="checkbox"], input[type="radio"], .picker-tile') && el.getBoundingClientRect().height < 43.5)
        .map(el => label(el) + ' ' + Math.round(el.getBoundingClientRect().height) + 'px'),
      // A control cut off by a panel that clips its overflow (the page itself may not scroll, but the
      // control still loses its edge, as the final standings' scores did at 320px).
      clipped: controls.filter(el => {
        const r = el.getBoundingClientRect();
        for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
          const s = getComputedStyle(n);
          if (!/hidden|clip|auto|scroll/.test(s.overflowX)) continue;
          if (/auto|scroll/.test(s.overflowX)) return false;
          const box = n.getBoundingClientRect();
          return r.right > box.right + 1 || r.left < box.left - 1;
        }
        return false;
      }).map(label),
      // A dropdown too narrow for its chosen option's words, so they are cut short (second batch, 16 December
      // 2026: Settings at 320px read "20 second:"). The words are measured with the dropdown's own font.
      cut: controls.filter(el => el.matches('select') && el.selectedOptions[0]).filter(el => {
        const s = getComputedStyle(el), context = document.createElement('canvas').getContext('2d');
        context.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
        // A native dropdown draws its arrow inside the content box (about 20px in Chromium).
        const room = el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - (s.appearance === 'none' ? 0 : 20);
        return context.measureText(el.selectedOptions[0].text.trim()).width > room + 1;
      }).map(el => (el.labels?.[0]?.firstChild?.textContent?.trim() || el.name || 'dropdown') + ' "' + el.selectedOptions[0].text.trim() + '"'),
      // A must-reach control is below the fold, above the top, or covered/clipped where a thumb would tap it.
      below: fold.flatMap(selector => [...document.querySelectorAll(selector)].filter(shown).filter(el => {
        const r = el.getBoundingClientRect();
        if (r.bottom > innerHeight + 1 || r.top < -1) return true;
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return !hit || !(el === hit || el.contains(hit));
      }).map(label)),
    };
  }, fold);
  for (const [kind, list] of Object.entries(report)) {
    if (kind === 'sideways') { if (list) problems.push(name + ': the page scrolls sideways'); continue; }
    for (const item of [...new Set(list)]) problems.push(`${name}: ${kind} ${item}`);
  }
  await page.screenshot({ path: `${out}/${name}.png` });
}

const phone = async (size, session) => {
  const context = await browser.newContext({ viewport: size, isMobile: true, hasTouch: true, reducedMotion: 'reduce', deviceScaleFactor: 1 });
  if (session) await context.addInitScript(({ code, key }) => { sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: false })); sessionStorage.setItem('jambaloop-welcomed', code); }, session);
  else await context.addInitScript(() => sessionStorage.setItem('jambaloop-welcomed', 'skip'));
  const page = await context.newPage();
  page.on('pageerror', error => problems.push(tag(size) + ' page error: ' + error.message));
  return page;
};
const tv = async (session) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  await context.addInitScript(({ session }) => {
    localStorage.setItem('jambaloop-screen', 'tv');
    if (session) { sessionStorage.setItem('quizmas-session', JSON.stringify({ code: session.code, key: session.key, host: true })); sessionStorage.setItem('jambaloop-welcomed', session.code); }
  }, { session });
  const page = await context.newPage();
  await page.goto(site + '/?tv', { waitUntil: 'domcontentloaded' });
  return page;
};

try {
  // The TV's matching screens: its home and its lobby (classic and a game with its own colours).
  const classic = await newRoom();
  const fork = await newRoom({ mode: 'tracks', category: 'mixed', count: 3, seconds: 0, format: 'choice' });
  for (const [name, session] of [['tv-home', null], ['tv-lobby-classic', { code: classic.code, key: classic.host }], ['tv-lobby-tracks', { code: fork.code, key: fork.host }]]) {
    const page = await tv(session);
    await page.waitForTimeout(3500);
    await page.screenshot({ path: `${out}/${name}-1280x720.png` });
    await page.context().close();
  }

  for (const size of sizes) {
    const t = tag(size);
    // 1. The phone home.
    const home = await phone(size);
    await home.goto(site, { waitUntil: 'domcontentloaded' });
    await home.locator('.phone-home #home-room-code').waitFor({ timeout: 15000 });
    await home.locator('.brand-intro').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    await check(home, `home-${t}`, { fold: ['#home-join-form [type="submit"]'] });
    // 2. The join pop-up (code and name), then a code that is not a room: the error in the pop-up.
    await home.goto(site + '/?join=999999', { waitUntil: 'domcontentloaded' });
    await home.locator('dialog[open] #join-room-code').waitFor({ timeout: 10000 });
    await home.locator('#join-room-code').fill('999999');
    await home.locator('#join-player-name').fill('Bartholomew Featherstone');
    // The field being typed in stays in sight: not under the pop-up's sticky Join button.
    await home.locator('#join-player-name').evaluate(el => { el.blur(); el.focus(); });
    await check(home, `join-${t}`, { fold: ['#join-player-name'] });
    await home.locator('.join-room-submit').tap();
    await home.waitForFunction(() => document.querySelector('dialog[open] .error')?.textContent.trim(), null, { timeout: 8000 }).catch(() => problems.push(t + ': no error for a wrong code'));
    await check(home, `join-error-${t}`);
    await home.context().close();

    // 3. The lobby, as an ordinary player and as the captain; then the captain's Settings.
    const player = await phone(size, { code: classic.code, key: classic.ordinary.key });
    await player.goto(site, { waitUntil: 'domcontentloaded' });
    await player.locator('.hand-lobby').waitFor({ timeout: 15000 });
    await check(player, `lobby-player-${t}`);
    // 4. Reconnecting: the strip under the bar.
    await player.context().setOffline(true);
    await player.evaluate(() => dispatchEvent(new Event('offline')));
    await player.locator('#reconnect-status:not([hidden])').waitFor({ timeout: 5000 }).catch(() => problems.push(t + ': no reconnect strip'));
    await check(player, `reconnect-${t}`);
    await player.context().close();

    const captain = await phone(size, { code: classic.code, key: classic.captain.key });
    await captain.goto(site, { waitUntil: 'domcontentloaded' });
    await captain.locator('.hand-lobby [data-action="advance"]').waitFor({ timeout: 15000 });
    await check(captain, `lobby-captain-${t}`, { fold: ['.hand-lobby [data-action="advance"]'] });
    await captain.locator('.hand-lobby [data-action="configure"]').tap();
    await captain.locator('dialog[open] form').waitFor({ timeout: 8000 });
    await check(captain, `settings-${t}`);
    await captain.context().close();

    // 4b. The captain's game picker (Change game), in a room of its own because it moves the whole room on.
    const shelf = await newRoom();
    const picker = await phone(size, { code: shelf.code, key: shelf.captain.key });
    await picker.goto(site, { waitUntil: 'domcontentloaded' });
    await picker.locator('.hand-lobby [data-action="picker-open"]').tap();
    await picker.locator('[data-picker-phone] .picker-tile[aria-current="true"]').waitFor({ timeout: 10000 });
    await check(picker, `picker-captain-${t}`, { fold: ['[data-picker-phone] .picker-tile[aria-current="true"]', '[data-picker-phone] [data-action="picker-play"]'] });
    await picker.context().close();

    // 5. A game with its own identity in the lobby.
    const forkPhone = await phone(size, { code: fork.code, key: fork.ordinary.key });
    await forkPhone.goto(site, { waitUntil: 'domcontentloaded' });
    await forkPhone.locator('.hand-lobby').waitFor({ timeout: 15000 });
    await check(forkPhone, `lobby-tracks-${t}`);
    await forkPhone.context().close();
  }
} finally {
  await browser.close();
}
if (problems.length) { console.error('FAIL: ' + problems.length + ' phone look findings\n  ' + problems.join('\n  ')); process.exit(1); }
console.log('PASS: the shared phone screens fit 320x568, 390x844 and 844x390, with 44px targets and nothing past the edges');
