// Three phone sessions in one authoritative race, including the finish and return to the games-night lobby.
import assert from 'node:assert/strict';
import {mkdir, mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {homeLauncherModes} from '../public/home-launcher.js';
import { showShelf } from './settings-helpers.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const output = process.env.SCREENSHOT_DIR || await mkdtemp(join(tmpdir(), 'jambaloop-marble-room-'));
await mkdir(output, {recursive: true});
const browsers = [];
// PHONE_SIZE=320x568 (or 844x390) plays the same race on a different phone size (phone look audit, 16 December 2026).
const [phoneWidth, phoneHeight] = (process.env.PHONE_SIZE || '390x844').split('x').map(Number);
// The race is drawn flat on a 2D canvas (24 December 2026), so it must run on a device with no WebGL at all. One
// mode, on the real clock and the unmodified game server; the old --flat switch is accepted and changes nothing.
const launch = () => chromium.launch({executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-webgl']});
const errors = [];
const fetched = new Set();
const contexts = [];
const phones = [];
async function screen(phone, reduced = false) {
  // Each real device has its own compositor and foreground tab. Chromium's
  // background-tab throttling otherwise pauses TV/phone rendering in this test.
  const browser = browsers.length ? browsers[0] : await launch();
  if (!browsers.includes(browser)) browsers.push(browser);
  const context = await browser.newContext({viewport: phone ? {width:phoneWidth, height:phoneHeight} : {width:1280, height:720},
    deviceScaleFactor: 1, isMobile: phone, hasTouch: phone, reducedMotion: reduced ? 'reduce' : 'no-preference'});
  contexts.push(context);
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => fetched.add(new URL(request.url()).pathname));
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
const capture = (page, options) => page.screenshot({...options, scale:'device'});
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
// What a screen's race picture is doing: its shape, where its camera is, and whether anything is painted on it.
const picture = page => page.locator('#flat-course canvas.road-view').evaluate(canvas => {
  const box = canvas.getBoundingClientRect(), data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  const colours = new Set();
  for (let i = 0; i < data.length; i += 4 * 61) colours.add(data[i] >> 4 << 8 | data[i + 1] >> 4 << 4 | data[i + 2] >> 4);
  return {view:canvas.dataset.view, course:canvas.dataset.course, from:Number(canvas.dataset.from), scale:Number(canvas.dataset.scale),
    width:box.width, height:box.height, top:box.top, bottom:box.bottom, colours:colours.size,
    miniMap:!document.querySelector('#mini-map').hidden, scrolls:document.documentElement.scrollHeight > innerHeight + 1 || document.documentElement.scrollWidth > innerWidth};
});
// Ordinary screens, as a room has them: the camera eases and a race is painted on every frame. The third phone
// asks for reduced motion.
const tv = await screen(false);
try {
  await tv.goto(new URL('/', site).href);
  await showShelf(tv);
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
    const page = await screen(true, phones.length === 2);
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
  const chosenCourse = 'cascade';
  assert.equal(await tv.locator('#course-choice [data-course="random"]').getAttribute('aria-pressed'), 'true', 'Random is the default course');
  await reachable(tv, `#course-choice [data-course="${chosenCourse}"]`);
  await tv.locator(`#course-choice [data-course="${chosenCourse}"]`).click();
  await tv.locator(`#course-choice [data-course="${chosenCourse}"][aria-pressed="true"]`).waitFor();
  const courseWord = chosenCourse === 'cascade' ? 'Cascade' : 'Whirlpool';
  await phones[1].waitForFunction(word => document.querySelector('#phase-label').textContent.includes(word), courseWord, {timeout:5000});
  assert.ok(await phones[1].locator('#course-panel').isHidden(), 'Only the TV and captain choose the course');
  // A phone whose tap lost the marble to someone else is told so. That message belongs to the starting grid
  // and must not sit under the race it then watches (bug hunt, 9 December 2026).
  const watcher = await screen(true);
  await watcher.goto(invite.href);
  await watcher.locator('#join-name').fill('Wren');
  await watcher.locator('#join-room').tap();
  await watcher.locator('#picks').waitFor();
  await watcher.route('**/marble/pick', route => route.fulfill({status:409, contentType:'application/json',
    body:JSON.stringify({error:'This pick is no longer available.'})}));
  await watcher.locator('#picks [data-pick]:visible:not([disabled])').first().tap();
  await watcher.waitForFunction(() => document.querySelector('#notice').textContent.includes('no longer available'));
  await tv.bringToFront();
  // This heat is for the three real entrants with Fill left off.
  assert.equal(await tv.locator('#fill-grid').getAttribute('aria-pressed'), 'false');
  assert.doesNotMatch(await tv.locator('#status').innerText(), /House marbles/);
  await reachable(tv, '#start');
  await tv.locator('#start').click();
  console.log(`All three entrants locked on ${chosenCourse}. Race started.`);
  await watcher.locator('main[data-phase="racing"]').waitFor();
  assert.equal((await watcher.locator('#notice').textContent()).trim(), '', 'A refused pick is not still on screen once the race is on');
  await watcher.locator('#flat-course:not([hidden]) canvas.road-view').waitFor();
  for (const page of phones) await watching(page);
  console.log('Every phone is watching its own marble.');
  await phones[0].reload();
  await watching(phones[0]);
  // The flat race picture (24 December 2026). The TV watches the leaders across a wide panel with the plan of the
  // whole course in the corner; a racing phone rides with its own marble; a phone with no marble watches the leaders.
  // The start hopper is twice the road's width, so the opening shot stands further back; measure past it.
  await tv.waitForFunction(() => Number(document.querySelector('#flat-course canvas.road-view')?.dataset.from) > 11, null, {timeout:20000});
  await phones[2].waitForFunction(() => Number(document.querySelector('#flat-course canvas.road-view')?.dataset.from) > 11, null, {timeout:20000});
  const tvShot = await picture(tv);
  assert.equal(tvShot.course, chosenCourse, 'The TV draws the chosen course');
  assert.equal(tvShot.view, 'across', 'The road runs across the TV');
  assert.ok(tvShot.miniMap, 'The TV keeps the plan of the whole course in the corner');
  assert.ok(await tv.locator('#mini-map svg').isVisible(), 'The plan is drawn');
  assert.ok(tvShot.colours >= 12, `The TV picture is painted (${tvShot.colours} colours)`);
  assert.ok(tvShot.width >= 600 && tvShot.height >= 300, `The TV picture has room: ${tvShot.width}×${tvShot.height}`);
  // 720p: a marble is at least 20px across, so its colour and mark can be told apart from the sofa.
  assert.ok(.34 * tvShot.scale >= 20, `Marbles are big enough on the TV: ${(.34 * tvShot.scale).toFixed(1)}px across`);
  await snap(tv, 'flat-race');
  for (const [index, page] of phones.entries()) {
    const shot = await picture(page);
    assert.equal(shot.course, chosenCourse, 'The phone draws the chosen course');
    assert.ok(!shot.miniMap, 'A racing phone has its own marble to follow, not the plan');
    assert.ok(shot.colours >= 12, `Phone ${index} picture is painted (${shot.colours} colours)`);
    assert.ok(shot.width >= 220 && shot.height >= 85 && shot.top >= 0 && shot.bottom <= phoneHeight + 1, `Phone ${index} picture fits: ${JSON.stringify(shot)}`);
    assert.ok(!shot.scrolls, `Phone ${index} race fits without scrolling`);
    assert.ok(.34 * shot.scale >= 13, `Marbles are big enough on phone ${index}: ${(.34 * shot.scale).toFixed(1)}px across`);
  }
  const watching3 = await picture(watcher);
  assert.ok(watching3.miniMap, 'A phone with no marble watches the leaders with the plan in the corner');
  await snap(phones[0], 'flat-phone');
  await snap(watcher, 'flat-spectator');
  // The cameras move down the course with the race, on the TV and on a phone.
  const before = [tvShot.from, (await picture(phones[1])).from];
  await tv.waitForFunction(from => Number(document.querySelector('#flat-course canvas.road-view').dataset.from) > from + 3, before[0], {polling:200, timeout:20000});
  // A phone's camera goes where its own marble goes, which may be waiting at a shut gate while the leader rolls on.
  await phones[1].bringToFront();
  await phones[1].waitForFunction(from => Number(document.querySelector('#flat-course canvas.road-view').dataset.from) > from + 1, before[1], {polling:200, timeout:30000});
  await tv.bringToFront();
  await snap(tv, 'flat-race-later');
  for (const page of phones) assert.equal(await page.locator('#boost, #jump').count(), 0, 'Still no race controls');
  console.log('Flat race picture and reconnect verified. Waiting for finish.');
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
  await captain.locator('[data-picker-phone] .picker-tile[data-mode="marble"]').tap();
  await tv.locator('[data-picker-tv] .picker-tile[data-mode="marble"][aria-current="true"]').waitFor();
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
  {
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
  const heavy = [...fetched].filter(path => /^\/marble-preview\//.test(path) && /three|\.glb$|\/course\.js$|camera-fit/.test(path));
  assert.deepEqual(heavy, [], 'The Marble Race pages fetch no 3D code or models');
  assert.deepEqual(errors, []);
  console.log(`PASS room ${code}: Host game, normal code join, three racing controllers, reconnect, finish, rematch and captain's shared-picker re-entry all retain the same room.`);
} catch (error) {
  for (const page of [tv, ...phones]) console.error(await page.evaluate(() => ({
    path:location.pathname, phase:document.querySelector('main')?.dataset.phase,
    heading:document.querySelector('#phase-heading')?.textContent, status:document.querySelector('#notice')?.textContent,
    visible:document.visibilityState, online:navigator.onLine,
    camera:[...document.querySelectorAll('#flat-course canvas')].map(c=>({view:c.dataset.view, course:c.dataset.course,
      from:c.dataset.from, scale:c.dataset.scale, width:c.width, height:c.height, cssWidth:c.clientWidth, cssHeight:c.clientHeight})),
  })).catch(() => 'Page unavailable'));
  console.error('Browser exceptions', errors);
  await Promise.allSettled([snap(tv, 'failure-tv'), ...phones.map((page, i) => snap(page, `failure-phone-${i}`))]);
  throw error;
} finally {
  await Promise.allSettled(contexts.map(context => context.close()));
  await Promise.allSettled(browsers.map(browser => browser.close()));
}
