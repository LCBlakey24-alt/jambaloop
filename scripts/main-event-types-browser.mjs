// Turnbuckle Tussle · Main Event match types in real browsers (17 December 2026). Starts its own room server with a
// shortened clock (MAIN_EVENT_TIME_SCALE) and plays three whole matches, phones tapping their own buttons and the
// other seats acting through the same authenticated API:
//   1. Battle Royal, eight seats on a Fire TV (1280×720, the 3D ring): measures draw calls and texture memory at every
//      round, checks the no-scroll fit at 1280×720 and 1920×1080, and taps on a 320px phone, a short landscape phone
//      and a reduced-motion phone (lock-in screen, waiting screen, over-the-top-rope screen).
//   2. Gauntlet, four seats on a 1920×1080 TV: the entry strip, an entrance, and the waiting entrant's phone.
//   3. Tournament, five seats on a TV with WebGL off (the flat ring): the bracket, a triple threat, ringside calls on
//      a 320px phone, the Next bout button and the placings.
//   4. Big group (19 December 2026): a thirty-player Battle Royal in eight stables on the Fire TV. Measures draw calls
//      and texture memory at every round, checks the stables fit at 1280×720 and 1920×1080, and has a 320px
//      phone, a short landscape phone and a reduced-motion phone vote for their stable and cheer once they are out.
//      ME_ONLY=big runs it alone.
// It waits for state and drawn markers throughout, never for a fixed time, and fails on any page error.
//   CHROME_BIN=... ME_TYPES_PORT=31212 node scripts/main-event-types-browser.mjs
// Screenshots (modest JPEGs) go to ME_SCREENSHOTS (default browser-screenshots).
// ME_PHONE_THROTTLE=4 slows the phones' CPU four times, to reproduce a slow runner locally.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {setTimeout as pause} from 'node:timers/promises';
import {chromium} from 'playwright';

// Below 32768: above that, Linux may already have given the port to somebody's outgoing connection.
const port = Number(process.env.ME_TYPES_PORT) || 31212;
const site = 'http://127.0.0.1:' + port;
const output = process.env.ME_SCREENSHOTS || 'browser-screenshots';
const fireAgent = 'Mozilla/5.0 (Linux; Android 9; AFTKA Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 Chrome/120.0.6099.230 Safari/537.36';
await mkdir(output, {recursive:true});

const server = spawn(process.execPath, ['server.js'], {cwd:new URL('..', import.meta.url).pathname,
  env:{...process.env, PORT:String(port), PUBLIC_URL:'', ROOM_HANDOVER_URL:'', RENDER_EXTERNAL_URL:'',
    MAIN_EVENT_TIME_SCALE:process.env.MAIN_EVENT_TIME_SCALE || '0.35'},
  stdio:['ignore', 'pipe', 'inherit']});
await once(server.stdout, 'data');
server.stdout.resume();
const launch = {args:['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-angle=swiftshader']};
if (process.env.CHROME_BIN) launch.executablePath = process.env.CHROME_BIN;
// A browser that will not start must not leave the room server running.
const [browser, noGl] = await Promise.all([chromium.launch(launch),
  chromium.launch({...launch, args:['--no-sandbox', '--disable-dev-shm-usage', '--disable-webgl', '--disable-webgl2', '--disable-3d-apis']})])
  .catch(error => { server.kill('SIGTERM'); throw error; });
const errors = [];
const failedAssets = [];
let sequence = 0;
const shots = {};

async function api(path, key, body, status = body === undefined ? 200 : 204) {
  const response = await fetch(site + '/api/rooms' + path, {method:body === undefined ? 'GET' : 'POST',
    headers:{'content-type':'application/json', ...(key ? {'x-game-key':key} : {})},
    ...(body === undefined ? {} : {body:JSON.stringify(body)}), signal:AbortSignal.timeout(15000)});
  if (Array.isArray(status) ? !status.includes(response.status) : response.status !== status) {
    assert.fail(path + ': ' + response.status + ' ' + await response.text());
  }
  return response.status === 204 ? undefined : response.json().catch(() => undefined);
}

/**
 * Phones only, for the checks below and for the report when a tap fails: when the screen was rebuilt (a new
 * section.game) and the latest match revision the phone has received on its live stream. The stream is read through
 * a copy (tee), so the page itself reads it exactly as before.
 */
