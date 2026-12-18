// Moonmoss field guide in a real twelve-player room. All entries are public rules;
// opening it must neither submit a card nor expose another player's hand.
// SITE=http://127.0.0.1:33122 CHROME_BIN=/usr/bin/chromium node scripts/relic-guide-browser.mjs
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:33122';
const output = process.env.RELIC_SCREENSHOTS || 'browser-screenshots';
const ids = ['lantern','brass','cloud','spore','wizard','kite','troll','slime','goblin','moth','golem','ghost'];
const shared = ['rattle','jab','ward','mend','idea','bash','swipe'];
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome', args:['--no-sandbox','--disable-dev-shm-usage']});
const errors = [], failedAssets = [], posts = [];
let commands = 0, releaseLoad;
await mkdir(output, {recursive:true});
async function api(path, key, body, status = body === undefined ? 200 : 204) {
  const response = await fetch(site + '/api/rooms' + path, {method:body === undefined ? 'GET' : 'POST', headers:{'content-type':'application/json', ...(key ? {'x-game-key':key} : {})}, ...(body === undefined ? {} : {body:JSON.stringify(body)}), signal:AbortSignal.timeout(15000)});
  assert.equal(response.status, status, path + ' status');
  return status === 204 ? undefined : response.json();
}
const envelope = (state, type, extra = {}) => ({game:state.game, gameId:state.cardTable.gameId, turnId:state.cardTable.turnId, revision:state.cardTable.revision, actionId:'guide-browser-' + (++commands), type, ...extra});
async function page(phone = true) {
  const context = await browser.newContext({viewport:phone ? {width:390,height:844} : {width:1280,height:720}, isMobile:phone, hasTouch:phone, reducedMotion:'reduce'});
  const tab = await context.newPage();
  tab.on('pageerror', error => errors.push(error.message));
  tab.on('request', request => { if (request.method() === 'POST' && request.url().endsWith('/card-table')) posts.push(request.url()); });
  tab.on('response', response => { const path = new URL(response.url()).pathname; if (response.status() >= 400 && /\.(svg|webp|css|js)$/.test(path)) failedAssets.push(path); });
  return tab;
}
async function mount(tab, room, seat) {
  await tab.goto(site, {waitUntil:'domcontentloaded'});
  await tab.evaluate(({code,key,host,name}) => {
    sessionStorage.setItem('quizmas-session', JSON.stringify({code,key,host,...(name ? {name} : {})}));
    sessionStorage.setItem('jambaloop-welcomed', code);
  }, {code:room.code,key:seat?.key ?? room.host,host:!seat,name:seat?.name});
  await tab.goto(site + (seat ? '' : '/?tv'), {waitUntil:'domcontentloaded'});
  await tab.waitForSelector('.ct-stage');
}
async function images(tab) {
  const broken = await tab.$$eval('.ct-stage img, #dialog[open] img', imgs => Promise.all(imgs.map(async img => {
    await img.decode().catch(() => {});
    return img.complete && img.naturalWidth > 0 ? null : img.getAttribute('src');
  })));
  assert.deepEqual(broken.filter(Boolean), [], 'all existing painted images decode');
}
async function guideLayout(tab) {
  return tab.evaluate(() => {
    const dialog = document.querySelector('#dialog'), b = dialog.getBoundingClientRect();
    const controls = [...dialog.querySelectorAll('button,select')].filter(el => el.getClientRects().length).map(el => { const box = el.getBoundingClientRect(); return {height:box.height,width:box.width}; });
    const root = getComputedStyle(document.documentElement);
    return {inside:b.left >= 0 && b.top >= 0 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1,
      sideways:dialog.scrollWidth > dialog.clientWidth + 1, small:controls.filter(c => c.height < 43.5 || c.width < 43.5),
      bounds:{left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height},
      viewport:{width:innerWidth,height:innerHeight,visualHeight:visualViewport?.height,visualTop:visualViewport?.offsetTop},
      phoneHeight:root.getPropertyValue('--phone-height'),phoneTop:root.getPropertyValue('--phone-top'),maxHeight:getComputedStyle(dialog).maxHeight};
  });
}
async function fit(tab, label) {
  let result;
  try {
    // mobile-deck updates these measurements in requestAnimationFrame. A protocol
    // resize can return before that frame, while the dialog still uses the old height.
    // Wait for that explicit app state, not for the containment assertion to pass.
    await tab.waitForFunction(() => {
      if (!document.documentElement.classList.contains('mobile-deck')) return true;
      const root = getComputedStyle(document.documentElement);
      return parseFloat(root.getPropertyValue('--phone-height')) === Math.round(visualViewport?.height ?? innerHeight)
        && parseFloat(root.getPropertyValue('--phone-top')) === Math.round(visualViewport?.offsetTop ?? 0);
    },null,{timeout:5000});
    await tab.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    result = await guideLayout(tab);
    const {inside,sideways,small} = result;
    assert.deepEqual({inside,sideways,small}, {inside:true,sideways:false,small:[]}, label + ': ' + JSON.stringify(result));
    for (const button of await tab.locator('#dialog button:visible, #dialog select:visible').all()) {
      await button.scrollIntoViewIfNeeded();
      assert.ok(await button.evaluate(el => { const b = el.getBoundingClientRect(), hit = document.elementFromPoint(b.x+b.width/2,b.y+b.height/2); return Boolean(hit && (hit === el || el.contains(hit))); }), label + ' control is reachable');
    }
    await tab.evaluate(() => document.querySelector('#dialog').scrollTo(0,0));
  } catch (error) {
    console.error(label + ' geometry: ' + JSON.stringify(result ?? await guideLayout(tab).catch(() => null)));
    await shot(tab,'failure-' + label.replace(/[^a-z0-9]+/gi,'-')).catch(() => {});
    throw error;
  }
}
const shot = (tab, label) => tab.screenshot({path:`${output}/relic-guide-${label}.png`,animations:'disabled'});
const close = tab => tab.locator('#dialog [data-action="close"]').click();
async function open(tab, expected) {
  await tab.locator('.rr-guide-open').click();
  await tab.waitForSelector(`#dialog[open] [data-relic-entry-id="${expected}"]`);
}
try {
  const created = await api('', null, {mode:'relicriot',category:'mixed',format:'choice',count:1,seconds:0,playStyle:'individual',relicBattle:'ffa'}, 201);
  const room = {...created,path:'/'+created.code,seats:[]};
  for (const index of ids.keys()) {
    const name = 'Guide player '+(index+1), joined = await api(room.path+'/join', null, {name}, 201);
    room.seats.push({...joined,name,id:(await api(room.path,joined.key)).player.id});
  }
  const lobby = await api(room.path,room.host);
  await api(room.path+'/advance',room.host,{game:lobby.game,phase:lobby.phase,index:lobby.index,lobbyVersion:lobby.lobbyVersion});
  const tv = await page(false), phone = await page();
  console.log('Checking guide entries and layouts.');
  await mount(tv,room); await mount(phone,room,room.seats[4]);
  assert.equal(await tv.locator('[data-action="table-pick"]').count(),0,'TV cannot pick a private character');
  await open(tv,'lantern'); await images(tv); await fit(tv,'TV pick guide'); await shot(tv,'tv-1280'); await close(tv);
  for (const index of ids.keys()) {
    if (index === ids.length-1) break;
    const state = await api(room.path,room.seats[index].key);
    await api(room.path+'/card-table',room.seats[index].key,envelope(state,'pick',{characterId:ids[index]}));
  }
  await phone.waitForSelector('.rr-pick.is-mine');
  await open(phone,'wizard');
  assert.equal(await phone.locator('[data-relic-guide-index] option').count(),19);
  await phone.locator('[data-relic-guide-index]').focus();
  for (const id of [...ids,...shared]) {
    await phone.selectOption('[data-relic-guide-index]',id);
    await phone.waitForSelector(`[data-relic-entry-id="${id}"]`);
    assert.equal(await phone.locator('[data-relic-guide-index]').evaluate(el => el === document.activeElement),true,'page selection keeps keyboard focus');
    await images(phone);
  }
  await phone.selectOption('[data-relic-guide-index]','wizard');
  for (let cycle=0;cycle<3;cycle++) for (const [width,height] of [[320,568],[390,844],[568,320],[844,390]]) {
    await phone.setViewportSize({width,height}); await fit(phone,`phone ${width}x${height} resize ${cycle+1}`);
    if (!cycle) await shot(phone,`phone-${width}x${height}`);
  }
  await phone.keyboard.press('Escape');
  assert.equal(await phone.locator('#dialog').evaluate(el => el.open),false,'Escape closes the reference');
  assert.equal(posts.length,0,'reading the guide sends no play commands');
  // Auto-dealing must dismiss a TV picker reference and ignore a late picker import.
  await open(tv,'lantern');
  const pickingPhone = await page();
  const pickingRequest = pickingPhone.waitForRequest(request => new URL(request.url()).pathname === '/relic-field-guide.js');
  const unblockPick = new Promise(resolve => { releaseLoad = resolve; });
  await pickingPhone.route('**/relic-field-guide.js*',async route => { await unblockPick; await route.continue(); });
  await mount(pickingPhone,room,room.seats[5]);
  await pickingPhone.locator('.rr-guide-open').click(); await pickingRequest;
  const last = room.seats.at(-1), pickState = await api(room.path,last.key);
  await api(room.path+'/card-table',last.key,envelope(pickState,'pick',{characterId:ids.at(-1)}));
  let host = await api(room.path,room.host);
  if (host.cardTable.phase === 'picking') await api(room.path+'/card-table',room.host,envelope(host,'deal'));
  // The dealt arena: the fights layout by default since 16 December 2026, or the seat-card layout with fights off.
  await tv.waitForSelector('.rr-fight-tv,.rr-arena'); await phone.waitForSelector('.rr-phone');
  await pickingPhone.waitForSelector('.rr-phone');
  const pickedLoad = pickingPhone.waitForResponse(response => new URL(response.url()).pathname === '/relic-field-guide.js');
  releaseLoad(); await pickedLoad;
  await pickingPhone.waitForTimeout(200);
  for (const tab of [tv,pickingPhone]) assert.equal(await tab.locator('#dialog').evaluate(el => el.open),false,'picker guide cannot cover the newly dealt arena');
  await pickingPhone.context().close();
  host = await api(room.path,room.host);
  console.log('Checking live hand, reconnect and delayed loading.');
  assert.deepEqual(host.cardTable.hand,[],'TV has no private hand');
  const own = await api(room.path,room.seats[4].key);
  assert.ok(own.cardTable.hand.length > 0,'phone has its own hand');
  const handBefore = await phone.locator('.rr-hand-card').count();
  await phone.setViewportSize({width:390,height:844}); await open(phone,'wizard');
  const markup = await phone.locator('.relic-field-guide').innerHTML();
  for (const card of own.cardTable.hand) assert.ok(!markup.includes(card.id),'reference never renders live card instance IDs');
  await close(phone);
  assert.equal(await phone.locator('.rr-hand-card').count(),handBefore,'reference leaves hand intact');
  await phone.reload({waitUntil:'domcontentloaded'}); await phone.waitForSelector('.rr-phone');
  await open(phone,'wizard'); await shot(phone,'playing-phone');

  // Ordinary turns still leave a player's reference and its selected entry intact.
  const activeSeat = room.seats.find(seat => seat.id === host.cardTable.currentPlayerId);
  const active = await api(room.path,activeSeat.key);
  const card = active.cardTable.hand.find(item => !item.extraPlays) ?? active.cardTable.hand[0];
  await api(room.path+'/card-table',activeSeat.key,envelope(active,'play',{cardId:card.id,...(card.requiresTarget ? {targetId:active.cardTable.targetIds[0]} : {})}));
  const afterPlay = await api(room.path,activeSeat.key);
  if (afterPlay.cardTable.turnId === active.cardTable.turnId && afterPlay.cardTable.canEnd) await api(room.path+'/card-table',activeSeat.key,envelope(afterPlay,'end'));
  await phone.waitForFunction(turn => document.querySelector('.ct-stage')?.dataset.cardTurnId !== turn,active.cardTable.turnId);
  assert.equal(await phone.locator('#dialog').evaluate(el => el.open),true,'normal turns leave the reference open');
  assert.equal(await phone.locator('[data-relic-guide-index]').inputValue(),'wizard','normal turns preserve the selected reference');

  // Hold the first guide import on a fresh phone while the host ends the game.
  // Neither a pending import nor an already-open guide may cover the next lobby.
  const delayed = await page();
  const requestedLoad = delayed.waitForRequest(request => new URL(request.url()).pathname === '/relic-field-guide.js');
  const unblock = new Promise(resolve => { releaseLoad = resolve; });
  await delayed.route('**/relic-field-guide.js*',async route => { await unblock; await route.continue(); });
  await mount(delayed,room,room.seats[5]);
  await delayed.locator('.rr-guide-open').click(); await requestedLoad;
  await api(room.path+'/end-game',room.host,{game:host.game,confirm:true});
  for (const tab of [phone,delayed]) await tab.waitForSelector('.game[data-phase="lobby"]');
  const loaded = delayed.waitForResponse(response => new URL(response.url()).pathname === '/relic-field-guide.js');
  releaseLoad();
  await loaded;
  await delayed.waitForTimeout(200);
  for (const tab of [phone,delayed]) assert.equal(await tab.locator('#dialog').evaluate(el => el.open),false,'guide closes or stays closed after the game ends');
  assert.deepEqual(errors,[],'no page errors'); assert.deepEqual([...new Set(failedAssets)],[],'no missing assets');
  console.log('PASS relic-guide: twelve current characters, nineteen public entries, TV and four phone sizes, keyboard, privacy, reconnect, picker-to-arena transition, live-turn continuity, delayed load and game-end cleanup.');
} finally { releaseLoad?.(); await browser.close(); }
