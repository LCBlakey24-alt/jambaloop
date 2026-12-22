// Verify the compact quick actions before Playwright can scroll them into view.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({headless:true, executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage']});
const errors = [];
const sizes = [{width:320,height:568},{width:360,height:640},{width:568,height:320},{width:844,height:390}];
await mkdir('browser-screenshots', {recursive:true});
const request = async (path, key, data, status = data === undefined ? 200 : 204) => {
  const r = await fetch(site + '/api/rooms' + path, {
    method:data === undefined ? 'GET' : 'POST', headers:{'content-type':'application/json', ...(key ? {'x-game-key':key} : {})},
    ...(data === undefined ? {} : {body:JSON.stringify(data)}), signal:AbortSignal.timeout(15000),
  });
  const body = await r.text();
  assert.equal(r.status,status,body.slice(0,200));
  return status === 204 ? undefined : JSON.parse(body);
};
async function screen(code, key, host) {
  const ctx = await browser.newContext({viewport:host ? {width:1280,height:720} : sizes[1], isMobile:!host,hasTouch:!host,reducedMotion:'reduce'});
  await ctx.addInitScript(s=>{
    sessionStorage.setItem('quizmas-session',JSON.stringify(s));
    sessionStorage.setItem('jambaloop-welcomed',s.code);
  },{code,key,host});
  const page = await ctx.newPage();
  page.on('pageerror', e=>errors.push(e.message));
  await page.goto(site+(host?'/?tv':''),{waitUntil:'domcontentloaded'});
  return page;
}
async function usable(control, label, min = 44) {
  let g;
  // A room update may redraw the button during the two frames below. The one it replaced has no size, so measure again.
  for(let tries=0;tries<20;tries++) {
   await control.waitFor({state:'visible'});
   g = await control.evaluate(async el=>{
    await document.fonts.ready;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    if(!el.isConnected) return null;
    const r=el.getBoundingClientRect(), v=visualViewport;
    const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,h:r.height,w:r.width,view:[v.width,v.height],
      hit:el.contains(hit),enabled:!el.disabled,scrollWidth:document.scrollingElement.scrollWidth};
   });
   if(g) break;
  }
  assert.ok(g,label+' stays on the screen long enough to measure');
  assert.ok(g.left>=-1&&g.top>=-1&&g.right<=g.view[0]+1&&g.bottom<=g.view[1]+1
    &&g.h>=min&&g.w>=min&&g.hit&&g.enabled&&g.scrollWidth<=g.view[0]+1,label+' '+JSON.stringify(g));
}
async function room(mode, test) {
  const {code,host} = await request('',null,{mode,category:'mixed',format:'choice',count:mode==='punchline'?3:1,seconds:0,playStyle:'individual'},201);
  const path = '/'+code;
  const presence = new AbortController();
  const keys = [];
  try {
    for(const name of ['Alex Thompson','Morgan Ellis','Parker Jones','Sam Campbell','Jamie Fraser','Taylor Woods']) {
      keys.push((await request(path+'/join',null,{name},201)).key);
    }
    await Promise.all(keys.slice(2).map(key=>fetch(site+'/api/rooms'+path+'/live',{headers:{'x-game-key':key},signal:presence.signal})));
    const before=await request(path,host);
    await request(path+'/advance',host,{game:before.game,phase:before.phase,index:before.index,lobbyVersion:before.lobbyVersion});
    await test({code,path,host,keys});
  } finally {
    presence.abort();
    await Promise.all(browser.contexts().map(ctx=>ctx.close()));
  }
}

