import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const output = process.env.SCREENSHOTS || 'browser-screenshots';
await mkdir(output, {recursive:true});
const browser = await chromium.launch({
  executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage']
});
const errors = [];
const devices = [
  {name:'tv', viewport:{width:1280,height:720}, userAgent:'JambaloopTV', phone:false},
  {name:'phone', viewport:{width:390,height:844}, phone:true},
  {name:'small-phone', viewport:{width:360,height:740}, phone:true, reducedMotion:'reduce'}
];

try {
  for (const {name,viewport,phone,userAgent,reducedMotion} of devices) {
    const context = await browser.newContext({viewport,isMobile:phone,hasTouch:phone,userAgent,reducedMotion});
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    const media = [];
    const roomActions = [];
    page.on('request', req => {
      if (/\/videos\/(?:stills\/)?welcome[./]/.test(req.url())) media.push(req.url());
      if (req.method() !== 'GET' && req.url().includes('/api/rooms')) roomActions.push(req.url());
    });
    await page.goto(site, {waitUntil:'domcontentloaded'});
    await page.waitForSelector('.phone-home, .carousel-card, .game-tile');
    await page.locator('.brand-intro').waitFor({state:'detached'});
    const opener = page.locator((phone ? '.phone-home' : '.header') + ' [data-action="help"]');
    assert.ok(await opener.isVisible(), name + ' home offers the site guide');
    assert.deepEqual(media, [], 'browsing the homepage does not fetch welcome media');
    if (phone) await opener.tap();
    else { await opener.focus(); await page.keyboard.press('Enter'); }
    const dialog = page.locator('#dialog[open]');
    const play = dialog.locator('.site-guide-play');
    const video = dialog.locator('video');
    await play.waitFor();
    assert.equal(await play.evaluate(el => el === document.activeElement), true);
    assert.equal(await video.getAttribute('poster'), '/videos/welcome.jpg');
    assert.equal(await video.locator('track[default]').getAttribute('src'), '/videos/welcome.vtt');
    assert.equal(await video.evaluate(el => el.paused), true);
    if (reducedMotion) {
      await dialog.locator('[data-film-still][data-scene]').waitFor();
      assert.ok(await dialog.locator('.film-player.is-illustrated').isVisible());
    }
    for (const target of [play, dialog.locator('[data-action="close"]'), dialog.locator('summary')]) {
      const bounds = await target.boundingBox();
      assert.ok(bounds && bounds.x >= 0 && bounds.y >= 0 && bounds.y + bounds.height <= viewport.height + 1, name + ' reachable controls');
      if (phone) assert.ok(bounds.height >= 44, name + ' touch target ' + JSON.stringify(bounds));
    }
    await page.screenshot({path:output + '/site-guide-' + name + '.png'});
    if (phone) await play.tap();
    else await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('.site-guide video')?.currentTime > .35);
    if (!phone) {
      await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', {key:'MediaPlayPause', cancelable:true})));
      await page.waitForFunction(() => document.querySelector('.site-guide video').paused);
      await page.keyboard.press('ArrowRight');
      assert.ok(await page.evaluate(() => document.activeElement.closest('#dialog[open]') !== null));
    }
    const previousPlayer = await video.elementHandle();
    if (phone) await dialog.locator('[data-action="close"]').tap();
    else await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    await page.waitForFunction(el => el.paused && !el.querySelector('source'), previousPlayer);
    assert.equal(await opener.evaluate(el => el === document.activeElement), true, name + ' restores focus');
    await opener.click();
    assert.equal(await video.evaluate(el => el.paused && el.currentTime === 0), true);
    assert.deepEqual(roomActions, [], 'watching standalone help never updates a room');
    await context.close();
    console.log('PASS', name, 'homepage, captions, playback, remote/touch, focus and replay');
  }
  const page = await browser.newPage();
  await page.route('**/videos/welcome.mp4', route => route.abort());
  await page.goto(site + '/?guide=welcome');
  await page.locator('#dialog[open] .site-guide-play').click();
  await page.locator('.site-guide-steps[open]').waitFor();
  assert.match(await page.locator('[data-film-status]').innerText(), /read the steps/);
  await page.goto(site + '/?guide=welcome&join=123456');
  await page.locator('#join-room-code').waitFor();
  assert.equal(await page.locator('.site-guide').count(), 0, 'QR join takes precedence over the tour');
  assert.deepEqual(errors, []);
  console.log('PASS direct guide, unavailable media fallback and QR join precedence');
} finally { await browser.close(); }
