// The films are not used since 23 December 2026 (owner: no explanation videos). Until they come back this check proves that none is
// offered, fetched or waited for (voices-off.mjs); everything below runs again once voicesOn in public/voices.js is true.
// The per-game "how to play" guide.
// 1. Start the party, pick a game: the guide plays on the TV, phones say so.
// 2. The captain skips it from their phone; it can be replayed from the lobby.
// 3. Every scene of every game's guide draws without errors (screenshots).
import {whileVoicesAreOff} from './voices-off.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { gameGuides } from '../public/guide-scripts.js';
import {queuedSettings} from '../public/game-night.js';
import {chooseGame} from './settings-helpers.mjs';
await whileVoicesAreOff('game-guide');

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=document-user-activation-required'] });
const errors = [];
const watch = page => { page.on('pageerror', error => errors.push(error.message)); page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); }); };
const api = await browser.newContext();
const call = async (path, key, data) => (await api.request.post(site + '/api/rooms' + path, { headers: key ? { 'x-game-key': key } : {}, data })).status();
const read = async (code, key) => (await api.request.get(site + '/api/rooms/' + code, { headers: { 'x-game-key': key } })).json();
try {
  // Unrecorded guides show the rules immediately and never wait on a device speech service.
  const writtenGames = ['wheel', 'dice', 'strike', 'offer', 'edge', 'slamdeck'];
  for (const [index, mode] of writtenGames.entries()) {
    const settings = queuedSettings(mode, 'club');
    const created = await api.request.post(site + '/api/rooms', { data: settings });
    assert.equal(created.status(), 201, await created.text());
    const {code, host} = await created.json();
    const joined = await api.request.post(site + '/api/rooms/' + code + '/join', { data: {name: 'Guide Tester'} });
    assert.equal(joined.status(), 201, await joined.text());
    const {key: captain} = await joined.json();
    const viewport = index === 1 ? {width:1920, height:1080} : index === 3 ? {width:568, height:320} : {width:1280,height:720};
    const tvContext = await browser.newContext({viewport});
    const phoneContext = await browser.newContext({viewport:{width:320,height:540}, isMobile:true, hasTouch:true});
    for (const [ctx, key, isHost] of [[tvContext, host, true], [phoneContext, captain, false]]) {
      await ctx.addInitScript(({code,key,isHost}) => {
        sessionStorage.setItem('quizmas-session', JSON.stringify({code,key,host:isHost}));
        Object.defineProperty(window,'speechSynthesis',{configurable:true,value:undefined});
      }, {code,key,isHost});
    }
    const big = await tvContext.newPage(); watch(big);
    const small = await phoneContext.newPage(); watch(small);
    await big.goto(site + '/?tv', {waitUntil:'domcontentloaded'});
    await small.goto(site, {waitUntil:'domcontentloaded'});
    await big.locator('[data-action="guide-play"]').first().click();
    const rules = big.locator('.guide-quick-rules');
    await rules.waitFor();
    await small.locator('.guide-phone-note').waitFor();
    assert.ok(await rules.locator('li').count() >= 3, mode+' has readable rules');
    assert.equal(await rules.locator('video, .guide-stage').count(),0,'no timed film or animated slides');
    const dims = await rules.evaluate(el => {
      const box=el.querySelector('.guide-skip').getBoundingClientRect();
      const list=el.querySelector('ol');
      return {fits:box.left>=0 && box.right<=innerWidth && box.top>=0 && box.bottom<=innerHeight,scroll:list.scrollHeight-list.clientHeight};
    });
    assert.ok(dims.fits && dims.scroll<=1, mode+' fits TV '+JSON.stringify(dims));
    await big.screenshot({path:`browser-screenshots/guide/written-${mode}-tv.png`});
    if (index === 0) {
      await small.screenshot({path:'browser-screenshots/guide/written-captain-phone.png'});
      await small.locator('[data-action="guide-skip"]').click();
    } else {
      assert.ok(await rules.locator('.guide-skip').evaluate(button => button===document.activeElement));
      await big.keyboard.press('Enter');
    }
    await rules.waitFor({state:'detached'});
    await small.locator('.guide-phone-note').waitFor({state:'detached'});
    assert.equal((await read(code,host)).briefing,undefined);
    await tvContext.close();
    await phoneContext.close();
  }
  console.log('PASS: six unrecorded games show static TV rules with an immediate captain or remote exit');
  const tv = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); watch(tv);
  await tv.goto(site + '/?tv', { waitUntil: 'domcontentloaded' });
  await tv.locator('[data-action="party"]').first().click();
  await tv.locator('[data-gather-tv]').waitFor({ timeout: 15000 });
  const { code, key: host } = JSON.parse(await tv.evaluate(() => sessionStorage.getItem('quizmas-session')));
  const ada = await (await api.request.post(site + '/api/rooms/' + code + '/join', { data: { name: 'Ada' } })).json();
  const phoneContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await phoneContext.addInitScript(({ code, key }) => sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: false })), { code, key: ada.key });
  const phone = await phoneContext.newPage(); watch(phone);
  await phone.goto(site, { waitUntil: 'domcontentloaded' });
  await phone.locator('[data-action="party-start"]').click();
  await tv.locator('.guide-cinema[data-mode="welcome"]').waitFor({ timeout: 8000 });
  await phone.locator('.picker-welcome [data-action="welcome-skip"]').click();
  await tv.locator('.welcome-stage[data-scene="skip"]').waitFor({ timeout: 8000 });
  await tv.locator('.welcome-show').waitFor({ state: 'detached', timeout: 25000 });

  // 1. Pick the game in view: the guide opens on the TV.
  await chooseGame(phone);
  await tv.locator('.guide-show').waitFor({ timeout: 8000 });
  await tv.waitForFunction(() => {
    const film = document.querySelector('.guide-cinema video');
    return film?.currentTime > 0 && [...film.textTracks].every(track => track.mode === 'disabled');
  }, null, { timeout: 15000 });
  assert.equal(await phone.locator('.guide-cinema video').count(), 0);
  await tv.locator('.guide-film-toggle').click();
  assert.ok(await tv.locator('.guide-cinema video').evaluate(video => video.paused));
  await tv.locator('.guide-film-toggle').click();
  await tv.waitForFunction(() => !document.querySelector('.guide-cinema video')?.paused);
  await phone.locator('.guide-phone-note').waitFor({ timeout: 8000 });
  await tv.waitForTimeout(1500);
  await tv.screenshot({ path: 'browser-screenshots/guide/flow-tv.png' });
  await phone.screenshot({ path: 'browser-screenshots/guide/flow-phone.png' });
  console.log('PASS: picking a game plays its guide on the TV without captions by default, and phones are told to watch');

  // 2. The captain skips; the lobby is back; it can be replayed.
  await phone.locator('[data-action="guide-skip"]').click();
  await tv.locator('.guide-show').waitFor({ state: 'detached', timeout: 8000 });
  assert.equal(await phone.locator('.guide-phone-note').count(), 0);
  await tv.locator('[data-action="guide-play"]').first().click();
  await tv.locator('.guide-show').waitFor({ timeout: 8000 });
  await tv.keyboard.press('ArrowRight');
  assert.ok(await tv.locator('.guide-skip').evaluate(button => button === document.activeElement));
  await tv.keyboard.press('Enter');
  await tv.locator('.guide-show').waitFor({ state: 'detached', timeout: 8000 });
  console.log('PASS: the captain skips from their phone, and the TV replays and skips with the remote');

  // Let the media element fire a real ended event at the tail of the replay.
  await tv.locator('[data-action="guide-play"]').first().click();
  await tv.waitForFunction(() => document.querySelector('.guide-cinema video')?.currentTime > 0);
  await tv.locator('.guide-cinema video').evaluate(video => { video.currentTime = video.duration - 0.35; });
  await tv.locator('.guide-show').waitFor({ state: 'detached', timeout: 8000 });
  assert.ok(!(await read(code, host)).briefing, 'end releases the room briefing');
  console.log('PASS: the film ending returns the connected room to the lobby');

  // A TV without the film shows current rules, not a second animated guide.
  await tv.route('**/videos/*.mp4*', route => route.fulfill({ status: 404, body: '' }));
  await tv.locator('[data-action="guide-play"]').first().click();
  const fallbackRules = tv.locator('.guide-quick-rules[data-mode="classic"]');
  await fallbackRules.waitFor({timeout:12000});
  assert.ok(await fallbackRules.locator('ol li').count() >= 3);
  assert.equal(await tv.locator('video, .duo-caption, .guide-stage').count(), 0);
  await tv.locator('.guide-skip').click();
  await tv.locator('.guide-show').waitFor({state:'detached'});
  await tv.unroute('**/videos/*.mp4*');

  await tv.emulateMedia({reducedMotion:'reduce'});
  await tv.locator('[data-action="guide-play"]').first().click();
  await tv.locator('.guide-stage').waitFor();
  assert.equal(await tv.locator('.guide-cinema').count(), 0);
  await tv.locator('.guide-skip').click();
  await tv.locator('.guide-show').waitFor({state:'detached'});
  await tv.emulateMedia({reducedMotion:'no-preference'});
  console.log('PASS: failed media uses current rules; reduced motion keeps the narrated scene guide');

  // The same recorded rule guide also works without motion. Phones stay silent.
  const bankRoomResponse = await api.request.post(site + '/api/rooms', {data: queuedSettings('bank', 'club')});
  assert.equal(bankRoomResponse.status(), 201);
  const bankRoom = await bankRoomResponse.json();
  const bankPlayer = await (await api.request.post(site + '/api/rooms/' + bankRoom.code + '/join', {data:{name:'Bank guide captain'}})).json();
  const bankTvContext = await browser.newContext({viewport:{width:1280,height:720}, reducedMotion:'reduce'});
  const bankPhoneContext = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const bankMediaRequests = [];
  // Reduced motion goes straight to scenes without fetching a video or a separate narrator.
  const unavailableBankMedia = /\/(?:videos\/bank\.(?:mp4|jpg|vtt)|audio\/narrator\/bank\.mp3)$/;
  for (const [context, key, hostRole] of [[bankTvContext, bankRoom.host, true], [bankPhoneContext, bankPlayer.key, false]]) {
    context.on('request', request => { if (unavailableBankMedia.test(new URL(request.url()).pathname)) bankMediaRequests.push(request.url()); });
    await context.addInitScript(({code,key,host}) => sessionStorage.setItem('quizmas-session', JSON.stringify({code,key,host})), {code:bankRoom.code,key,host:hostRole});
  }
  // The hosts' words are only on screen with subtitles on; the Bank guide is read from them.
  await bankTvContext.addInitScript(() => localStorage.setItem('jambaloop-subtitles', '1'));
  const bankTv = await bankTvContext.newPage(); watch(bankTv);
  const bankPhone = await bankPhoneContext.newPage(); watch(bankPhone);
  await bankTv.goto(site + '/?tv', {waitUntil:'domcontentloaded'});
  await bankPhone.goto(site, {waitUntil:'domcontentloaded'});
  await bankTv.locator('[data-action="guide-play"]').first().click();
  await bankTv.locator('.guide-show[data-mode="bank"] .guide-stage').waitFor();
  assert.equal(await bankTv.locator('.guide-cinema').count(), 0);
  await bankTv.waitForFunction(() => document.querySelector('.duo-caption')?.innerText.includes('Bank'));
  await bankPhone.locator('.guide-phone-note').waitFor();
  await bankPhone.locator('[data-action="guide-skip"]').click();
  await bankTv.locator('.guide-show').waitFor({state:'detached'});
  assert.equal((await read(bankRoom.code, bankRoom.host)).briefing, undefined);
  assert.deepEqual(bankMediaRequests, [], 'Reduced-motion Bank guide must not fetch a film or extra narrator');
  // The same captain can replay the guide after the room grows. Above twelve Bank seats,
  // the TV must show the shared-seat written rules even with motion enabled, without the old film or solo voice.
  for (let n = 2; n <= 13; n++) {
    const response = await api.request.post(site + '/api/rooms/' + bankRoom.code + '/join', {data:{name:'Guest ' + n}});
    assert.ok(response.ok(), 'joining Bank player ' + n);
  }
  await bankTv.waitForFunction(() => document.querySelectorAll('.face-wall li').length >= 13, null, {timeout:10000});
  bankTv.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path === '/audio/duo/guide-bank.mp3') bankMediaRequests.push(path);
  });
  await bankTv.emulateMedia({reducedMotion:'no-preference'});
  await bankTv.locator('[data-action="guide-play"]').first().click();
  const bankCrewRules = bankTv.locator('.guide-quick-rules[data-mode="bank"]');
  await bankCrewRules.waitFor({timeout:8000});
  // A guide without its own recording uses written rules even when motion is enabled.
  assert.match(await bankCrewRules.locator('ol').innerText(), /next call passes to a crewmate/i);
  assert.equal(await bankCrewRules.locator('.guide-stage, .guide-device-voice, video').count(), 0);
  await bankPhone.locator('.guide-phone-note').waitFor({timeout:8000});
  await bankTv.screenshot({path:'browser-screenshots/guide/bank-shared.png'});
  await bankPhone.locator('[data-action="guide-skip"]').click();
  await bankTv.locator('.guide-show').waitFor({state:'detached', timeout:8000});
  assert.deepEqual(bankMediaRequests, [], 'a shared bank avoids the individual recording and film');
  console.log('PASS: a room crossing the crew threshold gets the shared-seat guide and can skip from the same phone');
  await bankTvContext.close();
  await bankPhoneContext.close();
  console.log('PASS: Bank uses illustrated scenes and captions directly, with captain Skip and no film downloads in reduced motion');

  // A restored TV has no sticky user activation. Load a fresh document and
  // call the player from its own module script so this is a real policy denial.
  const fresh = await browser.newContext();
  const restored = await fresh.newPage(); watch(restored);
  await restored.route('**/film-policy-check', route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><body><script type="module">
      import { openFilmGuide } from '/game-film.js';
      window.fellBack = false;
      window.player = openFilmGuide(document.body, 'classic', 'Classic Quiz', {
        onFallback() { window.fellBack = true; }, onMusic() {}, onSkip() {}, onEnd() {},
      });
    </script>`
  }));
  await restored.goto(site + '/film-policy-check');
  await restored.getByRole('button', {name: 'Play film', exact: true}).waitFor();
  assert.ok(await restored.locator('.guide-film-toggle').evaluate(button => button === document.activeElement));
  await restored.keyboard.press('Enter');
  await restored.waitForFunction(() => document.querySelector('video')?.currentTime > 0);
  assert.equal(await restored.evaluate(() => window.fellBack), false);
  await fresh.close();
  console.log('PASS: remote Select starts the film on a TV that blocks autoplay');

  // 3. Every scene of every guide draws.
  const { openGuide } = await tv.evaluate(async () => { window.guideShow = await import('/guide-show.js'); return { openGuide: true }; });
  assert.ok(openGuide);
  for (const [mode, lines] of Object.entries(gameGuides)) {
    await tv.evaluate(mode => { window.guideNow?.close(); document.querySelectorAll('.guide-show').forEach(node => node.remove()); window.guideNow = window.guideShow.openGuide(document.body, mode, {}); }, mode);
    let last;
    for (let index = 0; index < lines.length; index++) {
      const scene = lines[index][2];
      if (scene === last) continue;
      last = scene;
      await tv.evaluate(index => window.guideNow.line(index), index);
      assert.equal(await tv.locator('.guide-stage').getAttribute('data-scene'), scene, `${mode}: ${scene}`);
      const box = await tv.locator('.guide-scene > *').first().boundingBox();
      assert.ok(box && box.width > 80 && box.height > 40, `${mode}: ${scene} has something to look at`);
      assert.ok(box.y + box.height <= 720 + 2 && box.x >= -2 && box.x + box.width <= 1282, `${mode}: ${scene} fits the TV`);
      await tv.waitForTimeout(650);
      await tv.screenshot({ path: `browser-screenshots/guide/${mode}-${String(index + 1).padStart(2, '0')}-${scene}.png` });
    }
  }
  console.log('PASS: every scene of all ' + Object.keys(gameGuides).length + ' guides draws and fits the TV');
  assert.deepEqual(errors, [], 'no console errors');
} finally { await browser.close(); }
