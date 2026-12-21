// Three phone sessions in one authoritative race, including the finish and return to the games-night lobby.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {homeLauncherModes} from '../public/home-launcher.js';

let site = process.env.SITE || 'http://127.0.0.1:32000';
const output = process.env.SCREENSHOT_DIR || await mkdtemp(join(tmpdir(), 'jambaloop-marble-room-'));
await mkdir(output, {recursive: true});
const browsers = [];
const fallbackOnly = process.argv.includes('--flat');
// PHONE_SIZE=320x568 (or 844x390) plays the same race on a different phone size (phone look audit, 16 December 2026).
const [phoneWidth, phoneHeight] = (process.env.PHONE_SIZE || '390x844').split('x').map(Number);
// The fallback job exercises a device without WebGL. Only the 3D job needs a software GPU.
const renderingFlags = fallbackOnly ? ['--disable-webgl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const launch = () => chromium.launch({executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage', ...renderingFlags]});
// Keep this GPU-only run at each camera landmark until Chromium paints it. The
// fallback job uses the actual wall clock. Both use the unmodified game server.
let server;
let elapsed = 0;
if (!fallbackOnly) {
  const preloader = `let now=0; Object.defineProperty(performance,'now',{value:()=>now});
    process.on('message',value=>{ now=value; process.send(now); });`;
  server = spawn(process.execPath, ['--import','data:text/javascript,'+encodeURIComponent(preloader),'server.js'],
    {cwd:new URL('../',import.meta.url), env:{...process.env, PORT:'0'}, stdio:['ignore','pipe','inherit','ipc']});
  process.once('exit', () => server.kill());
  const [banner] = await once(server.stdout, 'data', {signal:AbortSignal.timeout(15000)});
  site = 'http://127.0.0.1:' + String(banner).match(/localhost:(\d+)/)[1];
}
async function advance(ms) {
  elapsed += ms;
  const acknowledged = once(server,'message', {signal:AbortSignal.timeout(5000)});
  server.send(elapsed);
  assert.equal((await acknowledged)[0], elapsed);
}
const errors = [];
const contexts = [];
const phones = [];
async function screen(phone, reduced = false) {
  // Each real device has its own compositor and foreground tab. Chromium's
  // background-tab throttling otherwise pauses TV/phone rendering in this test.
  const browser = fallbackOnly && browsers.length ? browsers[0] : await launch();
  if (!browsers.includes(browser)) browsers.push(browser);
  const context = await browser.newContext({viewport: phone ? {width:phoneWidth, height:phoneHeight} : {width:1280, height:720},
    deviceScaleFactor: fallbackOnly ? 1 : 0.65, isMobile: phone, hasTouch: phone, reducedMotion: reduced ? 'reduce' : 'no-preference'});
  contexts.push(context);
  const page = await context.newPage();
  if (!fallbackOnly) await page.clock.install();
  page.on('pageerror', error => errors.push(error.message));
  return page;
}
async function reachable(page, selector) {
  const box = await page.locator(selector).boundingBox();
  assert.ok(box, `${selector} is visible`);
  const {width, height} = page.viewportSize();
  assert.ok(box.x >= -1 && box.y >= -1 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1,
    `${selector} fits ${width}x${height}: ${JSON.stringify(box)}`);
  assert.ok(box.width >= 44 && box.height >= 44, `${selector} touch area too small`);
}
async function capture(page, options) {
  const liveCanvas = !fallbackOnly && await page.locator('#world canvas[data-view]').count() > 0;
  if (!liveCanvas) return page.screenshot({...options, scale:'device'});
  // Hold the real canvas only while Chromium copies its pixels. The server is
  // already at a fixed race landmark, but repeated client polls otherwise keep
  // queuing software-rendered frames. Allow the current <=360ms interpolation
  // to settle first. Controls, requests and progress checks stay on live time.
  const compositor = await page.context().newCDPSession(page);
  try {
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 400)));
    // A Playwright screenshot waits for the page's animation frame. With that
    // clock deliberately held, copy the existing Chromium surface directly.
    const clip = options.clip ? {...options.clip, scale:1} : undefined;
    const {data} = await compositor.send('Page.captureScreenshot', {
      format:'png', fromSurface:true, captureBeyondViewport:false, clip,
    });
    const pixels = Buffer.from(data,'base64');
    await writeFile(options.path,pixels);
    return pixels;
  } finally {
    await page.clock.resume();
    await compositor.detach();
  }
}
// Keep the configured raster density; CSS layout/target assertions retain the
// full viewport without upscaling the software-rendered .65-DPR capture.
const snap = (page, phase) => capture(page, {path:join(output, `room-${phase}.png`)});
// Gravity edition (6 December 2026): a racing phone only watches. It shows its
// marble, place and progress, and offers no race buttons.
async function watching(page) {
  await page.bringToFront();
  await page.locator('#phone-lane:not([hidden])').waitFor();
  await page.waitForFunction(() => document.getElementById('place')?.textContent.trim(), null, {polling:100, timeout:6000});
  assert.equal(await page.locator('#boost, #jump, .powers').count(), 0, 'No race controls on a racing phone');
  assert.equal(await page.locator('#phone-lane button').count(), 0, 'The phone lane has no buttons');
}
async function waitCamera(page, selector) {
  const canvas = page.locator(selector);
  await canvas.waitFor({state:'attached',timeout:25000});
  const raster = await canvas.evaluate(el => [el.width,el.height,Boolean(el.getContext('webgl2'))]);
  assert.ok(raster[0]>1 && raster[1]>1 && raster[2], `${selector} mounted with a valid WebGL surface: ${raster}`);
  console.log(`${selector} mounted at ${raster[0]}×${raster[1]}.`);
  return page.locator(selector);
}
const tv = await screen(false, true);
try {
  await tv.goto(new URL('/', site).href);
  await tv.locator('#game-carousel .carousel-card').first().waitFor({timeout:15000});
  await tv.locator('.brand-intro').waitFor({state:'detached'});
  const marbleAt = homeLauncherModes().findIndex(([id]) => id === 'marble');
  for (let step = 0; step < marbleAt; step++) await tv.keyboard.press('ArrowRight');
  const hostGame = tv.locator('.carousel-info[data-mode="marble"] [data-launcher-route]');
  await hostGame.waitFor();
  assert.equal(await hostGame.getAttribute('href'), '/marble-preview/room.html?host=1');
  assert.match(await hostGame.innerText(), /Host game/);
  assert.doesNotMatch(await tv.locator('.carousel-info[data-mode="marble"]').innerText(), /playtest|trial/i);
  await hostGame.click();
  await tv.waitForURL(url => url.pathname === '/marble-preview/room.html');
  await tv.waitForFunction(() => /\d{6}/.test(document.querySelector('#code')?.textContent));
  const code = (await tv.locator('#code').textContent()).trim().match(/\d{6}/)[0];
  await tv.locator('#invite').waitFor();
  const displayed = new URL(await tv.locator('#invite').getAttribute('href'), site);
  assert.equal(displayed.pathname, '/marble-preview/room.html');
  assert.equal(displayed.searchParams.get('room'), code);
  assert.equal((await tv.locator('#display-join-code').innerText()).trim(), code);
  assert.equal(await tv.locator('#fill-grid').getAttribute('aria-pressed'), 'true', 'Fill starts on');
  const invite = new URL(displayed.pathname + displayed.search, site);
  await tv.waitForFunction(() => document.querySelector('#qr')?.naturalWidth > 0);
  await snap(tv, 'lobby');
  console.log(`Room ${code} is open; joining the three phone contexts.`);
  const entrants = [{name:'Nora', pick:6}, {name:'Jules', pick:7}, {name:'Rio', pick:1}];
  for (const {name, pick} of entrants) {
    const page = await screen(true, true);
    await page.bringToFront();
    phones.push(page);
    if (phones.length === 1) {
      // A normal Jambaloop room code must find this race too; the dedicated
      // invitation is a convenience, not a separate player identity system.
      await page.goto(site);
      // Filling an inert field behind the opening modal does not enter text.
      // Follow the real home flow before exercising the normal room-code join.
      await page.locator('.brand-intro').waitFor({state:'detached'});
      await page.locator('#home-room-code').fill(code);
      await page.locator('#home-player-name').fill(name);
      assert.equal(await page.locator('#home-room-code').inputValue(), code);
      assert.equal(await page.locator('#home-player-name').inputValue(), name);
      const [joined] = await Promise.all([
        page.waitForResponse(response => response.request().method() === 'POST' &&
          new URL(response.url()).pathname === '/api/rooms/' + code + '/join'),
        page.locator('#home-join-form [type="submit"]').tap(),
      ]);
      assert.equal(joined.status(), 201, 'Normal room-code join succeeds before Marble navigation');
      await page.waitForURL(url => url.pathname === '/marble-preview/room.html');
    } else {
      await page.goto(invite.href);
      await page.locator('#join-name').fill(name);
      await reachable(page, '#join-room');
      await page.locator('#join-room').tap();
    }
    const selector = `[data-pick="${pick}"]`;
    await page.locator('#picks').waitFor();
    if (pick >= 4) await page.locator('#next-picks').tap();
    await page.locator(selector).waitFor();
    await reachable(page, selector);
    await page.locator(selector).tap();
    await page.locator(selector + '[aria-pressed="true"]').waitFor();
    if (phones.length === 1) await snap(page, 'phone-pick');
    const alternatives = await page.locator('#picks [data-pick][aria-pressed=false]:visible').evaluateAll(buttons =>
      buttons.map(button => button.disabled));
    assert.ok(alternatives.length && alternatives.every(Boolean), 'After locking, alternative picks visibly disable');
    await tv.locator(`#rankings li[data-marble-id="${pick}"]`).waitFor();
    if (phones.length === 1) {
      assert.match(await tv.locator('#status').innerText(), /five house marbles/);
      assert.ok(await tv.locator('#start').isEnabled(), 'One locked racer is enough with Fill the grid on');
      await tv.locator('#fill-grid').click();
      await tv.locator('#fill-grid[aria-pressed="false"]').waitFor();
      assert.ok(await tv.locator('#start').isDisabled(), 'Fill off needs a second locked racer');
    } else if (phones.length === 2) {
      assert.ok(await tv.locator('#start').isEnabled(), 'A second locked racer enables Start with Fill off');
    }
  }
  await tv.bringToFront();
  // Several courses (7 December 2026): the TV picks a course; phones see its name.
  const chosenCourse = fallbackOnly ? 'cascade' : 'whirlpool';
  assert.equal(await tv.locator('#course-choice [data-course="random"]').getAttribute('aria-pressed'), 'true', 'Random is the default course');
  await reachable(tv, `#course-choice [data-course="${chosenCourse}"]`);
  await tv.locator(`#course-choice [data-course="${chosenCourse}"]`).click();
  await tv.locator(`#course-choice [data-course="${chosenCourse}"][aria-pressed="true"]`).waitFor();
  const courseWord = chosenCourse === 'cascade' ? 'Cascade' : 'Whirlpool';
  await phones[1].waitForFunction(word => document.querySelector('#phase-label').textContent.includes(word), courseWord, {timeout:5000});
  assert.ok(await phones[1].locator('#course-panel').isHidden(), 'Only the TV and captain choose the course');
  // A phone whose tap lost the marble to someone else is told so. That message belongs to the starting grid
  // and must not sit under the race it then watches (bug hunt, 9 December 2026).
  let watcher;
  if (fallbackOnly) {
    watcher = await screen(true, true);
    await watcher.goto(invite.href);
    await watcher.locator('#join-name').fill('Wren');
    await watcher.locator('#join-room').tap();
    await watcher.locator('#picks').waitFor();
    await watcher.route('**/marble/pick', route => route.fulfill({status:409, contentType:'application/json',
      body:JSON.stringify({error:'This pick is no longer available.'})}));
    await watcher.locator('#picks [data-pick]:visible:not([disabled])').first().tap();
    await watcher.waitForFunction(() => document.querySelector('#notice').textContent.includes('no longer available'));
    await tv.bringToFront();
  }
  // This heat is for the three real entrants with Fill left off.
  assert.equal(await tv.locator('#fill-grid').getAttribute('aria-pressed'), 'false');
  assert.doesNotMatch(await tv.locator('#status').innerText(), /House marbles/);
  await reachable(tv, '#start');
  await tv.locator('#start').click();
  console.log(`All three entrants locked on ${chosenCourse}. Race started.`);
  if (watcher) {
    await watcher.locator('main[data-phase="racing"]').waitFor();
    assert.equal((await watcher.locator('#notice').textContent()).trim(), '', 'A refused pick is not still on screen once the race is on');
    await watcher.locator('#flat-course:not([hidden])').waitFor();
  }
  for (const page of phones) await watching(page);
  console.log('Every phone is watching its own marble.');
  if (fallbackOnly) {
    await phones[0].reload();
    await watching(phones[0]);
    assert.equal(await tv.locator('#flat-course svg').getAttribute('data-course'), chosenCourse, 'The map shows the chosen course');
    await snap(tv,'flat-race');
    await snap(phones[0],'flat-phone');
  } else {
    // The clock is held, so all three maps receive identical positions across
    // these successful polls.
    const quietPhone = phones[2];
    const nextPoll = () => quietPhone.waitForResponse(res => res.ok() && new URL(res.url()).pathname.endsWith('/marble'));
    await nextPoll();
    await nextPoll();
    const changes = await quietPhone.evaluateHandle(() => {
      const updates = [];
      const observer = new MutationObserver(records => updates.push(...records));
      observer.observe(document.querySelector('#flat-course'), {attributes:true, subtree:true});
      return {updates, observer};
    });
    await nextPoll();
    await nextPoll();
    const count = await changes.evaluate(({updates, observer}) => { observer.disconnect(); return updates.length; });
    await changes.dispose();
    assert.equal(count, 0, 'Unchanged physics snapshots leave the course at its last frame');
    await advance(3000);
    await tv.emulateMedia({reducedMotion:'no-preference'});
    console.log('Rendering the TV at 3.0 seconds.');
    const tvCamera = await waitCamera(tv, '#world canvas[data-view=tv]');
    assert.equal(await tv.locator('#world canvas').getAttribute('data-course'), chosenCourse, 'The TV draws the chosen course');
    const sorted = entrants.map(({pick}) => pick).sort();
    await tv.waitForFunction(ids => {
      const leaders = document.querySelector('#world canvas[data-view=tv]')?.dataset.leaders;
      const rows = [...document.querySelectorAll('#rankings li')].map(row => row.dataset.marbleId);
      return leaders === rows.join(',') && rows.length === ids.length && rows.map(Number).sort().join() === ids.join();
    }, sorted, {polling:180, timeout:7000});
    console.log('TV is following the three ranked marbles.');
    await snap(tv, 'tv-racing');
    await phones[2].locator('#flat-course:not([hidden])').waitFor();
    assert.equal(await phones[2].locator('#circuit canvas').count(), 0, 'Reduced-motion phone uses the flat course');
    await snap(phones[2], 'reduced-motion');
    // Real phones have separate GPUs. Exercise the two perspectives successively on the single CI GPU.
    for (const [index, {pick}] of entrants.slice(0, 2).entries()) {
      const page = phones[index];
      await page.emulateMedia({reducedMotion:'no-preference'});
      const cameraSelector = `#circuit canvas[data-view=pov][data-follow="${pick}"]`;
      const camera = await waitCamera(page, cameraSelector);
      assert.ok(await camera.evaluate(el => Boolean(el.getContext('webgl2'))), 'Phone POV is a live WebGL renderer');
      if (index === 0) {
        assert.ok(await tvCamera.isVisible(), 'The TV can follow the leaders while a real phone renders its own POV');
        await tv.emulateMedia({reducedMotion:'reduce'});
        await tvCamera.waitFor({state:'detached'});
      }
      assert.ok(!await page.locator('#start').isVisible(), 'Racers have phone controls only');
      const box = await camera.boundingBox();
      assert.ok(box.width >= 220 && box.height >= 85 && box.y >= 0 && box.y + box.height <= 845, 'Phone camera fits');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
        document.documentElement.scrollHeight <= innerHeight + 1), 'Phone race fits without scrolling');
      const surface = await camera.elementHandle();
      const liveSurface = canvas => canvas.isConnected && !canvas.getContext('webgl2').isContextLost();
      assert.ok(await surface.evaluate(liveSurface), 'Movement sample starts with a live phone canvas');
      const firstFrame = await capture(page, {clip:box, path:join(output, `room-pov-${pick}-before.png`)});
      const progress = await page.locator('#own-progress').evaluate(el => el.style.width);
      await advance(4500);
      await page.waitForFunction(previous => document.getElementById('own-progress').style.width !== previous, progress, {polling:120, timeout:5000});
      const nextFrame = await capture(page, {clip:box, path:join(output, `room-pov-${pick}-after.png`)});
      assert.ok(await surface.evaluate(liveSurface), 'The same live phone canvas survives both movement samples');
      assert.ok(!nextFrame.equals(firstFrame), 'POV course pixels move with the racer');
      await snap(page, index === 0 ? 'phone-racing' : 'phone-pov-second');
      if (index === 0) {
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.reload();
        await watching(page);
        assert.equal(await page.locator('#phase-heading').textContent(), 'Magma');
        assert.equal(await page.locator('#rankings li[data-marble-id="6"] b').textContent(), 'Nora');
      } else {
        await camera.evaluate(canvas => {
          const extension = canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
          if (!extension) throw Error('Missing WebGL context loss extension');
          extension.loseContext();
        });
        await page.locator('#flat-course:not([hidden])').waitFor();
        await watching(page);
        await snap(page, 'pov-fallback');
      }
    }
  }
  for (const page of phones) assert.equal(await page.locator('#boost, #jump').count(), 0, 'Still no race controls');
  console.log(fallbackOnly ? 'Map view and reconnect verified. Waiting for finish.' :
    'Both moving phone POVs, graphics loss and reconnect verified. Waiting for finish.');
  if (!fallbackOnly) await advance(180000);
  await tv.locator('#rematch').waitFor({timeout: 150000});
  const rows = await tv.locator('#rankings li').allTextContents();
  for (const {name} of entrants) assert.ok(rows.some(row => row.includes(name)), `${name} missed from final results`);
  assert.equal(rows.length, entrants.length, 'One result per real entrant');
  // The heat ends at the cut-off after the winner (17 December 2026): finishers show a time, anyone still
  // rolling shows how far they got, and every finisher is listed above them.
  const kinds = rows.map(row => / s$/.test(row) ? 'time' : /DNF · \d+%$/.test(row) ? 'dnf' : 'other');
  assert.ok(!kinds.includes('other'), 'Every result is a time or a distance: ' + JSON.stringify(rows));
  assert.ok(kinds[0] === 'time' && kinds.lastIndexOf('time') < (kinds.indexOf('dnf') + 1 || Infinity), 'Finishers above marbles that did not finish');
  const ended = await tv.locator('#status').innerText();
  assert.match(ended, kinds.includes('dnf') ? /crossed the line before the end/ : /have finished/);
  await reachable(tv, '#rematch');
  await snap(tv, 'final');
  await snap(phones[0], 'phone-final');
  await tv.locator('#rematch').click();
  await tv.locator('#start').waitFor();
  for (const [index, {pick}] of entrants.entries()) {
    const page = phones[index];
    await page.locator('#picks').waitFor();
    if (!await page.locator(`[data-pick="${pick}"]`).isVisible()) await page.locator('#next-picks').tap();
    await page.locator(`[data-pick="${pick}"]`).waitFor();
  }
  await reachable(tv, '#exit');
  await tv.locator('#exit').click();
  await tv.waitForURL(url => url.pathname !== '/marble-preview/room.html');
  const lobby = tv.locator('.game.host-screen[data-phase=lobby]');
  await lobby.waitFor();
  assert.ok((await lobby.innerText()).includes(code), 'The games-night room code survives the race');
  for (const [index, {name}] of entrants.entries()) {
    await phones[index].waitForURL(url => url.pathname === '/');
    await phones[index].locator('.game.player-only[data-phase=lobby]').waitFor();
    assert.ok((await lobby.innerText()).includes(name), `${name} remained in the original lobby`);
  }
  const seats = await Promise.all(phones.map(page => page.evaluate(() => JSON.parse(sessionStorage.getItem('quizmas-session')))));
  const captain = phones[0];
  await captain.locator('[data-action="picker-open"]').click();
  await captain.locator('[data-picker-phone] .carousel-card[aria-current="true"]').waitFor();
  for (let step = 0; step < homeLauncherModes().length; step++) {
    const centred = captain.locator('[data-picker-phone] .carousel-card[aria-current="true"]');
    if (await centred.getAttribute('data-mode') === 'marble') break;
    const previous = await centred.getAttribute('data-mode');
    await captain.locator('[data-action="picker-step"][data-direction="1"]').click();
    await captain.waitForFunction(mode => document.querySelector('[data-picker-phone] .carousel-card[aria-current="true"]')?.dataset.mode !== mode, previous);
  }
  await tv.locator('[data-picker-tv] .carousel-card[data-mode="marble"][aria-current="true"]').waitFor();
  assert.equal(await phones[1].locator('[data-action="picker-play"]').count(), 0, 'only the captain or TV can choose');
  assert.equal(await captain.locator('[data-action="picker-settings"]').innerText(), 'Race setup');
  await captain.locator('[data-action="picker-play"]').click();
  for (const page of [tv, ...phones]) {
    await page.waitForURL(url => url.pathname === '/marble-preview/room.html');
    await page.locator('main[data-phase="lobby"]').waitFor();
    assert.equal((await page.locator('#code').innerText()).trim(), code);
  }
  for (const [index, page] of phones.entries()) assert.deepEqual(await page.evaluate(() => JSON.parse(sessionStorage.getItem('quizmas-session'))), seats[index], 'picker entry preserves the original phone session');
  await snap(tv, 'shared-picker-reentry');
  await tv.locator('#exit').click();
  await tv.waitForURL(url => url.pathname === '/');
  if (fallbackOnly) {
    // Use a clean host session so the previous three entrants cannot accidentally
    // satisfy the solo start requirement.
    const soloTV = await screen(false, true);
    await soloTV.goto(new URL('/marble-preview/room.html?host=1', site).href);
    await soloTV.locator('#invite').waitFor();
    const soloCode = (await soloTV.locator('#display-join-code').innerText()).trim();
    assert.match(soloCode, /^\d{6}$/);
    assert.equal(await soloTV.locator('#fill-grid').getAttribute('aria-pressed'), 'true');
    const soloPhone = await screen(true, true);
    await soloPhone.goto(new URL(await soloTV.locator('#invite').getAttribute('href'),site).href);
    await soloPhone.locator('#join-name').fill('Solo racer');
    await soloPhone.locator('#join-room').tap();
    await soloPhone.locator('#picks button[data-pick]').first().tap();
    await soloPhone.locator('#picks button[data-pick][aria-pressed=true]').waitFor();
    await soloTV.waitForFunction(() => !document.querySelector('#start').disabled);
    await reachable(soloTV,'#start');
    await snap(soloTV,'solo-tv');
    await snap(soloPhone,'solo-phone');
    await soloTV.locator('#start').focus();
    await soloTV.keyboard.press('Enter');
    await soloTV.locator('main[data-phase="racing"]').waitFor();
    await watching(soloPhone);
    assert.equal(await soloTV.locator('#rankings li.house').count(),5);
    assert.equal(await soloTV.locator('#rankings li:not(.house)').count(),1);
    console.log('PASS solo filled heat: phone picks, TV starts, and exactly five house marbles join.');
  }
  assert.deepEqual(errors, []);
  console.log(`PASS ${fallbackOnly ? 'flat room' : 'room'} ${code}: Host game, normal code join, three racing controllers, reconnect, finish, rematch and captain's shared-picker re-entry all retain the same room.`);
} catch (error) {
  for (const page of [tv, ...phones]) console.error(await page.evaluate(() => ({
    path:location.pathname, phase:document.querySelector('main')?.dataset.phase,
    heading:document.querySelector('#phase-heading')?.textContent, status:document.querySelector('#notice')?.textContent,
    visible:document.visibilityState, online:navigator.onLine,
    camera:[...document.querySelectorAll('#world canvas')].map(c=>({view:c.dataset.view, follow:c.dataset.follow,
      leaders:c.dataset.leaders, width:c.width, height:c.height, cssWidth:c.clientWidth, cssHeight:c.clientHeight})),
  })).catch(() => 'Page unavailable'));
  console.error('Browser exceptions', errors);
  await Promise.allSettled([snap(tv, 'failure-tv'), ...phones.map((page, i) => snap(page, `failure-phone-${i}`))]);
  throw error;
} finally {
  await Promise.allSettled(contexts.map(context => context.close()));
  await Promise.allSettled(browsers.map(browser => browser.close()));
  server?.kill();
}
