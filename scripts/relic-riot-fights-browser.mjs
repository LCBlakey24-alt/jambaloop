// Relic Riot fights on the TV (16 December 2026) in real browsers: a real room through the ordinary authenticated
// API: four players, three of them on phones (the fourth plays through the same API), and four TVs watching the same game (a 1280×720 TV and a 1920×1080 TV drawing the 3D
// arena, a TV that prefers reduced motion and a TV with no WebGL). It plays until it has seen a shield steal, a
// guard, a knock-out and the lap storm, and checks after every play:
//  - each TV fits with no page scroll, and every word on it is at least the TV text floor;
//  - once each fight's hit has landed, every plate shows the server's numbers (health, shield, cards, guard, out);
//  - the reduced-motion and no-WebGL TVs draw the flat arena, and the reduced one shows still pictures;
//  - a reload part-way through shows the table as it is and does not replay the last fight.
//   SITE=http://127.0.0.1:35501 CHROME_BIN=/opt/pw-browsers/chromium node scripts/relic-riot-fights-browser.mjs
//   RELIC_FIGHT_SCREENSHOTS=<folder> keeps pictures (default: browser-screenshots).
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32017';
const output = process.env.RELIC_FIGHT_SCREENSHOTS || 'browser-screenshots';
const started = Date.now();
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
await mkdir(output, {recursive:true});
const errors = [];
let commands = 0;

async function api(path, key, body, status = body === undefined ? 200 : 204) {
  const response = await fetch(site + '/api/rooms' + path, {method:body === undefined ? 'GET' : 'POST',
    headers:{'content-type':'application/json', ...(key ? {'x-game-key':key} : {})},
    ...(body === undefined ? {} : {body:JSON.stringify(body)}), signal:AbortSignal.timeout(15000)});
  assert.equal(response.status, status, path + ': ' + (response.ok ? '' : await response.clone().text()));
  return response.status === 204 ? undefined : response.json();
}
const envelope = (state, type, extra = {}) => ({game:state.game, gameId:state.cardTable.gameId, turnId:state.cardTable.turnId,
  revision:state.cardTable.revision, actionId:'relic-fights-' + (++commands), type, ...extra});
const shot = (page, name) => page.screenshot({path:`${output}/relic-fights-${name}.png`});