async function watchPhone(page) {
  await page.addInitScript(() => {
    const watch = window.__meWatch = {rebuilds:[], changes:[], revision:-1};
    new MutationObserver(list => {
      for (const change of list) for (const node of change.addedNodes) {
        if (node.nodeType === 1 && node.matches('section.game')) watch.rebuilds.push(Math.round(performance.now()));
      }
    }).observe(document, {childList:true, subtree:true});
    const original = window.fetch;
    window.fetch = async (...args) => {
      const response = await original(...args);
      if (!String(args[0]).endsWith('/live') || !response.body) return response;
      const [shown, copy] = response.body.tee();
      (async () => {
        const reader = copy.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        for (;;) {
          const {value, done} = await reader.read();
          if (done) return;
          buffer += decoder.decode(value, {stream:true});
          let at;
          while ((at = buffer.indexOf('\n')) >= 0) {
            const line = buffer.slice(0, at);
            buffer = buffer.slice(at + 1);
            try { const state = JSON.parse(line), before = watch.state ?? {};
              // What changed in each update, by name: a rebuild that should not have happened is explained by the last one.
              const changed = (was, is, path) => [...new Set([...Object.keys(was ?? {}), ...Object.keys(is ?? {})])].filter(key => JSON.stringify(was?.[key]) !== JSON.stringify(is?.[key])).map(key => path + key);
              watch.changes.push({at:Math.round(performance.now()), keys:changed(before, state, '').flatMap(key => key === 'mainEvent' ? changed(before.mainEvent, state.mainEvent, 'me.') : key)});
              watch.changes.splice(0, watch.changes.length - 12);
              watch.state = state;
              const revision = state.mainEvent?.revision; if (Number.isFinite(revision)) watch.revision = revision; } catch { /* a keep-alive */ }
          }
        }
      })().catch(() => {});
      return new Response(shown, {status:response.status, statusText:response.statusText, headers:response.headers});
    };
  });
}
/** How often a phone's screen was rebuilt in the last ten seconds (for a failing tap's report). */
const rebuildReport = page => !page ? Promise.resolve('no page') : page.evaluate(() => {
  const now = performance.now();
  const recent = (window.__meWatch?.rebuilds ?? []).filter(at => now - at < 10000);
  return `${recent.length} screen rebuilds in the last 10 s; latest revision ${window.__meWatch?.revision}; now ${Math.round(now)}, rebuilt at ${recent.join(', ')}; updates ${(window.__meWatch?.changes ?? []).map(change => change.at + ': ' + change.keys.join(' ')).join(' | ')}`;
}).catch(() => 'no report');
/**
 * A phone's tap (or wait) for one step of the match. The step has its own clock (seven seconds for a round here), and
 * on a slow CI runner it can run out between reading the step and the tap landing: the server plays the autopilot
 * move, the next step's screen replaces the buttons, and the old tap would wait for a button that is never coming
 * back. So each try is short; between tries the server is asked whether the step is still this phone's. If it has
 * moved on, the tap is given up (counted in `missed`, and the match carries on, like a player who was too slow); if
 * the step is still open after 30 seconds, it fails with how often the phone's screen was rebuilt meanwhile.
 */
const missed = {count:0, notes:[]};
async function forStep(room, seat, turnId, label, attempt) {
  const deadline = Date.now() + 30000;
  for (;;) {
    try { await attempt(2500); return true; } catch (error) {
      if (error?.name !== 'TimeoutError') throw error;
      const now = await api(room.path, seat.key);
      const me = now.mainEvent?.me;
      if (now.mainEvent?.turnId !== turnId || !(me?.canPick || me?.canAct || me?.canCall)) {
        missed.count++;
        if (missed.notes.length < 6) missed.notes.push(`${label} (${await rebuildReport(error.page ?? null)})`);
        return false;
      }
      if (Date.now() > deadline) {
        const page = error.page;
        error.message += ' · the step is still open · ' + await rebuildReport(page);
        error.stack = error.message;
        throw error;
      }
    }
  }
}
const tryTap = (page, selector) => timeout => page.click(selector, {timeout}).catch(error => { error.page = page; throw error; });
const tryWait = (page, selector) => timeout => page.waitForSelector(selector, {timeout}).catch(error => { error.page = page; throw error; });

