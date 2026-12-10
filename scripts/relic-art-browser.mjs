// Relic Riot's character art and field guide in real browsers (10 December 2026): a twelve-player room where every
// character is picked, so every portrait, casting pose and signature print shows on the pick screen, the TV arena,
// the phone and the field guide. Checks every image decodes, no vector placeholder is used, and the guide fits.
//   SITE=http://127.0.0.1:32140 node scripts/relic-art-browser.mjs
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32140';
const output = process.env.RELIC_SCREENSHOTS || 'browser-screenshots';
const browser = await chromium.launch(process.env.CHROME_BIN ? {executablePath:process.env.CHROME_BIN} : {});
await mkdir(output, {recursive:true});
const errors = [], failedAssets = [];
const ids = ['lantern', 'brass', 'cloud', 'spore', 'wizard', 'kite', 'troll', 'slime', 'goblin', 'moth', 'golem', 'ghost'];
let commands = 0;

async function api(path, key, body, status = body === undefined ? 200 : 204) {
  const response = await fetch(site + '/api/rooms' + path, {method:body === undefined ? 'GET' : 'POST',
    headers:{'content-type':'application/json', ...(key ? {'x-game-key':key} : {})}, ...(body === undefined ? {} : {body:JSON.stringify(body)})});
  assert.equal(response.status, status, path + ': ' + (response.ok ? '' : await response.clone().text()));
  return response.status === 204 ? undefined : response.json();
}
const envelope = (state, type, extra = {}) => ({game:state.game, gameId:state.cardTable.gameId, turnId:state.cardTable.turnId,
  revision:state.cardTable.revision, actionId:'relic-art-' + (++commands), type, ...extra});
async function page(viewport, phone) {
  const context = await browser.newContext({viewport, isMobile:phone, hasTouch:phone, reducedMotion:'reduce'});
  const tab = await context.newPage();
  tab.on('pageerror', error => errors.push(error.message));
  tab.on('response', response => { if (response.status() >= 400 && /\.(svg|webp|css|js)$/.test(new URL(response.url()).pathname)) failedAssets.push(response.url()); });
  return tab;
}
async function mount(tab, room, seat) {
  await tab.goto(site, {waitUntil:'domcontentloaded'});
  await tab.evaluate(({code, key, host, name}) => {
    sessionStorage.setItem('quizmas-session', JSON.stringify({code, key, host, ...(name ? {name} : {})}));
    sessionStorage.setItem('jambaloop-welcomed', code);
  }, {code:room.code, key:seat?.key ?? room.host, host:!seat, name:seat?.name});
  await tab.goto(site + (seat ? '' : '/?tv'), {waitUntil:'domcontentloaded'});
  await tab.waitForSelector('.ct-stage');
}
// Every image on screen has loaded and none is a vector placeholder portrait.
async function imagesOk(tab, label) {
  await tab.evaluate(() => document.fonts.ready);
  const report = await tab.$$eval('.ct-stage img, #dialog img', images => Promise.all(images.map(async image => {
    await image.decode().catch(() => {});
    return {src:image.currentSrc || image.src, ok:image.complete && image.naturalWidth > 0};
  })));
  const broken = report.filter(item => !item.ok).map(item => item.src);
  assert.deepEqual(broken, [], label + ': broken images');
  const placeholders = report.filter(item => /\/card-table\/[a-z]+\.svg$/.test(item.src)).map(item => item.src);
  assert.deepEqual(placeholders, [], label + ': vector placeholders');
  return report.length;
}
const shot = (tab, name) => tab.screenshot({path:`${output}/relic-art-${name}.png`, animations:'disabled'});

const created = await api('', null, {mode:'relicriot', category:'mixed', format:'choice', count:1, seconds:0, playStyle:'individual', relicBattle:'ffa'}, 201);
const room = {...created, path:'/' + created.code, seats:[]};
for (const [index] of ids.entries()) {
  const name = 'Player ' + (index + 1);
  const joined = await api(room.path + '/join', null, {name}, 201);
  room.seats.push({...joined, name, id:(await api(room.path + '', joined.key)).player.id});
}
const lobby = await api(room.path, room.host);
await api(room.path + '/advance', room.host, {game:lobby.game, phase:lobby.phase, index:lobby.index, lobbyVersion:lobby.lobbyVersion});

const tv = await page({width:1280, height:720}, false);
const desktop = await page({width:1440, height:900}, false);
const phone = await page({width:390, height:844}, true);
await mount(tv, room);
await mount(phone, room, room.seats[4]);
await mount(desktop, room, room.seats[5]);

// The pick screen: twelve tiles, every portrait finished.
await tv.waitForSelector('.rr-picking');
assert.equal(await tv.locator('.rr-pick .rr-portrait.rr-painted').count(), 12, 'every TV pick tile is painted');
await imagesOk(tv, 'tv pick');
await shot(tv, 'tv-pick-1280');
assert.equal(await phone.locator('.rr-pick .rr-portrait.rr-painted').count(), 12);
await imagesOk(phone, 'phone pick');
await shot(phone, 'phone-pick-390');

