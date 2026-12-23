// Lobby-first hosting: Host game night opens a wall of games on the TV, the
// captain taps games on the same wall on their phone, the TV and other phones
// follow, and "Choose this game" opens its settings.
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

  // 2. The captain has the same wall under their thumb: a tap lights a game on every screen, and choosing it is a
  // separate button, so a slip of the thumb never opens a game.
  const settle=async mode=>{for(let t=0;t<40&&(await snap(host)).picker.mode!==mode;t++)await captain.waitForTimeout(150);assert.equal((await snap(host)).picker.mode,mode);};
  const phoneTiles=captain.locator('[data-picker-phone] .picker-tile');
  assert.deepEqual(await phoneTiles.evaluateAll(tiles=>tiles.map(t=>t.dataset.mode)),order,'the phone has the same games in the same order');
  for(const box of await phoneTiles.evaluateAll(tiles=>tiles.map(t=>{const r=t.getBoundingClientRect(),n=t.querySelector('.tile-wordmark');return {mode:t.dataset.mode,on:r.width>=44&&r.height>=44&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,name:n.scrollWidth<=n.clientWidth+1};})))
    assert.ok(box.on&&box.name,'a whole tile, thumb sized, with its whole name: '+JSON.stringify(box));
  assert.equal(await guest.locator('[data-action="picker-tile"],[data-action="picker-play"]').count(),0,'other phones have nothing to press');
  let browses = 0;
  const countBrowse = request => { if (request.method() === 'POST' && request.url().endsWith('/browse')) browses++; };
  captain.on('request', countBrowse);
  for(const mode of ['wheel','board','marble','dice'].filter(mode=>order.includes(mode))){
    browses = 0;
    await captain.locator(`.picker-tile[data-mode="${mode}"]`).tap();
    await settle(mode);
    assert.equal(browses, 1, 'one tap submits one browse');
    assert.equal(await captain.locator('dialog[open]').count(),0,'a tap lights the game; it does not open it');
    for(const screen of [tv,captain,guest]) {
      const badge = screen.locator(`.game[data-mode="${mode}"] .screen-mode-icon`);
      assert.equal(await screen.locator(`.game[data-mode="${mode}"] .scene-backdrop`).getAttribute('data-motif'), modeStyle(mode).motif,
        'browsing updates the background on both the TV and phones');
      await screen.locator(`.picker-tile[data-mode="${mode}"][aria-current="true"]`).waitFor({timeout:5000});
      // Marble Race once took the typeface off every name on the shelf while it was browsed (23 December 2026).
      const wrong = await screen.locator('.picker-tile .tile-wordmark').evaluateAll(names => names.flatMap(name => {
        const style = getComputedStyle(name), art = name.parentElement.getBoundingClientRect(), own = style.fontFamily.includes(style.getPropertyValue('--id-display').replace(/['"]/g, '').trim())
          || (name.closest('[data-mode="showdown"]') && art.width <= 100); // its very wide letters give way on a narrow phone
        return own && parseFloat(style.fontSize) > 9 && art.width > 0 ? [] : [`${name.textContent.trim()} ${style.fontSize}${own ? '' : ' in ' + style.fontFamily}`];
      }));
      assert.deepEqual(wrong, [], 'every tile keeps its own typeface, large enough to read, while ' + mode + ' is browsed');
      const art = await badge.evaluate(el => getComputedStyle(el,'::after').backgroundImage);
      assert.ok(art.includes('/covers/'+mode+'.svg'), 'room header follows the browsed poster on every screen');
    }
  }
  captain.off('request', countBrowse);
  assert.match(await guest.locator('[data-picker-phone]').innerText(),/Ada is choosing the game/,'the other phones say who is choosing');
  await tv.screenshot({path:'browser-screenshots/picker-tv.png'});
  await captain.screenshot({path:'browser-screenshots/picker-captain.png'});
  await guest.screenshot({path:'browser-screenshots/picker-guest.png'});
  console.log('PASS: the captain taps a game on the wall; the TV and other phones follow');

  // 2b. The wall as the public site shows it: only the open games, each a whole tile a thumb can hit with its name in
  // full, and nothing to scroll, on every shape of phone. (This server opens the waiting games too, for their checks.)
  const publicWall = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await publicWall.addInitScript(({code,key})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false})),{code,key:ada.key});
  await publicWall.route(url => url.pathname === '/', async route => { const page = await route.fetch(); await route.fulfill({response:page, body:(await page.text()).replace('name="jambaloop-coming-soon" content="off"','name="jambaloop-coming-soon" content="on"')}); });
  const pocket = await publicWall.newPage(); watch(pocket);
  await pocket.goto(site,{waitUntil:'domcontentloaded'}); await pocket.locator('[data-picker-phone] .picker-tile').first().waitFor({timeout:15000});
  const openIds = await pocket.evaluate(async () => { const {modes,isOpenGame} = await import('/game-config.js'); return modes.map(([id]) => id).filter(isOpenGame); });
  assert.deepEqual((await pocket.locator('.picker-tile').evaluateAll(tiles => tiles.map(tile => tile.dataset.mode))).sort(), openIds.sort(), 'the public wall holds the open games and no others');
  for (const [width, height] of [[390,844],[430,932],[360,640],[320,568],[844,390],[667,331],[568,320]]) {
    await pocket.setViewportSize({width,height}); await pocket.waitForTimeout(300);
    const wrong = await pocket.evaluate(() => {
      const out = [], wall = document.querySelector('.picker-wall');
      if (document.scrollingElement.scrollHeight > innerHeight + 1 || wall.scrollHeight > wall.clientHeight + 1) out.push('scrolls');
      for (const button of document.querySelectorAll('.picker-tile, .picker-act button:not([hidden])')) {
        const box = button.getBoundingClientRect(), name = button.querySelector('.tile-wordmark'), label = button.dataset.mode ?? button.textContent.trim();
        if (box.width < 44 || box.height < 44) out.push(`${label} is ${Math.round(box.width)}x${Math.round(box.height)}`);
        if (box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1) out.push(label + ' leaves the screen');
        if (!button.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))) out.push(label + ' is covered');
        if (name && (parseFloat(getComputedStyle(name).fontSize) < 10.9 || name.scrollWidth > name.clientWidth + 1)) out.push(`${label}'s name is small or cut`);
      }
      return out;
    });
    assert.deepEqual(wrong, [], `the public wall at ${width}x${height}`);
  }
  await publicWall.close();
  console.log('PASS: the public wall fits seven shapes of phone');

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
  // tile with an actual captain tap and require the server to accept Play.
  await captain.locator('.picker-tile[data-mode="dontlook"]').tap();
  await settle('dontlook');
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
