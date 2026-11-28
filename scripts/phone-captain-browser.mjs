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
  // The film, its captions and the written rules are all reachable in the captain's one-screen setup: the
  // dialog scrolls (there are no pages), and each item fits inside the visible dialog once scrolled to.
  const fork = await room({mode:'tracks', category:'mixed', count:3, seconds:0, format:'choice'});
  const captain = await open(fork.code, fork.captain.key, {width:390, height:844});
  await captain.locator('[data-action="configure"]').click();
  const dialog = captain.locator('dialog[open]');
  assert.equal(await dialog.locator('[data-deck-next]').count(), 0, 'setup has no pager');
  const guide = dialog.locator('.mode-explainer');
  await guide.locator('summary').scrollIntoViewIfNeeded();
  await guide.locator('summary').click();
  await guide.locator('video').first().waitFor();
  const seen = new Set();
  for (const item of await guide.locator('video, li').all()) {
    await item.scrollIntoViewIfNeeded();
    const fit = await item.evaluate(element => {
      const bounds = document.querySelector('#dialog-content').getBoundingClientRect();
      const rect = element.getBoundingClientRect();
      return {name: element.textContent.trim() || element.tagName, fits: rect.height > 0 && rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1
        && rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1
        // and nothing (such as the pinned Save button) sits on top of it
        && element.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + Math.min(rect.height / 2, 12)))};
    });
    assert.ok(fit.fits, `Fork setup clips ${fit.name}`);
    seen.add(fit.name);
  }
  assert.equal(seen.size, 4, 'the film and all three rules are reachable by scrolling');
  console.log('PASS: Fork film and all three written steps fit the captain’s phone');
  assert.deepEqual(errors,[],'no page errors');
}finally{await browser.close();}