async function screen({phone = false, landscape = false, reduced = false, tv = false, wide = false, fire = false, on = browser} = {}) {
  const viewport = wide ? {width:1920, height:1080} : tv ? {width:1280, height:720} : landscape ? {width:568, height:320} : phone ? {width:320, height:568} : {width:375, height:667};
  const context = await on.newContext({viewport, isMobile:!tv && !wide, hasTouch:!tv && !wide, reducedMotion:reduced ? 'reduce' : 'no-preference',
    ...(fire ? {userAgent:fireAgent} : {})});
  const page = await context.newPage();
  if (!tv && !wide) await watchPhone(page);
  // ME_PHONE_THROTTLE=4 slows every phone's CPU (a slow CI runner or an old phone) for local reproduction.
  if (!tv && !wide && Number(process.env.ME_PHONE_THROTTLE) > 1) {
    await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', {rate:Number(process.env.ME_PHONE_THROTTLE)});
  }
  page.on('pageerror', error => errors.push(error.stack || error.message));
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
/** The TV fits without scrolling, and no visible text in the Main Event panel is below the TV floor. */
async function tvFits(page, label) {
  await settle(page);
  const report = await page.evaluate(async () => {
    const {tvTextFloor} = await import('/tv-legibility.js');
    const floor = tvTextFloor();
    const small = [];
    const game = document.querySelector('.me-tv, .me-results') ?? document.body;
    for (const element of game.querySelectorAll('*')) {
      if (!element.offsetParent && getComputedStyle(element).position !== 'fixed') continue;
      if (element.closest('svg, canvas, .sr-only, [hidden]')) continue;
      const own = [...element.childNodes].some(node => node.nodeType === 3 && node.textContent.trim());
      if (!own) continue;
      const style = getComputedStyle(element);
      if (style.visibility === 'hidden' || Number(style.opacity) === 0) continue;
      const stage = element.closest('.me-stage');
      const scale = element.closest('.me-stage-inner') ? parseFloat(getComputedStyle(stage).getPropertyValue('--me-scale')) : 1;
      const size = parseFloat(style.fontSize) * scale;
      if (size < floor - 0.5) small.push(`${element.className || element.tagName}: ${size.toFixed(1)}px "${element.textContent.trim().slice(0, 30)}"`);
    }
    return {floor, small:[...new Set(small)], scroll:document.scrollingElement.scrollHeight, height:innerHeight,
      wide:document.scrollingElement.scrollWidth, width:innerWidth};
  });
  assert.ok(report.scroll <= report.height + 1, `${label}: the TV must not scroll (${report.scroll} > ${report.height})`);
  assert.ok(report.wide <= report.width + 1, `${label}: no sideways scrolling`);
  assert.deepEqual(report.small.slice(0, 12), [], `${label}: text below the ${report.floor}px TV floor`);
}
async function tvFitsBoth(page, label) {
  const original = page.viewportSize();
  for (const [width, height] of [[1280, 720], [1920, 1080]]) {
    await page.setViewportSize({width, height});
    await tvFits(page, `${label} ${width}×${height}`);
  }
  await page.setViewportSize(original);
  await settle(page);
}

/** Every place on the results is on screen and nothing covers it (eight places at 1280×720 included). */
async function placesVisible(page, label) {
  await settle(page);
  const hidden = await page.evaluate(() => [...document.querySelectorAll('.me-podium li')].filter(li => {
    const box = li.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return box.bottom > innerHeight || !hit || !li.contains(hit);
  }).map(li => li.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)));
  assert.deepEqual(hidden, [], label + ': every place is visible and uncovered');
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
const body = (s, type, extra = {}) => ({game:s.game, gameId:s.mainEvent.gameId, turnId:s.mainEvent.turnId, actionId:'types-' + (++sequence), type, ...extra});

/** A seat with no page acts through the API, as a phone would: pick, lock in, attack or make a ringside call. */
async function apiStep(room, seat) {
  const s = await api(room.path, seat.key);
  const me = s.mainEvent?.me;
  if (!me) return false;
  // In stables the step can settle between reading it and voting (409), like a clock running out.
  if (me.canPick) { await api(room.path + '/main-event', seat.key, body(s, 'pick', {wrestlerId:s.mainEvent.pool.find(item => !item.takenBy).id}), [204, 409]); return true; }
  if (me.canReact) { await api(room.path + '/main-event', seat.key, body(s, 'react', {reaction:'none'}), [204, 409]); return true; }
  if (me.canAct) {
    const targetId = me.targets[0];
    await api(room.path + '/main-event', seat.key, body(s, 'attack', {targetId, moveId:me.moves[targetId].filter(move => move.ok).at(-1).id}), [204, 409]);
    return true;
  }
  if (me.canCall) {
    const bout = s.mainEvent.bracket.rounds.flatMap(round => round.bouts).find(item => item.id === s.mainEvent.boutId);
    await api(room.path + '/main-event', seat.key, body(s, 'call', {winnerId:bout.players[0]}), [204, 409]);
    return true;
  }
  if (me.canCheer) {
    const standing = s.mainEvent.players.find(player => player.status === 'in');
    if (standing) await api(room.path + '/main-event', seat.key, body(s, 'cheer', {winnerId:standing.id}), [204, 409]);
    return Boolean(standing);
  }
  return false;
}

/**
 * A seat with a page taps its own buttons: a pick, a ringside call, or a target then a move. Returns what was tapped,
 * or null when there was nothing to tap or the step's clock ran out first (see forStep).
 */
async function tapStep(room, seat, page, {callOnly = false} = {}) {
  const s = await api(room.path, seat.key);
  const me = s.mainEvent?.me;
  if (!me || (callOnly && !me.canCall) || !(me.canPick || me.canAct || me.canCall || me.canCheer)) return null;
  const step = (label, attempt) => forStep(room, seat, s.mainEvent.turnId, label, attempt);
  if (!me.canPick && !me.canAct && !me.canCall) {
    // Out of a Battle Royal: cheer for a wrestler still in the ring (first one photographed).
    if (!await step('cheer buttons', tryWait(page, '[data-action="me-cheer"]:not([disabled])'))) return null;
    if (!shots.cheer) {
      await noSideways(page, 'crowd cheer');
      await shot(page, `types-phone-${page.viewportSize().width === 320 ? '320' : page.viewportSize().width === 568 ? 'landscape' : 'reduced'}-big-cheer`);
      shots.cheer = true;
    }
    if (!await step('cheer', tryTap(page, '[data-action="me-cheer"]:not([disabled])'))) return null;
    await until(() => api(room.path, seat.key), next => next.mainEvent.me?.cheer || next.mainEvent.turnId !== s.mainEvent.turnId, 'the cheer reaches the server', 15000);
    return 'cheer';
  }
  const buttons = me.canCall ? '[data-action="me-call"]:not([disabled])' : '[data-action^="me-"]:not([disabled])';
  if (!await step('buttons', tryWait(page, buttons))) return null;
  let label;
  if (me.canPick) { if (!await step('pick', tryTap(page, '[data-action="me-pick"]:not([disabled])'))) return null; label = 'pick'; }
  else if (me.canCall) {
    // The first ringside call on a phone is photographed before the tap.
    if (!shots.call) {
      await noSideways(page, 'ringside call');
      await shot(page, `types-phone-${page.viewportSize().width === 320 ? '320' : 'landscape'}-ringside-call`);
      shots.call = true;
    }
    if (!await step('call', tryTap(page, '[data-action="me-call"]:not([disabled])'))) return null;
    label = 'call';
  }
  else {
    if (!(await page.$('.me-move:not([disabled])')) && !await step('target', tryTap(page, '.me-target:not([disabled])'))) return null;
    if (!await step('moves', tryWait(page, '.me-move:not([disabled])'))) return null;
    if (!await step('move', tryTap(page, '.me-move:not([disabled])'))) return null;
    label = s.mainEvent.phase === 'round' ? 'lock-in' : 'attack';
  }
  // In a stable a vote may not move the match yet: the phone's own vote shows instead.
  const after = await until(() => api(room.path, seat.key), next => next.mainEvent.revision !== s.mainEvent.revision
    || next.mainEvent.me?.stable?.vote || next.mainEvent.me?.stable?.callVote, 'the tap reaches the server', 15000);
  // Distinguish a confirmed private call (or an outstanding stable vote)
  // from a revision advance caused solely by the clock.
  if (label === 'call' && (after.mainEvent.boutId !== s.mainEvent.boutId ||
    !(after.mainEvent.me?.call || after.mainEvent.me?.stable?.callVote))) return null;
  if (me.stable && !shots.vote) {
    if (after.mainEvent.turnId === s.mainEvent.turnId && after.mainEvent.me?.stable?.vote) {
      await page.waitForFunction(() => /Your vote is in/.test(document.querySelector('[data-me-phone]')?.textContent ?? ''), null, {timeout:8000}).catch(() => {});
      if ((await page.textContent('[data-me-phone]').catch(() => '')).includes('Your vote is in')) {
        await noSideways(page, 'stable vote waiting');
        await shot(page, `types-phone-${page.viewportSize().width === 320 ? '320' : page.viewportSize().width === 568 ? 'landscape' : 'reduced'}-big-vote`);
        shots.vote = true;
      }
    }
  }
  return label;
}

/**
 * A phone still choosing in a round keeps its buttons while other wrestlers lock in (17 December 2026): rebuilding
 * them under a thumb loses the tap, and in CI it timed out this check's own taps. Returns false, to be tried again
 * next round, when this round is not a fair test (the phone is not choosing, someone has locked in already, or the
 * round ended while checking, which rightly rebuilds the phone).
 */
async function keepsButtons(room, pages) {
  const views = await Promise.all(room.seats.map(seat => api(room.path, seat.key)));
  const s = views[0];
  if (s.mainEvent.phase !== 'round') return false;
  const already = s.mainEvent.lockedIn.length;
  const index = pages.findIndex((page, n) => page && views[n].mainEvent.me?.canAct);
  const others = room.seats.filter((seat, n) => !pages[n] && views[n].mainEvent.me?.canAct).slice(0, 2);
  if (index < 0 || !others.length) return false;
  const [page, seat] = [pages[index], room.seats[index]];
  const shown = rev => page.waitForFunction(rev => window.__meWatch.revision >= rev, rev, {timeout:15000})
    // The page reads the same stream chunk; a task and two frames later it has drawn whatever it was going to draw.
    .then(() => page.evaluate(() => new Promise(resolve => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(resolve)), 0))));
  await shown(views[index].mainEvent.revision);
  await page.waitForSelector('[data-me-phone] .me-target:not([disabled]), [data-me-phone] .me-move:not([disabled])', {timeout:15000});
  await page.evaluate(() => { document.querySelector('[data-me-phone]').dataset.kept = 'yes'; });
  for (const other of others) await apiStep(room, other);
  const after = await api(room.path, seat.key);
  if (after.mainEvent.turnId !== s.mainEvent.turnId || after.mainEvent.lockedIn.length < already + others.length) return false;
  await shown(after.mainEvent.revision);
  if ((await api(room.path, seat.key)).mainEvent.turnId !== s.mainEvent.turnId) return false;
  const kept = await page.evaluate(() => document.querySelector('[data-me-phone]')?.dataset.kept === 'yes');
  assert.ok(kept, 'a phone still choosing must not be rebuilt when other wrestlers lock in · ' + await rebuildReport(page));
  return true;
}

