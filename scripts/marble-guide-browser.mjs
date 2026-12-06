// Real navigation, media and authoritative room updates. The optional local
// guide must never start a race, overlap it, or route into ordinary quiz setup.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { homeLauncherModes } from '../public/home-launcher.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const output = process.env.SCREENSHOT_DIR || await mkdtemp(join(tmpdir(), 'jambaloop-marble-guide-'));
await mkdir(output, {recursive:true});
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox', '--disable-dev-shm-usage', '--disable-webgl']});
const errors = [];
const contexts = [];
let session;

async function screen(options = {}, saved) {
  const context = await browser.newContext({viewport:{width:1280, height:720}, ...options});
  contexts.push(context);
  if (saved) await context.addInitScript(saved => sessionStorage.setItem('quizmas-session', JSON.stringify(saved)), saved);
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  return page;
}
async function post(path, body, key) {
  const response = await fetch(site + '/api/rooms' + path, {method:'POST',
    headers:{'content-type':'application/json', ...(key ? {'x-game-key':key} : {})}, body:JSON.stringify(body)});
  assert.ok(response.ok, `${path}: HTTP ${response.status}`);
  return response.json();
}
async function reachable(page, selector) {
  const result = await page.locator(selector).evaluate(element => {
    const box = element.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return {width:box.width, height:box.height, inside:box.left >= 0 && box.top >= 0 && box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1,
      reachable:Boolean(hit && element.contains(hit))};
  });
  assert.ok(result.inside && result.reachable && result.width >= 44 && result.height >= 44, `${selector}: ${JSON.stringify(result)}`);
}
const movieRequests = page => {
  const requests = [];
  page.on('request', request => { if (new URL(request.url()).pathname === '/videos/marble.mp4') requests.push(request); });
  return requests;
};

async function writtenGuide(page) {
  // Gravity edition (6 December 2026): the recorded film describes boosts and
  // jumps, so it is withdrawn (public/outdated-recordings.js) and How to play
  // opens the written guide straight away, with no film button.
  await page.locator('[data-marble-text-guide]').waitFor();
  assert.equal(await page.locator('.marble-guide-root video').count(), 0, 'no film element');
  assert.equal(await page.locator('[data-guide-film]').count(), 0, 'no button offers the withdrawn film');
  assert.match(await page.locator('[data-marble-text-guide]').innerText(), /watch gravity do the rest/i);
  assert.doesNotMatch(await page.locator('[data-marble-text-guide]').innerText(), /boost|jump/i);
}

