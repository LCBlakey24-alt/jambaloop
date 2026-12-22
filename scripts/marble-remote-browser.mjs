// Exercise actual D-pad focus. locator.press('Enter') would focus the requested
// control for us and miss a page that cannot be navigated with a TV remote.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const output = process.env.SCREENSHOT_DIR || await mkdtemp(join(tmpdir(),'jambaloop-marble-remote-'));
await mkdir(output,{recursive:true});
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage','--disable-webgl']});
const errors = [];
const fireAgent = 'Mozilla/5.0 (Linux; Android 9; AFTKA Build/PS7633) AppleWebKit/537.36 Silk/120.4.1 Chrome/120 Safari/537.36';
const focusMatches = (page,selector) => page.evaluate(selector => document.activeElement?.matches(selector),selector);

async function downTo(page,selector) {
  for (let step=0; step<8 && !await focusMatches(page,selector); step++) await page.keyboard.press('ArrowDown');
  assert.ok(await focusMatches(page,selector),'D-pad down did not reach '+selector);
}
async function tvLayout(page,label) {
  await page.waitForFunction(() => document.documentElement.classList.contains('tv-screen') && innerWidth === 1280);
  assert.equal(await page.locator('meta[name="viewport"]').getAttribute('content'),'width=1280');
  const bounds = await page.evaluate(() => ({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth}));
  assert.ok(bounds.height >= 700 && bounds.scrollWidth <= bounds.width + 1,label+' must keep the TV layout');
}
async function post(path,body,key) {
  const response = await fetch(site+'/api/rooms'+path,{method:'POST',headers:{'content-type':'application/json',...(key ? {'x-game-key':key} : {})},body:JSON.stringify(body)});
  assert.ok(response.ok,`${path}: HTTP ${response.status}`);
  return response.json();
}

