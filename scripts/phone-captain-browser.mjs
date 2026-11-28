// The captain's phone keeps hidden buttons hidden: So Close holds back its Next button until the winner is
// shown. (A phone-wide button style once overrode that; this guards against it coming back.) The lobby is
// one screen with the captain's Start, Change game and Settings all on it.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
try{
  const api=await browser.newContext();
  const room=async data=>{
    const {code,host}=await (await api.request.post(site+'/api/rooms',{data})).json();
    const players=[];for(const name of ['Ada','Bo','Cy'])players.push(await (await api.request.post(site+'/api/rooms/'+code+'/join',{data:{name}})).json());
    const snap=async key=>(await api.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':key}})).json();
    const captain=(await Promise.all(players.map(async p=>((await snap(p.key)).isCaptain?p:undefined)))).find(Boolean);
    return {code,host,players,snap,captain};
  };
  const open=async(code,key,size)=>{const ctx=await browser.newContext({viewport:size,isMobile:true,hasTouch:true});await ctx.addInitScript(({code,key})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false})),{code,key});const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(site,{waitUntil:'domcontentloaded'});return p;};
  // 1. The lobby is one screen on tall and short phones: no pages, and the captain's buttons are all on it.
  for(const size of [{width:390,height:844},{width:360,height:740}]){
    const r=await room({mode:'classic',category:'mixed',count:5,seconds:20,format:'choice'});
    const phone=await open(r.code,r.captain.key,size);
    await phone.locator('.phone-lobby [data-action="advance"]').waitFor({timeout:15000});
    await phone.waitForTimeout(600);
    const screen=await phone.evaluate(()=>{const app=document.querySelector('#app');const box=app.getBoundingClientRect();
      return {pager:Boolean(document.querySelector('.mobile-pager')),overflow:app.scrollHeight-app.clientHeight,
        offscreen:[...document.querySelectorAll('.phone-lobby button')].filter(b=>b.getBoundingClientRect().height&&b.getBoundingClientRect().bottom>box.bottom+1).map(b=>b.innerText.trim())};});
    assert.deepEqual(screen,{pager:false,overflow:0,offscreen:[]},`the lobby fits one screen at ${size.width}x${size.height}`);
    for(const action of ['advance','picker-open','configure'])assert.ok(await phone.locator(`.phone-lobby [data-action="${action}"]`).isVisible(),`${action} is on the captain's lobby at ${size.width}x${size.height}`);
    assert.equal(await phone.locator('[data-action="practice"], [data-action="lobby-mode"]').count(),0,'no practice or game-by-game switcher on the phone');
  }
  console.log('PASS: the captain phone lobby is one screen with Start, Change game and Settings');
  // 2. So Close reveal on a tall phone: the captain's Next button stays hidden until the winner frame.
  const r=await room({mode:'soclose',category:'mixed',count:5,seconds:0,format:'estimate'});
  const phone=await open(r.code,r.captain.key,{width:390,height:844});
  let s=await r.snap(r.host);
  await api.request.post(site+'/api/rooms/'+r.code+'/advance',{headers:{'x-game-key':r.host},data:{game:s.game,phase:s.phase,index:s.index,lobbyVersion:s.lobbyVersion}});
  for(let i=0;i<40;i++){s=await r.snap(r.host);if(s.phase==='question')break;await new Promise(res=>setTimeout(res,250));}
  for(const p of r.players){const own=await r.snap(p.key);await api.request.post(site+'/api/rooms/'+r.code+'/answer',{headers:{'x-game-key':p.key},data:{game:own.game,index:own.index,option:7}});}
  s=await r.snap(r.host);
  if(s.phase==='question')await api.request.post(site+'/api/rooms/'+r.code+'/advance',{headers:{'x-game-key':r.host},data:{game:s.game,phase:s.phase,index:s.index}});
  await phone.locator('.so-close-reveal-actions').waitFor({timeout:15000});
  const shown=await phone.evaluate(()=>{const b=document.querySelector('.so-close-reveal-actions [data-action="advance"]');return {hidden:b.hidden,display:getComputedStyle(b).display};});
  assert.equal(shown.hidden,true,'the reveal starts with Next held back');
  assert.equal(shown.display,'none','a hidden Next button is not displayed during the staged reveal');
  await phone.screenshot({path:'browser-screenshots/phone-captain-soclose-reveal.png'});
  console.log('PASS: So Close keeps the captain\'s Next button hidden during the staged reveal');
  // How to play on the captain's phone (PR #145, owner direction): the phone's Settings hold this game's settings
  // only, so the film is not there. The lobby's How to play lists the written steps, each reachable and not
  // covered by anything, and its "Play the guide on the TV" button plays the film on the TV for everyone.
  const fork = await room({mode:'tracks', category:'mixed', count:3, seconds:0, format:'choice'});
  const captain = await open(fork.code, fork.captain.key, {width:390, height:844});
  await captain.locator('[data-action="configure"]').click();
  const dialog = captain.locator('dialog[open]');
  await dialog.locator('form').waitFor();
  assert.equal(await dialog.locator('[data-deck-next]').count(), 0, 'setup has no pager');
  assert.equal(await dialog.locator('.mode-explainer video:visible').count(), 0, 'the phone settings do not repeat the film');
  await dialog.locator('[data-action="close"], .dialog-close, button[aria-label="Close"]').first().click().catch(async () => captain.keyboard.press('Escape'));
  await captain.waitForFunction(() => !document.querySelector('dialog[open]'));
  const guide = captain.locator('.phone-lobby .player-game-guide');
  await guide.locator('summary').scrollIntoViewIfNeeded();
  await guide.locator('summary').click();
  const steps = guide.locator('ol > li');
  assert.ok(await steps.count() >= 3, 'the written steps are listed');
  for (const step of await steps.all()) {
    await step.scrollIntoViewIfNeeded();
    const fit = await step.evaluate(element => {
      const rect = element.getBoundingClientRect();
      const probe = document.elementFromPoint(rect.left + Math.min(rect.width / 2, 40), rect.top + Math.min(rect.height / 2, 10));
      return {name: element.textContent.trim().slice(0, 40), fits: rect.height > 0 && rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth && element.contains(probe)};
    });
    assert.ok(fit.fits, `Fork step is clipped or covered on the captain's phone: ${fit.name}`);
  }
  const play = guide.locator('[data-action="guide-play"]');
  await play.scrollIntoViewIfNeeded();
  await play.click();
  let briefed = false;
  for (let i = 0; i < 40 && !briefed; i++) { briefed = Boolean((await fork.snap(fork.host)).briefing); if (!briefed) await new Promise(res => setTimeout(res, 150)); }
  assert.ok(briefed, 'the captain\'s button plays the guide on the TV');
  console.log('PASS: Fork\'s written steps fit the captain\'s phone, and the film plays on the TV from it');
  assert.deepEqual(errors,[],'no page errors');
}finally{await browser.close();}
