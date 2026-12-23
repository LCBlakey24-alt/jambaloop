// The films are not used since 23 December 2026 (owner: no explanation videos). Until they come back this check proves that none is
// offered, fetched or waited for (voices-off.mjs); everything below runs again once voicesOn in public/voices.js is true.
// Run against a local app: SITE=http://localhost:32000 node scripts/film-picture-browser.mjs
// Tests actual images/clock/captions and injects only the missing-picture failure.
import {whileVoicesAreOff} from './voices-off.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {filmPictures} from '../public/film-picture-manifest.js';
import {pictureAt} from '../public/film-picture.js';
await whileVoicesAreOff('film-picture');

const site = process.env.SITE || 'http://localhost:32000';
const browser = await chromium.launch({headless:true, executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
const output = 'browser-screenshots/film-picture';
await mkdir(output,{recursive:true});
const errors = [];

async function newPage(settings = {}) {
  const context = await browser.newContext(settings);
  await context.addInitScript(() => {
    const read = CanvasRenderingContext2D.prototype.getImageData;
    CanvasRenderingContext2D.prototype.getImageData = function(...args) {
      if (this.canvas.width === 64 && this.canvas.height === 36) {
        if (window.failFilmPixels === 'blocked') throw new DOMException('Simulated unavailable readback','SecurityError');
        if (window.failFilmPixels === 'black') return {data:new Uint8ClampedArray(64*36*4)};
      }
      return read.apply(this,args);
    };
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(site + (settings.isMobile ? '/?phone' : '/?tv'),{waitUntil:'domcontentloaded'});
  return {page,context};
}

async function openRoom(page, mode = 'classic') {
  await page.evaluate(async mode => {
    window.pictureGuide?.close();
    window.filmEvents = {music:[],ended:0,fallback:0,skipped:0};
    const {openFilmGuide} = await import('/game-film.js');
    window.pictureGuide = openFilmGuide(document.body, mode, 'Guide picture test', {
      onSkip(){window.filmEvents.skipped++;window.pictureGuide.close();},
      onEnd(){window.filmEvents.ended++;window.pictureGuide.close();},
      onFallback(){window.filmEvents.fallback++;},
      onMusic(value){window.filmEvents.music.push(value);},
    });
  },mode);
  await page.waitForFunction(() => document.querySelector('.guide-cinema video')?.currentTime > .2);
}

async function seekPaused(page, value) {
  await page.locator('video').evaluate((v,time) => {v.pause();v.currentTime=time;}, value);
  await page.waitForFunction(time => {const v=document.querySelector('video');return !v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-time)<.05;},value);
}

async function waitPicture(page, mode, time) {
  const expected = pictureAt(filmPictures[mode].frames,time)[1];
  await page.waitForFunction(expected => {
    const image=document.querySelector('[data-film-still]');
    return image?.dataset.scene===expected&&image.complete&&image.naturalWidth===960;
  },expected,{timeout:10000});
}

try {
  const {page:tv,context:tvContext} = await newPage({viewport:{width:1280,height:720}});
  const requests=[];
  tv.on('request',request=>requests.push(new URL(request.url()).pathname));
  await openRoom(tv);
  await tv.waitForFunction(() => document.querySelector('video').currentTime > 4);
  assert.equal(await tv.locator('.is-illustrated').count(),0,'healthy video stays video');
  assert.equal(requests.filter(path=>path.includes('/videos/stills/')).length,0,'healthy video does not load stills');
  assert.equal(await tv.locator('.guide-cinema').evaluate(e=>getComputedStyle(e).transform),'none','movie dialog does not retain scale(1)');
  await seekPaused(tv,12);
  const before = await tv.locator('video').evaluate(v=>({time:v.currentTime,src:v.currentSrc}));
  await tv.locator('[data-film-picture]').click();
  await waitPicture(tv,'classic',12);
  assert.deepEqual(await tv.locator('video').evaluate(v=>({time:v.currentTime,src:v.currentSrc})),before,'picture switch preserves source and exact clock');
  assert.equal(await tv.locator('video').evaluate(v=>v.paused),true,'switch preserves pause');
  assert.equal(await tv.locator('[data-film-caption]').isVisible(),false,'illustrated fallback also starts with captions off');
  assert.equal(await tv.locator('video').evaluate(v=>v.textTracks[0].mode),'disabled');
  await tv.locator('[data-film-captions]').click();
  await tv.waitForFunction(()=>document.querySelector('[data-film-caption]').textContent.length > 0);
  const expectedCaption = await tv.locator('video').evaluate(v=>[...v.textTracks[0].activeCues].map(c=>c.getCueAsHTML().textContent).join('\n'));
  assert.equal(await tv.locator('[data-film-caption]').innerText(),expectedCaption,'same VTT words at same time');
  await tv.locator('[data-film-captions]').click();
  assert.equal(await tv.locator('[data-film-caption]').isVisible(),false);
  await tv.locator('[data-film-captions]').click();
  assert.equal(await tv.locator('[data-film-caption]').innerText(),expectedCaption);
  await tv.locator('[data-film-seek]').fill('24');
  await tv.locator('[data-film-seek]').dispatchEvent('input');
  await waitPicture(tv,'classic',24);
  await tv.waitForFunction(()=>{
    const cues=[...document.querySelector('video').textTracks[0].activeCues].map(c=>c.getCueAsHTML().textContent).join('\n');
    return cues.includes('speed bonuses')&&document.querySelector('[data-film-caption]').textContent===cues;
  });
  assert.equal(await tv.locator('[data-film-caption]').evaluate(e=>getComputedStyle(e).color),'rgb(255, 255, 255)');
  await tv.screenshot({path:output+'/tv-illustrated.png'});
  await tv.locator('[data-film-play]').click();
  await tv.waitForFunction(()=>document.querySelector('video').currentTime>24.2);
  await tv.locator('[data-film-play]').click();
  assert.equal(await tv.locator('video').evaluate(v=>v.paused),true);
  await tv.locator('[data-film-picture]').click();
  assert.equal(await tv.locator('.is-illustrated').count(),0);
  assert.equal(await tv.locator('video').evaluate(v=>v.textTracks[0].mode),'showing');
  await tv.locator('.guide-skip').click();
  await tv.evaluate(()=>window.pictureGuide.close());
  assert.deepEqual(await tv.evaluate(()=>window.filmEvents),{music:[true,false],ended:0,fallback:0,skipped:1});
  assert.equal(requests.filter(path=>/\.(mp3|m4a)$/.test(path)).length,0,'picture switch never starts another soundtrack');
  console.log('PASS healthy film, manual switch, exact audio/VTT clock, pause, seek, caption toggle, retry and once-only close');

  // The captions chosen above are remembered for the next film. Turn them off again for the recovery check below.
  assert.equal(await tv.evaluate(()=>localStorage.getItem('jambaloop-subtitles')),'1');
  await tv.evaluate(()=>localStorage.setItem('jambaloop-subtitles','0'));
  await tv.evaluate(()=>{window.failFilmPixels='black';});
  await openRoom(tv,'samepage');
  await tv.locator('.film-player.is-illustrated').waitFor({timeout:9000});
  const recoveryTime=await tv.locator('video').evaluate(v=>v.currentTime);
  assert.ok(recoveryTime>=2&&recoveryTime<9,'tolerant recovery after sustained blank output');
  await waitPicture(tv,'samepage',recoveryTime);
  assert.match(await tv.locator('[data-film-status]').innerText(),/Narration continues/);
  assert.equal(await tv.locator('[data-film-caption]').isVisible(),false,'black-picture recovery does not turn subtitles on');
  await tv.evaluate(()=>{window.failFilmPixels=false;});
  await tv.locator('[data-film-picture]').click();
  await tv.waitForFunction(time=>document.querySelector('video').currentTime>time+4,recoveryTime);
  assert.equal(await tv.locator('.is-illustrated').count(),0,'retry stays on healthy video');
  await tv.locator('video').evaluate(v=>{v.currentTime=v.duration-.3;});
  await tv.locator('.guide-cinema').waitFor({state:'detached',timeout:8000});
  assert.equal((await tv.evaluate(()=>window.filmEvents)).ended,1);
  assert.deepEqual((await tv.evaluate(()=>window.filmEvents)).music,[true,false]);
  console.log('PASS simulated audio-with-black-picture recovers automatically, retries and ends once');

  await tv.evaluate(()=>{window.failFilmPixels='blocked';});
  await openRoom(tv,'tracks');
  await tv.waitForFunction(()=>document.querySelector('video').currentTime>4);
  assert.equal(await tv.locator('.is-illustrated').count(),0,'unavailable readback is not a blank picture');
  await tv.locator('[data-film-picture]').click();
  const forkTime=await tv.locator('video').evaluate(v=>v.currentTime);
  await waitPicture(tv,'tracks',forkTime);
  await tv.locator('.guide-skip').click();
  await tv.route('**/videos/classic.mp4*',route=>route.fulfill({status:404,body:''}));
  await tv.evaluate(async()=>{
    const {openFilmGuide}=await import('/game-film.js');
    window.filmEvents={music:[],fallback:0};
    window.pictureGuide=openFilmGuide(document.body,'classic','Classic Quiz',{onSkip(){},onEnd(){},onFallback(){window.filmEvents.fallback++;},onMusic(value){window.filmEvents.music.push(value);}});
  });
  await tv.waitForFunction(()=>window.filmEvents.fallback===1);
  assert.equal(await tv.locator('.guide-cinema').count(),0);
  assert.deepEqual((await tv.evaluate(()=>window.filmEvents)).music,[true,false]);
  await tv.unroute('**/videos/classic.mp4*');
  await tv.evaluate(async () => {
    const {openFilmGuide} = await import('/game-film.js');
    window.pictureGuide = openFilmGuide(document.body,'welcome','Jambaloop',{
      room:{code:'123456'}, onSkip(){window.pictureGuide.close();}, onEnd(){},
      onFallback(){throw new Error('Welcome movie did not play');}, onMusic(){},
    });
  });
  await tv.waitForFunction(() => document.querySelector('video')?.currentTime > .25);
  assert.ok(await tv.locator('video').evaluate(v => [...v.textTracks].every(t => t.mode === 'disabled')),
    'welcome starts without subtitles, including its in-band default track');
  await tv.locator('.guide-skip').click();
  await tvContext.close();
  console.log('PASS restricted pixel readback retains manual recovery; true media errors keep existing fallback');

  for (const width of [320,390]) {
    const {page,context}=await newPage({viewport:{width,height:844},isMobile:true,hasTouch:true});
    const media=[];
    page.on('request',request=>{if(new URL(request.url()).pathname.endsWith('.mp4'))media.push(request.url());});
    await page.evaluate(async()=>{
      const {explainer}=await import('/learning.js');
      const dialog=document.querySelector('#dialog');
      dialog.classList.add('setup-dialog');
      document.querySelector('#dialog-content').innerHTML=explainer('classic',true);
      dialog.showModal();
    });
    await page.locator('[data-film-picture]').click();
    await waitPicture(page,'classic',0);
    assert.deepEqual(media,[],'manual picture selection does not preload the movie');
    assert.equal(await page.locator('#dialog').evaluate(e=>getComputedStyle(e).transform),'none');
    await page.locator('[data-film-play]').click();
    await page.waitForFunction(()=>document.querySelector('video').currentTime>.2);
    await seekPaused(page,12);
    await waitPicture(page,'classic',12);
    const bounds=await page.locator('.film-player').boundingBox();
    assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width+1,'phone picture stays within viewport');
    assert.equal(await page.locator('[data-film-caption]').isVisible(),false);
    await page.locator('[data-film-captions]').tap();
    await page.waitForFunction(()=>document.querySelector('[data-film-caption]').textContent.length > 0);
    await page.screenshot({path:`${output}/phone-${width}.png`});
    await page.locator('[data-film-play]').click();
    await page.evaluate(()=>{window.removedFilm=document.querySelector('video');document.querySelector('#dialog-content').replaceChildren();});
    await page.waitForFunction(()=>window.removedFilm.paused);
    assert.equal(await page.locator('.film-player').count(),0);
    assert.equal(await page.locator('#dialog').evaluate(e=>e.classList.contains('film-dialog')),false,'ordinary dialogs recover their own entrance');
    // Grid Gambit's old film is intentionally withheld. Confirm the same
    // phone can open its written rules without requesting a withdrawn movie.
    const before=media.length;
    await page.evaluate(async()=>{
      const {explainer}=await import('/learning.js');
      document.querySelector('#dialog-content').innerHTML=explainer('gridgambit',true);
    });
    assert.equal(await page.locator('#dialog-content video').count(),0);
    assert.match(await page.locator('#dialog-content').innerText(),/Quick written rules/i);
    assert.equal(media.length,before,'withdrawn film does not request its MP4');
    await context.close();
    console.log('PASS',width+'px phone','lazy preview, illustrated controls/captions, removal stops audio, withdrawn film stays written-only');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS guide-picture recovery browser checks');
} finally {await browser.close();}