try {
  await room('punchline', async ({code,path,host,keys})=>{
    const [tv,phone,guest]=await Promise.all([screen(code,host,true),screen(code,keys[0],false),screen(code,keys[1],false)]);
    const open=page=>page.locator('.party-panel [data-action="advance"]').filter({hasText:/^Open voting$/});
    const spotlight=phone.locator('[data-action="punchline-show"]');
    await tv.locator('.party-panel').waitFor();
    await usable(open(tv),'TV: Open voting',32);
    await guest.locator('textarea[name="reply"]').waitFor();
    assert.equal(await open(guest).count(),0,'ordinary players cannot open voting');
    assert.equal(await guest.locator('[data-action="punchline-show"]').count(),0);
    await spotlight.waitFor();
    for(const {width,height} of sizes) {
      await phone.setViewportSize({width,height});
      await phone.evaluate(()=>document.querySelector('#app')?.scrollTo(0,0));
      await usable(open(phone),'Punchline '+width+'x'+height);
      await phone.screenshot({path:'browser-screenshots/quick-punchline-'+width+'x'+height+'.png'});
    }
    await phone.setViewportSize(sizes[0]);
    const editor=phone.locator('textarea[name="reply"]');
    await editor.fill('A magician sent this from the moon.');
    await spotlight.click();
    await phone.getByRole('button',{name:'Use gallery and instant results',exact:true}).waitFor();
    assert.equal(await editor.inputValue(),'A magician sent this from the moon.');
    await spotlight.click();
    await phone.getByRole('button',{name:'Use TV spotlights',exact:true}).waitFor();
    await phone.getByRole('button',{name:'Lock in reply',exact:true}).tap();
    await phone.locator('.party-entry-locked').waitFor();
    const state=await request(path,host);
    await request(path+'/party',keys[1],{game:state.game,index:state.index,action:'write',text:'A penguin borrowed the microphone.'});
    await phone.evaluate(()=>document.querySelector('#app')?.scrollTo(0,0));
    await open(phone).tap();
    await tv.getByRole('heading',{name:'Vote for your favourite'}).waitFor();
    assert.equal((await request(path,host)).phase,'party-vote');
  });

  await room('relicriot', async ({code,path,host,keys})=>{
    const [tv,phone,guest]=await Promise.all([screen(code,host,true),screen(code,keys[0],false),screen(code,keys[1],false)]);
    const pick=page=>page.locator('.rr-surprise');
    const deal=page=>page.locator('.rr-deal');
    await tv.locator('.rr-pick-sides').waitFor();
    assert.equal(await tv.locator('.rr-pick').count(),12);
    assert.equal(await pick(tv).count(),0);
    await usable(deal(tv),'TV: Deal');
    await guest.locator('.rr-picking').waitFor();
    assert.equal(await deal(guest).count(),0,'ordinary players cannot deal a room');
    for(const {width,height} of sizes) {
      await phone.setViewportSize({width,height});
      await phone.evaluate(()=>document.querySelector('#app')?.scrollTo(0,0));
      await usable(pick(phone),'Relic Surprise '+width+'x'+height);
      await usable(deal(phone),'Relic Deal '+width+'x'+height);
      await phone.screenshot({path:'browser-screenshots/quick-relic-'+width+'x'+height+'.png'});
    }
    await phone.setViewportSize(sizes[0]);
    await pick(phone).tap();
    await phone.locator('.rr-surprise[aria-pressed="true"]').waitFor();
    assert.equal((await request(path,keys[0])).cardTable.pickReady,true);
    const character=phone.locator('.rr-pick[data-character-id]').first();
    const wanted=await character.getAttribute('data-character-id');
    await character.tap();
    await phone.locator('.rr-pick[aria-pressed="true"]').waitFor();
    assert.equal((await request(path,keys[0])).cardTable.pickedId,wanted,'manual pick can replace surprise');
    await phone.evaluate(()=>document.querySelector('#app')?.scrollTo(0,0));
    await deal(phone).tap();
    await tv.locator('.ct-stage[data-card-phase="playing"]').waitFor();
    assert.equal((await request(path,host)).cardTable.phase,'playing');
  });

  assert.deepEqual(errors,[]);
  console.log('PASS: Punchline and Relic Riot quick controls fit four compact phone sizes and preserve roles and actual taps.');
} finally {
  await browser.close();
}
