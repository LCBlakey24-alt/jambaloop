// The films are not used since 23 December 2026 (owner: no explanation videos). Until they come back this check proves that none is
// offered, fetched or waited for (voices-off.mjs); everything below runs again once voicesOn in public/voices.js is true.
// Serve the app first. SITE and CHROME_BIN select the server and Chromium binary.
// FILM_MODES=tracks,rare runs a preview; omit it to require the whole catalogue,
// and exercise native captions and lazy playback on both screen sizes.
import {whileVoicesAreOff} from './voices-off.mjs';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {modes} from '../public/game-config.js';
import {awaitingRecording} from '../public/game-media.js';
import {hasFilm} from '../public/film-list.js';
await whileVoicesAreOff('film-library');

const site = process.env.SITE || 'http://127.0.0.1:32000';
const executablePath = process.env.CHROME_BIN ||
  ['/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync);
const films = JSON.parse(readFileSync(new URL('../scripts/show-films/audio-source.json', import.meta.url)));
const fork = JSON.parse(readFileSync(new URL('./fork-film/sound-cues.json', import.meta.url)));
const selection = process.env.FILM_MODES?.split(',');
const chosen = modes.filter(([id]) => !selection || selection.includes(id));
assert.ok(chosen.length && (!selection || chosen.length === selection.length), 'Unknown FILM_MODES value');
// A film withdrawn because its narration no longer matches the rules must not
// play anywhere; the preview falls back to the written guide instead. A game
// still awaiting its first recording (game-media.js awaitingRecording) takes the
// same written-guide path; it is never described as filmed.
const noFilm = id => !hasFilm(id);
const games = chosen.filter(([id]) => !noFilm(id));
const withdrawn = chosen.filter(([id]) => noFilm(id));
const browser = await chromium.launch({executablePath, headless: true, args: ['--no-sandbox','--disable-dev-shm-usage']});
const devices = [
  {name:'720p TV',viewport:{width:1280,height:720}},
  {name:'portrait phone',viewport:{width:390,height:844},hasTouch:true,isMobile:true},
];

async function pressPlay(page, player, touch) {
  await player.focus();
  if (!touch) {
    await page.keyboard.press('Space');
    return;
  }
  // Chromium keeps its native buttons inside a closed shadow root. Locate
  // the actual accessible Play button so the phone test taps the control
  // people see rather than assuming a position inside the poster.
  const cdp = await page.context().newCDPSession(page);
  try {
    const {nodes} = await cdp.send('Accessibility.getFullAXTree');
    const button = nodes.find(n => n.role?.value === 'button' && /^play$/i.test(n.name?.value));
    assert.ok(button?.backendDOMNodeId, 'Native Play button is accessible');
    const {quads} = await cdp.send('DOM.getContentQuads', {backendNodeId:button.backendDOMNodeId});
    const [left, top, right, , , bottom] = quads[0];
    assert.ok(right-left >= 24 && bottom-top >= 24, 'Play button touch target');
    await page.touchscreen.tap((left+right)/2, (top+bottom)/2);
  } finally {
    await cdp.detach();
  }
}

async function checkDevice({name, ...options}) {
  const context = await browser.newContext(options);
  try {
    const page = await context.newPage();
    const requests = [], errors = [];
    page.on('request', request => {
      if (new URL(request.url()).pathname.endsWith('.mp4')) requests.push(request.url());
    });
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(site, {waitUntil:'domcontentloaded'});
    // Render computes large asset folder hashes in the background at boot.
    // Audit against a warm page, while normal cold visitors can still revalidate.
    let version;
    for (let attempt = 0; attempt < 30 && !version; attempt++) {
      version = await page.evaluate(() => JSON.parse(document.querySelector('#asset-versions').textContent)['/videos/']);
      if (!version) {
        await new Promise(resolve => setTimeout(resolve, 500));
        await page.reload({waitUntil:'domcontentloaded'});
      }
    }
    assert.ok(version, 'warm deployment publishes the film asset version');
    await page.evaluate(() => {
      const dialog = document.getElementById('dialog');
      dialog.classList.add('setup-dialog');
      dialog.showModal();
    });
    assert.deepEqual(requests, [], 'The homepage fetched a film before a preview opened');
    for (const [id] of withdrawn) {
      const shown = await page.evaluate(async mode => {
        const {explainer} = await import('/learning.js');
        const slot = document.createElement('div');
        slot.innerHTML = explainer(mode, true);
        return {video: !!slot.querySelector('video'), text: slot.textContent.trim().length};
      }, id);
      assert.ok(!hasFilm(id) && !shown.video && shown.text > 40, id + ' withdrawn film falls back to the written guide');
      console.log('PASS',name,id,awaitingRecording.has(id) ? 'no film yet: written guide only' : 'withdrawn film: written guide only');
    }
    for (const [id, title] of games) {
      const resource = '/videos/' + id + '.mp4';
      const forThisFilm = () => requests.filter(url => new URL(url).pathname === resource).length;
      const before = forThisFilm();
      await page.evaluate(async mode => {
        const {explainer} = await import('/learning.js');
        const playerSlot = document.createElement('div');
        playerSlot.className = 'setup-look';
        playerSlot.innerHTML = explainer(mode, true);
        document.getElementById('dialog-content').replaceChildren(playerSlot);
      }, id);
      const player = page.locator('.mode-explainer video');
      assert.ok(hasFilm(id), id + ' has a published film');
      await player.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => {
        const url = document.querySelector('video').poster;
        const image = new Image();
        image.src = url;
        return image.complete && image.naturalWidth > 0;
      }, null, {timeout:7000});
      // Give the browser's media selection task a chance to fetch metadata if
      // a regression dropped preload=none. The request listener sees range requests too.
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      assert.equal(forThisFilm(), before, id + ' made a media request before Play');
      assert.equal(await player.getAttribute('aria-label'), 'How to play ' + title);
      const attributes = await player.evaluate(v => ({
        controls:v.controls, inline:v.playsInline, autoplay:v.autoplay,
        track:v.querySelector('track[srclang="en"][kind="captions"]')?.label,
        rect:v.getBoundingClientRect().toJSON(), viewport:document.documentElement.clientWidth
      }));
      assert.ok(attributes.controls && attributes.inline && !attributes.autoplay && attributes.track === 'English', id);
      const rect = attributes.rect;
      assert.ok(rect.left >= -1 && rect.right <= attributes.viewport+1 && rect.height > 90, id + ' preview bounds');
      await pressPlay(page, player, options.hasTouch);
      await page.waitForFunction(() => {
        const v = document.querySelector('video');
        return v.currentTime > .05 && !v.paused && v.readyState >= 2;
      }, null, {timeout:20000});
      const media = await player.evaluate(v => ({
        duration:v.duration, width:v.videoWidth, height:v.videoHeight,
        currentSrc:new URL(v.currentSrc).pathname,
        expectedVersion:JSON.parse(document.querySelector('#asset-versions').textContent)['/videos/'],
        activeVersion:new URL(v.currentSrc).searchParams.get('v'), captionMode:v.textTracks[0].mode
      }));
      assert.equal(media.currentSrc, '/videos/' + id + '.mp4');
      assert.ok(media.expectedVersion && media.activeVersion === media.expectedVersion, id + ' plays the deployed, versioned film');
      assert.ok(media.width >= 1280 && media.height >= 720 && Math.abs(media.width/media.height - 16/9) < .01, id + ' TV raster');
      assert.ok(Math.abs(media.duration - (id === 'tracks' ? fork.duration : films[id].duration)) <= .12, id + ' film duration ' + media.duration);
      assert.equal(media.captionMode, 'disabled', id + ' captions are off by default');
      await player.evaluate(v => { v.textTracks[0].mode = 'showing'; });
      await page.waitForFunction(() => document.querySelector('video').textTracks[0]?.cues?.length);
      await player.focus();
      await page.keyboard.press('Space');
      await page.waitForFunction(() => document.querySelector('video').paused, null, {timeout:12000});
      // Pause before seeking so a busy browser cannot play beyond the cue we
      // are inspecting between animation frames.
      const target = await player.evaluate(v => {
        const t=v.textTracks[0], c=t.cues[Math.floor(t.cues.length*.62)];
        const time=(c.startTime+c.endTime)/2;
        v.currentTime=time;
        return {time,text:c.text};
      });
      await page.waitForFunction(({time,text}) => {
        const v = document.querySelector('video');
        return !v.seeking && Math.abs(v.currentTime-time)<1 && [...v.textTracks[0].activeCues].some(c=>c.text===text);
      }, target, {timeout:20000}).catch(async error => {
        const state = await player.evaluate(v => ({
          paused:v.paused, time:v.currentTime, seeking:v.seeking,
          ready:v.readyState, cues:[...v.textTracks[0].activeCues].map(c=>c.text)
        }));
        throw new Error(id + ' seek to ' + JSON.stringify(target) + ' failed at ' + JSON.stringify(state), {cause:error});
      });
      assert.ok(forThisFilm() > before && !errors.length, errors.join('\n') || id + ' media request missing');
      console.log('PASS',name,id,media.width+'×'+media.height,media.duration.toFixed(2)+'s');
    }
  } finally {
    await context.close();
  }
}
try {
  for (const device of devices) await checkDevice(device);
  console.log(games.length * devices.length + ' recorded-film play, seek, caption and pause checks passed.');
} finally {
  await browser.close();
}
