// Turnbuckle Tussle · Main Event in real browsers (stage 2, 17 December 2026). Starts its own room server with the
// normal clock (override with MAIN_EVENT_TIME_SCALE) and plays two whole matches through the phones' own buttons:
//   1. Pick, Free-for-all: a Fire TV (1280×720, the 3D ring) and three phones (320px portrait, short landscape and
//      a reduced-motion phone). Checks the pick board, ring, results and the TV's house collection, the text floor
//      and the no-scroll fit at 1280×720 and 1920×1080, and measures the ring's draw calls and texture memory.
//   2. Pack wheel: a TV with WebGL switched off (the flat fallback) and a reduced-motion TV (the still), two phones.
//   3. Eight seats on the Fire TV: the heaviest ring, measured (ME_ONLY=eight runs it alone).
//   4. Big group (19 December 2026): twenty-four players in eight stables of three on the Fire TV. The stables on the
//      pick screen at 1280×720 and 1920×1080, a 320px phone voting for its stable's wrestler and move ("Your vote is
//      in" until the stable agrees), and the ring measured over sixteen moves (ME_ONLY=stables runs it alone).
// It waits for state and drawn markers throughout, never for a fixed time, and fails on any page error.
//   CHROME_BIN=... ME_PORT=31210 node scripts/main-event-browser.mjs
// Screenshots (modest JPEGs) go to ME_SCREENSHOTS (default browser-screenshots).
// ME_PHONE_THROTTLE=4 slows the phones' CPU four times, to reproduce a slow runner locally.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {setTimeout as pause} from 'node:timers/promises';
import {chromium} from 'playwright';

// Below 32768: above that, Linux may already have given the port to somebody's outgoing connection.
const port = Number(process.env.ME_PORT) || 31210;
const site = 'http://127.0.0.1:' + port;
const output = process.env.ME_SCREENSHOTS || 'browser-screenshots';
const fireAgent = 'Mozilla/5.0 (Linux; Android 9; AFTKA Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 Chrome/120.0.6099.230 Safari/537.36';
await mkdir(output, {recursive:true});

const server = spawn(process.execPath, ['server.js'], {cwd:new URL('..', import.meta.url).pathname,
  env:{...process.env, PORT:String(port), PUBLIC_URL:'', ROOM_HANDOVER_URL:'', RENDER_EXTERNAL_URL:'',
    // Capturing the board at both resolutions can outlast an accelerated pick window.
    MAIN_EVENT_TIME_SCALE:process.env.MAIN_EVENT_TIME_SCALE || '1'},
  stdio:['ignore', 'pipe', 'inherit']});
await once(server.stdout, 'data');
server.stdout.resume();
const launch = {args:['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-angle=swiftshader']};
if (process.env.CHROME_BIN) launch.executablePath = process.env.CHROME_BIN;
const browser = await chromium.launch(launch);
// A second browser with WebGL switched off entirely, for the flat fallback.
const noGl = await chromium.launch({...launch, args:['--no-sandbox', '--disable-dev-shm-usage', '--disable-webgl', '--disable-webgl2', '--disable-3d-apis']});
const errors = [];
const failedAssets = [];

async function api(path, key, body, status = body === undefined ? 200 : 204) {
  const response = await fetch(site + '/api/rooms' + path, {method:body === undefined ? 'GET' : 'POST',
    headers:{'content-type':'application/json', ...(key ? {'x-game-key':key} : {})},
    ...(body === undefined ? {} : {body:JSON.stringify(body)}), signal:AbortSignal.timeout(15000)});
  if (Array.isArray(status) ? !status.includes(response.status) : response.status !== status) {
    assert.fail(path + ': ' + response.status + ' ' + await response.text());
  }
  return response.status === 204 ? undefined : response.json().catch(() => undefined);
}

/** How often a phone's screen was rebuilt in the last ten seconds (for a failing tap's report). */
const rebuildReport = page => !page ? Promise.resolve('no page') : page.evaluate(() =>
  (window.__meRebuilds ?? []).filter(at => performance.now() - at < 10000).length + ' screen rebuilds in the last 10 s').catch(() => 'no report');
/**
 * A phone's tap (or wait) for one step. The step has its own clock, and on a slow CI
 * runner it can run out between reading the step and the tap landing: the server plays the autopilot move and the
 * next screen replaces the buttons, so the old tap would wait for a button that is never coming back. Each try is
 * short; between tries the server is asked whether the step is still this phone's. If it moved on, the tap is given
 * up (counted in `missed`; the match carries on, like a player who was too slow). If the step is still open after 30
 * seconds, it fails with how often the phone's screen was rebuilt meanwhile.
 */
