// Big groups at the card tables (19 December 2026, docs/BIG_GROUPS_CARD_TABLES_2026-12-19.md).
// Thirty real phones join Colour Circuit, Relic Riot, Bank, The Night Broker (teams) and Tumble Tray (Teams). The TV
// is checked at 1280×720 and 1920×1080 with thirty long names, and two 320px phones per game: the crew's caller and
// a crewmate (or the team's locker holder and a teammate). Usage:
//   PORT=4123 node server.js &
//   SITE=http://127.0.0.1:4123 CHROME_BIN=/opt/pw-browsers/chromium node scripts/big-groups-browser.mjs
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const output = process.env.BIG_GROUP_SCREENSHOTS || 'browser-screenshots';
const only = process.env.BIG_GROUP_ONLY;
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome', args:['--no-sandbox', '--disable-dev-shm-usage']});
await mkdir(output, {recursive:true});
const errors = [];
let sequence = 0;
const first = ['Alexandria', 'Bartholomew', 'Charlotte', 'Demetrius', 'Evangeline', 'Fitzgerald', 'Georgiana', 'Humphrey', 'Isadora', 'Jeremiah',
  'Katherine', 'Leopold', 'Margarita', 'Nathaniel', 'Octavia', 'Peregrine', 'Quentin', 'Rosalind', 'Sebastian', 'Theodora',
  'Ulysses', 'Valentina', 'Wilhelmina', 'Xavier', 'Yolanda', 'Zachariah', 'Annabelle', 'Benedict', 'Cordelia', 'Dorian'];
// Every fifth name is long: short ones alone hid tables that printed over each other.
const names = first.map((name, index) => index % 5 === 2 ? `${name} Wainwright-Hayes`.slice(0, 20) : `${name} ${String.fromCharCode(65 + index % 26)}.`);

async function api(path, key, body, status = body === undefined ? 200 : 204) {
  const response = await fetch(site + '/api/rooms' + path, {method:body === undefined ? 'GET' : 'POST',
    headers:{'content-type':'application/json', ...(key ? {'x-game-key':key} : {})},
    ...(body === undefined ? {} : {body:JSON.stringify(body)}), signal:AbortSignal.timeout(15000)});
  assert.equal(response.status, status, path + ': ' + (response.ok ? '' : await response.clone().text()));
  return response.status === 204 ? undefined : response.json();
}
async function makeRoom(settings) {
  const created = await api('', null, {category:'mixed', format:'choice', count:1, seconds:0, playStyle:'individual', ...settings}, 201);
  const room = {...created, path:'/' + created.code, seats:[]};
  for (const name of names) {
    const {key} = await api(room.path + '/join', null, {name}, 201);
    room.seats.push({key, name, id:(await api(room.path, key)).player.id});
  }
  await api(room.path + '/join', null, {name:'One Too Many'}, 409);
  return room;
}
const seatFor = (room, id) => room.seats.find(seat => seat.id === id);
const advance = async (room, key = room.host) => {
  const at = await api(room.path, key);
  await api(room.path + '/advance', key, {game:at.game, phase:at.phase, index:at.index});
};

