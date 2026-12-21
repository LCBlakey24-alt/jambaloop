// Turnbuckle Tussle in real browsers: a TV (Fire TV agent, 1280×720, remote D-pad) and three phones (320px portrait,
// short landscape, and a reduced-motion phone) play a whole Timed match on a real room server. The first bouts
// are played by tapping the phones; the rest are answered through the same authenticated API so the match
// finishes quickly. Hands stay private: no page is given another seat's key, and no snapshot is inspected for
// anything but the viewer's own card. Starts its own server with a shortened clock.
//   CHROME_BIN=... SLAM_PORT=32150 node scripts/slam-deck-browser.mjs
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {setTimeout as pause} from 'node:timers/promises';
import {chromium} from 'playwright';
import {ROSTER} from '../public/slam-deck-roster.js';

const port = Number(process.env.SLAM_PORT) || 32150;
const site = 'http://127.0.0.1:' + port;
const output = process.env.SLAM_SCREENSHOTS || 'browser-screenshots';
const fireAgent = 'Mozilla/5.0 (Linux; Android 9; AFTKA Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 Chrome/120.0.6099.230 Safari/537.36';
const wrestlerIds = ROSTER.map(item => item.id);
await mkdir(output, {recursive:true});

const server = spawn(process.execPath, ['server.js'], {cwd:new URL('..', import.meta.url).pathname,
  env:{...process.env, PORT:String(port), PUBLIC_URL:'', ROOM_HANDOVER_URL:'', RENDER_EXTERNAL_URL:'', SLAM_TIME_SCALE:process.env.SLAM_TIME_SCALE || '1'},
  stdio:['ignore', 'pipe', 'inherit']});
await once(server.stdout, 'data');
server.stdout.resume();
const launch = {args:['--no-sandbox', '--disable-dev-shm-usage']};
if (process.env.CHROME_BIN) launch.executablePath = process.env.CHROME_BIN;
const browser = await chromium.launch(launch);
const errors = [], failedAssets = [];
let actions = 0;

async function api(path, key, body, status = body === undefined ? 200 : 204) {
  const response = await fetch(site + '/api/rooms' + path, {method:body === undefined ? 'GET' : 'POST',
    headers:{'content-type':'application/json', ...(key ? {'x-game-key':key} : {})},
    ...(body === undefined ? {} : {body:JSON.stringify(body)}), signal:AbortSignal.timeout(15000)});
  if (Array.isArray(status) ? !status.includes(response.status) : response.status !== status) {
    assert.fail(path + ': ' + response.status + ' ' + await response.text());
  }
  return response.status === 204 ? undefined : response.json().catch(() => undefined);
}
const command = (state, type, extra = {}) => ({game:state.game, gameId:state.slam.gameId, boutId:state.slam.boutId,
  actionId:'slam-browser-' + (++actions), type, ...extra});

