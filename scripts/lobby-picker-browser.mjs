// Lobby-first hosting: Host game night opens a carousel lobby on the TV, the
// captain swipes games on their phone, the TV and other phones follow, and
// Play chooses the game.
import assert from 'node:assert/strict';
import {modeStyle} from '../public/mode-style.js';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import { chooseGame, openMore, closeMore, startParty } from './settings-helpers.mjs';

const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
await mkdir('browser-screenshots',{recursive:true});
const errors=[];
const watch=page=>{page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push(m.text());});};
try{
  // 1. The TV hosts straight into the carousel lobby.
  const tvContext=await browser.newContext({viewport:{width:1280,height:720}});
  const tv=await tvContext.newPage(); watch(tv);
  await tv.goto(site,{waitUntil:'domcontentloaded'});
  await tv.locator('[data-action="party"]').first().click();
  // It opens as a waiting room; the carousel follows when the party starts.
  await tv.locator('[data-gather-tv]').waitFor({timeout:15000});
  // Nobody is here yet, so there is no party to start.
  assert.ok(await tv.locator('[data-action="party-start"]').isDisabled(),'the party waits for its first player');
  const {code,key:host}=JSON.parse(await tv.evaluate(()=>sessionStorage.getItem('quizmas-session')));
  const api=await browser.newContext();
  const snap=async key=>(await api.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':key}})).json();
  const join=async name=>(await api.request.post(site+'/api/rooms/'+code+'/join',{data:{name}})).json();
  const ada=await join('Ada'); const bo=await join('Bo');
  await startParty(tv);
  await tv.locator('[data-picker-tv]').waitFor({timeout:15000});
  assert.equal(await tv.locator('.screen-mode-title').innerText(),'Pick a game');
  const open=async key=>{const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await ctx.addInitScript(({code,key})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false})),{code,key});
    const p=await ctx.newPage();watch(p);await p.goto(site,{waitUntil:'domcontentloaded'});await p.locator('[data-picker-phone]').waitFor({timeout:15000});return p;};
  const captain=await open(ada.key); const guest=await open(bo.key);
  assert.equal(await captain.locator('[data-picker-phone][data-driver]').count(),1,'the captain drives');
  assert.equal(await guest.locator('[data-picker-phone][data-driver]').count(),0,'other phones watch');
  console.log('PASS: Host game night opens the carousel lobby');

  // 1b. The big screen shows every playable game at once (23 December 2026). The arrow keys walk that wall, on a
  // laptop as with a TV remote, and the captain's phone follows.
  const wall=tv.locator('.picker-tile');
  assert.ok(await wall.count()>=16,'every playable game is on the wall');
  assert.equal(await tv.locator('.picker-tile[aria-current="true"]').count(),1);
  for(const box of await wall.evaluateAll(tiles=>tiles.map(t=>{const r=t.getBoundingClientRect(),n=t.querySelector('.tile-wordmark');return {mode:t.dataset.mode,on:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,name:n.scrollWidth<=t.clientWidth+1};})))
    assert.ok(box.on&&box.name,'whole on the screen with its whole name: '+JSON.stringify(box));
  const turned=async mode=>{for(let t=0;t<40&&(await snap(host)).picker.mode!==mode;t++)await tv.waitForTimeout(150);assert.equal((await snap(host)).picker.mode,mode,'the arrow keys turn the carousel');};
  await tv.keyboard.press('ArrowRight'); await turned('wheel');
  await tv.locator('.picker-tile[aria-current="true"][data-mode="wheel"]').waitFor({timeout:5000});
  await captain.locator('.game[data-mode="wheel"]').waitFor({timeout:5000});
  const cols=Number(await tv.locator('.picker-wall').getAttribute('data-cols')), order=await wall.evaluateAll(tiles=>tiles.map(t=>t.dataset.mode));
  await tv.keyboard.press('ArrowDown'); await turned(order[1+cols]);
  await tv.keyboard.press('ArrowUp'); await turned('wheel');
  await tv.keyboard.press('ArrowLeft'); await turned('classic');
  // Not while a dialog is open: the keys belong to its fields then.
  await tv.locator('[data-action="picker-play"]').click();
  await tv.locator('dialog[open]').waitFor();
  await tv.keyboard.press('ArrowRight'); await tv.waitForTimeout(600);
  assert.equal((await snap(host)).picker.mode,'classic','arrow keys inside the settings dialog do not turn the carousel');
  await tv.keyboard.press('Escape');
  await tv.locator('dialog[open]').waitFor({state:'detached',timeout:3000}).catch(()=>{});
  assert.equal(await tv.locator('dialog[open]').count(),0,'Escape closes the settings');
  // Pressing a game on the wall chooses it: its settings page opens.
  await tv.locator('.picker-tile[data-mode="wheel"]').click();
  await tv.locator('dialog.settings-page[open] h2',{hasText:'Spin the Wheel'}).waitFor();
  assert.equal((await snap(host)).picker.mode,'wheel');
  await tv.keyboard.press('Escape'); await tv.locator('dialog[open]').waitFor({state:'detached'});
  await tv.locator('.picker-tile[aria-current="true"][data-mode="wheel"]').waitFor();
  await tv.keyboard.press('ArrowLeft'); await turned('classic');
  console.log('PASS: the wall holds every playable game; the arrow keys walk it, not from inside a dialog; pressing a game opens its settings');

  // 2. Captain taps through Wheel, Board and the shared Marble Race entry,
  // then swipes once to Dice Rally: everyone follows.
  const settle=async mode=>{for(let t=0;t<40&&(await snap(host)).picker.mode!==mode;t++)await captain.waitForTimeout(150);assert.equal((await snap(host)).picker.mode,mode);};
  for(const mode of ['wheel','board','marble']){
    await captain.locator('[data-action="picker-step"][data-direction="1"]').click();
    await settle(mode);
    for(const screen of [tv,captain,guest]) {
      const badge = screen.locator(`.game[data-mode="${mode}"] .screen-mode-icon`);
      assert.equal(await screen.locator(`.game[data-mode="${mode}"] .scene-backdrop`).getAttribute('data-motif'), modeStyle(mode).motif,
        'browsing updates the background on both the TV and phones');
      // Marble Race once took the typeface off every name on the shelf while it was browsed (23 December 2026).
      const faces = await screen.locator(':is(.carousel-card:not([aria-hidden="true"]), .picker-tile) .tile-wordmark').evaluateAll(names => names.map(name => {
        const style = getComputedStyle(name), art = name.parentElement.getBoundingClientRect();
        return style.fontFamily.includes(style.getPropertyValue('--id-display').replace(/['"]/g, '').trim()) && parseFloat(style.fontSize) > 9 && art.width > 0;
      }));
      assert.ok(faces.length && faces.every(Boolean), 'every tile keeps its own typeface while ' + mode + ' is browsed');
      const art = await badge.evaluate(el => getComputedStyle(el,'::after').backgroundImage);
      assert.ok(art.includes('/covers/'+mode+'.svg'), 'room header follows the browsed poster on every screen');
    }
  }
  // A thumb flick to the left on the captain's 3D shelf.
  const shelfNode = captain.locator('.picker-carousel .carousel-track');
  // Hover uses Playwright's visible/stable action checks before reading bounds;
  // waiting an arbitrary number of milliseconds does not establish a hit target.
  await shelfNode.hover();
  const shelf=await shelfNode.boundingBox();
  assert.ok(await shelfNode.evaluate((track, point) => track.contains(document.elementFromPoint(point.x, point.y)),
    {x:shelf.x+shelf.width*.8, y:shelf.y+shelf.height/2}), 'the swipe starts on the visible shelf');
  await captain.mouse.move(shelf.x+shelf.width*.8,shelf.y+shelf.height/2);await captain.mouse.down();
  await captain.mouse.move(shelf.x+shelf.width*.2,shelf.y+shelf.height/2,{steps:6});await captain.mouse.up();
  await captain.waitForFunction(()=>document.querySelector('.game')?.dataset.mode==='dice');
  assert.equal(await captain.locator('.game').getAttribute('data-mode'),'dice','the phone wears the browsed game too');
  await tv.waitForFunction(()=>document.querySelector('.picker-tile[aria-current="true"]')?.dataset.mode==='dice',null,{timeout:5000});
  assert.equal((await snap(host)).picker.mode,'dice');
  assert.equal(await tv.locator('.game').getAttribute('data-mode'),'dice','the TV wears the browsed game');
  await guest.waitForFunction(()=>document.querySelector('[data-picker-name]')?.textContent==='Dice Rally'&&document.querySelector('.carousel-card[aria-current]')?.dataset.mode==='dice',null,{timeout:5000});
  await tv.screenshot({path:'browser-screenshots/picker-tv.png'});
  await captain.screenshot({path:'browser-screenshots/picker-captain.png'});
  console.log('PASS: the TV and other phones follow the captain');

  // A flick can finish beyond the shelf. Pointer capture must deliver its
  // release once without pressing whatever lies under the release point.
  await shelfNode.hover();
  const edge = await shelfNode.boundingBox();
  const release = { x: 1, y: edge.y + edge.height / 2 };
  assert.ok(await shelfNode.evaluate((track, point) => !track.contains(document.elementFromPoint(point.x, point.y)), release),
    'the regression releases beyond the shelf and all of its cards');
  let browses = 0;
  const countBrowse = request => { if (request.method() === 'POST' && request.url().endsWith('/browse')) browses++; };
  captain.on('request', countBrowse);
  await captain.mouse.move(edge.x + edge.width * .8, edge.y + edge.height / 2);
  await captain.mouse.down();
  await captain.mouse.move(release.x, release.y, {steps:6});
  await captain.mouse.up();
  await captain.waitForFunction(()=>document.querySelector('.game')?.dataset.mode==='knockout');
  assert.equal(await captain.locator('.game').getAttribute('data-mode'), 'knockout', 'an off-shelf release still moves one game');
  await settle('knockout');
  assert.equal(browses, 1, 'the flick submits one browse and no accidental button click');
  captain.off('request', countBrowse);
  await tv.waitForFunction(() => document.querySelector('.game')?.dataset.mode === 'knockout');
  await captain.locator('[data-action="picker-step"][data-direction="-1"]').click();
  await settle('dice');
  console.log('PASS: a pointer flick can finish outside the shelf without losing or duplicating the move');

  // 3. Play chooses the game and closes the carousel; it can be reopened.
  await chooseGame(captain);
  await tv.locator('.ready-tv').waitFor({timeout:5000});
  const chosen=await snap(host);
  assert.equal(chosen.mode,'dice'); assert.equal(chosen.picker,undefined);
  await captain.locator('[data-action="picker-open"]').click();
  await tv.locator('[data-picker-tv]').waitFor({timeout:5000});
  assert.equal((await snap(host)).picker.mode,'dice','reopens on the chosen game');
  for(const page of [tv,captain,guest]){const s=await page.evaluate(()=>({doc:document.documentElement.scrollWidth,view:innerWidth}));assert.ok(s.doc<=s.view+1,'no sideways scroll '+JSON.stringify(s));}
  console.log('PASS: Play chooses the game; Browse all games reopens the carousel');
  // Don’t Look! previously sent a round count the server rejected. Reach its
  // tile using actual captain taps and require the server to accept Play.
  const previous = captain.locator('[data-action="picker-step"][data-direction="-1"]');
  const currentTile = captain.locator('.carousel-card[aria-current]');
  // The carousel has just reopened: wait for its shelf before stepping, and allow a full lap of every game
  // (only the cards near the middle are drawn, so their count is not the number of games).
  await currentTile.waitFor();
  const gameCount = await captain.evaluate(async () => (await import('/home-launcher.js')).homeLauncherModes().length);
  for (let step = 0; step < gameCount; step++) {
    if (await currentTile.getAttribute('data-mode') === 'dontlook') break;
    const before = await currentTile.getAttribute('data-mode');
    const browsed = captain.waitForResponse(r => r.url().endsWith('/browse') && r.request().method() === 'POST');
    await previous.tap();
    assert.ok((await browsed).ok(), 'captain can navigate the shared carousel');
    // The reply can arrive before the shelf redraws: read the new current card, not the old one.
    await captain.waitForFunction(mode => document.querySelector('.carousel-card[aria-current]')?.dataset.mode !== mode, before, {timeout: 5000});
  }
  assert.equal(await currentTile.getAttribute('data-mode'), 'dontlook');
  const configured = captain.waitForResponse(r => r.url().endsWith('/configure') && r.request().method() === 'POST');
  await chooseGame(captain);
  const response = await configured;
  assert.equal(response.status(), 204, 'captain configures Don’t Look!');
  await tv.locator('.host-screen[data-mode="dontlook"][data-phase="lobby"] .ready-tv').waitFor();
  await guest.locator('.player-only[data-mode="dontlook"] .hand-lobby').waitFor();
  assert.equal((await snap(host)).playerCount, 2);

  // A short preset must offer a whole playable lineup for these two people.
  await openMore(tv);
  await tv.locator('.night-panel [data-action="night"]').click();
  await tv.locator('[data-night-edit="preset"][data-minutes="15"]').click();
  const editor = tv.locator('.playlist-editor li > strong');
  // Settings summaries are nested below the title; compare only its own text.
  const titles = await editor.evaluateAll(nodes => nodes.map(node => [...node.childNodes]
    .filter(child => child.nodeType === Node.TEXT_NODE).map(child => child.textContent).join('').trim()));
  assert.deepEqual(titles, ['Hot Potato', 'So Close', 'More or Less']);
  assert.equal(await tv.locator('select[name="queuedMode"] option[value="rare"]:disabled').count(), 1);
  const saved = tv.waitForResponse(r => r.url().endsWith('/playlist') && r.request().method() === 'POST');
  await tv.locator('#night-form button[type="submit"]').click();
  const savedResponse = await saved;
  assert.equal(savedResponse.status(), 204, 'two-player preset saves');
  assert.deepEqual((await snap(host)).night.queue, ['potato', 'soclose', 'moreless']);
  await tv.locator('.night-panel h2').filter({hasText:'Hot Potato'}).waitFor();
  await closeMore(tv);
  await captain.locator('.game[data-mode="dontlook"]').waitFor();
  assert.equal((await snap(bo.key)).player.name, 'Bo', 'the guest remains in the same room');
  await tv.locator('.host-screen button[data-action="advance"]:visible').first().click();
  for (const screen of [tv, captain, guest]) {
    await screen.locator('.game[data-mode="dontlook"][data-phase="look-ready"]').waitFor();
  }
  console.log('PASS: captain selects Don’t Look!, the two-player room saves a playable preset and both phones reach the first turn');
  assert.deepEqual(errors,[],'no console errors');
}finally{await browser.close();}
