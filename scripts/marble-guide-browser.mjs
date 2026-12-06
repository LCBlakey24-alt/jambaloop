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
async function playing(page) {
  await page.waitForFunction(() => {
    const video = document.querySelector('.marble-guide-root video');
    return video && !video.paused && video.currentTime > 0 && Number.isFinite(video.duration);
  }, null, {timeout:20000});
  return page.locator('.marble-guide-root video').elementHandle();
}
async function released(handle) {
  assert.ok(await handle.evaluate(video => !video.isConnected && video.paused && !video.querySelector('source') && !video.getAttribute('src')),
    'closing the guide pauses and releases its media');
}
const movieRequests = page => {
  const requests = [];
  page.on('request', request => { if (new URL(request.url()).pathname === '/videos/marble.mp4') requests.push(request); });
  return requests;
};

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
  const firstVideo = await playing(shelf);
  const caption = shelf.locator('.marble-guide-root track');
  assert.equal(await caption.getAttribute('src'), '/videos/marble.vtt');
  assert.equal(await caption.getAttribute('default'), '');
  await shelf.waitForFunction(() => document.querySelector('.marble-guide-root video')?.textTracks[0]?.cues?.length > 0);
  assert.equal(await shelf.locator('.marble-guide-root video').evaluate(video => video.textTracks[0].mode), 'showing');
  await shelf.locator('.guide-film-toggle').click();
  assert.ok(await firstVideo.evaluate(video => video.paused), 'visible playback control pauses the film');
  await shelf.screenshot({path:join(output, 'marble-guide-tv.png')});
  await shelf.keyboard.press('Escape');
  await shelf.locator('.marble-guide-root').waitFor({state:'detached'});
  await released(firstVideo);
  assert.ok(await shelf.locator('[data-marble-guide]').evaluate(button => button === document.activeElement), 'Escape restores the opening control');
  await shelf.locator('[data-marble-guide]').click();
  const endedVideo = await playing(shelf);
  await endedVideo.evaluate(video => { video.currentTime = video.duration - .1; });
  await shelf.locator('.marble-guide-root').waitFor({state:'detached'});
  await released(endedVideo);
  await shelf.locator('#start').click();
  await shelf.waitForFunction(() => document.body.dataset.phase === 'racing');
  assert.ok(await shelf.locator('[data-marble-guide]').isDisabled(), 'practice cannot open a film over its race');
  await shelf.close();
  console.log('PASS: the shelf keeps solo practice secondary; film is opt-in, captioned, pausable, closable and released on completion.');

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
  await playing(phone);
  await reachable(phone, '.guide-skip');
  await phone.screenshot({path:join(output, 'marble-guide-phone.png')});
  await phone.locator('.guide-skip').click();
  await phone.close();
  console.log('PASS: desktop gallery and first phone page expose a real, reachable square Marble tile.');

  const reduced = await screen({reducedMotion:'reduce'});
  const reducedRequests = movieRequests(reduced);
  await reduced.goto(site + '/marble-preview/', {waitUntil:'networkidle'});
  await reduced.locator('[data-marble-guide]').click();
  await reduced.locator('[data-marble-text-guide]').waitFor();
  assert.equal(await reduced.locator('video').count(), 0);
  assert.equal(reducedRequests.length, 0, 'reduced motion starts with readable rules');
  await reduced.locator('[data-guide-film]').click();
  const optedVideo = await playing(reduced);
  await reduced.keyboard.press('Escape');
  await released(optedVideo);
  await reduced.close();

  const unavailable = await screen();
  await unavailable.route('**/videos/marble.mp4*', route => route.abort('failed'));
  await unavailable.goto(site + '/marble-preview/', {waitUntil:'networkidle'});
  await unavailable.locator('[data-marble-guide]').click();
  await unavailable.locator('[data-marble-text-guide]').waitFor();
  assert.match(await unavailable.locator('[data-marble-text-guide]').innerText(), /three boosts and three jumps for the whole race/i);
  assert.equal(await unavailable.locator('video').count(), 0, 'failed media leaves no playing element behind the written guide');
  await unavailable.unroute('**/videos/marble.mp4*');
  await unavailable.locator('[data-guide-film]').click();
  await playing(unavailable);
  await unavailable.locator('.guide-skip').click();
  await unavailable.close();
  console.log('PASS: reduced motion and playback failures have a written guide and an explicit, working retry.');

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
  const active = [];
  for (const [index, page] of [host, guest].entries()) {
    await page.goto(site + '/marble-preview/room.html?room=' + session.code, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => document.querySelector('main').dataset.phase === 'lobby');
    await page.screenshot({path:join(output, 'marble-room-header-' + (index ? 'phone' : 'tv') + '.png')});
    await reachable(page, '[data-marble-guide]');
    await reachable(page, '#room-safety');
    assert.equal(await page.getByRole('button', {name:'Room safety',exact:true}).count(), 1);
    await page.locator('[data-marble-guide]').click();
    active.push(await playing(page));
  }
  // A different controller starts the real server heat while both local films
  // are open. Polling must dismiss them without another gesture on either TV.
  await post('/' + session.code + '/marble/start', {heat:initial.heat}, session.key);
  for (const [index, page] of [host, guest].entries()) {
    await page.waitForFunction(() => document.querySelector('main').dataset.phase === 'racing');
    await page.locator('.marble-guide-root').waitFor({state:'detached'});
    await released(active[index]);
    assert.ok(await page.locator('[data-marble-guide]').isDisabled());
  }
  await reachable(guest, '#boost');
  await reachable(guest, '#jump');
  assert.deepEqual(errors, []);
  console.log('PASS: authoritative race start closes and unloads both TV and phone films; phone driving controls remain reachable.');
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