/**
 * Play to the end. Each pass: the TV's own step (roll-off bell, Next bout) through the API, phone spectators, the API seats, then the
 * phones (last, so a round resolves on a phone's tap). onPass runs after every pass with the TV state; beforePass runs before
 * anyone in the pass has moved. By the end of a pass a phone has often locked in for the next round already.
 */
async function playOut(room, pages, {beforePass = async () => {}, onPass = async () => {}, limit = 900} = {}) {
  const taps = {};
  for (let guard = 0; guard < limit; guard++) {
    const tv = await api(room.path, room.host);
    if (tv.mainEvent.phase === 'finished') return taps;
    if (['rolloff', 'bout-end'].includes(tv.mainEvent.phase)) {
      await api(room.path + '/advance', room.host, {game:tv.game, phase:tv.phase, index:tv.index}, [204, 409]);
      await until(() => api(room.path, room.host), next => next.mainEvent.turnId !== tv.mainEvent.turnId, 'the TV step moves on');
      continue;
    }
    let acted = false;
    await beforePass(tv);
    // A singles bout can have both fighters in the API pass, in turn order. They can finish lap one
    // before either phone gets a turn in this loop. Let spectators call before attacks close that window.
    if (tv.mainEvent.callsOpen) {
      for (const [index, page] of pages.entries()) {
        if (page && await tapStep(room, room.seats[index], page, {callOnly:true})) {
          taps.call = (taps.call ?? 0) + 1;
          acted = true;
        }
      }
    }
    for (const [index, seat] of room.seats.entries()) if (!pages[index] && await apiStep(room, seat)) acted = true;
    for (const [index, seat] of room.seats.entries()) {
      if (!pages[index]) continue;
      const label = await tapStep(room, seat, pages[index]);
      if (label) { taps[label] = (taps[label] ?? 0) + 1; acted = true; }
    }
    await onPass(await api(room.path, room.host), taps);
    if (!acted) await pause(60);
  }
  assert.fail('the match did not finish');
}