const missed = {count:0, notes:[]};
async function forStep(room, seat, turnId, label, attempt) {
  const deadline = Date.now() + 30000;
  for (;;) {
    try { await attempt(2500); return true; } catch (error) {
      if (error?.name !== 'TimeoutError') throw error;
      const now = await api(room.path, seat.key);
      const me = now.mainEvent?.me;
      if (now.mainEvent?.turnId !== turnId || !(me?.canPick || me?.canSpin || me?.canReact || me?.canAct)) {
        missed.count++;
        if (missed.notes.length < 6) missed.notes.push(`${label} (${await rebuildReport(error.page)})`);
        return false;
      }
      if (Date.now() > deadline) {
        error.message += ' · the step is still open · ' + await rebuildReport(error.page);
        error.stack = error.message;
        throw error;
      }
    }
  }
}
const tryTap = (page, selector) => timeout => page.click(selector, {timeout}).catch(error => { error.page = page; throw error; });
const tryWait = (page, selector) => timeout => page.waitForSelector(selector, {timeout}).catch(error => { error.page = page; throw error; });

async function screen({phone = false, landscape = false, reduced = false, tv = false, wide = false, on = browser} = {}) {
  const viewport = wide ? {width:1920, height:1080} : tv ? {width:1280, height:720} : landscape ? {width:568, height:320} : phone ? {width:320, height:568} : {width:375, height:667};
  const context = await on.newContext({viewport, isMobile:!tv, hasTouch:!tv, reducedMotion:reduced ? 'reduce' : 'no-preference',
    ...(tv ? {userAgent:fireAgent} : {})});
  const page = await context.newPage();
  // Phones: when the screen was rebuilt, for the report if a tap cannot land.
  if (!tv && !wide) await page.addInitScript(() => {
    const rebuilds = window.__meRebuilds = [];
    new MutationObserver(list => {
      for (const change of list) for (const node of change.addedNodes) if (node.nodeType === 1 && node.matches('section.game')) rebuilds.push(performance.now());
    }).observe(document, {childList:true, subtree:true});
  });
  page.on('pageerror', error => errors.push(error.message));
  // ME_PHONE_THROTTLE=4 slows every phone's CPU (a slow CI runner or an old phone) for local reproduction.
  if (!tv && !wide && Number(process.env.ME_PHONE_THROTTLE) > 1) {
    await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', {rate:Number(process.env.ME_PHONE_THROTTLE)});
  }
  page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push('console: ' + message.text()); });
  page.on('response', response => {
    const path = new URL(response.url()).pathname;
    if (response.status() >= 400 && /\.(svg|webp|css|js|mp3|png|jpg|woff2)$/.test(path)) failedAssets.push(path + ':' + response.status());
  });
  return page;
}
async function mount(page, room, seat) {
  await page.goto(site, {waitUntil:'domcontentloaded'});
  await page.evaluate(({code, key, host, name}) => {
    sessionStorage.setItem('quizmas-session', JSON.stringify({code, key, host, ...(name ? {name} : {})}));
    sessionStorage.setItem('jambaloop-welcomed', code);
  }, {code:room.code, key:seat?.key ?? room.host, host:!seat, name:seat?.name});
  await page.goto(site + (seat ? '' : '/?tv'), {waitUntil:'domcontentloaded'});
}
const settle = page => page.evaluate(async () => {
  await document.fonts.ready;
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
});
async function shot(page, name) {
  await settle(page);
  await page.screenshot({path:`${output}/${name}.jpg`, type:'jpeg', quality:72, animations:'allow'});
}
async function until(read, predicate, label, ms = 30000) {
  const deadline = Date.now() + ms;
  for (;;) {
    const value = await read();
    if (predicate(value)) return value;
    if (Date.now() > deadline) assert.fail(label + ' (phase ' + value?.mainEvent?.phase + ')');
    await pause(60);
  }
}
async function noSideways(page, label) {
  const sizes = await page.evaluate(() => ({scroll:document.scrollingElement.scrollWidth, width:innerWidth}));
  assert.ok(sizes.scroll <= sizes.width + 1, `${label}: no sideways scrolling (${sizes.scroll} > ${sizes.width})`);
}
/** The TV fits without scrolling, and no visible text is below the TV floor (the ring's own overlay at its drawn scale). */
async function tvFits(page, label) {
  await settle(page);
  const report = await page.evaluate(async () => {
    const {tvTextFloor} = await import('/tv-legibility.js');
    const floor = tvTextFloor();
    const small = [];
    // The Main Event panel itself; the shared room chrome has its own checks.
    const game = document.querySelector('.me-tv, .me-results') ?? document.body;
    for (const element of game.querySelectorAll('*')) {
      if (!element.offsetParent && getComputedStyle(element).position !== 'fixed') continue;
      if (element.closest('svg, canvas, .sr-only, [hidden]')) continue;
      const own = [...element.childNodes].some(node => node.nodeType === 3 && node.textContent.trim());
      if (!own) continue;
      const style = getComputedStyle(element);
      if (style.visibility === 'hidden' || Number(style.opacity) === 0) continue;
      // Text inside the ring is drawn at the ring's resting scale (entrance and hit animations are left out).
      const stage = element.closest('.me-stage');
      const scale = element.closest('.me-stage-inner') ? parseFloat(getComputedStyle(stage).getPropertyValue('--me-scale')) : 1;
      const size = parseFloat(style.fontSize) * scale;
      if (size < floor - 0.5) small.push(`${element.className || element.tagName}: ${size.toFixed(1)}px (${style.fontSize} at ×${scale.toFixed(2)}) "${element.textContent.trim().slice(0, 30)}"`);
    }
    const slot = document.querySelector('[data-me-stage-slot]');
    const geometry = slot ? {top:Math.round(slot.getBoundingClientRect().top), width:Math.round(slot.getBoundingClientRect().width),
      scale:getComputedStyle(document.querySelector('.me-stage')).getPropertyValue('--me-scale'), after:[...slot.parentElement.children].slice([...slot.parentElement.children].indexOf(slot) + 1).map(node => node.className + ':' + Math.round(node.getBoundingClientRect().height))} : null;
    return {geometry, floor, small:[...new Set(small)], scroll:document.scrollingElement.scrollHeight, height:innerHeight,
      wide:document.scrollingElement.scrollWidth, width:innerWidth};
  });
  assert.ok(report.scroll <= report.height + 1, `${label}: the TV must not scroll (${report.scroll} > ${report.height})`);
  assert.ok(report.wide <= report.width + 1, `${label}: no sideways scrolling`);
  assert.deepEqual(report.small.slice(0, 12), [], `${label}: text below the ${report.floor}px TV floor ${JSON.stringify(report.geometry)}`);
  return report;
}
/** Each size the TV is checked at: 1280×720 and 1920×1080. */
async function tvFitsBoth(page, label) {
  const original = page.viewportSize();
  for (const [width, height] of [[1280, 720], [1920, 1080]]) {
    await page.setViewportSize({width, height});
    await page.waitForFunction(() => true);
    if (process.env.ME_DEBUG) await shot(page, `debug-${label.replace(/\W+/g, '-')}-${width}`);
    await tvFits(page, `${label} ${width}×${height}`);
  }
  await page.setViewportSize(original);
  await settle(page);
}

