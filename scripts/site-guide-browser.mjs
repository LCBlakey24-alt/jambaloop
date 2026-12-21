import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {launcherCopy} from '../public/home-launcher.js';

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

async function expectCaptionsOff(player,src) {
  const track = player.locator('track[srclang="en"]');
  assert.equal((await track.getAttribute('src')).split('?')[0],src);
  assert.equal(await player.locator('track[default]').count(),0,'captions are optional');
  assert.deepEqual(await player.evaluate(el=>[...el.textTracks].map(track=>track.mode)),['disabled']);
}

async function checkGameFilm(phone) {
  const mode = phone ? 'bank' : 'classic';
  const viewport = phone ? {width:320,height:568} : {width:1280,height:720};
  const context = await browser.newContext({viewport,isMobile:phone,hasTouch:phone,
    userAgent:phone ? undefined : 'JambaloopTV',reducedMotion:phone ? 'reduce' : 'no-preference'});
  try {
    const page = await context.newPage();
    const movies = [], rooms = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', req => {
      const path = new URL(req.url()).pathname;
      if (path.endsWith('.mp4')) movies.push(path);
      if (req.method()==='POST' && path.startsWith('/api/rooms')) rooms.push(path);
    });
    if (phone) await page.route('**/videos/bank.mp4*', route => route.abort());
    await page.goto(site,{waitUntil:'domcontentloaded'});
    if (phone) {
      await page.locator('[data-action="phone-browse"]').tap();
      const tile = page.locator('#mode-list [data-mode="bank"]');
      while (!(await tile.isVisible())) {
        const next = page.locator('[data-action="mode-page"][data-direction="1"]');
        assert.ok(await next.isEnabled(),'Bank is reachable from the phone catalogue');
        await next.tap();
      }
      await tile.tap();
    } else {
      const details = page.locator('.carousel-info [data-action="preview-mode"][data-mode="classic"]');
      // The shelf can render under the first-visit modal while Skip intro owns the remote.
      await details.waitFor();
      await page.locator('.brand-intro').waitFor({state:'detached'});
      await details.focus();
      assert.ok(await details.evaluate(el=>el===document.activeElement),'Full details has the TV highlight');
      await page.keyboard.press('Enter');
    }
    const cover = page.locator('#game-preview [data-action="preview-film"]');
    const badge = cover.locator('.preview-film-badge');
    await cover.waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
      const entry=document.querySelector('#game-preview');
      await Promise.allSettled(entry.getAnimations({subtree:true})
        .filter(a=>a.effect?.getComputedTiming().iterations!==Infinity)
        .map(a=>a.finished));
    });
    const box = await cover.boundingBox(), stamp = await badge.boundingBox();
    assert.ok(box && box.width>=44 && box.height>=44 && box.y>=0 && box.y+box.height<=viewport.height+1);
    assert.ok(stamp && stamp.width>=16 && stamp.height>=14 && stamp.y>=box.y && stamp.y+stamp.height<=box.y+box.height);
    await page.screenshot({animations:'disabled',path:output+'/game-cover-'+mode+'.png'});
    assert.deepEqual(movies,[],'the shelf and details do not fetch any video');
    if(phone) await cover.tap(); else { await cover.focus(); await page.keyboard.press('Enter'); }
    const dialog=page.locator('#dialog[open]'), player=dialog.locator('video');
    const play=dialog.locator('.site-guide-play');
    await play.waitFor();
    assert.ok(await play.evaluate(el=>el===document.activeElement));
    assert.equal((await player.getAttribute('poster')).split('?')[0],'/videos/'+mode+'.jpg');
    await expectCaptionsOff(player,'/videos/'+mode+'.vtt');
    assert.ok(await player.evaluate(el=>el.paused));
    assert.deepEqual(movies,[],'opening a game film waits for an explicit play');
    if(phone) {
      await dialog.locator('.film-player.is-illustrated [data-film-still][data-scene]').waitFor();
      await play.tap();
      await dialog.locator('.site-guide-steps[open]').waitFor();
      assert.deepEqual(await dialog.locator('.site-guide-steps li').allTextContents(),launcherCopy(mode).steps);
    } else {
      await page.keyboard.press('Enter');
      await page.waitForFunction(()=>document.querySelector('.site-guide video')?.currentTime>.25);
      await expectCaptionsOff(player,'/videos/'+mode+'.vtt');
      // Healthy video uses the browser's native controls; the custom toggle is for illustrated recovery.
      assert.equal(await player.evaluate(el=>el.controls),true);
      await player.evaluate(el=> { el.querySelector('track[srclang="en"]').track.mode='showing'; });
      await page.waitForFunction(()=>document.querySelector('.site-guide video')?.textTracks[0]?.cues?.length>0);
      const decoded=await player.evaluate(async el=>{
        const seeked=new Promise(resolve=>el.addEventListener('seeked',resolve,{once:true}));
        el.currentTime=4; await seeked;
        return [el.videoWidth,el.videoHeight,el.textTracks[0]?.activeCues?.length];
      });
      assert.deepEqual(decoded,[1280,720,1]);
    }
    assert.ok(movies.length && movies.every(p=>p==='/videos/'+mode+'.mp4'));
    const handle=await player.elementHandle();
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    assert.ok(await handle.evaluate(el=>el.paused && !el.querySelector('source')));
    assert.ok(await cover.evaluate(el=>el===document.activeElement));
    assert.deepEqual(rooms,[]);
    console.log('PASS game cover',mode,viewport.width+'px',phone?'reduced-motion and written fallback':'remote playback and seek');
  } finally { await context.close(); }
}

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
    assert.equal((await video.getAttribute('poster')).split('?')[0], '/videos/welcome.jpg'); // versioned: ?v=<folder version>
    await expectCaptionsOff(video,'/videos/welcome.vtt');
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
  await page.route('**/videos/welcome.mp4*', route => route.abort());
  await page.goto(site + '/?guide=welcome');
  await page.locator('#dialog[open] .site-guide-play').click();
  await page.locator('.site-guide-steps[open]').waitFor();
  assert.match(await page.locator('[data-film-status]').innerText(), /read the steps/);
  await page.goto(site + '/?guide=welcome&join=123456');
  await page.locator('#join-room-code').waitFor();
  assert.equal(await page.locator('.site-guide').count(), 0, 'QR join takes precedence over the tour');
  await checkGameFilm(false);
  await checkGameFilm(true);
  assert.deepEqual(errors, []);
  console.log('PASS direct guide, unavailable media fallback and QR join precedence');
} finally { await browser.close(); }