const startMatch = async room => {
  const lobby = await api(room.path, room.host);
  await api(room.path + '/advance', room.host, {game:lobby.game, phase:lobby.phase, index:lobby.index});
};
/** The TV has drawn this step, or a later one (a short round clock can move the match on while a check waits). */
const tvDrawn = (page, turnId) => page.waitForFunction(turn => {
  const drawn = document.querySelector('.me-stage')?.dataset.meTurn;
  const seq = id => Number(String(id).split(':').at(-1));
  return Boolean(drawn) && drawn.split(':')[0] === turn.split(':')[0] && seq(drawn) >= seq(turn);
}, turnId, {timeout:20000});
const statsOf = page => page.evaluate(async () => (await import('/main-event-view.js')).mainEventStats());

async function checkMatchSettings(tv) {
  await tv.locator('[data-action="configure"]:visible').first().click();
  const form = tv.locator('dialog[open]');
  const field = name => form.locator('[name="' + name + '"]');
  assert.equal(await field('meMode').inputValue(), 'battle-royal', 'saved match restored');
  await field('mePace').selectOption('relaxed');
  for (const mode of ['free-for-all', 'tag', 'battle-royal', 'gauntlet', 'tournament']) {
    await field('meMode').selectOption(mode);
    const rounds = ['battle-royal', 'gauntlet'].includes(mode);
    assert.equal(await field('mePace').inputValue(), 'relaxed', mode + ': preserve timer preference');
    assert.deepEqual(await field('mePace').locator('option').allTextContents(), rounds
      ? ['Standard · 25-second rounds', 'Relaxed · 35-second rounds']
      : ['Standard · 20-second turns', 'Relaxed · 30-second turns'], mode + ': match clock');
    assert.equal(await field('meTeamFormat').isEnabled(), mode === 'tag', mode + ': Team options remote access');
    assert.equal(await field('meTeamFormat').locator('..').isVisible(), mode === 'tag', mode + ': Team options label');
    assert.equal(await field('meReaction').count(), 0, mode + ': Move Match has no reaction setting');
  }
  for (const value of ['pack', 'pick']) {
    await field('meSelection').selectOption(value);
    assert.equal(await field('meOpenAll').locator('..').isVisible(), value === 'pack', value + ': pack options');
  }
  await tv.keyboard.press('Escape');
  await form.waitFor({state:'hidden'});
}

/** After the last hold the places are counted down; Skip goes straight to the results. A calm TV has no countdown. */
async function toResults(tv) {
  await tv.locator('[data-action="ceremony-skip"], .me-results').filter({visible:true}).first().waitFor({timeout:40000});
  const skip = tv.locator('[data-action="ceremony-skip"]');
  if (await skip.isVisible()) await skip.click({timeout:5000}).catch(() => {});
  await tv.waitForSelector('.me-results', {timeout:10000});
}

