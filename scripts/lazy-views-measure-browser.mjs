// From Start to the first game frame, and from opening a game in progress to its first frame (lazy game views,
// 6 December 2026). Network throttled to Chrome DevTools' "Fast 3G", as scripts/load-measure-browser.mjs.
//
// For each mode, a fresh browser (empty cache) per screen:
//   start   the TV (Fire TV profile) or a player's phone opens the room's lobby and settles (its prefetch, if any,
//           finishes), then the game is started through the room API; time until the screen draws the game itself
//           (not the lobby, not a holding frame)
//   cold    a phone whose page is opened for the first time while the game is already running (a player joining
//           late or reopening the tab): time from navigation to the game's first frame
// Prints one JSON line per measurement. Usage:
//   SITE=http://127.0.0.1:32051 CHROME_BIN=... node scripts/lazy-views-measure-browser.mjs [--no-throttle] [modes…]
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {isEstimateShow, minimumPlayers, questionCounts} from '../public/game-config.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const throttle = !process.argv.includes('--no-throttle');
const chosen = process.argv.slice(2).filter(arg => !arg.startsWith('--'));
const list = chosen.length ? chosen : ['bank', 'bloodmoon', 'relicriot', 'tracks', 'classic'];
const presence = new AbortController();
const browser = await chromium.launch({headless:true, executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome', args:['--no-sandbox','--disable-dev-shm-usage']});
const fireAgent = 'Mozilla/5.0 (Linux; Android 9; AFTKA Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 Chrome/120.0.6099.230 Safari/537.36';
const screens = {
  tv: {viewport:{width:960,height:540}, deviceScaleFactor:2, isMobile:true, hasTouch:false, userAgent:fireAgent},
  phone: {viewport:{width:390,height:844}, isMobile:true, hasTouch:true},
};
const frame = host => `section.game.${host ? 'host-screen' : 'player-only'}:not([data-phase="lobby"]):not([data-phase="waiting"])`;

async function room(request, mode) {
  const format = isEstimateShow(mode) ? 'estimate' : 'choice';
  const setup = {mode, format, category:'mixed', count:questionCounts(mode, format, 'mixed')[0], seconds:0,
    ...(['board', 'tracks', 'showdown'].includes(mode) ? {playStyle:'teams', teamCount:2} : {playStyle:'individual'})};
  const created = await request.post(site + '/api/rooms', {data:setup});
  assert.equal(created.status(), 201, mode + ': ' + await created.text());
  const {code, host} = await created.json();
  const keys = [];
  for (let i = 0; i <= Math.max(3, minimumPlayers(mode)); i++) {
    const joined = await request.post(site + '/api/rooms/' + code + '/join', {data:{name:'Player ' + (i + 1)}});
    assert.equal(joined.status(), 201, await joined.text());
    keys.push((await joined.json()).key);
  }
  // Keep the other seats connected (a seat with no live stream drops out of the count needed to start).
  // Each stream is read and thrown away: an unread stream fills up, and the server then counts that seat as gone.
  for (const key of keys.slice(1)) fetch(site + '/api/rooms/' + code + '/live', {headers:{'x-game-key':key}, signal:presence.signal})
    .then(response => response.body?.pipeTo(new WritableStream())).catch(() => {});
  const start = async () => {
    const started = await request.post(site + '/api/rooms/' + code + '/advance', {headers:{'x-game-key':host}, data:{phase:'lobby', index:0, game:1}});
    assert.equal(started.status(), 204, mode + ' start: ' + await started.text());
  };
  return {code, host, keys, start};
}

async function throttled(context, page) {
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  if (throttle) await cdp.send('Network.emulateNetworkConditions', {offline:false, latency:562.5, downloadThroughput:180000, uploadThroughput:84375});
  let last = Date.now(), scripts = 0;
  cdp.on('Network.requestWillBeSent', event => { last = Date.now(); if (event.type === 'Script') scripts++; });
  cdp.on('Network.loadingFinished', () => { last = Date.now(); });
  // Quiet for two seconds (the room's live stream stays open and is not counted).
  const settle = async () => { while (Date.now() - last < 2000) await new Promise(resolve => setTimeout(resolve, 200)); };
  return {settle, scripts: () => scripts};
}

async function measureStart(mode, screen) {
  const context = await browser.newContext({...screens[screen], reducedMotion:'reduce'});
  try {
    const r = await room(context.request, mode);
    const host = screen === 'tv';
    await context.addInitScript(({code, key, host}) => {
      sessionStorage.setItem('quizmas-session', JSON.stringify({code, key, host}));
      sessionStorage.setItem('jambaloop-welcomed', code);
    }, {code:r.code, key:host ? r.host : r.keys[0], host});
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const net = await throttled(context, page);
    await page.goto(site, {waitUntil:'commit', timeout:120000});
    await page.locator(`section.game.${host ? 'host-screen' : 'player-only'}[data-phase="lobby"]`).waitFor({timeout:120000});
    await net.settle();
    const before = net.scripts();
    const t0 = Date.now();
    await r.start();
    await page.locator(frame(host)).first().waitFor({timeout:120000});
    const ms = Date.now() - t0;
    await net.settle();
    return {mode, screen, measure:'start', throttle, ms, scriptsInLobby:before, scriptsAfterStart:net.scripts() - before, errors};
  } finally { await context.close(); }
}

async function measureCold(mode) {
  const context = await browser.newContext({...screens.phone, reducedMotion:'reduce'});
  try {
    const r = await room(context.request, mode);
    await r.start();
    await context.addInitScript(({code, key}) => {
      sessionStorage.setItem('quizmas-session', JSON.stringify({code, key, host:false}));
      sessionStorage.setItem('jambaloop-welcomed', code);
    }, {code:r.code, key:r.keys[0]});
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const net = await throttled(context, page);
    const t0 = Date.now();
    await page.goto(site, {waitUntil:'commit', timeout:120000});
    await page.locator(frame(false)).first().waitFor({timeout:120000});
    const ms = Date.now() - t0;
    await net.settle();
    return {mode, screen:'phone', measure:'cold', throttle, ms, scripts:net.scripts(), errors};
  } finally { await context.close(); }
}

try {
  for (const mode of list) {
    for (const screen of ['tv', 'phone']) console.log(JSON.stringify(await measureStart(mode, screen)));
    console.log(JSON.stringify(await measureCold(mode)));
  }
} finally {
  presence.abort();
  await browser.close();
}