async function screen({width = 1280, height = 720, reducedMotion = 'no-preference', webgl = true, phone = false} = {}) {
  const context = await browser.newContext({viewport:phone ? {width:320, height:568} : {width, height}, isMobile:phone, hasTouch:phone, reducedMotion});
  if (!webgl) await context.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /webgl/i.test(type) ? null : original.call(this, type, ...rest); };
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
  return page;
}
async function rendered(page, state) {
  await page.waitForFunction(({gameId, revision}) => {
    const stage = document.querySelector('.ct-stage');
    return stage?.dataset.cardGameId === gameId && Number(stage.dataset.cardRevision) === revision;
  }, {gameId:state.cardTable.gameId, revision:state.cardTable.revision}, {timeout:15000});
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
// The arena has finished building (fonts, faces and the renderer) on this TV.
const arenaReady = page => page.waitForFunction(() => ['3d', 'flat'].includes(document.querySelector('.rf-arena')?.dataset.fightRender), null, {timeout:30000});
const arena = page => page.evaluate(() => ({...document.querySelector('.rf-arena')?.dataset}));

// Every plate shows the server's numbers once its fight has landed (a slow CI TV can take several seconds to play one).
async function platesMatch(page, table, label, timeout = 20000) {
  const want = table.players.map(player => ({id:player.id, health:String(player.health), shield:String(player.shield), cards:String(player.handCount),
    guard:player.guard ? '1' : '0', out:player.eliminated ? '1' : '0'}));
  try {
    await page.waitForFunction(want => want.every(seat => {
      const plate = document.querySelector(`.rf-plate[data-seat-id="${CSS.escape(seat.id)}"]`);
      return plate && ['health', 'shield', 'cards', 'guard', 'out'].every(key => plate.dataset[key] === seat[key])
        && plate.querySelector('.rr-health b').textContent === seat.health && plate.querySelector('.rr-shield b').textContent === seat.shield;
    }), want, {timeout});
  } catch (error) {
    const seen = await page.evaluate(() => [...document.querySelectorAll('.rf-plate')].map(plate => ({id:plate.dataset.seatId, ...plate.dataset})));
    await shot(page, label + '-plates');
    assert.fail(`${label}: plates ${JSON.stringify(seen)} do not match the server ${JSON.stringify(want)}`);
  }
}
// The TV fits without a page scroll and every visible word is at least the TV text floor.
async function fitTv(page, label) {
  const layout = await page.evaluate(() => {
    const root = document.scrollingElement;
    const floor = Math.round(Math.max(16, Math.min(40, innerHeight * 0.022)));
    const stage = document.querySelector('.ct-stage').getBoundingClientRect();
    const words = [];
    const walker = document.createTreeWalker(document.querySelector('.rr-fight-tv'), NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent.trim()) continue;
      const el = node.parentElement;
      if (!el.getClientRects().length || getComputedStyle(el).visibility === 'hidden' || el.closest('[hidden]')) continue;
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (size + .01 < floor) words.push(`${el.className || el.tagName}: ${size}px "${node.textContent.trim().slice(0, 30)}"`);
    }
    const outside = [...document.querySelectorAll('.ct-stage-heading,.rr-fight-slot,.rr-fight-caption,.rr-fight-card,.rr-fight-turn h1,.rr-fight-story,.rf-plate')]
      .filter(el => el.getClientRects().length).map(el => { const b = el.getBoundingClientRect(); return {label:el.className, x:Math.round(b.x), y:Math.round(b.y), right:Math.round(b.right), bottom:Math.round(b.bottom)}; })
      .filter(box => box.x < stage.left - 1 || box.y < stage.top - 1 || box.right > Math.min(innerWidth, stage.right) + 1 || box.bottom > Math.min(innerHeight, stage.bottom) + 1);
    const clipped = [...document.querySelectorAll('.rr-fight-story,.rr-fight-turn h1,.rf-stats')].filter(el => el.getClientRects().length)
      .filter(el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1).map(el => `${el.className || el.tagName} ${el.scrollWidth}×${el.scrollHeight} in ${el.clientWidth}×${el.clientHeight}`);
    return {floor, width:innerWidth, height:innerHeight, scrollWidth:root.scrollWidth, scrollHeight:root.scrollHeight, words, outside, clipped};
  });
  const okay = layout.scrollWidth <= layout.width + 1 && layout.scrollHeight <= layout.height + 1 && !layout.words.length && !layout.outside.length && !layout.clipped.length;
  if (!okay) await shot(page, label + '-overflow');
  assert.ok(okay, 'TV ' + label + ' ' + JSON.stringify(layout));
}

// Four players, each a character that makes the checked moments likely: Snaggle's Snatch and Grab steals shield,
// Madame Moth's Pocket Wards give it shields to steal, and Whoops, Bramble-8 and Madame Moth can each raise a guard.
// In an engine-only simulation of this script's player (16 December 2026), these four reached all four moments within
// four games in 995 and 998 of 1,000 runs; three players reached them in 971 of 1,000.
const names = ['Alexandria Coast', 'Bailey', 'Charlie Meadows', 'Darcy'];
const characters = ['goblin', 'ghost', 'brass', 'moth'];
async function makeRoom() {
  const created = await api('', null, {mode:'relicriot', category:'mixed', format:'choice', count:1, seconds:0, playStyle:'individual', relicBattle:'ffa'}, 201);
  const room = {...created, path:'/' + created.code, seats:[]};
  for (const name of names) {
    const joined = await api(room.path + '/join', null, {name}, 201);
    room.seats.push({...joined, name, id:(await api(room.path, joined.key)).player.id});
  }
  const lobby = await api(room.path, room.host);
  assert.notEqual(lobby.relicFights, false, 'fights are on by default');
  await api(room.path + '/advance', room.host, {game:lobby.game, phase:lobby.phase, index:lobby.index, lobbyVersion:lobby.lobbyVersion});
  return room;
}