try {
  // ---------------- 1. Battle Royal: eight seats on the Fire TV, three real phones ----------------
  if (!process.env.ME_ONLY || process.env.ME_ONLY === 'royal') {
    const royal = await makeRoom({matchType:'battle-royal'}, ['Ada Lovelock', 'Ben', 'Cat', 'Dev', 'Eli', 'Fay', 'Gus', 'Hal']);
    const tv = await screen({tv:true, fire:true});
    const phones = [await screen({phone:true}), await screen({landscape:true}), await screen({reduced:true})];
    await mount(tv, royal);
    for (const [index, page] of phones.entries()) await mount(page, royal, royal.seats[index]);
    await tv.waitForSelector('.ready-tv, .hand-lobby', {timeout:15000});
    const lobbyText = await tv.evaluate(() => document.body.innerText);
    assert.match(lobbyText, /Battle Royal/, 'the TV lobby names the match type');
    await checkMatchSettings(tv);
    await startMatch(royal);
    await tv.waitForSelector('.me-pick-screen .me-board', {timeout:15000});
    await tv.waitForFunction(() => !document.querySelector('.show-sting'), null, {timeout:15000});
    let peak = {calls:0, textureMB:0};
    let seen = null;
    let ringShot = false, lockShot = false, outShot = false, buttonsKept = false;
    const seats = [...phones, null, null, null, null, null];
    // While a phone is still choosing, two other wrestlers lock in: its buttons must stay put.
    const beforePass = async () => { buttonsKept ||= await keepsButtons(royal, seats); };
    const taps = await playOut(royal, seats, {beforePass, onPass:async tv1 => {
      const me = tv1.mainEvent;
      if (me.phase === 'round' && seen !== me.turnId) {
        seen = me.turnId;
        if (!lockShot && me.round >= 2 && (await api(royal.path, royal.seats[0].key)).mainEvent.me?.canAct) {
          // The 320px phone's target list for this round, before anyone has tapped.
          await phones[0].waitForFunction(round => document.querySelector('[data-me-phone] h2')?.textContent.includes('Round ' + round), me.round, {timeout:15000}).catch(() => {});
          if (await phones[0].$('.me-target:not([disabled])')) {
            await noSideways(phones[0], 'Battle Royal 320 targets');
            await shot(phones[0], 'types-phone-320-battle-royal-targets');
            lockShot = true;
          }
        }
        await tvDrawn(tv, me.turnId);
        await tv.waitForFunction(() => document.querySelector('.me-stage')?.dataset.renderer, null, {timeout:20000});
        const stats = await statsOf(tv);
        if (stats.renderer === '3d') peak = {...stats, calls:Math.max(peak.calls, stats.calls), textureMB:Math.max(peak.textureMB, stats.textureMB)};
        if (!ringShot && me.round >= 2) {
          await tv.waitForSelector('.tt-caption.is-on', {timeout:8000}).catch(() => {});
          await shot(tv, 'types-tv-battle-royal-ring');
          await tvFitsBoth(tv, 'Battle Royal ring');
          ringShot = true;
        }
      }
      if (!outShot) {
        for (const [index, page] of phones.entries()) {
          const mine = await api(royal.path, royal.seats[index].key);
          if (mine.mainEvent.me?.status === 'out' && me.phase !== 'finished') {
            // Out of the ring: the crowd screen (cheer for a wrestler still in) or, between rounds, the ring list.
            await page.waitForSelector('.me-ring-list, .me-finish, [data-action="me-cheer"]', {timeout:15000});
            await noSideways(page, 'over the top rope phone ' + index);
            await shot(page, `types-phone-${index === 1 ? 'landscape' : index === 0 ? '320' : 'reduced'}-over-the-top`);
            outShot = true;
            break;
          }
        }
      }
    }});
    assert.ok(taps['lock-in'] >= 3, 'the phones locked in moves');
    assert.ok(buttonsKept, 'the phone kept its buttons while other wrestlers locked in');
    await toResults(tv);
    await tvFitsBoth(tv, 'Battle Royal results');
    await placesVisible(tv, 'Battle Royal results 1280×720');
    await shot(tv, 'types-tv-battle-royal-results');
    for (const [index, page] of phones.entries()) {
      await page.waitForSelector('.me-finish', {timeout:20000});
      await noSideways(page, 'Battle Royal phone ' + index + ' finish');
    }
    const done = await api(royal.path, royal.host);
    assert.equal(done.mainEvent.results.length, 8);
    console.log('Fire TV Battle Royal, eight wrestlers (peak over ' + done.mainEvent.round + ' rounds): ' + JSON.stringify(peak));
    assert.equal(peak.renderer, '3d', 'the Fire TV drew the 3D ring');
    assert.ok(peak.calls <= 100, `Battle Royal draw calls within the Fire TV budget (${peak.calls})`);
    assert.ok(peak.textureMB <= 48, `Battle Royal texture memory within the Fire TV budget (${peak.textureMB} MB)`);
    console.log(`  Battle Royal: ${JSON.stringify(taps)} taps, ${done.mainEvent.round} rounds, winner ${done.mainEvent.results[0].playerId}`);
    await Promise.all([tv, ...phones].map(page => page.context().close()));
  }

  // ---------------- 2. Gauntlet: four seats, a 1920×1080 TV, two phones ----------------
  if (!process.env.ME_ONLY || process.env.ME_ONLY === 'gauntlet') {
    const gauntlet = await makeRoom({matchType:'gauntlet'}, ['Iris', 'Jo', 'Kit', 'Lou']);
    const tv = await screen({wide:true});
    const phones = [await screen({phone:true}), await screen({landscape:true})];
    await mount(tv, gauntlet);
    for (const [index, page] of phones.entries()) await mount(page, gauntlet, gauntlet.seats[index]);
    await tv.waitForSelector('.ready-tv, .hand-lobby', {timeout:15000});
    await startMatch(gauntlet);
    let stripShot = false, waitShot = false, entranceSeen = false;
    const taps = await playOut(gauntlet, [...phones, null, null], {onPass:async tv1 => {
      const me = tv1.mainEvent;
      if (me.phase !== 'round') return;
      if (!stripShot) {
        await tv.waitForSelector('.me-entries', {timeout:15000});
        await tvDrawn(tv, me.turnId);
        await shot(tv, 'types-tv-gauntlet-start');
        await tvFitsBoth(tv, 'Gauntlet ring');
        stripShot = true;
      }
      if (!entranceSeen && me.gauntlet.entered >= 3) {
        // The strip marks the third entrant as in the ring (or already over the top rope).
        await tv.waitForFunction(() => document.querySelectorAll('.me-entries li:is(.is-in, .is-out)').length >= 3, null, {timeout:15000});
        await tvDrawn(tv, me.turnId);
        await shot(tv, 'types-tv-gauntlet-entrance');
        entranceSeen = true;
      }
      if (!waitShot) {
        for (const [index, page] of phones.entries()) {
          const mine = await api(gauntlet.path, gauntlet.seats[index].key);
          if (mine.mainEvent.me?.status === 'waiting') {
            await page.waitForFunction(() => /entrant No\./.test(document.querySelector('.me-wait')?.textContent ?? ''), null, {timeout:15000});
            await noSideways(page, 'waiting entrant ' + index);
            await shot(page, `types-phone-${index ? 'landscape' : '320'}-gauntlet-waiting`);
            waitShot = true;
            break;
          }
        }
      }
    }});
    await toResults(tv);
    await tvFitsBoth(tv, 'Gauntlet results');
    await shot(tv, 'types-tv-gauntlet-results');
    const done = await api(gauntlet.path, gauntlet.host);
    assert.equal(done.mainEvent.gauntlet.entered, 4, 'all four entered');
    assert.ok(entranceSeen, 'the TV showed a later entrance');
    assert.ok(taps['lock-in'] >= 2, 'the phones locked in moves');
    for (const [index, page] of phones.entries()) {
      await page.waitForSelector('.me-finish', {timeout:20000});
      await noSideways(page, 'Gauntlet phone ' + index + ' finish');
    }
    console.log(`  Gauntlet: ${JSON.stringify(taps)} taps, ${done.mainEvent.round} rounds, entry order ${done.mainEvent.gauntlet.entryOrder.join(' ')}, winner ${done.mainEvent.results[0].playerId}`);
    await Promise.all([tv, ...phones].map(page => page.context().close()));
  }

  // ---------------- 3. Tournament: five seats, the flat ring on a no-WebGL TV, ringside calls ----------------
  if (!process.env.ME_ONLY || process.env.ME_ONLY === 'tournament') {
    const cup = await makeRoom({matchType:'tournament'}, ['Mo', 'Nia', 'Oz', 'Pip', 'Quin']);
    const tv = await screen({tv:true, on:noGl});
    const phones = [await screen({phone:true}), await screen({landscape:true})];
    await mount(tv, cup);
    for (const [index, page] of phones.entries()) await mount(page, cup, cup.seats[index]);
    await tv.waitForSelector('.ready-tv, .hand-lobby', {timeout:15000});
    await startMatch(cup);
    let bracketShot = false;
    const taps = await playOut(cup, [...phones, null, null, null], {onPass:async tv1 => {
      const me = tv1.mainEvent;
      if (!bracketShot && me.phase === 'turn' && me.boutId === 'b2') {
        await tv.waitForSelector('.me-bracket', {timeout:15000});
        await tvDrawn(tv, me.turnId);
        await shot(tv, 'types-tv-tournament-bracket');
        await tvFitsBoth(tv, 'Tournament ring');
        bracketShot = true;
      }
    }});
    assert.ok(taps.call >= 1 && shots.call, 'a phone made a ringside call');
    assert.ok(bracketShot, 'the TV showed the bracket during a later bout');
    await toResults(tv);
    await tvFitsBoth(tv, 'Tournament results');
    await shot(tv, 'types-tv-tournament-results');
    assert.equal(await tv.evaluate(async () => (await import('/main-event-view.js')).mainEventStats().renderer), 'flat', 'the no-WebGL TV drew the flat ring');
    const done = await api(cup.path, cup.host);
    assert.equal(done.mainEvent.results.length, 5);
    assert.ok(done.mainEvent.bracket.rounds[0].bouts.some(bout => bout.players.length === 3), 'five players: a triple threat, no bye');
    for (const [index, page] of phones.entries()) {
      await page.waitForSelector('.me-finish', {timeout:20000});
      await noSideways(page, 'Tournament phone ' + index + ' finish');
    }
    await shot(phones[0], 'types-phone-320-tournament-finish');
    console.log(`  Tournament: ${JSON.stringify(taps)} taps, champion ${done.mainEvent.results[0].playerId}, bouts ${done.mainEvent.bracket.rounds.flatMap(round => round.bouts).length}`);
  }

  // ---------------- 4. Big group: thirty players in eight stables, Battle Royal on the Fire TV ----------------
  if (!process.env.ME_ONLY || process.env.ME_ONLY === 'big') {
    const names = ['Ada Lovelock', 'Ben', 'Cat'].concat(Array.from({length:27}, (_, index) => 'Guest ' + (index + 4)));
    const big = await makeRoom({matchType:'battle-royal'}, names);
    const tv = await screen({tv:true, fire:true});
    const phones = [await screen({phone:true}), await screen({landscape:true}), await screen({reduced:true})];
    await mount(tv, big);
    for (const [index, page] of phones.entries()) await mount(page, big, big.seats[index]);
    await tv.waitForSelector('.ready-tv, .hand-lobby', {timeout:15000});
    await startMatch(big);
    await tv.waitForSelector('.me-pick-screen .me-stables', {timeout:15000});
    await tv.waitForFunction(() => !document.querySelector('.show-sting'), null, {timeout:15000});
    await shot(tv, 'types-tv-big-pick');
    await tvFitsBoth(tv, 'Big group pick');
    const pages = [...phones, ...Array(27).fill(null)];
    let peak = {calls:0, textureMB:0};
    let seen = null;
    let ringShot = false;
    const taps = await playOut(big, pages, {limit:1500, onPass:async tv1 => {
      const me = tv1.mainEvent;
      if (me.phase !== 'round' || seen === me.turnId) return;
      seen = me.turnId;
      await tvDrawn(tv, me.turnId);
      await tv.waitForFunction(() => document.querySelector('.me-stage')?.dataset.renderer, null, {timeout:20000});
      const stats = await statsOf(tv);
      if (stats.renderer === '3d') peak = {...stats, calls:Math.max(peak.calls, stats.calls), textureMB:Math.max(peak.textureMB, stats.textureMB)};
      if (!ringShot && me.round >= 2) {
        // In the ring the head chip names the stables, each plate its stable, and the status line counts the votes.
        await tv.waitForSelector('.me-stables-count', {timeout:8000});
        // The name now sits in a wrapper so the computer badge can share its row.
        const nameplates = '[data-me-plate] .me-plate-name > b';
        await tv.waitForSelector(nameplates, {timeout:8000});
        const plates = await tv.locator(nameplates).evaluateAll(items => items.map(item => item.textContent.trim()));
        assert.ok(plates.length === 8 && plates.every(name => /^[A-Z][a-z]+$/.test(name)), 'each plate names its stable: ' + plates.join(', '));
        await shot(tv, 'types-tv-big-ring');
        await tvFitsBoth(tv, 'Big group ring');
        ringShot = true;
      }
    }});
    await toResults(tv);
    await tvFitsBoth(tv, 'Big group results');
    await placesVisible(tv, 'Big group results 1280×720');
    await shot(tv, 'types-tv-big-results');
    for (const [index, page] of phones.entries()) {
      await page.waitForSelector('.me-finish', {timeout:20000});
      await noSideways(page, 'Big group phone ' + index + ' finish');
    }
    await shot(phones[0], 'types-phone-320-big-finish');
    const done = await api(big.path, big.host);
    assert.equal(done.mainEvent.results.length, 8);
    assert.equal(done.mainEvent.stables.length, 8);
    assert.ok(ringShot, 'the TV showed the stables in the ring');
    assert.ok((taps['lock-in'] ?? 0) + (taps.pick ?? 0) >= 2, 'the phones voted for their stables');
    console.log('Fire TV Battle Royal, thirty players in eight stables (peak over ' + done.mainEvent.round + ' rounds): ' + JSON.stringify(peak));
    assert.equal(peak.renderer, '3d', 'the Fire TV drew the 3D ring');
    assert.ok(peak.calls <= 100, `big group draw calls within the Fire TV budget (${peak.calls})`);
    assert.ok(peak.textureMB <= 48, `big group texture memory within the Fire TV budget (${peak.textureMB} MB)`);
    console.log(`  Big group: ${JSON.stringify(taps)} taps, ${done.mainEvent.round} rounds, vote screen ${shots.vote ? 'seen' : 'not seen'}, cheer screen ${shots.cheer ? 'seen' : 'not seen'}, winner ${done.mainEvent.results[0].playerId}`);
    await Promise.all([tv, ...phones].map(page => page.context().close()));
  }

  assert.deepEqual(failedAssets, [], 'every asset loaded');
  assert.deepEqual(errors, [], 'no browser errors');
  // Taps the step's clock beat (a slow runner): reported, so a run that misses many stands out.
  console.log(`  Phone taps given up because the step's clock ran out first: ${missed.count}${missed.notes.length ? ' · ' + missed.notes.join('; ') : ''}`);
  console.log('Main Event match types browser check passed.');
} finally {
  await browser.close().catch(() => {});
  await noGl.close().catch(() => {});
  server.kill('SIGTERM');
}
