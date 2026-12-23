// The films are not used since 23 December 2026 (owner: no explanation videos). Until they come back this check proves that none is
// offered, fetched or waited for (voices-off.mjs); everything below runs again once voicesOn in public/voices.js is true.
// Optional trailer on the standalone site guide. Run against a local server.
import {whileVoicesAreOff} from './voices-off.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
await whileVoicesAreOff('trailer');

const site = process.env.SITE || 'http://127.0.0.1:32000';
const output = process.env.SCREENSHOTS || 'browser-screenshots';
await mkdir(output, {recursive:true});
const browser = await chromium.launch({
  executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage'],
});
const errors = [];

async function scenario(name, width, height) {
  const tv = name === 'tv', phone = name.includes('phone');
  const page = await browser.newPage({viewport:{width,height}, isMobile:phone, hasTouch:phone,
    userAgent:tv ? 'JambaloopTV' : undefined, reducedMotion:phone ? 'reduce' : 'no-preference'});
  const media = [], roomChanges = [];
  page.on('pageerror', error => errors.push(name + ' ' + error.message));
  page.on('request', req => {
    const path = new URL(req.url()).pathname;
    if (path.startsWith('/videos/game-night-trailer.')) media.push(path);
    if (path.startsWith('/api/rooms') && req.method() !== 'GET') roomChanges.push(path);
  });
  const opener = page.locator((phone ? '.phone-home' : '.header') + ' [data-action="help"]');
  const guide = page.locator('#dialog[open]');
  const watch = guide.getByRole('button', {name:'Watch trailer'});
  const modal = page.locator('dialog.site-trailer[open]');
  const toggle = modal.locator('.guide-film-toggle');
  const back = modal.locator('.trailer-back');
  const cc = modal.locator('.trailer-cc');
  const video = modal.locator('video');
  const activate = target => phone ? target.tap() : target.click();
  const focused = target => target.evaluate(el => el === document.activeElement);
  async function reachable(target) {
    const {width, height} = page.viewportSize();
    const box = await target.boundingBox();
    assert.ok(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= width + 1 &&
      box.y + box.height <= height + 1 && box.height >= 44, name + ' ' + target + ' ' + JSON.stringify(box));
  }
  try {
    await page.goto(site, {waitUntil:'domcontentloaded'});
    await opener.waitFor();
    await page.locator('.brand-intro').waitFor({state:'detached'});
    await activate(opener);
    await watch.waitFor();
    await reachable(watch);
    assert.deepEqual(media, [], 'No trailer assets downloaded while browsing or reading the guide');
    await page.screenshot({path:output + '/trailer-entry-' + name + '.png'});
    if (tv) {
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('.site-guide video')?.currentTime > .15);
      await page.keyboard.press('ArrowRight');
      assert.ok(await focused(watch), 'Remote reaches the trailer from Play guide');
      await page.keyboard.press('Enter');
    } else await activate(watch);
    await modal.waitFor();
    assert.ok(await focused(toggle));
    assert.ok(await guide.locator('video').evaluate(el => el.paused), 'No overlapping soundtrack');
    await page.waitForFunction(() => {
      const film = document.querySelector('.site-trailer video');
      return film?.currentTime > .25;
    });
    for (const ext of ['jpg','mp4']) assert.ok(media.includes('/videos/game-night-trailer.' + ext), ext);
    assert.ok(!media.includes('/videos/game-night-trailer.vtt'), 'subtitles are not downloaded until they are asked for');
    for (const target of [toggle, cc, back]) await reachable(target);
    await page.screenshot({path:output + '/trailer-playing-' + name + '.png'});
    if (tv) await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', {key:'MediaPlayPause', cancelable:true})));
    else await activate(toggle);
    await page.waitForFunction(() => document.querySelector('.site-trailer video')?.paused);
    const captionMode = () => video.evaluate(el => el.textTracks[0].mode);
    assert.equal(await cc.getAttribute('aria-pressed'), 'false', 'subtitles are off by default');
    assert.equal(await captionMode(), 'disabled');
    if (phone) {
      await page.setViewportSize({width:height,height:width});
      for (const target of [toggle, cc, back]) await reachable(target);
      await page.setViewportSize({width,height});
    }
    if (tv) {
      await page.keyboard.press('ArrowRight');
      assert.ok(await focused(cc));
      await page.keyboard.press('Enter');
    } else await activate(cc);
    await modal.locator('.trailer-cc[aria-pressed="true"]').waitFor();
    assert.equal(await captionMode(), 'showing');
    await page.waitForFunction(() => document.querySelector('.site-trailer video')?.textTracks[0].cues?.length > 0);
    assert.equal(await page.evaluate(() => localStorage.getItem('jambaloop-subtitles')), '1', 'the choice is remembered for every film and host line');
    await activate(toggle);
    await page.waitForFunction(() => !document.querySelector('.site-trailer video')?.paused);
    if (name === 'desktop') {
      await video.evaluate(el => { el.currentTime = el.duration - .15; });
      await modal.getByRole('button', {name:'Replay', exact:true}).waitFor();
      await activate(toggle);
      await page.waitForFunction(() => {
        const film = document.querySelector('.site-trailer video');
        return film && !film.paused && film.currentTime < film.duration / 2;
      });
    }
    const previous = await video.elementHandle();
    if (tv) {
      // The Fire OS shell dispatches cancel to the last open dialog.
      await modal.evaluate(el => el.dispatchEvent(new Event('cancel', {cancelable:true})));
    } else if (phone) await activate(back);
    else await page.keyboard.press('Escape');
    await modal.waitFor({state:'detached'});
    assert.ok(await previous.evaluate(el => el.paused && !el.hasAttribute('src') && !el.querySelector('track')));
    assert.ok(await focused(watch), 'Returns to the trailer button');
    if (tv) {
      await page.route('**/videos/game-night-trailer.mp4*', route => route.abort());
      await page.keyboard.press('Enter');
      await modal.getByText(/trailer could not load/i).waitFor();
      assert.ok(await focused(back));
      await page.keyboard.press('Enter');
      await modal.waitFor({state:'detached'});
    }
    if (phone) await activate(guide.locator('[data-action="close"]'));
    else await page.keyboard.press('Escape');
    await guide.waitFor({state:'hidden'});
    assert.ok(await focused(opener), 'Returns to the home help button');
    assert.deepEqual(roomChanges, []);
    console.log('PASS', name, width, height, 'opt-in playback, captions, controls, cleanup and focus');
  } finally { await page.close(); }
}

try {
  await scenario('tv', 1280, 720);
  await scenario('desktop', 1536, 864);
  await scenario('phone', 390, 844);
  await scenario('small-phone', 320, 568);
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