// A scripted player that goes looking for the moments: raise a guard, steal a shield, then hit the weakest rival.
function choose(state, seen) {
  const table = state.cardTable;
  const hand = table.hand.filter(card => table.legalCardIds.includes(card.id));
  const rivals = table.players.filter(player => table.targetIds.includes(player.id));
  const me = table.players.find(player => player.id === table.currentPlayerId);
  // Until a steal has been seen, the Goblin is left alone so it stays in the game long enough to steal.
  const spare = rivals.filter(player => seen.steal || !['goblin', 'wizard'].includes(player.heroId));
  const weakest = () => [...(spare.length ? spare : rivals)].sort((a, b) => a.health - b.health)[0];
  const pick = (card, target) => ({cardId:card.id, ...(card.requiresTarget ? {targetId:(target ?? weakest()).id} : {})});
  const guard = hand.find(card => ['walls', 'trellis', 'lamp'].includes(card.key));
  if (guard && !me.guard && !seen.guard) return pick(guard);
  const steal = hand.find(card => ['snatch', 'brolly'].includes(card.key));
  const shielded = rivals.filter(player => player.shield > 0 && !player.guard);
  if (steal && shielded.length && !seen.steal) return pick(steal, shielded[0]);
  // Hit a guarded rival to see the guard work.
  const guarded = rivals.find(player => player.guard);
  const attack = [...hand].filter(card => card.requiresTarget).sort((a, b) => b.attack - a.attack)[0];
  if (attack && guarded && !seen.guard) return pick(attack, guarded);
  // Until a steal has been seen, the others build shields for the Goblin to take, and the Goblin waits for one.
  const shield = hand.find(card => !card.requiresTarget && card.icons.shield > 0);
  if (shield && !seen.steal && !['goblin', 'wizard'].includes(me.heroId) && me.shield < 3) return pick(shield);
  if (!seen.steal && ['goblin', 'wizard'].includes(me.heroId) && steal) {
    const other = hand.find(card => card.id !== steal.id && (!card.requiresTarget || rivals.some(player => !player.shield)));
    if (other) return pick(other, rivals.find(player => !player.shield));
  }
  // A player still hunting its moment card (the Goblin its steal, Whoops or Bramble-8 a guard) draws to find it.
  const draw = [...hand].filter(card => card.draw > 0 && !card.requiresTarget).sort((a, b) => b.draw - a.draw)[0];
  const hunting = (!seen.steal && ['goblin', 'wizard'].includes(me.heroId) && !steal) || (!seen.guard && ['ghost', 'brass', 'moth'].includes(me.heroId) && !guard);
  if (draw && hunting) return pick(draw);
  // Until the storm, a steal and a guard have all come, play gently (heal, shield, draw, or the softest hit on the
  // healthiest rival) so the game lasts long enough for them; after that, hit hard for a knock-out.
  if (!seen.storm || !seen.steal || !seen.guard) {
    const gentle = [...hand].sort((a, b) => a.attack - b.attack || (b.heal + b.shield) - (a.heal + a.shield))[0];
    return pick(gentle, [...(spare.length ? spare : rivals)].sort((a, b) => b.health - a.health)[0]);
  }
  if (attack) return pick(attack);
  return pick([...hand].sort((a, b) => (b.extraPlays - a.extraPlays) || (b.attack - a.attack))[0]);
}
// The same play through the phone's own buttons.
async function playOnPhone(page, room, seat, choice) {
  const state = await mount(page, room, seat);
  await page.locator(`.rr-hand-card[data-card-id="${choice.cardId}"]`).tap();
  if (choice.targetId) await page.locator(`.rr-rivals .rr-person[data-target-id="${choice.targetId}"]`).tap();
  await Promise.all([page.waitForResponse(res => res.request().method() === 'POST' && new URL(res.url()).pathname.endsWith('/card-table')), page.locator('.rr-play').tap()])
    .then(([response]) => assert.equal(response.status(), 204));
  return state;
}

function moments(event) {
  const found = [];
  if (!event) return found;
  if (event.type === 'storm') found.push('storm');
  if (event.eliminatedIds?.length) found.push('knockout');
  if (event.effects?.some(effect => effect.guarded)) found.push('guard');
  if (['snatch', 'brolly'].includes(event.card?.key) && event.effects?.some(effect => effect.shieldLost) && event.effects?.some(effect => effect.shieldGained)) found.push('steal');
  return found;
}