/**
 * Take the acting seat's step on its own phone page: pick, spin, react, or a target then a move. Returns the label
 * of what was tapped, or null when nobody on these pages may act or the step's clock ran out first (see forStep).
 */
async function tapStep(room, pages) {
  for (const [index, seat] of room.seats.entries()) {
    const s = await api(room.path, seat.key);
    const me = s.mainEvent?.me;
    if (!me || !(me.canPick || me.canSpin || me.canReact || me.canAct)) continue;
    const page = pages[index];
    // Wait for this phone to show the step the server is on.
    const step = (label, attempt) => forStep(room, seat, s.mainEvent.turnId, label, attempt);
    const label = me.canPick ? 'pick' : me.canSpin ? 'spin' : me.canReact ? 'react' : 'attack';
    const control = label === 'attack' ? 'move' : label;
    const selector = `[data-action="me-${control}"]:not([disabled])`;
    const buttons = label === 'attack' ? '.me-target:not([disabled]), ' + selector : selector;
    if (!await step('buttons', tryWait(page, buttons))) return null;
    if (label === 'react') {
      const controls = await page.locator('.me-react button').evaluateAll(buttons => buttons.map(button => {
        const {top,bottom,left,right,height} = button.getBoundingClientRect();
        // A 44px button reads 43.99999 while the panel is still easing in, so allow for that rounding and no more.
        return top >= 0 && bottom <= innerHeight && left >= 0 && right <= innerWidth && height >= 43.99;
      }));
      assert.deepEqual(controls, [true,true,true,true,true], 'all timed reactions fit before Playwright can scroll');
    }
    if (label === 'attack' && !(await page.$(selector))) {
      if (!await step('target', tryTap(page, '.me-target:not([disabled])'))) return null;
      if (!await step('moves', tryWait(page, selector))) return null;
    }
    // A turn can advance by timeout even if an unrelated click handler swallowed the tap.
    // Listen across click retries, then remove the listener even when the button expires.
    let reply;
    const capture = response => {
      if (response.request().method() === 'POST' && new URL(response.url()).pathname === '/api/rooms' + room.path + '/main-event') {
        reply ??= response;
      }
    };
    page.on('response', capture);
    try {
      if (!await step(label, tryTap(page, selector))) return null;
      await until(() => reply, Boolean, 'the phone submitted ' + label, 15000);
    } finally {
      page.off('response', capture);
    }
    const command = reply.request().postDataJSON();
    assert.equal(command.type, label);
    assert.equal(command.turnId, s.mainEvent.turnId, 'the tap was for the current turn');
    assert.equal(reply.status(), 204, 'the server accepted ' + label);
    await until(() => api(room.path, room.host), tv => tv.mainEvent.turnId !== s.mainEvent.turnId, 'the tap moves the match on', 15000);
    return {label, index};
  }
  return null;
}

