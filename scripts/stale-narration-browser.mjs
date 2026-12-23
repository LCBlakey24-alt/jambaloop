// The voices are off since 23 December 2026 (owner: no voice-overs). Until they come back this check proves that none is
// offered, fetched or waited for (voices-off.mjs); everything below runs again once voicesOn in public/voices.js is true.
// Stale narration (13 December 2026): Spot the Bluff's lobby introduction ("MAX: They are bluffing…") stayed on the
// TV after the room had moved on to Grid Gambit and then So Close, where its caption sat over Reveal answer.
// A host line ends with the screen it was spoken for, and a caption never covers a TV control.
import {whileVoicesAreOff} from './voices-off.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';
import {soundOn} from './sound-on.mjs';
import {chooseGame,playWithSettings} from './settings-helpers.mjs';
await whileVoicesAreOff('stale-narration');

const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
await mkdir('browser-screenshots',{recursive:true});
const errors=[];
const streams=new AbortController();
const watch=page=>{page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push(m.text());});};
const captionText=page=>page.evaluate(()=>document.querySelector('.duo-caption')?.innerText.replace(/\s+/g,' ')??'');
// Nothing from the old line appears for a while after the room moved on (its later lines were queued).
const staysClear=async(page,pattern,ms,why)=>{
  const end=Date.now()+ms;
  while(Date.now()<end){const text=await captionText(page);assert.doesNotMatch(text,pattern,why+' (caption: '+text+')');await page.waitForTimeout(200);}
};
try{
  // The hosts' words are only on screen with subtitles on; these checks read them there.
  const tvContext=await browser.newContext({viewport:{width:1280,height:720}});
  await tvContext.addInitScript(()=>localStorage.setItem('jambaloop-subtitles','1'));
  const tv=await tvContext.newPage(); watch(tv);
  await tv.goto(site,{waitUntil:'domcontentloaded'});
  await tv.locator('[data-action="party"]').first().click();
  await tv.locator('[data-gather-tv]').waitFor({timeout:15000});
  const {code,key:host}=JSON.parse(await tv.evaluate(()=>sessionStorage.getItem('quizmas-session')));
  const api=await browser.newContext();
  const snap=async()=>(await api.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':host}})).json();
  const post=async(path,data)=>{const r=await api.request.post(site+'/api/rooms/'+code+path,{headers:{'x-game-key':host},data});assert.equal(r.status(),204,path+': '+await r.text());};
  const players=[];for(const name of ['Ada','Bo','Cy'])players.push(await (await api.request.post(site+'/api/rooms/'+code+'/join',{data:{name}})).json());
  await keepTestSeatsOnline(site,code,players,streams.signal);
  await tv.locator('[data-action="party-skip"]').click();
  await tv.locator('[data-picker-tv]').waitFor({timeout:15000});
  // Pick a game the way the TV does: the carousel, then Play. The TV introduces it out loud, captioned.
  const pick=async mode=>{
    if(!(await snap()).picker) await post('/browse',{open:true,game:(await snap()).game});
    await post('/browse',{mode,game:(await snap()).game});
    await tv.locator(`[data-picker-tv] .carousel-card[aria-current="true"][data-mode="${mode}"]`).waitFor({timeout:5000});
    await chooseGame(tv);
    await tv.locator(`.host-screen[data-mode="${mode}"][data-phase="lobby"]`).waitFor({timeout:5000});
  };
  const advance=async()=>{const s=await snap();await post('/advance',{game:s.game,phase:s.phase,index:s.index,lobbyVersion:s.lobbyVersion});};
  const endGame=async()=>post('/end-game',{game:(await snap()).game,confirm:true});
  const bluffIntro=/Spot the Bluff|secret prompt|bluffing|act natural/i;

  // 1. Sound off. Starting the game mid-introduction ends it at once; none of its later lines follows.
  await pick('bluff');
  await tv.waitForFunction(()=>/Spot the Bluff/.test(document.querySelector('.duo-caption')?.innerText??''),null,{timeout:10000});
  await advance();
  await tv.locator('.host-screen[data-mode="bluff"]:not([data-phase="lobby"])').waitFor({timeout:5000});
  await tv.locator('.duo-caption').waitFor({state:'detached',timeout:1500});
  await staysClear(tv,bluffIntro,6000,'the introduction does not carry on into the game');
  console.log('PASS: starting the game ends the lobby introduction and its caption');

  // 2. Ended early, back on the carousel, then a different game: no Spot the Bluff line comes back.
  await endGame();
  await tv.locator('[data-picker-tv]').waitFor({timeout:5000});
  await pick('gridgambit');
  await tv.waitForFunction(()=>/Grid Gambit/.test(document.querySelector('.duo-caption')?.innerText??''),null,{timeout:10000});
  // Reopening the carousel mid-line takes the caption down too.
  await post('/browse',{open:true,game:(await snap()).game});
  await tv.locator('[data-picker-tv]').waitFor({timeout:5000});
  await tv.locator('.duo-caption').waitFor({state:'detached',timeout:1500});
  await post('/browse',{mode:'soclose',game:(await snap()).game});
  await staysClear(tv,/./,4000,'the carousel shows no caption from the game it left');
  console.log('PASS: reopening the carousel mid-introduction ends it');

  // 3. Switching game from the lobby mid-introduction (no introduction for the new game).
  await chooseGame(tv);
  await tv.locator('.host-screen[data-mode="soclose"][data-phase="lobby"]').waitFor({timeout:5000});
  await tv.locator('.duo-caption').waitFor({timeout:10000});
  // Change game on the ready screen, as the TV host presses it, then the next game on the shelf.
  await tv.locator('.ready-tv [data-action="picker-open"]').click();
  await tv.locator('[data-picker-tv]').waitFor({timeout:5000});
  const other='wheel';
  await post('/browse',{mode:other,game:(await snap()).game});
  await tv.waitForFunction(mode=>document.querySelector('.game')?.dataset.mode===mode,other,{timeout:5000});
  await chooseGame(tv);
  await tv.locator(`.host-screen[data-mode="${other}"][data-phase="lobby"]`).waitFor({timeout:5000});
  await tv.locator('.duo-caption').waitFor({state:'detached',timeout:1500});
  await staysClear(tv,/./,3000,'So Close\'s introduction does not run on over the next game');
  console.log('PASS: switching game in the lobby ends the old introduction');

  // 4. Sound on: a host reaction playing when the game is ended stops with it.
  await soundOn(tv);
  await pick('bluff');
  await tv.locator('.duo-caption').waitFor({timeout:10000});
  await advance();
  await tv.locator('.host-screen[data-mode="bluff"]:not([data-phase="lobby"])').waitFor({timeout:5000});
  await tv.locator('.duo-caption').waitFor({state:'detached',timeout:1500});
  // The hosts open the round (Sound on only).
  await tv.locator('.duo-caption').waitFor({timeout:15000});
  const reaction=await captionText(tv);
  await endGame();
  await tv.locator('[data-picker-tv]').waitFor({timeout:5000});
  await tv.locator('.duo-caption').waitFor({state:'detached',timeout:1500});
  await staysClear(tv,/./,3000,'the reaction "'+reaction+'" does not carry on over the carousel');
  console.log('PASS: Sound on, a host reaction ends when the game does');

  // 5. A caption never covers a TV control: So Close's question screen at TV sizes.
  for(const [width,height] of [[1280,720],[1920,1080]]){
    const {code:room,host:key}=await (await api.request.post(site+'/api/rooms',{data:{mode:'soclose',format:'estimate',category:'mixed',count:5,seconds:0}})).json();
    for(const name of ['Ada','Bo']) await api.request.post(site+'/api/rooms/'+room+'/join',{data:{name}});
    const context=await browser.newContext({viewport:{width,height}});
    await context.addInitScript(({room,key})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code:room,key,host:true})),{room,key});
    await context.addInitScript(()=>localStorage.setItem('jambaloop-subtitles','1'));
    const screen=await context.newPage(); watch(screen);
    await screen.goto(site,{waitUntil:'domcontentloaded'});
    await screen.locator('.game.host-screen').waitFor({timeout:15000});
    const s=await (await api.request.get(site+'/api/rooms/'+room,{headers:{'x-game-key':key}})).json();
    await api.request.post(site+'/api/rooms/'+room+'/advance',{headers:{'x-game-key':key},data:{game:s.game,phase:s.phase,index:s.index,lobbyVersion:s.lobbyVersion}});
    const reveal=screen.locator('.host-screen[data-phase="question"] button[data-action="advance"]');
    await reveal.waitFor({timeout:8000});
    // The same caption the hosts use, with the longest kind of line.
    await screen.evaluate(()=>import('/narrator.js').then(m=>m.playScript('react-layout-check',[['max','They are bluffing. Read the replies and vote for the faker, and keep a straight face while you do it.']])));
    await screen.locator('.duo-caption').waitFor();
    await screen.waitForTimeout(400);
    const covered=await screen.evaluate(()=>{
      const caption=document.querySelector('.duo-caption').getBoundingClientRect();
      return [...document.querySelectorAll('button, a[href], input, select, textarea, [role="button"]')].filter(control=>{
        const box=control.getBoundingClientRect();
        return box.width&&box.height&&getComputedStyle(control).visibility!=='hidden'
          &&box.left<caption.right&&box.right>caption.left&&box.top<caption.bottom&&box.bottom>caption.top;
      }).map(control=>control.innerText.trim()||control.dataset.action);
    });
    assert.deepEqual(covered,[],`${width}×${height}: the caption covers no control`);
    assert.ok(await reveal.isVisible(),'Reveal answer is visible');
    await screen.screenshot({path:`browser-screenshots/stale-narration-soclose-${width}.png`});
    await context.close();
  }
  console.log('PASS: the caption never covers So Close\'s Reveal answer at 1280×720 or 1920×1080');
  assert.deepEqual(errors,[],'no console errors');
}finally{streams.abort();await browser.close();}