const room = await makeRoom();
const tv = await screen(), big = await screen({width:1920, height:1080});
const still = await screen({reducedMotion:'reduce'}), flat = await screen({webgl:false});
// Three phones; the fourth player has no page and plays through the same authenticated API.
const phones = await Promise.all(names.slice(0, 3).map(() => screen({phone:true})));
try {
  // The pick phase: each phone asks for its character; the cards are dealt when all three have chosen.
  for (const [index, seat] of room.seats.entries()) {
    const state = await api(room.path, seat.key);
    await api(room.path + '/card-table', seat.key, envelope(state, 'pick', {characterId:characters[index]}));
  }
  let state = await api(room.path, room.host);
  assert.equal(state.cardTable.phase, 'playing');
  const tvs = [['1280', tv], ['1920', big], ['reduced', still], ['no-webgl', flat]];
  for (const [, page] of tvs) { await mount(page, room); await arenaReady(page); }
  for (const [index, seat] of room.seats.slice(0, 3).entries()) await mount(phones[index], room, seat);

  // The renderers: 3D where WebGL works; the flat picture with reduced motion or no WebGL.
  assert.equal((await arena(tv)).fightRender, '3d', 'the 1280 TV draws the 3D arena');
  assert.equal((await arena(big)).fightRender, '3d', 'the 1920 TV draws the 3D arena');
  assert.deepEqual([(await arena(still)).fightRender, (await arena(still)).fightReason], ['flat', 'reduced-motion']);
  assert.deepEqual([(await arena(flat)).fightRender, (await arena(flat)).fightReason], ['flat', 'no-webgl']);
  for (const [name, page] of tvs) {
    assert.equal((await arena(page)).fightsPlayed, '0', `${name}: the table at the start is drawn as it stands`);
    assert.equal(await page.locator('.rf-plate').count(), 4);
    assert.equal(await page.locator('[data-action="table-select"],.rr-hand-card').count(), 0, 'no hand markup on the TV');
    await platesMatch(page, state.cardTable, name + '-start');
    await fitTv(page, name + '-start');
  }
  await shot(tv, 'start-1280'); await shot(big, 'start-1920');

  const seen = {steal:false, guard:false, knockout:false, storm:false};
  let plays = 0, reloaded = false, sawStill = false;
  const fights = new Map(tvs.map(([name]) => [name, 0]));
  let games = 1;
  for (let moves = 0; moves < 1000; moves++) {
    state = await api(room.path, room.host);
    if (state.phase === 'finished' || state.cardTable.phase !== 'playing') {
      if (Object.values(seen).every(Boolean) || games >= 4) break;
      // Not every moment came up: play again in the same room. Every TV starts the new game as it stands.
      games++;
      await api(room.path + '/rematch', room.host, {game:state.game, sameGame:true});
      const lobby = await api(room.path, room.host);
      assert.notEqual(lobby.relicFights, false, 'the rematch keeps fights on');
      await api(room.path + '/advance', room.host, {game:lobby.game, phase:lobby.phase, index:lobby.index, lobbyVersion:lobby.lobbyVersion});
      for (const [index, seat] of room.seats.entries()) {
        const own = await api(room.path, seat.key);
        await api(room.path + '/card-table', seat.key, envelope(own, 'pick', {characterId:characters[index]}));
      }
      const fresh = await api(room.path, room.host);
      for (const [name, page] of tvs) {
        await rendered(page, fresh); await arenaReady(page);
        // The result screen took the arena down; the new game's arena starts with the table as it stands.
        assert.equal((await arena(page)).fightsPlayed, '0', `${name}: a new game plays no fight`);
        fights.set(name, 0);
        await platesMatch(page, fresh.cardTable, `${name}-game-${games}`);
      }
      continue;
    }
    const seat = room.seats.find(item => item.id === state.cardTable.currentPlayerId);
    const own = await api(room.path, seat.key);
    const choice = choose(own, seen);
    // The first plays go through the phones' own buttons; the rest through the same authenticated route the phones use.
    if (plays < 4 && room.seats.indexOf(seat) < 3) await playOnPhone(phones[room.seats.indexOf(seat)], room, seat, choice);
    else await api(room.path + '/card-table', seat.key, envelope(own, 'play', choice));
    plays++;
    const after = await api(room.path, room.host);
    // Every TV has to reach the results before the next game: that is what takes its arena down.
    if (after.phase === 'finished') { for (const [, page] of tvs) await page.waitForSelector('.rr-finale'); continue; }
    const events = after.cardTable.log.filter(event => !own.cardTable.log.some(old => old.id === event.id));
    const found = events.flatMap(moments).filter(name => !seen[name]);
    // Every play is checked on the 1280 TV and the reduced-motion TV; the other two at each moment and at the end.
    for (const [name, page] of tvs) {
      await rendered(page, after);
      const everyPlay = ['1280', 'reduced'].includes(name);
      if (!everyPlay && !found.length) continue;
      const shown = Number((await arena(page)).fightsPlayed);
      assert.ok(shown >= fights.get(name), `${name}: the count of fights never goes back`);
      if (everyPlay) assert.ok(shown - fights.get(name) <= 2, `${name}: one update plays at most two fights`);
      fights.set(name, shown);
      await platesMatch(page, after.cardTable, `${name}-play-${plays}`);
    }
    if (!sawStill && await still.evaluate(() => !document.querySelector('.rf-stills')?.hidden)) sawStill = true;
    for (const name of found) {
      seen[name] = true;
      // Let the fight finish, then look at it settled on every TV.
      for (const [label, page] of tvs) {
        await page.waitForFunction(() => !document.querySelector('.rf-arena')?.dataset.fightRunning, null, {timeout:12000});
        await platesMatch(page, after.cardTable, `${label}-${name}`);
        await fitTv(page, `${label}-${name}`);
      }
      await shot(tv, name + '-1280'); await shot(big, name + '-1920'); await shot(flat, name + '-no-webgl');
    }
    // A reload part-way through: the table as it stands, and the last fight is not played again.
    if (!reloaded && plays >= 6) {
      reloaded = true;
      await tv.reload({waitUntil:'domcontentloaded'});
      await rendered(tv, after); await arenaReady(tv);
      assert.equal((await arena(tv)).fightsPlayed, '0', 'a reloaded TV does not replay the last fight');
      assert.equal((await arena(tv)).fightRunning ?? '', '', 'nothing runs after a reload');
      await platesMatch(tv, after.cardTable, 'reloaded');
      fights.set('1280', 0);
      // A presence update (a phone reconnecting) re-renders the TV but plays nothing.
      await mount(phones[0], room, room.seats[0]);
      await tv.waitForTimeout(400);
      assert.equal((await arena(tv)).fightsPlayed, '0', 'a presence update plays nothing');
    }
    if (Object.values(seen).every(Boolean) && reloaded) break;
  }
  // The end of the check: every TV, settled, shows the server's numbers and fits.
  const last = await api(room.path, room.host);
  if (last.phase !== 'finished') for (const [name, page] of tvs) {
    await rendered(page, last);
    await page.waitForFunction(() => !document.querySelector('.rf-arena')?.dataset.fightRunning, null, {timeout:12000});
    await platesMatch(page, last.cardTable, `${name}-end`);
    await fitTv(page, `${name}-end`);
  }
  assert.ok(sawStill, 'the reduced-motion TV showed its still pictures');
  for (const [name, value] of Object.entries(seen)) assert.ok(value, `the game showed a ${name}`);
  for (const [name, page] of tvs) {
    assert.ok(fights.get(name) > 0 || name === '1280', `${name}: fights played`);
    assert.equal(await page.evaluate(() => typeof window.__relicFights?.info), 'function');
  }
  assert.ok(Number((await arena(tv)).fightsPlayed) > 0, 'the reloaded TV plays new fights');
  const info = await tv.evaluate(() => window.__relicFights.info());
  console.log(`Relic Riot fights: ${plays} plays in ${games} game(s); moments ${Object.keys(seen).join(', ')}; 1280 TV ${info.mode}, ${info.renderer?.calls} draw calls, ${info.renderer?.triangles} triangles, ${info.renderer?.textures} textures.`);
  assert.deepEqual(errors, [], 'no page errors');
  console.log(`Relic Riot fights browser check passed in ${Math.round((Date.now() - started) / 1000)}s.`);
} finally {
  await browser.close();
}