async function screen({phone = false, landscape = false, reduced = false, tv = false} = {}) {
  const viewport = tv ? {width:1280, height:720} : landscape ? {width:568, height:320} : phone ? {width:320, height:568} : {width:375, height:667};
  const context = await browser.newContext({viewport, isMobile:!tv, hasTouch:!tv, reducedMotion:reduced ? 'reduce' : 'no-preference',
    ...(tv ? {userAgent:fireAgent} : {})});
  await context.addInitScript(() => {
    window.slamAnimations = 0;
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      if (this.closest?.('.sd-stage')) window.slamAnimations++;
      return animate.apply(this, args);
    };
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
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
  await page.screenshot({path:`${output}/slam-deck-${name}.png`, animations:'disabled'});
}
/** Wait until the page has drawn this bout and phase from the server. */
const drawn = (page, state) => page.waitForFunction(({bout, phase}) => {
  const stage = document.querySelector('.sd-stage');
  return stage?.dataset.slamBout === bout && stage.dataset.slamPhase === phase;
}, {bout:state.slam.boutId, phase:state.slam.phase}, {timeout:15000});
async function noSideways(page, label) {
  const sizes = await page.evaluate(() => ({scroll:document.scrollingElement.scrollWidth, width:innerWidth}));
  assert.ok(sizes.scroll <= sizes.width + 1, `${label}: no sideways scrolling (${sizes.scroll} > ${sizes.width})`);
}
async function until(read, predicate, label, ms = 20000) {
  const deadline = Date.now() + ms;
  for (;;) {
    const value = await read();
    if (predicate(value)) return value;
    if (Date.now() > deadline) assert.fail(label + ' (phase ' + value?.slam?.phase + ')');
    await pause(80);
  }
}
/** Wrestler names on the TV cards may wrap between words but never break inside one ("Thunderwoo / l"). */
async function titlesWhole(page, label) {
  // A word is broken when its own text range spans more than one line box.
  const splitWords = () => {
    window.slamSplitWords = h3 => {
      const text = h3.firstChild;
      if (!text || text.nodeType !== Node.TEXT_NODE) return [];
      const broken = [];
      const pattern = /\S+/g;
      for (let match; (match = pattern.exec(text.data));) {
        const range = document.createRange();
        range.setStart(text, match.index);
        range.setEnd(text, match.index + match[0].length);
        const tops = new Set([...range.getClientRects()].filter(rect => rect.width > 0.5).map(rect => Math.round(rect.top)));
        if (tops.size > 1) broken.push(`${match[0]} (${getComputedStyle(h3).fontSize} in ${h3.clientWidth}px)`);
      }
      // Nor may the name, or the plate it sits on, spill past the card's edge.
      const whole = document.createRange();
      whole.selectNodeContents(h3);
      const card = (h3.closest('.sd-card') ?? h3.parentElement).getBoundingClientRect();
      const plate = h3.closest('.sd-card-plate')?.getBoundingClientRect();
      const spill = [...whole.getClientRects(), ...(plate ? [plate] : [])].some(rect => rect.left < card.left - 0.5 || rect.right > card.right + 0.5);
      if (spill) broken.push(`${text.data} spills past its card (${getComputedStyle(h3).fontSize})`);
      return broken;
    };
  };
  await page.evaluate(splitWords);
  const broken = await page.evaluate(() => [...document.querySelectorAll('.sd-bout-card .sd-card-title h3')].flatMap(h3 => window.slamSplitWords(h3)));
  assert.deepEqual(broken, [], `${label}: a wrestler's name breaks mid-word`);
  // Deals are random, so also swap every wrestler in turn into the first revealed card and measure it there.
  const rosterBroken = await page.evaluate(async () => {
    const [{slamCard}, {ROSTER}] = await Promise.all([import('/slam-deck-view.js'), import('/slam-deck-roster.js')]);
    const first = document.querySelector('.sd-bout-card .sd-card');
    const saved = first.outerHTML;
    const keep = [...first.classList].filter(name => !name.startsWith('sd-c-'));
    const wide = [];
    for (const item of ROSTER) {
      const holder = document.createElement('div');
      holder.innerHTML = slamCard(item.id, {escape:value => value, icons:() => '', compact:true, stat:'power', values:'<div class="sd-bout-value"></div>'});
      const fresh = holder.firstElementChild;
      fresh.classList.add(...keep);
      document.querySelector('.sd-bout-card .sd-card').replaceWith(fresh);
      wide.push(...window.slamSplitWords(fresh.querySelector('.sd-card-title h3')).map(word => `${item.name}: ${word}`));
    }
    const holder = document.createElement('div');
    holder.innerHTML = saved;
    document.querySelector('.sd-bout-card .sd-card').replaceWith(holder.firstElementChild);
    return wide;
  });
  assert.deepEqual(rosterBroken, [], `${label}: every wrestler's name fits its card without breaking mid-word`);
}

/** Wait for the reveal's card flips, stat clash and winner bounce to finish (not the countdown, which runs to the deadline). */
const revealSettled = page => page.evaluate(async () => {
  await document.fonts.ready;
  const finite = document.getAnimations().filter(animation => Number.isFinite(animation.effect?.getComputedTiming().endTime)
    && animation.effect?.target?.closest?.('.sd-bout-card'));
  await Promise.all(finite.map(animation => animation.finished.catch(() => {})));
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
});

/**
 * Exhaustive and deterministic: draw the TV reveal for every card count from two to eight with every wrestler
 * (each one takes each seat position in turn), in a quiet bout and in the busiest bout the rules allow, at 1280×720
 * and 1920×1080, the way the app does (TV legibility floor, then fitSlamReveal). No name may break inside a word or
 * leave its card, no text may sit below the floor, and the ring must end at least 8px above the bottom of the screen.
 * Each size is one synchronous pass, so a live update from the room cannot land half-way through.
 */
async function revealFitsEveryRoster(page, label) {
  const sizes = [[1280, 720], [1920, 1080]];
  const original = page.viewportSize();
  for (const [width, height] of sizes) {
    await page.setViewportSize({width, height});
    await settle(page);
    const report = await page.evaluate(async () => {
      const [{slamDeckView, fitSlamReveal}, {ROSTER}, {enforceTvLegibility, tvTextFloor}] = await Promise.all([
        import('/slam-deck-view.js'), import('/slam-deck-roster.js'), import('/tv-legibility.js')]);
      await document.fonts.ready;
      const live = document.querySelector('.sd-stage');
      // window.slamSplitWords comes from titlesWhole(), which has already run on this page.
      const state = JSON.parse(JSON.stringify(window.slamRevealState));
      const saved = live.outerHTML;
      const icon = document.querySelector('.sd-stage img')?.getAttribute('src') ?? '';
      const icons = (name, css = '') => `<img class="${css}" src="${icon.replace(/[^/]+\.svg$/, name + '.svg')}" alt="">`;
      const names = ['Alexandria Coast', 'Bartholomew Quince', 'Charlie Meadows', 'Dominique Fairweather', 'Evangeline Price',
        'Fitzgerald Moon', 'Georgiana Hale', 'Maximilian Stone'];
      const busy = ['Shh! cancels Ramp Rocket, Topsy-Turvy', 'Ramp Rocket changes the bout to AGILITY', 'Tie: Bartholomew Quince struck first',
        'Too late: Dominique Fairweather', 'Too late: Evangeline Price', 'Lowest wins this bout', 'Cold Snap: everyone −10',
        'Knot Trick swaps Charlie Meadows and Fitzgerald Moon', 'Cuppa Break: Georgiana Hale sits out', 'Loot Drop: +1 card',
        'Jam Tomorrow: the prize rolls on'];
      const floor = tvTextFloor();
      const problems = [];
      let drawn = 0;
      for (const heavy of [false, true]) for (let count = 2; count <= 8; count++) for (let seat = 0; seat < count; seat++) {
        // Seat `seat` of this count runs through the whole roster, so every wrestler is drawn in every position.
        for (let start = 0; start < ROSTER.length; start += count) {
          const players = names.slice(0, count).map((name, index) => ({...state.slam.players[0], id:'p' + index, name, cards:9, charges:2,
            pinned:false, withdrawn:false, away:false}));
          const cards = players.map((player, index) => ({playerId:player.id, wrestlerId:ROSTER[(start + index + seat) % ROSTER.length].id,
            base:89, final:heavy ? 104 : 84, notes:heavy ? ['Stunned −10', 'Guard +5'] : [],
            ...(heavy ? {special:{status:'cancelled'}} : {})}));
          const slam = {...state.slam, phase:'reveal', players, deadline:null, stat:'agility', chooserId:'p0',
            result:{bout:12, stat:'agility', cards, winnerId:'p1', won:count + 2, steps:heavy ? busy : busy.slice(0, 1),
              pinned:heavy && count > 3 ? ['p2', 'p3'] : [], lowestWins:heavy, prize:{bout:count, ringside:heavy ? 2 : 0, loot:heavy ? 1 : 0}}};
          document.querySelector('.sd-stage').outerHTML = slamDeckView({...state, slam}, {host:true, escape:value => String(value), icons, canControl:true});
          const stage = document.querySelector('.sd-stage');
          enforceTvLegibility(document.querySelector('section.game'));
          const step = fitSlamReveal(stage);
          drawn++;
          const tag = `${count} cards, ${heavy ? 'busy' : 'quiet'} bout, step ${step}`;
          for (const h3 of stage.querySelectorAll('.sd-bout-card .sd-card-title h3')) {
            for (const word of window.slamSplitWords(h3)) problems.push(`${tag}: ${word}`);
            if (parseFloat(getComputedStyle(h3).fontSize) < floor - 0.5) problems.push(`${tag}: ${h3.textContent} below the ${floor}px floor`);
          }
          const ring = stage.querySelector('.sd-ring').getBoundingClientRect();
          const row = stage.querySelector('.sd-bout-cards').getBoundingClientRect();
          const boxes = [...stage.querySelectorAll('.sd-bout-card .sd-card')].map(card => card.getBoundingClientRect());
          if (ring.bottom > innerHeight - 8) problems.push(`${tag}: ring ends at ${ring.bottom.toFixed(1)} (limit ${innerHeight - 8})`);
          if (row.bottom > ring.bottom || boxes.some(box => box.bottom > ring.bottom || box.right > ring.right || box.left < ring.left))
            problems.push(`${tag}: a card leaves the ring`);
          if (document.scrollingElement.scrollWidth > innerWidth + 1) problems.push(`${tag}: sideways scrolling`);
        }
      }
      document.querySelector('.sd-stage').outerHTML = saved;
      return {drawn, problems:[...new Set(problems)], floor};
    });
    assert.ok(report.drawn >= 2 * 7 * 20, `${label} ${width}×${height}: every layout drawn (${report.drawn})`);
    assert.deepEqual(report.problems.slice(0, 20), [], `${label} ${width}×${height}: ${report.problems.length} reveal layouts do not fit`);
    console.log(`  ${label}: ${report.drawn} reveal layouts fit ${width}×${height} (text floor ${report.floor}px)`);
  }
  await page.setViewportSize(original);
  await settle(page);
}

/** Only the viewer's own card (or its private Curious Cat peek) may be named before the reveal. */
async function privateOnPage(page, own, label) {
  const html = await page.evaluate(() => document.querySelector('.sd-stage')?.outerHTML ?? '');
  const named = wrestlerIds.filter(id => html.includes(`sd-c-${id}`) || html.includes(`data-wrestler="${id}"`));
  for (const id of named) assert.ok(own.includes(id), `${label}: ${id} is shown before the reveal`);
}

try {
  let summary = ' (eight-player layout only)';
  // SLAM_ONLY=eight runs just the eight-player TV layout check (handy while adjusting the reveal layout).
  if (process.env.SLAM_ONLY !== 'eight') {
  const created = await api('', null, {mode:'slamdeck', slamFormat:'classic', category:'mixed', format:'choice', count:1, seconds:0,
    playStyle:'individual', slamMatch:'timed', slamBell:'standard', questionDifficulty:'mixed'}, 201);
  const room = {...created, path:'/' + created.code, seats:[]};
  for (const name of ['Alexandria Coast', 'Bailey Rivers', 'Charlie Meadows']) {
    const joined = await api(room.path + '/join', null, {name}, 201);
    room.seats.push({...joined, name, id:(await api(room.path, joined.key)).player.id});
  }
  const tv = await screen({tv:true});
  const phones = [await screen({phone:true}), await screen({landscape:true}), await screen({reduced:true})];
  const labels = ['phone-320', 'phone-landscape', 'phone-reduced'];
  await mount(tv, room);
  for (const [index, page] of phones.entries()) await mount(page, room, room.seats[index]);
  await tv.waitForSelector('.lobby-tile', {timeout:15000});
  await shot(tv, 'tv-lobby');

  const lobby = await api(room.path, room.host);
  await api(room.path + '/advance', room.host, {game:lobby.game, phase:lobby.phase, index:lobby.index});
  const tvState = () => api(room.path, room.host);
  const seatState = index => api(room.path, room.seats[index].key);

  // The deal: the TV shows face-down piles, each phone only its own top card.
  let state = await until(tvState, s => s.slam?.phase === 'deal' || s.slam?.phase === 'bell', 'the match opens');
  for (const [index, page] of phones.entries()) {
    const own = await seatState(index);
    await page.waitForSelector('.sd-stage', {timeout:15000});
    await privateOnPage(page, [own.slam.me.card.id], labels[index]);
  }
  await privateOnPage(tv, [], 'tv');

  // Bouts one to three: tapped on the phones.
  let signatureShot = false, remoteChecked = false;
  for (let bout = 1; bout <= 3; bout++) {
    state = await until(tvState, s => s.slam?.phase === 'bell' && s.slam.bout === bout, 'bout ' + bout + ' bell');
    await drawn(tv, state);
    const owns = [];
    for (const [index, page] of phones.entries()) {
      const own = await seatState(index);
      owns.push(own.slam.me.card.id);
      await drawn(page, own);
      await privateOnPage(page, [own.slam.me.card.id], labels[index] + ' bell');
      await noSideways(page, labels[index] + ' bell');
    }
    await privateOnPage(tv, [], 'tv bell');
    if (bout === 1) {
      await shot(tv, 'tv-bell');
      for (const [index, page] of phones.entries()) await shot(page, labels[index] + '-bell');
    }
    // Different answers, so at least one is usually wrong (a stun) and the strike order is real.
    for (const [index, page] of phones.entries()) {
      const button = page.locator(`[data-action="slam-answer"][data-choice="${index % 4}"]`);
      await button.click();
      // Locked in, or the bell has already closed because this was the last answer.
      await page.waitForFunction(() => document.querySelector('.sd-locked, .sd-answer-button[disabled]')
        || document.querySelector('.sd-stage')?.dataset.slamPhase !== 'bell', undefined, {timeout:8000});
    }
    if (bout === 1) await shot(phones[0], 'phone-320-locked');
    state = await until(tvState, s => s.slam?.phase !== 'bell' || s.slam.bout !== bout, 'the bell closes when everyone has answered');
    if (state.slam.phase === 'choose') {
      const chooser = room.seats.findIndex(seat => seat.id === state.slam.chooserId);
      if (chooser >= 0) {
        const page = phones[chooser];
        await page.waitForSelector('[data-action="slam-choose"]:not([disabled])', {timeout:8000});
        if (bout === 1) await shot(page, labels[chooser] + '-choose');
        await noSideways(page, labels[chooser] + ' choose');
        await page.locator('[data-action="slam-choose"]').nth(bout % 5).click();
      }
      state = await until(tvState, s => s.slam?.phase !== 'choose' || s.slam.bout !== bout, 'the stat is chosen');
    }
    if (state.slam.phase === 'signature') {
      await drawn(tv, state);
      for (const [index, page] of phones.entries()) {
        const own = await seatState(index);
        if (!own.slam.me.canSignature) continue;
        await page.waitForSelector('[data-action="slam-signature"]:not([disabled])', {timeout:8000});
        if (bout <= 2 && !signatureShot) { signatureShot = true; await shot(page, labels[index] + '-signature'); }
        await page.locator(`[data-action="slam-signature"][data-use="${bout === 2}"]`).click();
      }
      state = await until(tvState, s => s.slam?.phase !== 'signature' || s.slam.bout !== bout, 'the Signature window closes');
    }
    state = await until(tvState, s => (s.slam?.phase === 'reveal' && s.slam.bout === bout) || s.slam?.bout > bout || s.slam?.phase === 'finished', 'bout ' + bout + ' reveal');
    // A slow machine can miss a later bout's reveal window; the first reveal is always caught (seven seconds).
    if (state.slam.phase !== 'reveal' || state.slam.bout !== bout) { assert.ok(bout > 1, 'the first reveal is shown'); continue; }
    await drawn(tv, state);
    await tv.waitForSelector('.sd-bout-card', {timeout:8000});
    assert.equal(await tv.locator('.sd-bout-card').count(), state.slam.result.cards.length, 'every bout card is revealed on the TV');
    assert.equal(await tv.locator('.sd-bout-card svg').count() >= state.slam.result.cards.length, true, 'each revealed card shows its portrait');
    if (bout === 1) {
      await revealSettled(tv);
      await shot(tv, 'tv-reveal');
      const revealFit = await tv.evaluate(() => ({ring:document.querySelector('.sd-ring').getBoundingClientRect().bottom,
        cards:Math.max(...[...document.querySelectorAll('.sd-bout-card')].map(card => card.getBoundingClientRect().bottom)), height:innerHeight}));
      assert.ok(revealFit.ring <= revealFit.height - 8 && revealFit.cards <= revealFit.ring, `the reveal fits 1280×720 (${JSON.stringify(revealFit)})`);
      await titlesWhole(tv, 'TV reveal');
      for (const [index, page] of phones.entries()) { await drawn(page, await seatState(index)); await shot(page, labels[index] + '-reveal'); }
      // The full-motion TV animates the reveal; the reduced-motion phone never does.
      assert.ok(await tv.evaluate(() => window.slamAnimations) > 0, 'the TV animates the card reveal');
      assert.equal(await phones[2].evaluate(() => window.slamAnimations), 0, 'reduced motion: no Turnbuckle Tussle animation');
    }
    // The remote: arrows reach Next bell and OK presses it.
    if (bout >= 2 && !remoteChecked) {
      remoteChecked = true;
      let focused = false;
      for (let press = 0; press < 12 && !focused; press++) {
        await tv.keyboard.press(press < 6 ? 'ArrowDown' : 'ArrowRight');
        focused = await tv.evaluate(() => document.activeElement?.matches('.sd-next'));
      }
      assert.ok(focused, 'the remote reaches Next bell');
      const ring = await tv.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
      assert.notEqual(ring, 'none', 'the remote focus is visible');
      await shot(tv, 'tv-remote-focus');
      await tv.keyboard.press('Enter');
      await until(tvState, s => s.slam?.bout > bout || s.slam?.phase === 'finished', 'OK on Next bell moves on');
    } else {
      await api(room.path + '/advance', room.host, {game:state.game, phase:state.phase, index:state.index}, [204, 409]);
    }
  }

  // The rest of the match through the same authenticated actions.
  for (let guard = 0; guard < 400; guard++) {
    state = await tvState();
    const slam = state.slam;
    if (slam.phase === 'finished') break;
    if (slam.phase === 'bell') {
      for (const [index, seat] of room.seats.entries()) {
        const own = await seatState(index);
        if (own.slam.me.canAnswer && own.slam.boutId === slam.boutId) {
          await api(room.path + '/slam', seat.key, command(own, 'answer', {choice:(slam.bout + index) % own.slam.question.options.length}), [204, 409]);
        }
      }
    } else if (slam.phase === 'choose') {
      const index = room.seats.findIndex(seat => seat.id === slam.chooserId);
      if (index >= 0) await api(room.path + '/slam', room.seats[index].key, command(await seatState(index), 'choose', {stat:['power', 'speed', 'agility', 'stamina', 'crowd'][slam.bout % 5]}), [204, 409]);
    } else if (slam.phase === 'signature') {
      for (const [index, seat] of room.seats.entries()) {
        const own = await seatState(index);
        if (own.slam.me.canSignature) await api(room.path + '/slam', seat.key, command(own, 'signature', {use:slam.bout % 3 === 0}), [204, 409]);
      }
    } else if (slam.phase === 'reveal') {
      assert.equal(slam.players.reduce((sum, player) => sum + player.cards, 0) + slam.ringside, 20, 'every card is in a pile or ringside');
      await api(room.path + '/advance', room.host, {game:state.game, phase:state.phase, index:state.index}, [204, 409]);
    }
    await pause(120);
  }
  state = await until(tvState, s => s.slam?.phase === 'finished' && s.phase === 'finished', 'the match finishes');
  assert.ok(state.slam.bout <= 15, 'a Timed match lasts at most 15 bouts');
  assert.equal(state.slam.results.length, 3);
  assert.equal(state.slam.results[0].rank, 1);
  // The TV plays the shared score ceremony first (skipped under reduced motion), then the Turnbuckle Tussle finish.
  if (await tv.locator('#ceremony-frame').isVisible().catch(() => false)) await shot(tv, 'tv-ceremony');
  await tv.waitForSelector('.sd-finish', {timeout:60000});
  await settle(tv);
  const fit = await tv.evaluate(() => ({bottom:document.querySelector('.sd-stage').getBoundingClientRect().bottom, height:innerHeight}));
  assert.ok(fit.bottom <= fit.height + 2, `the TV finish fits 1280×720 (${fit.bottom} > ${fit.height})`);
  assert.ok(remoteChecked, 'the remote check ran');
  assert.ok(await tv.locator('[data-action="quick-replay"], [data-action="choose-game"]').count() > 0, 'the TV can play again');
  await shot(tv, 'tv-finish');
  summary = `: ${state.slam.bout} bouts with three players, then an eight-player reveal`;
  for (const [index, page] of phones.entries()) {
    await page.waitForSelector('.sd-finish, .sd-results', {timeout:15000});
    await noSideways(page, labels[index] + ' finish');
    await shot(page, labels[index] + '-finish');
  }
  }
  // A full room of eight: the TV reveal still fits one 1280×720 screen (two rows of four cards).
  const big = await api('', null, {mode:'slamdeck', slamFormat:'classic', category:'mixed', format:'choice', count:1, seconds:0, playStyle:'individual'}, 201);
  const bigRoom = {...big, path:'/' + big.code, seats:[]};
  for (let index = 0; index < 8; index++) bigRoom.seats.push(await api(bigRoom.path + '/join', null, {name:'Wrestler ' + (index + 1)}, 201));
  const bigTv = await screen({tv:true});
  await mount(bigTv, bigRoom);
  const bigLobby = await api(bigRoom.path, bigRoom.host);
  await api(bigRoom.path + '/advance', bigRoom.host, {game:bigLobby.game, phase:bigLobby.phase, index:bigLobby.index});
  let bigState = await until(() => api(bigRoom.path, bigRoom.host), s => s.slam?.phase === 'bell', 'the eight-player bell');
  for (const [index, seat] of bigRoom.seats.entries()) {
    const own = await api(bigRoom.path, seat.key);
    await api(bigRoom.path + '/slam', seat.key, command(own, 'answer', {choice:index % own.slam.question.options.length}), [204, 409]);
  }
  for (let guard = 0; guard < 100; guard++) {
    bigState = await api(bigRoom.path, bigRoom.host);
    if (bigState.slam.phase === 'reveal') break;
    for (const seat of bigRoom.seats) {
      const own = await api(bigRoom.path, seat.key);
      if (own.slam.me.canChoose) await api(bigRoom.path + '/slam', seat.key, command(own, 'choose', {stat:'power'}), [204, 409]);
      if (own.slam.me.canSignature) await api(bigRoom.path + '/slam', seat.key, command(own, 'signature', {use:true}), [204, 409]);
    }
    await pause(150);
  }
  assert.equal(bigState.slam.phase, 'reveal', 'the eight-player bout reaches its reveal');
  await drawn(bigTv, bigState);
  await bigTv.waitForSelector('.sd-bout-card', {timeout:8000});
  await revealSettled(bigTv);
  const bigFit = await bigTv.evaluate(() => {
    const ring = document.querySelector('.sd-ring').getBoundingClientRect();
    const cards = [...document.querySelectorAll('.sd-bout-card')].map(card => card.getBoundingClientRect());
    return {ring:ring.bottom, cards:Math.max(...cards.map(card => card.bottom)), right:Math.max(...cards.map(card => card.right)), ringRight:ring.right, height:innerHeight};
  });
  assert.equal(await bigTv.locator('.sd-bout-card').count(), 8);
  await titlesWhole(bigTv, 'eight-player TV reveal');
  if (!(bigFit.ring <= bigFit.height - 8)) await shot(bigTv, 'tv-reveal-eight-overflow');
  assert.ok(bigFit.ring <= bigFit.height - 8 && bigFit.cards <= bigFit.ring, `eight cards fit the 1280×720 ring (${JSON.stringify(bigFit)})`);
  assert.ok(bigFit.right <= bigFit.ringRight, 'no card spills out of the ring');
  await shot(bigTv, 'tv-reveal-eight');
  // Deals are random, so the live bouts above cannot reach every wrestler at every seat: draw them all.
  await bigTv.evaluate(state => { window.slamRevealState = state; }, bigState);
  await revealFitsEveryRoster(bigTv, 'every wrestler, every room size');

  assert.deepEqual(errors, [], 'no page errors');
  assert.deepEqual(failedAssets, [], 'every asset loads');
  console.log(`Turnbuckle Tussle browser check passed${summary}; screenshots in ${output}/slam-deck-*.png`);
} finally {
  await browser.close();
  if (server.exitCode === null) { server.kill('SIGTERM'); await once(server, 'exit'); }
}