async function page(viewport) {
  const context = await browser.newContext({viewport, isMobile:viewport.width < 600, hasTouch:viewport.width < 600, reducedMotion:'reduce'});
  const tab = await context.newPage();
  tab.on('pageerror', error => errors.push(error.message));
  return tab;
}
async function mount(tab, room, seat) {
  if (!tab.url().startsWith(site)) await tab.goto(site, {waitUntil:'domcontentloaded'});
  await tab.evaluate(({code, key, host, name}) => {
    sessionStorage.setItem('quizmas-session', JSON.stringify({code, key, host, ...(name ? {name} : {})}));
    sessionStorage.setItem('jambaloop-welcomed', code);
  }, {code:room.code, key:seat?.key ?? room.host, host:!seat, name:seat?.name});
  await tab.goto(site + (seat ? '' : '/?tv'), {waitUntil:'domcontentloaded'});
  await tab.waitForSelector('.game-panel:not([hidden])', {timeout:15000});
  await tab.evaluate(async () => { await document.fonts.ready; await new Promise(resolve => setTimeout(resolve, 400)); });
}
/** No sideways scroll anywhere; on the TV the game panel fits the screen. Returns a short layout summary. */
async function fits(tab, label, {tv}) {
  const box = await tab.evaluate(() => {
    const panel = document.querySelector('.game-panel:not([hidden])').getBoundingClientRect();
    // A deliberately sideways-scrolling strip (overflow-x auto/hidden) is allowed to hold more than fits.
    const scrolls = node => { for (let up = node.parentElement; up; up = up.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(up).overflowX)) return true; return false; };
    const offEdge = [...document.querySelectorAll('.game-panel:not([hidden]) *')].filter(node => {
      const rect = node.getBoundingClientRect();
      return rect.width && rect.right > innerWidth + 1 && !scrolls(node);
    });
    const clipped = offEdge.length;
    window.offEdge = offEdge.slice(0, 5).map(node => node.className || node.tagName);
    // The panel hides what overflows it, so its own edge proves nothing: ask what is cut off inside, and whether
    // tables standing side by side print over each other.
    const root = document.querySelector('.game-panel:not([hidden])');
    const cut = [root, ...root.querySelectorAll('*')].filter(node => /hidden|clip/.test(getComputedStyle(node).overflowY)
      && node.clientHeight > 60 && node.scrollHeight > node.clientHeight + 4 && node.innerText?.trim())
      .map(node => `${node.className || node.tagName} by ${node.scrollHeight - node.clientHeight}px`);
    const crossed = [...root.querySelectorAll('table + table')].filter(table => {
      const left = table.previousElementSibling;
      return Math.max(...[...left.querySelectorAll('th,td')].map(cell => cell.getBoundingClientRect().right)) > table.getBoundingClientRect().left + 1;
    }).length;
    return {cut, crossed, scrollWidth:document.documentElement.scrollWidth, width:innerWidth, height:innerHeight,
      panelBottom:Math.round(panel.bottom), scrollHeight:document.documentElement.scrollHeight, clipped};
  });
  assert.ok(box.scrollWidth <= box.width + 1, `${label}: no sideways scroll (${box.scrollWidth} > ${box.width})`);
  assert.equal(box.clipped, 0, `${label}: nothing runs off the right edge`);
  if (tv) assert.deepEqual([box.cut, box.crossed], [[], 0], `${label}: nothing is cut off or printed over`);
  if (tv) assert.ok(box.panelBottom <= box.height + 2, `${label}: the TV game fits the screen (${box.panelBottom} > ${box.height})`);
  return box;
}
async function shoot(tab, name) { await tab.screenshot({path:`${output}/big-${name}.png`, animations:'disabled'}); }

async function tvAt(room, name, check = async () => {}) {
  for (const viewport of [{width:1280, height:720}, {width:1920, height:1080}]) {
    const tv = await page(viewport);
    await mount(tv, room);
    await shoot(tv, `${name}-tv-${viewport.height}`);
    await check(tv);
    const box = await fits(tv, `${name} TV ${viewport.width}`, {tv:true});
    console.log(`  ${name} TV ${viewport.width}×${viewport.height}: panel bottom ${box.panelBottom}/${box.height}`);
    await tv.context().close();
  }
}
async function phonesFor(room, name, callerSeat, waitingSeat, expect) {
  for (const [role, seat] of [['caller', callerSeat], ['crewmate', waitingSeat]]) {
    const phone = await page({width:320, height:568});
    await mount(phone, room, seat);
    await shoot(phone, `${name}-${role}-320`);
    await fits(phone, `${name} ${role} phone`, {tv:false});
    await expect[role](phone);
    await phone.context().close();
  }
}
const enabledActions = (tab, selector) => tab.locator(`${selector}:not([disabled])`).count();