async function makeRoom(rules, names) {
  const created = await api('', null, {mode:'slamdeck', category:'mixed', format:'choice', count:1, seconds:0, playStyle:'individual',
    slamFormat:'main-event', mainEventRules:{mode:'free-for-all', teamFormat:'two-teams', selection:'pick', reaction:false, pace:'standard',
      openAllTogether:false, announcer:false, bell:false, ...rules}}, 201);
  const room = {...created, path:'/' + created.code, seats:[]};
  for (const name of names) {
    const joined = await api(room.path + '/join', null, {name}, 201);
    room.seats.push({...joined, name, id:(await api(room.path, joined.key)).player.id});
  }
  return room;
}

/** Play to the end through the phones, ringing the bell on the TV after the roll-off. */
async function playOut(room, tv, pages, {onStep = async () => {}} = {}) {
  const taps = {};
  for (let guard = 0; guard < 500; guard++) {
    const state = await api(room.path, room.host);
    if (state.mainEvent.phase === 'finished') return taps;
    if (state.mainEvent.phase === 'rolloff') {
      // The roll-off rings the bell by itself after a few seconds, so on a slow machine the button can go before
      // it is clicked. Try it briefly; either way the bell must ring.
      const rang = await tv.locator('[data-action="advance"]').click({timeout:5000}).then(() => true, () => false);
      taps['bell button'] = (taps['bell button'] ?? 0) + (rang ? 1 : 0);
      await until(() => api(room.path, room.host), next => next.mainEvent.phase !== 'rolloff', 'the bell rings');
      continue;
    }
    const step = await tapStep(room, pages);
    if (step) { taps[step.label] = (taps[step.label] ?? 0) + 1; await onStep(step, taps); } else await pause(60);
  }
  assert.fail('the match did not finish');
}

// The eight API-controlled players need the same live presence as phone tabs.
// Without a stream, the five-second away grace can expire while the TV draws
// an attack. Autopilot can then skip the very frame this test is measuring.
const presence = new AbortController();
const feeds = [];
let lostSeat = false;
async function connectSeats(room) {
  await Promise.all(room.seats.map(async seat => {
    const res = await fetch(site + '/api/rooms' + room.path + '/live', {
      headers:{'x-game-key':seat.key}, signal:presence.signal,
    });
    assert.equal(res.status, 200, 'the simulated wrestler opened a live feed');
    // Consume the private stream without storing or printing a snapshot.
    const closed = () => { if (!presence.signal.aborted) lostSeat = true; };
    feeds.push(res.body.pipeTo(new WritableStream()).then(closed, closed));
  }));
}

