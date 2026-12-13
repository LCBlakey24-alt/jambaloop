// Real fresh starts and QR joins: a skippable Jambaloop opening must never block
// an invitation or resume, and installing must remain optional after joining.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({headless:true, executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox', '--disable-dev-shm-usage']});
const errors = [];
const androidAgent = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const appleAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const pageOf = async context => {
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  return page;
};
async function api(path, key, data, status = data === undefined ? 200 : 204) {
  const response = await fetch(site + '/api/rooms' + path, {method:data === undefined ? 'GET' : 'POST',
    headers:{'content-type':'application/json', ...(key && {'x-game-key':key})},
    body:data === undefined ? undefined : JSON.stringify(data)});
  assert.equal(response.status, status, path + ': ' + await response.clone().text());
  return status === 204 ? undefined : response.json();
}
async function advance(room) {
  const s = await api('/' + room.code, room.host);
  await api('/' + room.code + '/advance', room.host,
    {game:s.game, phase:s.phase, index:s.index, lobbyVersion:s.lobbyVersion});
}

await mkdir('browser-screenshots', {recursive:true});
try {
  const television = await browser.newContext({viewport:{width:1280,height:720}});
  const tv = await pageOf(television);
  // A slow TV may receive the static page long before the main game modules.
  // Hold app.js across first paint and even across Skip to exercise that path.
  // Since 13 December 2026 the page's own static splash is the first paint, and the opening
  // waits on top of it, motionless, until the app is ready (scripts/launch-splash-browser.mjs).
  await tv.addInitScript(() => {
    const observer = new MutationObserver(() => {
      if (!window.__splashAt && document.getElementById('launch-splash')) window.__splashAt = performance.now();
      if (!document.querySelector('.brand-intro[open]')) return;
      window.__openingAt = performance.now();
      observer.disconnect();
    });
    observer.observe(document, {childList:true, subtree:true});
  });
  let releaseApp;
  const appHeld = new Promise(resolve => { releaseApp = resolve; });
  await tv.route('**/app.js*', async route => { await appHeld; await route.continue(); });
  await tv.goto(site + '/?tv&intro=1', {waitUntil:'commit'});
  const intro = tv.locator('dialog.brand-intro[open]');
  await intro.waitFor();
  await tv.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0);
  assert.ok(await tv.evaluate(() => window.__splashAt <= performance.getEntriesByName('first-contentful-paint')[0].startTime + 1),
    'the static splash was in place by the first contentful paint');
  assert.ok(await intro.evaluate(panel => panel.contains(document.elementFromPoint(90, 20))),
    'the opening covers the static header while the main app is still downloading');
  assert.ok(await intro.evaluate(panel => panel.classList.contains('is-waiting')), 'and it waits for the app before playing');
  assert.match(await intro.innerText(), /Rookie Quest Games/i);
  assert.equal(await intro.locator('video,audio').count(), 0, 'the ident needs no autoplay media');
  assert.equal(await intro.locator('button').evaluate(button => button === document.activeElement), true,
    'the remote can skip immediately');
  assert.ok(await intro.locator('button').evaluate(button => {
    const {right, bottom} = button.getBoundingClientRect();
    return right + 8 <= innerWidth * .95 && bottom + 8 <= innerHeight * .95;
  }), 'the Skip control and its focus ring remain inside the 5% TV safe area');
  await intro.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
  const mark = intro.getByRole('img', {name:'Jambaloop'});
  assert.equal((await mark.getAttribute('src')).split('?')[0], '/branding/jambaloop-logo-white.webp', 'show the full official lockup');
  assert.deepEqual(await intro.evaluate(panel => [...new Set(panel.getAnimations({subtree:true}).map(animation => animation.animationName))]),
    ['launch-dot'], 'nothing but the loading dots moves while the app downloads');
  await tv.screenshot({path:'browser-screenshots/jambaloop-opening-waiting-tv.png'});
  // Skip works while waiting too: no intro later, and the splash lifts once the app is ready.
  await tv.keyboard.press('Enter');
  await intro.waitFor({state:'detached'});
  releaseApp();
  await tv.waitForLoadState('domcontentloaded');
  await tv.locator('.carousel-card[aria-current="true"]').waitFor();
  await tv.waitForFunction(() => document.documentElement.getAttribute('data-launch') === 'done');
  assert.equal(await tv.locator('.brand-intro').count(), 0, 'app startup cannot replay the dismissed opening');
  await tv.goto(site + '/?tv', {waitUntil:'load'});
  assert.equal(await tv.locator('.brand-intro').count(), 0, 'ordinary reload does not repeat the ident');
  assert.equal(await tv.locator('.install-offer').count(), 0, 'the TV gets no phone install offer');
  await television.close();

  const desktopContext = await browser.newContext({viewport:{width:1280,height:720}});
  const desktop = await pageOf(desktopContext);
  await desktop.goto(site + '/?intro=1', {waitUntil:'domcontentloaded'});
  await desktop.locator('.brand-intro').waitFor({state:'detached'});
  // Park the real opening on its title hold. Fast-forwarding every animation
  // would capture the final dissolve into the shelf.
  await desktop.evaluate(async () => { (await import('/brand-intro.js')).showBrandIntro(); });
  await desktop.locator('dialog.brand-intro[open]').waitFor();
  await desktop.locator('dialog.brand-intro .brand-intro-wordmark').evaluate(image => image.decode());
  await desktop.locator('dialog.brand-intro').evaluate(panel => panel.getAnimations({subtree:true}).forEach(animation => {
    animation.pause();
    animation.currentTime = 1500;
  }));
  await desktop.screenshot({path:'browser-screenshots/jambaloop-opening-tv.png'});
  // Exercise remote isolation with the shelf fully initialised even on slow CI.
  const initialGame = await desktop.locator('.carousel-card[aria-current="true"]').getAttribute('data-mode');
  await desktop.keyboard.press('ArrowRight');
  assert.equal(await desktop.locator('.carousel-card[aria-current="true"]').getAttribute('data-mode'), initialGame,
    'keyboard input cannot turn the shelf behind the Jambaloop opening');
  await desktop.keyboard.press('Escape');
  await desktop.locator('.brand-intro').waitFor({state:'detached'});
  await desktop.keyboard.press('ArrowRight');
  assert.notEqual(await desktop.locator('.carousel-card[aria-current="true"]').getAttribute('data-mode'), initialGame,
    'the shelf is immediately usable after dismissing the ident');
  // A missing logo never plays a title-less opening: the page goes straight in once it is ready (the splash
  // falls back to the word Jambaloop). The opening may be skipped before it opens or closed as the logo fails.
  const missingMark = await pageOf(desktopContext);
  await missingMark.route('**/branding/jambaloop-logo-white.webp*', route => route.abort());
  await missingMark.goto(site + '/?intro=1', {waitUntil:'domcontentloaded'});
  await missingMark.waitForFunction(() => window.__jambaloopLaunch);
  assert.notEqual(await missingMark.evaluate(() => window.__jambaloopLaunch.intro), 'played', 'no opening without its title');
  assert.equal(await missingMark.locator('.brand-intro').count(), 0);
  await missingMark.locator('.carousel-card[aria-current="true"]').waitFor();
  await missingMark.waitForFunction(() => !document.getElementById('launch-splash'));
  const missingOpening = await pageOf(desktopContext);
  await missingOpening.route('**/opening-entry.js*', route => route.abort());
  await missingOpening.goto(site, {waitUntil:'domcontentloaded'});
  await missingOpening.locator('.carousel-card[aria-current="true"]').waitFor();
  assert.equal(await missingOpening.locator('.brand-intro').count(), 0, 'the app also boots if the optional opening module fails');
  await desktopContext.close();

  const reduced = await browser.newContext({viewport:{width:1280,height:720}, reducedMotion:'reduce'});
  await reduced.addInitScript(() => {
    // Timed from when it starts playing: before that it waits, still, for the app to be ready.
    new MutationObserver(() => {
      const panel = document.querySelector('.brand-intro');
      if (panel?.classList.contains('is-playing') && !window.__introSeen) {
        window.__introSeen = {at:performance.now(), animations:panel.getAnimations({subtree:true}).length};
      } else if (!panel && window.__introSeen && !window.__introDuration) {
        window.__introDuration = performance.now() - window.__introSeen.at;
      }
    }).observe(document, {childList:true, subtree:true, attributes:true, attributeFilter:['class']});
  });
  const quiet = await pageOf(reduced);
  await quiet.goto(site + '/?tv', {waitUntil:'domcontentloaded'});
  await quiet.waitForFunction(() => Boolean(window.__introDuration));
  const reducedResult = await quiet.evaluate(() => ({...window.__introSeen, duration:window.__introDuration}));
  assert.equal(reducedResult.animations, 0, 'reduced motion gets a static ident');
  assert.ok(reducedResult.duration < 2000, JSON.stringify(reducedResult));
  await reduced.close();
  console.log('PASS: original TV ident is remote-skippable, once per session, and brief/static with reduced motion');

  const room = await api('', null, {mode:'soclose', category:'mixed', count:5, seconds:0, questionDifficulty:'easy'}, 201);
  const phones = [];
  for (const [name, userAgent, width] of [['Ada',androidAgent,390], ['Bo',appleAgent,320]]) {
    const context = await browser.newContext({viewport:{width,height:844}, isMobile:true, hasTouch:true, userAgent});
    const phone = await pageOf(context);
    await phone.goto(site + '/?join=' + room.code, {waitUntil:'domcontentloaded'});
    await phone.locator('#join-form').waitFor();
    assert.equal(await phone.locator('.brand-intro').count(), 0, 'QR invitation bypasses the Jambaloop opening');
    assert.equal(await phone.locator('#join-room-code').inputValue(), room.code);
    const nameInput = phone.locator('#join-player-name');
    assert.ok(await nameInput.evaluate(input => parseFloat(getComputedStyle(input).fontSize) >= 16),
      'the name field does not invite small-input focus zoom');
    await nameInput.fill(name);
    await phone.locator('#join-form button[type="submit"]').tap();
    await phone.locator('.phone-lobby').waitFor();
    const help = phone.locator('.room-install-offer details');
    await help.locator('summary').waitFor();
    await help.locator('summary').tap();
    await phone.waitForFunction(() => document.querySelector('.room-install-offer details')?.open);
    assert.match(await help.innerText(), /home screen/i);
    assert.match(await help.innerText(), /internet connection/i);
    if (name === 'Bo') assert.match(await help.innerText(), /Share/);
    else assert.match(await help.innerText(), /Open in browser/);
    const touch = await help.locator('summary').evaluate(element => getComputedStyle(element).touchAction);
    assert.equal(touch, 'manipulation', 'controls disable double-tap zoom without blocking pinch zoom');
    const viewport = await phone.locator('meta[name="viewport"]').getAttribute('content');
    assert.doesNotMatch(viewport, /user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:[,\s]|$)/i);
    const bounds = await phone.evaluate(() => ({width:innerWidth, document:document.documentElement.scrollWidth}));
    assert.ok(bounds.document <= bounds.width + 1, JSON.stringify(bounds));
    await phone.screenshot({path:`browser-screenshots/phone-install-${name === 'Bo' ? 'iphone-320' : 'android-390'}.png`});
    phones.push(phone);
  }

  const [android, iphone] = phones;
  // A live room publication must not collapse instructions the player is reading.
  await api('/' + room.code + '/join', null, {name:'Cy'}, 201);
  for (const phone of phones) {
    await phone.waitForFunction(() => document.querySelector('.room-install-offer details')?.open);
    assert.equal(await phone.locator('.room-install-offer details').getAttribute('open'), '');
  }
  // Browsers own installation. A one-use/expired browser offer must gracefully
  // return to menu help, without ejecting the player or showing a fatal error.
  await android.evaluate(() => {
    const event = new Event('beforeinstallprompt', {cancelable:true});
    event.prompt = async () => { window.__installPromptCalled = true; throw new Error('expired browser offer'); };
    event.userChoice = Promise.resolve({outcome:'dismissed'});
    dispatchEvent(event);
  });
  await android.locator('.room-install-offer [data-action="install-app"]').tap();
  await android.waitForFunction(() => window.__installPromptCalled);
  await android.locator('.room-install-offer details summary').waitFor();
  assert.equal(await android.locator('.phone-lobby').count(), 1);
  console.log('PASS: QR joins offer optional Android/iPhone installation inside the room, preserve open help, and handle expired prompts');

  await advance(room);
  for (const phone of phones) {
    const input = phone.locator('.so-close-editor input[data-number]');
    await input.waitFor();
    const style = await input.evaluate(element => ({font:parseFloat(getComputedStyle(element).fontSize),
      touch:getComputedStyle(element).touchAction, scale:visualViewport?.scale ?? 1}));
    assert.ok(style.font >= 16, JSON.stringify(style));
    assert.equal(style.touch, 'manipulation');
    assert.equal(await phone.locator('.ruler-wheel').evaluate(element => getComputedStyle(element).touchAction), 'none',
      'the dedicated ruler keeps ownership of its drag gesture');
    await input.fill('42');
    await phone.locator('[data-action="submit-special"]').tap();
    await phone.waitForFunction(() => !document.querySelector('.so-close-editor input[data-number]'));
    assert.equal(await phone.evaluate(() => visualViewport?.scale ?? 1), style.scale, 'typing/locking does not change the emulated viewport scale');
  }
  const identity = await iphone.evaluate(() => JSON.parse(sessionStorage.getItem('quizmas-session')));
  await iphone.reload({waitUntil:'load'});
  assert.equal(await iphone.locator('.brand-intro').count(), 0, 'resuming a room bypasses the ident');
  await iphone.locator('.game[data-mode="soclose"]').waitFor();
  assert.equal((await api('/' + room.code, identity.key)).player.name, 'Bo');
  assert.deepEqual(errors, [], 'no browser runtime errors');
  console.log('PASS: both phones play without installing, keep accessible touch/input settings, and resume the same player');
} finally {
  await browser.close();
}
