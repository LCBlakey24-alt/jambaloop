// A first run through the real TV and phone entry points. Drive one captain and
// keep the other seats connected over SSE, including while the phone reloads.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';
import {chooseGame} from './settings-helpers.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const origin = new URL(site);
assert.ok(['localhost','127.0.0.1','[::1]'].includes(origin.hostname), 'Use a local disposable server');
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome', args:['--no-sandbox']});
const live = new AbortController();
const errors = [];
const tv = await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});
const phone = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
const tvSizes = [[1280,720],[1920,1080],[1024,768]];
const phoneSizes = [[390,844],[320,568],[844,390],[568,320]];

async function fit(page, sizes, label, selector) {
  for (const [width, height] of sizes) {
    await page.setViewportSize({width,height});
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const issues = await page.evaluate(selector => {
      const issues = [];
      const targets = document.querySelectorAll(selector);
      if (!targets.length) issues.push('controls missing');
      for (const node of targets) {
        const b = node.getBoundingClientRect();
        const tag = node.dataset.action || node.className;
        if (!b.width || b.left < -1 || b.top < -1 || b.bottom > innerHeight + 1 || b.right > innerWidth + 1) issues.push(tag+' outside screen');
        for (const text of node.querySelectorAll('strong,span')) {
          const line = text.getBoundingClientRect();
          if (line.right > b.right+1 || line.bottom > b.bottom+1 || line.left < b.left-1 || line.top < b.top-1) {
            issues.push(tag+' label overflows');
          }
        }
        const hit = document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
        if (!node.contains(hit)) issues.push(tag+' covered');
        if (node.matches('button') && navigator.maxTouchPoints && Math.min(b.width,b.height)<44) issues.push(tag+' below 44px');
        // Root overflow applies to the viewport, already checked above. The phone
        // shell is fixed, so the HTML element itself has no content height.
        for (let p = node.parentElement; p && p !== document.documentElement; p=p.parentElement) {
          const style = getComputedStyle(p);
          const box = p.getBoundingClientRect();
          if (style.overflowX !== 'visible' && (b.left < box.left-2 || b.right > box.right+2)) issues.push(tag+' clipped horizontally');
          if (style.overflowY !== 'visible' && (b.top < box.top-2 || b.bottom > box.bottom+2)) issues.push(tag+' clipped vertically in '+p.tagName+'.'+p.className+' '+Math.round(box.height));
        }
      }
      if (document.documentElement.scrollWidth > innerWidth+1) issues.push('page wider than screen');
      return issues;
    }, selector);
    await page.screenshot({path:`browser-screenshots/appstore-${label}-${width}.png`});
    if (issues.length) errors.push([label,width,[...new Set(issues)]]);
  }
}
try {
  await mkdir('browser-screenshots',{recursive:true});
  for (const screen of [tv,phone]) screen.on('pageerror', e => errors.push(e.message));
  await tv.goto(site+'/?tv=1',{waitUntil:'domcontentloaded'});
  await tv.locator('[data-action=party]').first().click();
  await tv.locator('[data-gather-tv] .qr').waitFor();
  assert.equal(await tv.locator('[data-action=party-start]').isDisabled(),true);
  const {code,key} = await tv.evaluate(()=>JSON.parse(sessionStorage.getItem('quizmas-session')));
  const url = site+'/api/rooms/'+code;
  const headers = {'x-game-key':key};
  const state = async () => (await tv.request.get(url,{headers})).json();
  const room = await state();
  const invite = new URL(room.joinUrl);
  assert.equal(invite.searchParams.get('join'), code);
  assert.equal(await tv.locator('[data-gather-tv] .qr').getAttribute('src') === room.qr,true);
  // The QR may use a LAN host. Keep this automated browser on the local server.
  await phone.goto(site+invite.pathname+invite.search,{waitUntil:'domcontentloaded'});
  await phone.locator('#join-form input[name=name]').fill('Jules');
  await phone.locator('#join-form button[type=submit]').first().tap();
  await phone.locator('[data-gather-phone] .captain-tag').waitFor();
  const seats = [];
  for (let index=2; index<=30; index++) {
    const r = await tv.request.post(url+'/join',{data:{name:'Player '+index}});
    assert.equal(r.status(),201);
    seats.push(await r.json());
  }
  await keepTestSeatsOnline(site,code,seats,live.signal);
  await tv.locator('.gather-players li').nth(29).waitFor();
  await phone.reload({waitUntil:'domcontentloaded'});
  await phone.locator('[data-gather-phone] .captain-tag').waitFor();
  assert.equal((await state()).playerCount,30);
  await fit(tv,tvSizes,'room-tv','.gather-join .qr, .gather-join .room-code, .gather-players li, .gather-actions button');
  await fit(phone,phoneSizes,'room-phone','[data-gather-phone] button[data-action^=party-]');
  await phone.locator('[data-action=party-start]').tap();
  await tv.locator('[data-picker-tv]').waitFor();
  const select = async mode => {
    const r = await tv.request.post(url+'/browse',{headers,data:{game:room.game,mode}});
    assert.equal(r.status(),204);
    for (const p of [tv,phone]) await p.locator(`.picker-wall[data-centre="${mode}"]`).waitFor();
  };
  await select('bank');
  for (const p of [tv,phone]) assert.match(await p.locator('.picker-kind').textContent(),/30 players · 6 crews/);
  await fit(tv,tvSizes,'shelf-tv','.picker-join .qr, .picker-join .room-code, .picker-room button:not([hidden])');
  // This server opens every game, so its wall holds twice as many tiles as a player ever sees. The tiles of the public
  // wall are measured in lobby-picker-browser.mjs.
  await fit(phone,phoneSizes,'shelf-phone','[data-picker-phone] button:not([hidden]):not(.picker-tile), [data-picker-phone] .picker-name');
  await select('strike');
  assert.match(await phone.locator('.picker-kind').textContent(),/Pin Storm/);
  await chooseGame(phone);
  await tv.locator('.game[data-mode="strike"] [data-action=advance]').first().waitFor();
  assert.equal((await state()).strikeMode,'storm');
  assert.deepEqual(errors,[]);
  console.log('PASS: 30-seat room, real phone join, captain refresh, crew label and Pin Storm on three TV and four phone sizes');
} finally {
  live.abort();
  await browser.close();
}