try {
  const shelf = await screen();
  const early = movieRequests(shelf);
  await shelf.goto(site, {waitUntil:'networkidle'});
  await shelf.locator('.carousel-card').first().waitFor();
  // The real opening ident owns keyboard input until it closes. Browsing must
  // start from the visible shelf, not send arrows through an open modal.
  await shelf.locator('.brand-intro').waitFor({state:'detached'});
  await shelf.locator('.carousel-card[aria-current="true"]').focus();
  const marbleAt = homeLauncherModes().findIndex(([id]) => id === 'marble');
  for (let step = 0; step < marbleAt; step++) await shelf.keyboard.press('ArrowRight');
  await shelf.waitForFunction(() => document.querySelector('.carousel-card[aria-current="true"]')?.dataset.mode === 'marble');
  assert.equal(await shelf.locator('.carousel-info [data-action="party"], .carousel-info [data-action="carousel-voice"]').count(), 0);
  assert.equal(early.length, 0, 'browsing the Marble poster is silent and does not fetch its film');
  await shelf.screenshot({path:join(output, 'marble-home-shelf.png'), animations:'disabled'});
  assert.match(await shelf.locator('.carousel-info [data-launcher-route]').innerText(), /Host game/);
  await shelf.locator('.carousel-info [data-launcher-practice]').click();
  await shelf.waitForURL(url => url.pathname === '/marble-preview/');
  await shelf.locator('#ball-picker button').first().waitFor();
  await reachable(shelf, '[data-marble-guide]');
  assert.equal(early.length, 0, 'entering practice does not automatically start narration');
  await shelf.locator('[data-marble-guide]').click();
  await writtenGuide(shelf);
  await shelf.screenshot({path:join(output, 'marble-guide-tv.png')});
  await shelf.keyboard.press('Escape');
  await shelf.locator('.marble-guide-root').waitFor({state:'detached'});
  assert.ok(await shelf.locator('[data-marble-guide]').evaluate(button => button === document.activeElement), 'Escape restores the opening control');
  await shelf.locator('#start').click();
  await shelf.waitForFunction(() => document.body.dataset.phase === 'racing');
  assert.ok(await shelf.locator('[data-marble-guide]').isDisabled(), 'practice cannot open the guide over its race');
  assert.equal(early.length, 0, 'the withdrawn film is never fetched');
  await shelf.close();
  console.log('PASS: the shelf keeps solo practice secondary; How to play opens the written gravity guide and closes cleanly.');

  const gallery = await screen();
  await gallery.goto(site, {waitUntil:'networkidle'});
  await gallery.locator('[data-action="carousel-view"]').click();
  const tile = gallery.locator('.game-tile[data-mode="marble"]');
  await reachable(gallery, '.game-tile[data-mode="marble"]');
  const square = await tile.boundingBox();
  assert.ok(Math.abs(square.width - square.height) <= 1, 'Marble uses the same square library tile');
  await gallery.screenshot({path:join(output, 'marble-home-gallery.png'), animations:'disabled'});
  await tile.click();
  await gallery.waitForURL(url => url.pathname === '/marble-preview/room.html');
  await gallery.locator('#host-room').waitFor();
  await gallery.evaluate(() => document.fonts.ready);
  await gallery.screenshot({path:join(output, 'marble-room-intro.png'), animations:'disabled'});
  await gallery.close();

  for (const [width, height] of [[320,568],[390,844]]) {
    const invited = await screen({viewport:{width,height}, isMobile:true, hasTouch:true});
    const plates = new Set();
    invited.on('request', request => plates.add(new URL(request.url()).pathname));
    await invited.goto(site + '/marble-preview/room.html?room=654321', {waitUntil:'load'});
    await invited.evaluate(() => document.fonts.ready);
    await reachable(invited, '#join-room');
    assert.ok(plates.has('/marble-preview/marble-hero-phone.webp'), 'invited phone uses the compact artwork');
    assert.ok(!plates.has('/marble-preview/marble-hero.webp'), 'phone does not request the TV artwork');
    await invited.locator('#join-name').focus();
    await invited.setViewportSize({width, height:380});
    await reachable(invited, '#join-room');
    await invited.close();
  }

  const phone = await screen({viewport:{width:390, height:844}, isMobile:true, hasTouch:true});
  await phone.goto(site, {waitUntil:'networkidle'});
  await phone.locator('[data-action="phone-browse"]').click();
  await reachable(phone, '.game-tile[data-mode="marble"]');
  await phone.screenshot({path:join(output, 'marble-home-phone.png'), animations:'disabled'});
  await phone.locator('.game-tile[data-mode="marble"]').click();
  await phone.waitForURL(url => url.pathname === '/marble-preview/room.html');
  await reachable(phone, '[data-marble-guide]');
  await phone.locator('[data-marble-guide]').click();
  await writtenGuide(phone);
  await reachable(phone, '.guide-head [data-guide-close]');
  await phone.screenshot({path:join(output, 'marble-guide-phone.png')});
  await phone.locator('[data-guide-close]').first().click();
  await phone.locator('.marble-guide-root').waitFor({state:'detached'});
  await phone.close();
  console.log('PASS: desktop gallery and first phone page expose a real, reachable square Marble tile.');

  const reduced = await screen({reducedMotion:'reduce'});
  const reducedRequests = movieRequests(reduced);
  await reduced.goto(site + '/marble-preview/', {waitUntil:'networkidle'});
  await reduced.locator('[data-marble-guide]').click();
  await writtenGuide(reduced);
  assert.equal(reducedRequests.length, 0, 'reduced motion starts with readable rules');
  await reduced.keyboard.press('Escape');
  await reduced.locator('.marble-guide-root').waitFor({state:'detached'});
  await reduced.close();
  console.log('PASS: reduced motion gets the same written guide; the withdrawn film is not requested.');

  const created = await post('', {mode:'classic', category:'mixed', count:5, seconds:20, marblePreview:true});
  session = {code:created.code, key:created.host, host:true};
  assert.ok(session.code && session.key);
  const initial = await (await fetch(site + '/api/rooms/' + session.code + '/marble', {headers:{'x-game-key':session.key}})).json();
  const racers = [];
  for (let id = 0; id < 2; id++) {
    const joined = await post('/' + session.code + '/join', {name:'Guide racer ' + id});
    await post('/' + session.code + '/marble/pick', {heat:initial.heat, id}, joined.key);
    racers.push(joined);
  }
  const host = await screen({}, session);
  const guest = await screen({viewport:{width:320, height:568}, isMobile:true, hasTouch:true},
    {code:session.code, key:racers[0].key, host:false});
  for (const [index, page] of [host, guest].entries()) {
    await page.goto(site + '/marble-preview/room.html?room=' + session.code, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => document.querySelector('main').dataset.phase === 'lobby');
    await page.screenshot({path:join(output, 'marble-room-header-' + (index ? 'phone' : 'tv') + '.png')});
    await reachable(page, '[data-marble-guide]');
    await reachable(page, '#room-safety');
    assert.equal(await page.getByRole('button', {name:'Room safety',exact:true}).count(), 1);
    await page.locator('[data-marble-guide]').click();
    await writtenGuide(page);
  }
  // A different controller starts the real server heat while both written
  // guides are open. Polling must dismiss them without another gesture.
  await post('/' + session.code + '/marble/start', {heat:initial.heat}, session.key);
  for (const [index, page] of [host, guest].entries()) {
    await page.waitForFunction(() => document.querySelector('main').dataset.phase === 'racing');
    await page.locator('.marble-guide-root').waitFor({state:'detached'});
    assert.ok(await page.locator('[data-marble-guide]').isDisabled());
  }
  await guest.locator('#phone-lane:not([hidden])').waitFor();
  assert.equal(await guest.locator('#boost, #jump, #phone-lane button').count(), 0, 'the racing phone only watches');
  assert.deepEqual(errors, []);
  console.log('PASS: authoritative race start closes both guides; the racing phone watches with no buttons.');
} finally {
  if (session) {
    const response = await fetch(site + '/api/rooms/' + session.code + '/marble', {headers:{'x-game-key':session.key}}).catch(() => null);
    if (response?.ok) {
      const race = await response.json();
      await post('/' + session.code + '/marble/exit', {heat:race.heat}, session.key).catch(() => {});
    }
  }
  await Promise.all(contexts.map(context => context.close()));
  await browser.close();
}