// Pick a different character on every seat, so all twelve are in the arena.
// The last seat waits, so the pick screen stays up while the guide is checked (everyone ready deals the cards).
const pick = async index => {
  const state = await api(room.path, room.seats[index].key);
  await api(room.path + '/card-table', room.seats[index].key, envelope(state, 'pick', {characterId:ids[index]}));
};
for (const index of ids.keys()) if (index < ids.length - 1) await pick(index);
await phone.waitForSelector('.rr-pick.is-mine');
await shot(phone, 'phone-picked-390');

// The guide from the phone's pick screen opens on the chosen character.
await phone.locator('.rr-pick-heading .rr-guide-open').tap();
await phone.waitForSelector('#dialog.relic-guide-dialog[open] [data-relic-entry-id="wizard"]');
await imagesOk(phone, 'phone guide');
await shot(phone, 'phone-guide-wizard-390');
let fit = await phone.evaluate(() => ({width:document.querySelector('#dialog').getBoundingClientRect().width, scroll:document.querySelector('#dialog').scrollWidth > document.querySelector('#dialog').clientWidth + 1}));
assert.ok(fit.width <= 390 && !fit.scroll, 'the guide fits a 390 px phone without sideways scrolling');
for (const id of ids) {
  await phone.selectOption('[data-relic-guide-index]', id);
  await phone.waitForSelector(`[data-relic-entry-id="${id}"]`);
  await imagesOk(phone, 'phone guide ' + id);
  if (['ghost', 'lantern'].includes(id)) await shot(phone, 'phone-guide-' + id + '-390');
}
for (const key of ['rattle', 'bash']) {
  await phone.selectOption('[data-relic-guide-index]', key);
  await phone.waitForSelector(`[data-relic-entry-id="${key}"]`);
  await imagesOk(phone, 'phone guide ' + key);
}
await shot(phone, 'phone-guide-bash-390');
await phone.locator('#dialog [data-action="close"]').first().click();

// The last pick deals the cards: the arena shows all twelve, the active seat in its casting pose.
await pick(ids.length - 1);
const host = await api(room.path, room.host);
if (host.cardTable.phase === 'picking') await api(room.path + '/card-table', room.host, envelope(host, 'deal'));
await tv.waitForSelector('.rr-arena');
assert.equal(await tv.locator('.rr-seat .rr-portrait.rr-painted').count(), 12, 'every TV seat is painted');
assert.equal(await tv.locator('.rr-seat img[src*="hero-poses/"]').count(), 1, 'the active seat uses its casting pose');
await imagesOk(tv, 'tv arena');
await shot(tv, 'tv-arena-1280');
// Play a few turns so a signature print reaches the TV's last-card slot.
for (let turn = 0; turn < 24; turn++) {
  const current = await api(room.path, room.host);
  if (current.phase === 'finished') break;
  const seat = room.seats.find(item => item.id === current.cardTable.currentPlayerId);
  const own = await api(room.path, seat.key);
  // Named cards first, so a signature card is played early.
  const card = [...own.cardTable.hand].sort((x, y) => Number(y.power) - Number(x.power))[0];
  await api(room.path + '/card-table', seat.key, envelope(own, 'play', {cardId:card.id, ...(card.requiresTarget ? {targetId:own.cardTable.targetIds[0]} : {})}));
  const after = await api(room.path, room.host);
  const key = after.cardTable.latestEvent?.card?.key;
  if (['wand', 'loop', 'toll', 'splat', 'pocket', 'nibble', 'landslide', 'boo'].includes(key)) break;
}
await tv.waitForTimeout(400);
await imagesOk(tv, 'tv arena played');
await shot(tv, 'tv-arena-played-1280');

// The phones during play: the header portrait and Guide button; the guide opens on your own character.
for (const [tab, label, width] of [[phone, 'phone', 390], [desktop, 'desktop', 1440]]) {
  await tab.reload({waitUntil:'domcontentloaded'});
  await tab.waitForSelector('.rr-phone .rr-me .rr-portrait.rr-painted');
  await tab.locator('.rr-phone > .rr-guide-open').scrollIntoViewIfNeeded();
  await imagesOk(tab, label + ' play');
  await shot(tab, `${label}-play-${width}`);
  await tab.locator('.rr-phone > .rr-guide-open').click();
  await tab.waitForSelector('#dialog.relic-guide-dialog[open]');
  await imagesOk(tab, label + ' play guide');
  await shot(tab, `${label}-play-guide-${width}`);
  await tab.locator('#dialog [data-action="close"]').first().click();
}
// The TV at its own size with the guide opened from the pick screen is covered above; check the TV guide layout too.
await desktop.setViewportSize({width:1280, height:720});
await desktop.locator('.rr-phone > .rr-guide-open').click();
await desktop.selectOption('[data-relic-guide-index]', 'troll');
await desktop.waitForSelector('[data-relic-entry-id="troll"]');
fit = await desktop.evaluate(() => { const box = document.querySelector('#dialog').getBoundingClientRect(); return {bottom:box.bottom, height:innerHeight}; });
assert.ok(fit.bottom <= fit.height, 'the guide stays inside a 1280×720 screen');
await shot(desktop, 'guide-troll-1280');

assert.deepEqual(errors, [], 'page errors');
assert.deepEqual(failedAssets, [], 'failed assets');
await browser.close();
console.log('PASS relic-art-browser: pick, arena, phone and guide at 390, 1280 and 1440, all twelve characters painted');
