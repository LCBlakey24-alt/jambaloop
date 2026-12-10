// Relic Riot in real browsers: a TV and phones on real shuffled rooms through the ordinary authenticated API.
// Plays a 2-player free-for-all, a 6-player free-for-all, a 12-player free-for-all and a 12-player Heroes v Monsters
// battle from the pick phase to the result, checking each screen fits and every control can be tapped.
//   SITE=http://127.0.0.1:32018 CHROME_BIN=/opt/pw-browsers/chromium node scripts/relic-riot-browser.mjs
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32017';
const output = process.env.RELIC_SCREENSHOTS || 'browser-screenshots';
const only = process.env.RELIC_ONLY;
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome', args:['--no-sandbox', '--disable-dev-shm-usage']});
await mkdir(output, {recursive:true});
const errors = [], failedAssets = [];
let commands = 0;
const names = ['Alexandria Coast', 'Bailey', 'Charlie Meadows', 'Darcy', 'Ellis', 'Frankie', 'Georgie Park', 'Harper', 'Indy', 'Jules', 'Kit', 'Lou'];

async function api(path, key, body, status = body === undefined ? 200 : 204) {
  const response = await fetch(site + '/api/rooms' + path, {method:body === undefined ? 'GET' : 'POST',
    headers:{'content-type':'application/json', ...(key ? {'x-game-key':key} : {})},
    ...(body === undefined ? {} : {body:JSON.stringify(body)}), signal:AbortSignal.timeout(15000)});
  assert.equal(response.status, status, path + ': ' + (response.ok ? '' : await response.clone().text()));
  return response.status === 204 ? undefined : response.json();
}
const envelope = (state, type, extra = {}) => ({game:state.game, gameId:state.cardTable.gameId, turnId:state.cardTable.turnId,
  revision:state.cardTable.revision, actionId:'relic-browser-' + (++commands), type, ...extra});
const shot = (page, name) => page.screenshot({animations:'disabled', path:`${output}/relic-${name}.png`});
const ready = page => page.evaluate(async () => { await document.fonts.ready; await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); });
async function rendered(page, state) {
  await page.waitForFunction(({gameId, revision}) => {
    const stage = document.querySelector('.ct-stage');
    return stage?.dataset.cardGameId === gameId && Number(stage.dataset.cardRevision) === revision;
  }, {gameId:state.cardTable.gameId, revision:state.cardTable.revision});
  await ready(page);
}
async function screen(phone = false) {
  const context = await browser.newContext({viewport:phone ? {width:320, height:568} : {width:1280, height:720}, isMobile:phone, hasTouch:phone, reducedMotion:'reduce'});
  await context.addInitScript(() => {
    window.relicAnimations = 0;
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) { if (this.closest('.ct-stage')) window.relicAnimations++; return animate.apply(this, args); };
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    const path = new URL(response.url()).pathname;
    if (response.status() >= 400 && /\.(svg|webp|css|js|mp3|mp4|png|jpg|vtt)$/.test(path)) failedAssets.push(path + ':' + response.status());
  });
  return page;
}
async function mount(page, room, seat) {
  if (!page.url().startsWith(site)) await page.goto(site, {waitUntil:'domcontentloaded'});
  await page.evaluate(({code, key, host, name}) => {
    sessionStorage.setItem('quizmas-session', JSON.stringify({code, key, host, ...(name ? {name} : {})}));
    sessionStorage.setItem('jambaloop-welcomed', code);
  }, {code:room.code, key:seat?.key ?? room.host, host:!seat, name:seat?.name});
  await page.goto(site + (seat ? '' : '/?tv'), {waitUntil:'domcontentloaded'});
  const state = await api(room.path, seat?.key ?? room.host);
  await rendered(page, state);
  return state;
}
async function makeRoom(count, battle) {
  const created = await api('', null, {mode:'relicriot', category:'mixed', format:'choice', count:1, seconds:0, playStyle:'individual', relicBattle:battle}, 201);
  const room = {...created, path:'/' + created.code, count, battle, seats:[]};
  for (let index = 0; index < count; index++) {
    const joined = await api(room.path + '/join', null, {name:names[index]}, 201);
    room.seats.push({...joined, name:names[index], id:(await api(room.path, joined.key)).player.id});
  }
  const lobby = await api(room.path, room.host);
  await api(room.path + '/advance', room.host, {game:lobby.game, phase:lobby.phase, index:lobby.index, lobbyVersion:lobby.lobbyVersion});
  return room;
}