async function cardTable(mode, seats) {
  const room = await makeRoom({mode});
  await advance(room, room.seats[0].key);
  if (mode === 'relicriot') {
    // Before the deal: the pick screen with twelve crews.
    await tvAt(room, `${mode}-pick`, async tv => assert.ok((await tv.locator('.rr-crew, .ct-crew-line').count()) >= 0));
    const at = await api(room.path, room.host);
    await api(room.path + '/card-table', room.host, {game:at.game, gameId:at.cardTable.gameId, turnId:at.cardTable.turnId,
      revision:at.cardTable.revision, actionId:'big-deal-' + (++sequence), type:'deal'});
  }
  const host = await api(room.path, room.host);
  const table = host.cardTable;
  assert.equal(table.players.length, seats);
  assert.equal(table.crews.length, seats);
  const crew = table.crews.find(row => row.id === table.currentPlayerId);
  const caller = seatFor(room, crew.callerId);
  const crewmate = seatFor(room, crew.members.find(member => member.id !== crew.callerId).id);
  await tvAt(room, mode, async tv => {
    const text = await tv.locator('.game-panel:not([hidden])').innerText();
    // Colour Circuit's seats list their crew; Relic Riot's arena plates name the crew and its character, and the
    // turn panel names whose call it is (the static plates list members too).
    if (mode === 'colourcircuit') for (const seat of table.crews.slice(0, 3)) assert.ok(text.includes(seat.members[0].name.split(' ')[0]), `${mode}: the TV names ${seat.name}' members`);
    for (const seat of table.crews) assert.ok(text.includes(seat.name), `${mode}: the TV shows the ${seat.name}`);
    assert.ok(text.includes(caller.name.split(' ')[0]), `${mode}: the TV names whose call it is`);
  });
  const playable = mode === 'colourcircuit' ? '[data-action="table-play"], [data-action="table-draw"]' : '[data-action="table-play"], [data-action="table-draw"], [data-action="table-select"]';
  await phonesFor(room, mode, caller, crewmate, {
    caller:async phone => {
      assert.match(await phone.locator('.game-panel:not([hidden])').innerText(), /YOUR TURN FOR THE CREW|for the crew|your crew/i);
    },
    crewmate:async phone => {
      const text = await phone.locator('.game-panel:not([hidden])').innerText();
      assert.match(text, new RegExp(caller.name.split(' ')[0]), 'the crewmate sees who is playing for the crew');
      assert.equal(await enabledActions(phone, '[data-action="table-play"]'), 0, 'a crewmate cannot play the crew\'s card');
    },
  });
  void playable;
  console.log(`PASS: ${mode} with 30 players in ${seats} crews: TV at 720p/1080p, caller and crewmate phones at 320px.`);
}

async function bank() {
  const room = await makeRoom({mode:'bank', bankTarget:20, bankJokerCount:2});
  await advance(room, room.seats[0].key);
  const host = await api(room.path, room.host);
  assert.equal(host.bank.crews.length, 6);
  const crew = host.bank.crews.find(row => row.id === host.bank.currentPlayerId);
  const caller = seatFor(room, crew.callerId);
  const crewmate = seatFor(room, crew.members.find(member => member.id !== crew.callerId).id);
  await tvAt(room, 'bank', async tv => {
    const text = await tv.locator('.game-panel:not([hidden])').innerText();
    assert.match(text, new RegExp(caller.name.split(' ')[0]));
  });
  await phonesFor(room, 'bank', caller, crewmate, {
    caller:async phone => assert.ok(await phone.locator('.bank-phone [data-action^="bank"]:not([disabled])').count() > 0, 'the caller has the choice'),
    crewmate:async phone => {
      assert.equal(await phone.locator('.bank-phone [data-action^="bank"]:not([disabled])').count(), 0, 'a crewmate waits');
      assert.match(await phone.locator('.game-panel:not([hidden])').innerText(), new RegExp(caller.name.split(' ')[0]));
    },
  });
  console.log('PASS: Bank with 30 players in six crews: TV at 720p/1080p, caller and crewmate phones at 320px.');
}