let session;
try {
  const tv = await (await browser.newContext({viewport:{width:960,height:540},deviceScaleFactor:2,isMobile:true,hasTouch:false,userAgent:fireAgent})).newPage();
  tv.on('pageerror',error => errors.push(error.message));
  const soundFetches = [];
  tv.on('request',request => { if (new URL(request.url()).pathname.endsWith('/room-audio.js')) soundFetches.push(request.url()); });
  await tv.goto(site+'/marble-preview/',{waitUntil:'domcontentloaded'});
  await tv.locator('#ball-picker button').first().waitFor();
  await tvLayout(tv,'Practice');
  await tv.keyboard.press('ArrowDown');
  assert.ok(await focusMatches(tv,'#home-link'),'the first directional press establishes focus');
  await tv.keyboard.press('ArrowRight');
  assert.ok(await focusMatches(tv,'#room-link'));
  await downTo(tv,'#ball-picker button');
  const chosen = await tv.evaluate(() => document.activeElement.dataset.ball);
  await tv.keyboard.press('Enter');
  assert.equal(await tv.locator('#ball-picker [aria-pressed="true"]').getAttribute('data-ball'),chosen);
  await downTo(tv,'#start');
  assert.equal(await tv.evaluate(() => getComputedStyle(document.activeElement).outlineWidth),'4px');
  await tv.screenshot({path:join(output,'marble-fire-tv-remote-grid.png')});
  await tv.keyboard.press('Enter');
  // Gravity edition (6 December 2026): nothing to press once the gate opens.
  // Focus moves to the standings so the remote is not left on a vanished button.
  await tv.locator('body[data-phase="racing"]').waitFor();
  assert.ok(await focusMatches(tv,'#grid'),'focus moves to the standings when the race starts');
  assert.equal(await tv.locator('#boost, #jump, .drive-controls').count(),0,'no race controls on the TV');
  await tv.screenshot({path:join(output,'marble-fire-tv-remote-race.png')});
  // Reach the multiplayer link through the header using real keys.
  for (let step=0; step<5 && !await focusMatches(tv,'#room-link'); step++) {
    await tv.keyboard.press(await focusMatches(tv,'#home-link') ? 'ArrowRight' : 'ArrowUp');
  }
  assert.ok(await focusMatches(tv,'#room-link'));
  await tv.keyboard.press('Enter');
  await tv.waitForURL(url => url.pathname.endsWith('/room.html'));
  await tv.locator('#host-room').waitFor();
  await tvLayout(tv,'Multiplayer');
  await tv.keyboard.press('ArrowDown');
  await tv.keyboard.press('ArrowRight');
  assert.ok(await focusMatches(tv,'#practice'));
  await downTo(tv,'#host-room');
  await tv.keyboard.press('Enter');
  await tv.locator('#room:not([hidden]) #qr').waitFor();
  session = await tv.evaluate(() => JSON.parse(sessionStorage.getItem('quizmas-session')));
  assert.ok(session?.host && session.key && session.code);
  assert.equal(await tv.locator('#join-panel #display-join-code').innerText(), session.code);
  assert.ok(await tv.locator('#display-join-code').isVisible());
  const race = await (await fetch(site+'/api/rooms/'+session.code+'/marble',{headers:{'x-game-key':session.key}})).json();
  assert.ok(await tv.locator('#start').isDisabled(), 'an empty grid cannot start');
  const joined = await post('/'+session.code+'/join',{name:'Solo racer'});
  await post('/'+session.code+'/marble/pick',{heat:race.heat,id:0},joined.key);
  await tv.waitForFunction(() => !document.querySelector('#start').disabled);
  assert.match(await tv.locator('#status').innerText(), /ready to race against five house marbles/i);
  await post('/'+session.code+'/marble/fill',{heat:race.heat,fill:false},session.key);
  await tv.waitForFunction(() => document.querySelector('#start').disabled);
  assert.match(await tv.locator('#status').innerText(), /one more player must pick/i);
  await post('/'+session.code+'/marble/fill',{heat:race.heat,fill:true},session.key);
  await tv.waitForFunction(() => !document.querySelector('#start').disabled);
  await downTo(tv,'#start');
  await tv.keyboard.press('ArrowRight');
  assert.ok(await focusMatches(tv,'#marble-sound'), 'Sound is reachable from Start with the remote');
  assert.equal(soundFetches.length, 0, 'a silent TV has not fetched the sound module');
  await tv.keyboard.press('Enter');
  assert.equal(await tv.locator('#marble-sound').getAttribute('aria-pressed'), 'true');
  for (let wait=0; wait<50 && !soundFetches.length; wait++) await tv.waitForTimeout(100);
  assert.equal(soundFetches.length, 1, 'the Sound press loads the sound module, once');
  await tv.keyboard.press('Enter');
  assert.equal(await tv.locator('#marble-sound').getAttribute('aria-pressed'), 'false');
  await tv.keyboard.press('ArrowLeft');
  assert.ok(await focusMatches(tv,'#start'), 'return from optional Sound to Start');
  await tv.keyboard.press('Enter');
  await tv.waitForFunction(() => document.querySelector('main').dataset.phase === 'racing');
  const started = await (await fetch(site+'/api/rooms/'+session.code+'/marble',{headers:{'x-game-key':session.key}})).json();
  assert.equal(started.racers.filter(row => row.house).length, 5);
  await tv.screenshot({path:join(output,'marble-fire-tv-room.png')});

  const phoneContext = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await phoneContext.addInitScript(() => localStorage.setItem('jambaloop-screen','tv'));
  const phone = await phoneContext.newPage();
  phone.on('pageerror',error => errors.push(error.message));
  await phone.goto(site+'/marble-preview/room.html?room='+session.code,{waitUntil:'domcontentloaded'});
  await phone.locator('#join-name').fill('Phone spectator');
  await phone.locator('#join-room').tap();
  await phone.waitForFunction(() => document.querySelector('main').dataset.role === 'phone');
  assert.deepEqual(await phone.evaluate(() => ({width:innerWidth,tv:document.documentElement.classList.contains('tv-screen')})),{width:390,tv:false});
  await phone.screenshot({path:join(output,'marble-invited-phone.png')});
  assert.deepEqual(errors,[]);
  console.log('PASS: Fire TV practice and multiplayer use the 1280 layout and real D-pad controls; invited touchscreens stay phones.');
} finally {
  if (session) {
    const response = await fetch(site+'/api/rooms/'+session.code+'/marble',{headers:{'x-game-key':session.key}}).catch(() => null);
    if (response?.ok) {
      const race = await response.json();
      await post('/'+session.code+'/marble/exit',{heat:race.heat},session.key).catch(() => {});
    }
  }
  await browser.close();
}