// Nothing on the TV may spill outside the screen or be cut off by its own box.
async function fitTv(page, label) {
  await ready(page);
  await page.locator('.ct-stage img').evaluateAll(images => Promise.all(images.map(image => image.decode().catch(() => {}))));
  const layout = await page.evaluate(() => {
    const root = document.scrollingElement;
    const stage = document.querySelector('.ct-stage').getBoundingClientRect();
    const outside = [...document.querySelectorAll('.ct-stage-heading,.rr-seat,.rr-centre,.rr-last-card,.rr-story-now,.rr-turn h1,.rr-pick,.rr-pick-footer,.rr-finale-title,.rr-results li,.ct-replay button,.rr-deal')]
      .filter(el => el.getClientRects().length).map(el => { const b = el.getBoundingClientRect(); return {label:el.className, x:b.x, y:b.y, right:b.right, bottom:b.bottom}; })
      .filter(box => box.x < stage.left - 1 || box.y < stage.top - 1 || box.right > Math.min(innerWidth, stage.right) + 1 || box.bottom > Math.min(innerHeight, stage.bottom) + 1);
    // Text that is wider or taller than its own box is cut off: names may shorten with an ellipsis, numbers may not.
    // The results list must not run under the replay buttons either.
    const clipped = [...document.querySelectorAll('.rr-seat-stats,.rr-story-now,.rr-turn h1,.rr-last-card,.rr-finale-title h1,.rr-results')].filter(el => el.getClientRects().length)
      .filter(el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1).map(el => el.className);
    // The latest play's chips ("♥ −2") have their own space: never over the seat's name (10 December 2026).
    for (const chips of document.querySelectorAll('.rr-seat .rr-deltas')) {
      const name = chips.closest('.rr-seat').querySelector('.rr-seat-name h2').getBoundingClientRect();
      for (const chip of chips.querySelectorAll('.rr-delta')) {
        const c = chip.getBoundingClientRect();
        if (c.left < name.right - 0.5 && c.right > name.left + 0.5 && c.top < name.bottom - 0.5 && c.bottom > name.top + 0.5) clipped.push('rr-delta over the name ' + chip.textContent);
      }
    }
    const scrollers = [...document.querySelectorAll('.rr-picking,.rr-finale,.rr-arena')].filter(el => el.scrollHeight > el.clientHeight + 1).map(el => el.className + ' ' + el.scrollHeight + '>' + el.clientHeight);
    return {width:innerWidth, height:innerHeight, scrollWidth:root.scrollWidth, scrollHeight:root.scrollHeight, outside, clipped, scrollers};
  });
  const okay = layout.scrollWidth <= layout.width + 1 && layout.scrollHeight <= layout.height + 1 && !layout.outside.length && !layout.clipped.length && !layout.scrollers.length;
  if (!okay) await shot(page, label + '-overflow');
  assert.ok(okay, 'TV ' + label + ' ' + JSON.stringify(layout));
}
// Every phone control is at least 44px, nothing scrolls sideways and every control can be scrolled to and tapped.
async function fitPhone(page, label) {
  await ready(page);
  const layout = await page.evaluate(() => {
    const root = document.scrollingElement;
    const rows = [...document.querySelectorAll('.ct-stage button')].filter(el => el.getClientRects().length).map(el => { const b = el.getBoundingClientRect(); return {label:el.dataset.action, width:b.width, height:b.height}; });
    return {width:innerWidth, scrollWidth:root.scrollWidth, count:rows.length, bad:rows.filter(row => row.width < 43.5 || row.height < 43.5)};
  });
  const okay = layout.scrollWidth <= layout.width + 1 && !layout.bad.length;
  if (!okay) await shot(page, label + '-controls');
  assert.ok(okay, 'Phone controls ' + label + ' ' + JSON.stringify(layout));
  for (const button of await page.locator('.ct-stage button:visible:enabled').all()) {
    await button.scrollIntoViewIfNeeded();
    const reachable = await button.evaluate(el => { const b = el.getBoundingClientRect(), hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return Boolean(hit && (hit === el || el.contains(hit))); });
    if (!reachable) await shot(page, label + '-unreachable');
    assert.ok(reachable, 'Reachable phone control ' + label + ': ' + (await button.innerText()).trim());
  }
  await page.evaluate(() => { document.querySelector('.rr-phone,.rr-picking,.rr-finale')?.scrollTo(0, 0); scrollTo(0, 0); });
}
const phoneSizes = [[320, 568], [390, 844], [844, 390]];
async function phoneShots(page, label) {
  for (const [width, height] of phoneSizes) { await page.setViewportSize({width, height}); await fitPhone(page, label + '-' + width); await shot(page, label + '-' + width); }
  await page.setViewportSize({width:320, height:568});
}
async function tvShots(page, label) {
  for (const [width, height] of [[1280, 720], [1920, 1080]]) { await page.setViewportSize({width, height}); await fitTv(page, label + '-' + width); await shot(page, label + '-tv-' + width); }
  await page.setViewportSize({width:1280, height:720});
}
const tapResponse = (page, locator) => Promise.all([page.waitForResponse(res => res.request().method() === 'POST' && new URL(res.url()).pathname.endsWith('/card-table')), locator.tap()])
  .then(([response]) => assert.equal(response.status(), 204));