try {
  // ME_ONLY=eight runs just the eight-seat Fire TV ring (handy while adjusting its layout).
  if (!process.env.ME_ONLY) {
  // ---------------- Match 1: Pick, Free-for-all, Fire TV with the 3D ring ----------------
  const room = await makeRoom({}, ['Alexandria Coast', 'Bailey Rivers', 'Charlie Meadows']);
  const tv = await screen({tv:true});
  const phones = [await screen({phone:true}), await screen({landscape:true}), await screen({reduced:true})];
  await mount(tv, room);
  for (const [index, page] of phones.entries()) await mount(page, room, room.seats[index]);
  await tv.waitForSelector('.ready-tv, .hand-lobby', {timeout:15000});
  const lobbyText = await tv.evaluate(() => document.body.innerText);
  assert.match(lobbyText, /Main Event/i, 'the TV lobby names the Main Event format');
  const lobby = await api(room.path, room.host);
  await api(room.path + '/advance', room.host, {game:lobby.game, phase:lobby.phase, index:lobby.index});
  await tv.waitForSelector('.me-pick-screen .me-board', {timeout:15000});
  // The title card plays over the first screen for two seconds; wait for it to leave.
  await tv.waitForFunction(() => !document.querySelector('.show-sting'), null, {timeout:15000});
  await tvFitsBoth(tv, 'pick board');
  await shot(tv, 'tv-pick-board');
  for (const [index, page] of phones.entries()) await noSideways(page, 'phone ' + index + ' pick');

  let ringShot = false;
  let phoneShot = false;
  let fire = null;
  const taps = await playOut(room, tv, phones, {onStep:async step => {
    if (step.label !== 'attack') return;
    const state = await api(room.path, room.host);
    await tv.waitForFunction(turn => document.querySelector('.me-stage')?.dataset.meTurn === turn, state.mainEvent.turnId, {timeout:15000});
    if (!fire) {
      await tv.waitForFunction(() => document.querySelector('.me-stage')?.dataset.renderer, null, {timeout:20000});
      await tv.waitForFunction(() => {
        const figures = [...document.querySelectorAll('.me-plate-body .me-hp b')];
        return figures.length === 3 && figures.every(el => /\d/.test(el.textContent));
      }, null, {timeout:15000});
      fire = await tv.evaluate(async () => (await import('/main-event-view.js')).mainEventStats());
    }
    if (!ringShot && state.mainEvent.phase === 'turn') {
      // Mid-move: the caption for the move that was just played is on screen.
      await tv.waitForSelector('.tt-caption.is-on', {timeout:10000}).catch(() => {});
      await shot(tv, 'tv-ring-3d');
      await tvFitsBoth(tv, 'ring');
      ringShot = true;
    }
    if (!phoneShot) {
      const next = await api(room.path, room.seats[0].key);
      if (next.mainEvent?.me?.canAct) {
        await phones[0].waitForSelector('.me-target:not([disabled]), .me-move:not([disabled])', {timeout:15000});
        if (!(await phones[0].$('.me-move:not([disabled])'))) await phones[0].click('.me-target:not([disabled])');
        await phones[0].waitForSelector('.me-move', {timeout:10000});
        await noSideways(phones[0], 'phone 320 moves');
        await shot(phones[0], 'phone-320-moves');
        phoneShot = true;
      }
    }
  }});
  assert.ok(taps.attack >= 3, 'the phones played the match');
  await tv.waitForSelector('.me-results', {timeout:30000});
  await tvFitsBoth(tv, 'results');
  await shot(tv, 'tv-results');
  for (const [index, page] of phones.entries()) {
    await page.waitForSelector('.me-finish', {timeout:15000});
    await noSideways(page, 'phone ' + index + ' finish');
  }
  await shot(phones[1], 'phone-landscape-finish');
  const house = await tv.evaluate(() => { try { return JSON.parse(localStorage.getItem('jambaloop.mainEvent.collection')); } catch { return null; } });
  assert.equal(house?.matches, 1, 'the TV kept its house collection');
  for (const page of phones) assert.equal(await page.evaluate(() => localStorage.getItem('jambaloop.mainEvent.collection')), null, 'phones keep no collection');
  if (!fire) fire = await tv.evaluate(async () => (await import('/main-event-view.js')).mainEventStats());
  console.log('Fire TV ring (1280×720, Fire TV agent): ' + JSON.stringify(fire));
  if (fire.renderer === '3d') {
    assert.ok(fire.calls <= 100, `draw calls within the Fire TV budget (${fire.calls})`);
    assert.ok(fire.textureMB <= 48, `texture memory within the Fire TV budget (${fire.textureMB} MB)`);
  }
  console.log(`  Pick match: ${JSON.stringify(taps)} taps; house ${JSON.stringify({matches:house.matches, unlocked:house.unlocked.length})}`);

  // Release completed rooms before another set of tabs starts competing with live reaction clocks.
  await Promise.all([tv, ...phones].map(page => page.context().close()));

  // ---------------- Match 2: Pack wheel, no-WebGL TV and a reduced-motion TV ----------------
  const pack = await makeRoom({selection:'pack', reaction:true}, ['Dominique Fairweather', 'Evangeline Price']);
  const flatTv = await screen({tv:true, on:noGl});
  const stillTv = await screen({tv:true, reduced:true});
  const packPhones = [await screen({phone:true}), await screen({landscape:true})];
  await mount(flatTv, pack);
  await mount(stillTv, pack);
  for (const [index, page] of packPhones.entries()) await mount(page, pack, pack.seats[index]);
  await flatTv.waitForSelector('.ready-tv, .hand-lobby', {timeout:15000});
  const packLobby = await api(pack.path, pack.host);
  await api(pack.path + '/advance', pack.host, {game:packLobby.game, phase:packLobby.phase, index:packLobby.index});
  await flatTv.waitForSelector('.me-pack-screen .me-wheel', {timeout:15000});
  await tvFitsBoth(flatTv, 'pack wheel');
  let wheelShot = false;
  const packTaps = await playOut(pack, flatTv, packPhones, {onStep:async step => {
    if (step.label === 'spin' && !wheelShot) {
      await flatTv.waitForSelector('.me-pack.is-open', {timeout:15000});
      await flatTv.waitForFunction(() => !document.querySelector('.show-sting'), null, {timeout:15000});
      await shot(flatTv, 'tv-pack-wheel');
      wheelShot = true;
    }
  }});
  assert.ok(packTaps.spin >= 2, 'both phones spun the wheel');
  assert.ok(packTaps.react >= 1, 'a phone made a timed defence');
  for (const page of [flatTv, stillTv]) await page.waitForSelector('.me-results', {timeout:30000});
  const rendered = async page => page.evaluate(async () => (await import('/main-event-view.js')).mainEventStats().renderer);
  // The results replace the ring, so the renderer choice is read from the module's own record.
  console.log(`  Pack match: ${JSON.stringify(packTaps)} taps; no-WebGL TV drew ${await rendered(flatTv)}, reduced-motion TV drew ${await rendered(stillTv)}`);
  assert.equal(await rendered(flatTv), 'flat', 'a TV without WebGL draws the flat ring');
  assert.equal(await rendered(stillTv), 'flat', 'a reduced-motion TV draws the still ring');
  await shot(stillTv, 'tv-reduced-results');
  await Promise.all([flatTv, stillTv, ...packPhones].map(page => page.context().close()));

  }
  // ---------------- Eight seats on the Fire TV: the heaviest ring, measured at its busiest ----------------
  if (process.env.ME_ONLY !== 'stables') {
  const big = await makeRoom({}, ['Ada', 'Ben', 'Cat', 'Dev', 'Eli', 'Fay', 'Gus', 'Hal']);
  await connectSeats(big);
  const bigTv = await screen({tv:true});
  await mount(bigTv, big);
  await bigTv.waitForSelector('.ready-tv, .hand-lobby', {timeout:15000});
  const bigLobby = await api(big.path, big.host);
  await api(big.path + '/advance', big.host, {game:bigLobby.game, phase:bigLobby.phase, index:bigLobby.index});
  let peak = {calls:0, textureMB:0};
  let bigShot = false;
  let sent = 0;
  let expectedTurn;
  for (let guard = 0; guard < 400; guard++) {
    const state = await api(big.path, big.host);
    assert.equal(lostSeat, false, 'all eight player feeds should remain open');
    if (expectedTurn) assert.ok(state.mainEvent.turnId === expectedTurn, 'the TV capture must not skip a turn');
    if (state.mainEvent.phase === 'finished' || sent >= 16) break;
    if (state.mainEvent.phase === 'rolloff') { await api(big.path + '/advance', big.host, {game:state.game, phase:state.phase, index:state.index}); continue; }
    const seat = big.seats.find(item => [state.mainEvent.currentSeatId, state.mainEvent.activeId].includes(item.id) && state.mainEvent.phase !== 'reaction');
    if (!seat) { await pause(60); continue; }
    const mine = await api(big.path, seat.key);
    const me = mine.mainEvent.me;
    const body = {game:mine.game, gameId:mine.mainEvent.gameId, turnId:mine.mainEvent.turnId, actionId:'eight-' + guard};
    if (me.canPick) await api(big.path + '/main-event', seat.key, {...body, type:'pick', wrestlerId:mine.mainEvent.pool.find(item => !item.takenBy).id});
    else if (me.canAct) {
      const targetId = me.targets[0];
      await api(big.path + '/main-event', seat.key, {...body, type:'attack', targetId, moveId:me.moves[targetId].filter(move => move.ok).at(-1).id});
      sent++;
      const after = await api(big.path, big.host);
      expectedTurn = after.mainEvent.turnId;
      await bigTv.waitForFunction(turn => document.querySelector('.me-stage')?.dataset.meTurn === turn, after.mainEvent.turnId, {timeout:20000});
      await bigTv.waitForSelector('.tt-caption.is-on', {timeout:10000}).catch(() => {});
      const stats = await bigTv.evaluate(async () => (await import('/main-event-view.js')).mainEventStats());
      if (stats.renderer === '3d') peak = {...stats, calls:Math.max(peak.calls, stats.calls), textureMB:Math.max(peak.textureMB, stats.textureMB)};
      if (!bigShot) { await shot(bigTv, 'tv-ring-eight'); await tvFitsBoth(bigTv, 'eight-seat ring'); bigShot = true; }
    } else await pause(60);
  }
  assert.ok(sent === 16 || (sent > 0 && (await api(big.path, big.host)).mainEvent.phase === 'finished'),
    'capture all sixteen moves or a completed match');
  console.log('Fire TV ring, eight seats (peak over ' + sent + ' moves): ' + JSON.stringify(peak));
  if (peak.renderer === '3d') {
    assert.ok(peak.calls <= 100, `eight-seat draw calls within the Fire TV budget (${peak.calls})`);
    assert.ok(peak.textureMB <= 48, `eight-seat texture memory within the Fire TV budget (${peak.textureMB} MB)`);
  }
  await bigTv.context().close();
  }

  // ---------------- Big group: twenty-four players in eight stables of three ----------------
  if (!process.env.ME_ONLY || process.env.ME_ONLY === 'stables') {
    const crowd = await makeRoom({}, ['Ada Lovelock'].concat(Array.from({length:23}, (_, index) => 'Guest ' + (index + 2))));
    const tv = await screen({tv:true});
    const phone = await screen({phone:true});
    await mount(tv, crowd);
    await mount(phone, crowd, crowd.seats[0]);
    await tv.waitForSelector('.ready-tv, .hand-lobby', {timeout:15000});
    const lobby = await api(crowd.path, crowd.host);
    await api(crowd.path + '/advance', crowd.host, {game:lobby.game, phase:lobby.phase, index:lobby.index});
    await tv.waitForSelector('.me-pick-screen .me-stables', {timeout:15000});
    await tv.waitForFunction(() => !document.querySelector('.show-sting'), null, {timeout:15000});
    await shot(tv, 'tv-stables-pick');
    await tvFitsBoth(tv, 'stables pick');
    await phone.waitForSelector('.me-stable-tag', {timeout:15000});
    await noSideways(phone, 'stable phone');
    const keyOf = id => crowd.seats.find(seat => seat.id === id).key;
    const ada = crowd.seats[0];
    let peak = {calls:0, textureMB:0};
    let sent = 0;
    const phoneVotes = {};
    for (let guard = 0; guard < 600; guard++) {
      const state = await api(crowd.path, crowd.host);
      if (state.mainEvent.phase === 'finished' || sent >= 16) break;
      if (state.mainEvent.phase === 'rolloff') { await api(crowd.path + '/advance', crowd.host, {game:state.game, phase:state.phase, index:state.index}, [204, 409]); continue; }
      const seatId = state.mainEvent.phase === 'pick' ? state.mainEvent.currentSeatId : state.mainEvent.phase === 'turn' ? state.mainEvent.activeId : null;
      const stable = state.mainEvent.stables.find(item => item.id === seatId);
      if (!stable) { await pause(60); continue; }
      const members = stable.members.map(member => member.id);
      let fields = null;
      const label = state.mainEvent.phase === 'pick' ? 'pick' : 'attack';
      if (members.includes(ada.id) && !phoneVotes[label]) {
        // The 320px phone votes with its own buttons; its stablemates then agree through the API.
        // Stablemates who have just been seen count towards the vote, so one vote of three does not settle it.
        for (const id of members) await api(crowd.path, keyOf(id));
        const selector = `[data-action="me-${label === 'pick' ? 'pick' : 'move'}"]:not([disabled])`;
        await phone.waitForSelector(label === 'pick' ? selector : '.me-target:not([disabled]), ' + selector, {timeout:15000});
        if (label === 'attack' && !(await phone.$(selector))) { await phone.click('.me-target:not([disabled])'); await phone.waitForSelector(selector, {timeout:15000}); }
        await phone.click(selector);
        const mine = await until(() => api(crowd.path, ada.key), next => next.mainEvent.me?.stable?.vote || next.mainEvent.turnId !== state.mainEvent.turnId, 'the phone vote lands', 15000);
        if (mine.mainEvent.turnId === state.mainEvent.turnId) {
          await phone.waitForFunction(() => /Your vote is in/.test(document.querySelector('[data-me-phone]')?.textContent ?? ''), null, {timeout:15000});
          await noSideways(phone, 'stable vote ' + label);
          await shot(phone, 'phone-320-stable-vote-' + label);
          fields = mine.mainEvent.me.stable.vote;
          phoneVotes[label] = true;
        }
      }
      // Every member who has not voted votes: the phone's choice, or the first legal one.
      for (const id of members) {
        const view = await api(crowd.path, keyOf(id));
        const me = view.mainEvent.me;
        if (view.mainEvent.turnId !== state.mainEvent.turnId || !me || !(me.canPick || me.canAct)) continue;
        const body = {game:view.game, gameId:view.mainEvent.gameId, turnId:view.mainEvent.turnId, actionId:'stable-' + guard + '-' + id};
        const choice = fields ?? (me.canPick ? {type:'pick', wrestlerId:view.mainEvent.pool.find(item => !item.takenBy).id}
          : {type:'attack', targetId:me.targets[0], moveId:me.moves[me.targets[0]].filter(move => move.ok).at(-1).id});
        await api(crowd.path + '/main-event', keyOf(id), {...body, ...choice}, [204, 409]);
      }
      const after = await until(() => api(crowd.path, crowd.host), next => next.mainEvent.turnId !== state.mainEvent.turnId, 'the stable agrees', 20000);
      if (label === 'attack') {
        sent++;
        await tv.waitForFunction(turn => document.querySelector('.me-stage')?.dataset.meTurn === turn, after.mainEvent.turnId, {timeout:20000}).catch(() => {});
        await tv.waitForSelector('.tt-caption.is-on', {timeout:10000}).catch(() => {});
        const stats = await tv.evaluate(async () => (await import('/main-event-view.js')).mainEventStats());
        if (stats.renderer === '3d') peak = {...stats, calls:Math.max(peak.calls, stats.calls), textureMB:Math.max(peak.textureMB, stats.textureMB)};
        if (sent === 1) { await shot(tv, 'tv-stables-ring'); await tvFitsBoth(tv, 'stables ring'); }
      }
    }
    assert.ok(phoneVotes.pick, 'the 320px phone voted for its stable\'s wrestler');
    console.log('Fire TV ring, eight stables of three (peak over ' + sent + ' moves): ' + JSON.stringify(peak) + ' · phone votes ' + JSON.stringify(phoneVotes));
    assert.equal(peak.renderer, '3d', 'the Fire TV drew the 3D ring');
    assert.ok(peak.calls <= 100, `stables draw calls within the Fire TV budget (${peak.calls})`);
    assert.ok(peak.textureMB <= 48, `stables texture memory within the Fire TV budget (${peak.textureMB} MB)`);
    await Promise.all([tv, phone].map(page => page.context().close()));
  }

  assert.deepEqual(failedAssets, [], 'every asset loaded');
  assert.deepEqual(errors, [], 'no browser errors');
  console.log(`  Phone taps given up because the step's clock ran out first: ${missed.count}${missed.notes.length ? ' · ' + missed.notes.join('; ') : ''}`);
  console.log('Main Event browser check passed.');
} finally {
  presence.abort();
  await Promise.all(feeds);
  await browser.close().catch(() => {});
  await noGl.close().catch(() => {});
  server.kill('SIGTERM');
}