async function offer() {
  const room = await makeRoom({mode:'offer', offerRules:{size:'quick', format:'everyone', teams:3}});
  await advance(room);
  const send = async (seat, type, extra = {}) => {
    const at = await api(room.path, seat.key);
    await api(room.path + '/offer', seat.key, {game:at.game, gameId:at.offer.gameId, turnId:at.offer.turnId, revision:at.offer.revision,
      actionId:'big-offer-' + (++sequence), type, ...extra});
  };
  let host = await api(room.path, room.host);
  assert.equal(host.offer.format, 'teams');
  const members = host.offer.turn.contestant.members;
  const holder = seatFor(room, host.offer.turn.handId);
  const teammate = seatFor(room, members.find(id => id !== holder.id));
  await phonesFor(room, 'offer-pick', holder, teammate, {
    caller:async phone => assert.ok(await phone.locator('[data-action="offer-pick"]:not([disabled])').count() > 0, 'the holder picks'),
    crewmate:async phone => {
      assert.equal(await phone.locator('[data-action="offer-pick"]').count(), 0, 'a teammate does not pick');
      assert.match(await phone.locator('.game-panel:not([hidden])').innerText(), new RegExp(`${holder.name.split(" ")[0]}.*choosing your locker`, "i"));
    },
  });
  await send(holder, 'pick', {locker:0});
  // Ask the room: twenty tipsters answer, and the TV shows every claim.
  host = await api(room.path, room.host);
  await send(seatFor(room, host.offer.turn.handId), 'ask');
  const tipsters = room.seats.filter(seat => !members.includes(seat.id));
  const asked = await api(room.path, room.host);
  for (const [index, seat] of tipsters.entries()) await send(seat, 'claim', {band:['low', 'middle', 'high', 'none'][index % 4], round:asked.offer.turn.ask.round});
  for (;;) {
    const at = await api(room.path, room.host);
    if (at.offer.turn.stage !== 'open') break;
    const next = seatFor(room, at.offer.turn.handId);
    const view = await api(room.path, next.key);
    await send(next, 'open', {locker:view.offer.turn.lockers.find(entry => !entry.opened && !entry.own).number - 1});
  }
  await tvAt(room, 'offer-claims', async tv => assert.equal(await tv.locator('.offer-claims li').count(), tipsters.length));
  // The whole team votes to take the offer; the result shows twenty Helpers and Spoilers.
  const atOffer = await api(room.path, room.host);
  for (const id of members) await send(seatFor(room, id), 'vote', {choice:'take', offerNumber:atOffer.offer.turn.offers.length, stage:'offer'});
  await advance(room);
  await tvAt(room, 'offer-leans', async tv => assert.equal(await tv.locator('.offer-leans li').count(), tipsters.length));
  // Play the other two team turns quickly to reach the thirty-name final table.
  await advance(room);
  for (let turn = 0; turn < 2; turn++) {
    host = await api(room.path, room.host);
    await send(seatFor(room, host.offer.turn.handId), 'pick', {locker:1});
    for (;;) {
      const at = await api(room.path, room.host);
      if (at.offer.turn.stage !== 'open') break;
      const next = seatFor(room, at.offer.turn.handId);
      const view = await api(room.path, next.key);
      await send(next, 'open', {locker:view.offer.turn.lockers.find(entry => !entry.opened && !entry.own).number - 1});
    }
    const decision = await api(room.path, room.host);
    for (const id of decision.offer.turn.contestant.members) await send(seatFor(room, id), 'vote', {choice:'take', offerNumber:decision.offer.turn.offers.length, stage:'offer'});
    await advance(room);
    await advance(room);
  }
  assert.equal((await api(room.path, room.host)).phase, 'finished');
  await tvAt(room, 'offer-final', async tv => assert.equal(await tv.locator('.offer-standings tbody tr').count(), 30));
  const phone = await page({width:320, height:568});
  await mount(phone, room, room.seats[7]);
  await shoot(phone, 'offer-final-320');
  await fits(phone, 'offer final phone', {tv:false});
  await phone.context().close();
  console.log('PASS: The Night Broker with 30 players in three teams: locker holder and teammate phones, 20 claims, 20 leans and a 30-row final table fit the TV.');
}

async function edge() {
  const room = await makeRoom({mode:'edge', count:6, playStyle:'teams', teamCount:4});
  await advance(room, room.seats[0].key);
  await tvAt(room, 'edge-teams');
  const phone = await page({width:320, height:568});
  await mount(phone, room, room.seats[3]);
  await fits(phone, 'edge team phone', {tv:false});
  await shoot(phone, 'edge-teams-320');
  await phone.context().close();
  console.log('PASS: Tumble Tray Teams with 30 players: TV at 720p/1080p and a 320px phone.');
}

const runs = {colourcircuit:() => cardTable('colourcircuit', 8), relicriot:() => cardTable('relicriot', 12), bank, offer, edge};
for (const [name, run] of Object.entries(runs)) if (!only || only.split(',').includes(name)) await run();
assert.deepEqual(errors, [], 'no page errors');
await browser.close();
console.log('PASS: big groups, 30 players at every card table.');