async function active(room) {
  const tv = await api(room.path, room.host);
  if (tv.phase === 'finished') return {tv};
  const seat = room.seats.find(player => player.id === tv.cardTable.currentPlayerId);
  return {tv, seat, state:await api(room.path, seat.key)};
}
// A simple scripted player: go-again cards first, otherwise the hardest hit, aimed at the rival with the least health.
function choose(state, {spread = false} = {}) {
  const table = state.cardTable;
  const cards = [...table.hand].sort((a, b) => (b.extraPlays - a.extraPlays) || (b.attack - a.attack));
  const card = cards[0];
  const rivals = table.players.filter(player => table.targetIds.includes(player.id)).sort((a, b) => spread ? b.health - a.health : a.health - b.health);
  return {cardId:card.id, ...(card.requiresTarget ? {targetId:rivals[0].id} : {})};
}
async function step(room, options) {
  const current = await active(room);
  if (!current.seat) return current;
  await api(room.path + '/card-table', current.seat.key, envelope(current.state, 'play', choose(current.state, options)));
  return current;
}

async function scenario(count, battle) {
  const label = `${battle}-${count}`;
  const room = await makeRoom(count, battle);
  const tv = await screen(), phone = await screen(true), other = await screen(true);
  try {
    // The pick phase.
    let state = await mount(tv, room);
    assert.equal(state.cardTable.phase, 'picking');
    assert.equal(await tv.locator('.rr-pick').count(), 12);
    assert.equal(await tv.locator('button[data-action="table-pick"]').count(), 0, 'the TV shows the characters but only phones choose');
    await tvShots(tv, label + '-pick');
    await mount(phone, room, room.seats[0]);
    assert.equal(await phone.locator('button.rr-pick[data-action="table-pick"]').count(), 12);
    assert.equal(await phone.locator('button.rr-surprise[data-action="table-pick"]').count(), 1, 'Surprise me');
    await phoneShots(phone, label + '-pick');
    await tapResponse(phone, phone.locator('button[data-action="table-pick"][data-character-id="cloud"]'));
    state = await api(room.path, room.seats[0].key);
    assert.equal(state.cardTable.pickedId, 'cloud');
    await rendered(phone, state);
    assert.equal(await phone.locator('.rr-pick.is-mine').count(), 1);
    await phoneShots(phone, label + '-picked');
    // A second phone sees who asked for what. Wishes may clash (the deal settles them), and anyone can change their mind.
    await mount(other, room, room.seats[1]);
    const cloud = other.locator('button[data-action="table-pick"][data-character-id="cloud"]');
    assert.equal(await cloud.isDisabled(), false, 'an asked-for character can still be asked for');
    assert.match(await cloud.locator('.rr-pick-owner').innerText(), new RegExp(room.seats[0].name, 'i'));
    if (count > 2) {
      await tapResponse(other, cloud);
      await rendered(other, await api(room.path, room.seats[1].key));
      assert.equal(await other.locator('.rr-pick.is-clash.is-mine').count(), 1, 'a clash is shown');
      await phoneShots(other, label + '-pick-clash');
    }
    await tapResponse(other, other.locator('button[data-action="table-pick"][data-character-id="troll"]'));
    if (count > 2) {
      await rendered(other, await api(room.path, room.seats[1].key));
      await tapResponse(other, other.locator('button[data-action="table-pick"][data-character-id="ghost"]'));
      state = await api(room.path, room.host);
      await rendered(tv, state);
      assert.equal(await tv.locator('.rr-pick.is-taken').count(), 2);
      await shot(tv, label + '-pick-partway-tv');
      // The TV host deals everyone who has not chosen.
      await Promise.all([tv.waitForResponse(res => res.request().method() === 'POST' && new URL(res.url()).pathname.endsWith('/card-table')), tv.locator('[data-action="table-deal"]').click()]);
      // The TV's own control bar shows for a moment after a click; wait for it to tuck away again.
      await tv.mouse.move(640, 400);
      await tv.waitForFunction(() => !document.body.classList.contains('tv-chrome-visible'), null, {timeout:8000});
    }
    state = await api(room.path, room.host);
    assert.equal(state.cardTable.phase, 'playing', 'the cards are dealt once everyone has a character');
    assert.equal(new Set(state.cardTable.players.map(player => player.heroId)).size, count);
    if (battle === 'teams') assert.ok(Math.abs(state.cardTable.players.filter(player => player.side === 'heroes').length - count / 2) <= 0.5);
    await rendered(tv, state);
    assert.equal(await tv.locator('.rr-seat').count(), count);
    assert.equal(await tv.locator('[data-action="table-select"],.rr-hand-card').count(), 0, 'the TV has no hand markup');
    await tvShots(tv, label + '-start');

    // The first turn on a real phone: hint, card, rival, play.
    let current = await active(room);
    state = await mount(phone, room, current.seat);
    assert.equal(await phone.locator('.rr-hint').count(), 1, 'a first-turn hint');
    await phoneShots(phone, label + '-your-turn');
    const waiting = room.seats.find(seat => seat.id !== current.seat.id);
    await mount(other, room, waiting);
    assert.equal(await other.locator('.rr-play').count(), 0);
    await other.locator('.rr-hand-card').first().tap();
    assert.equal(await other.locator('.rr-play').count(), 0, 'a waiting player can read a card but not play it');
    await fitPhone(other, label + '-waiting-read');
    await shot(other, label + '-waiting-read-320');
    await other.locator('[data-action="table-back"]').tap();
    await phoneShots(other, label + '-waiting');
    const attack = state.cardTable.hand.find(card => card.requiresTarget);
    if (attack) {
      await phone.locator(`.rr-hand-card[data-card-id="${attack.id}"]`).tap();
      assert.equal(await phone.locator('.rr-play').isDisabled(), true, 'an attack waits for a rival');
      assert.equal(await phone.locator('.rr-rivals .rr-person').count(), state.cardTable.targetIds.length);
      await phoneShots(phone, label + '-choose-rival');
      await phone.locator('.rr-rivals .rr-person').first().tap();
      assert.equal(await phone.locator('.rr-play').isEnabled(), true);
      await shot(phone, label + '-rival-chosen-320');
      await tapResponse(phone, phone.locator('.rr-play'));
      const after = await api(room.path, room.host);
      assert.equal(after.cardTable.revision, state.cardTable.revision + 1);
      await rendered(tv, after);
      assert.equal(await tv.evaluate(() => window.relicAnimations), 0, 'reduced motion: no movement');
      assert.ok((await tv.locator('.rr-story-now').innerText()).includes(attack.label), 'the TV says what was played');
      await tvShots(tv, label + '-after-hit');
      // The phone that was hit says what happened to it, in words.
      const hitId = after.cardTable.latestEvent?.effects?.find(effect => effect.playerId !== current.seat.id)?.playerId;
      const hitSeat = room.seats.find(seat => seat.id === hitId);
      if (hitSeat) {
        await mount(other, room, hitSeat);
        assert.equal(await other.locator('[data-rr-impact]').count(), 1, 'the hit phone says what the hit did');
        assert.match(await other.locator('[data-rr-impact]').innerText(), /shield|health|protection|guard|card/i);
        await phoneShots(other, label + '-being-hit');
      }
      // Mid-chain: a go-again card leaves the same player choosing, with the plays left and End my turn.
      const chain = await api(room.path, room.host);
      if (chain.cardTable.currentPlayerId === current.seat.id && chain.phase !== 'finished') {
        await mount(phone, room, current.seat);
        assert.equal(await phone.locator('[data-action="table-end"]').count(), 1, 'mid-chain: End my turn');
        await phoneShots(phone, label + '-mid-chain');
      }
    }

    // Play on with scripted players, stopping to look at a knock-out, the storm and the result.
    let seenOut = false, seenStorm = false;
    for (let moves = 0; moves < 900; moves++) {
      current = await step(room, {spread:count > 2 && !seenOut ? false : true});
      if (!current.seat) break;
      const tvState = await api(room.path, room.host);
      if (tvState.phase === 'finished') break;
      const out = tvState.cardTable.players.find(player => player.eliminated);
      if (out && !seenOut) {
        seenOut = true;
        await rendered(tv, tvState); await tvShots(tv, label + '-knocked-out');
        const outState = await mount(other, room, room.seats.find(seat => seat.id === out.id));
        assert.equal(await other.locator('.rr-out').count(), 1);
        assert.equal(await other.locator('.rr-standing li').count(), outState.cardTable.players.filter(player => !player.eliminated).length);
        assert.equal(await other.locator('.rr-hand-card,.rr-play').count(), 0, 'a knocked-out phone has nothing to play');
        await phoneShots(other, label + '-knocked-out');
      }
      if (tvState.cardTable.stormDamage && !seenStorm) { seenStorm = true; await rendered(tv, tvState); await tvShots(tv, label + '-storm'); }
    }
    state = await api(room.path, room.host);
    assert.equal(state.phase, 'finished', 'the game reaches a result');
    await rendered(tv, state);
    assert.equal(await tv.locator('.rr-results li').count(), count);
    await tvShots(tv, label + '-result');
    await mount(phone, room, room.seats[0]); await phoneShots(phone, label + '-result');
    assert.equal(await phone.evaluate(() => window.relicAnimations), 0, 'opening a finished game replays nothing');

    // Rematch: back through the lobby to a fresh pick phase.
    await api(room.path + '/rematch', room.host, {game:state.game, sameGame:true});
    const lobby = await api(room.path, room.host);
    await api(room.path + '/advance', room.host, {game:lobby.game, phase:lobby.phase, index:lobby.index, lobbyVersion:lobby.lobbyVersion});
    const again = await api(room.path, room.host);
    assert.equal(again.cardTable.phase, 'picking');
    assert.ok(again.cardTable.players.every(player => !player.heroId), 'everyone picks again');
    console.log(`PASS: ${label} pick, first turn, hit, knock-out ${seenOut ? 'seen' : 'not reached'}, storm ${seenStorm ? 'seen' : 'not reached'}, result and rematch.`);
  } finally { await tv.context().close(); await phone.context().close(); await other.context().close(); }
}

try {
  for (const [count, battle] of [[2, 'ffa'], [6, 'ffa'], [12, 'ffa'], [12, 'teams']]) {
    if (only && only !== `${battle}-${count}`) continue;
    await scenario(count, battle);
  }
  assert.deepEqual(errors, []);
  assert.deepEqual([...new Set(failedAssets)], []);
} finally { await browser.close(); }
