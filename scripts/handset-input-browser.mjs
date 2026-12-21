// Real local rooms, with the platform sensor replaced by a controlled event source.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const problems=[];
const call=async(path,key,data)=>{
  const res=await fetch(site+'/api/rooms'+path,{method:data?'POST':'GET',headers:{'content-type':'application/json',...(key?{'x-game-key':key}:{})},body:JSON.stringify(data)});
  assert.ok(res.ok,'room action status '+res.status);
  if(res.status!==204)return res.json();
};
async function open(mode) {
  const {code,host}=await call('',undefined,{mode,category:'mixed',format:'choice',seconds:0,
    playStyle:'individual',count:mode==='board'?12:mode==='bank'?1:5,potatoSeconds:0,bankJokerCount:1});
  const keys=[];
  for (const name of ['Sam','Bea','Ada']) keys.push((await call('/'+code+'/join',undefined,{name})).key);
  const read=key=>call('/'+code,key);
  const {game,phase,index,lobbyVersion}=await read(host);
  await call('/'+code+'/advance',host,{game,phase,index,lobbyVersion});
  const views=await Promise.all(keys.map(read));
  // A forced joker opener legitimately offers no Higher or Lower. Take
  // the guaranteed replacement, then exercise a swipe on the playable rank.
  const at=views.findIndex(s=>mode==='board'? s.player?.team===s.teams[s.activeTeam]?.id
    :mode==='dice'?s.isCaptain:mode==='potato'?s.party.holding:s.bank.availableActions?.length);
  assert.ok(at>=0,'active phone for '+mode);
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await ctx.addInitScript(({code,key})=>{
    sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false}));
    window.motionPrompts=0;
    window.testPermission='granted';
    window.DeviceMotionEvent=class {
      static requestPermission(){window.motionPrompts++;return Promise.resolve(window.testPermission);}
    };
    window.testPulse=x=>window.dispatchEvent(Object.assign(new Event('devicemotion'),{acceleration:{x,y:0,z:0}}));
  },{code,key:keys[at]});
  const page=await ctx.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror',e=>problems.push(e.name));
  const sent=[];
  page.on('request',r=>{
    if(r.method()==='POST'&&/\/(roll|party|bank)$/.test(r.url()))sent.push(r.postDataJSON());
  });
  await page.goto(site,{waitUntil:'domcontentloaded'});
  return {page,ctx,sent,view:views[at]};
}
async function swipe(page,locator,dir){
  const b=await locator.boundingBox();
  const c=await page.context().newCDPSession(page);
  for(let i=0;i<=5;i++)await c.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',
    touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2-i*11*dir}]});
  await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await c.detach();
}
try{
  await mkdir('browser-screenshots',{recursive:true});
  for (const mode of ['board','dice']) {
    const {page,ctx,sent}=await open(mode);
    const arm=page.locator('.handset-arm'), roll=page.locator('[data-action=roll]');
    await arm.waitFor();
    for(const [width,height] of [[320,568],[390,844],[568,320]]){
      await page.setViewportSize({width,height});await page.waitForTimeout(400);
      for(const control of [arm,roll]) {
        await control.waitFor();
        const b=await control.boundingBox();
        assert.ok(b.height>=44&&b.width>=44&&b.x>=0&&b.x+b.width<=width+1&&b.y>=0&&b.y+b.height<=height+1,mode+' '+width+': '+JSON.stringify(b));
      }
    }
    await page.setViewportSize({width:390,height:844});await page.waitForTimeout(400);
    await page.screenshot({path:'browser-screenshots/gesture-'+mode+'.png',mask:[page.locator('.game-top')]});
    assert.equal(await page.evaluate(()=>window.motionPrompts),0);
    await page.evaluate(()=>window.testPermission='denied');await arm.tap();
    await page.getByText('Motion denied.',{exact:false}).waitFor();
    assert.equal(sent.length,0);
    if(mode==='dice')await roll.tap();
    else {
      await page.evaluate(()=>window.testPermission='granted');
      await arm.tap();
      await page.waitForTimeout(300);
      await page.evaluate(()=>window.testPulse(15));
      await page.waitForTimeout(95);assert.equal(sent.length,0);
      await page.evaluate(()=>{window.testPulse(-16);window.testPulse(18);});
    }
    await roll.waitFor({state:'detached'});
    assert.equal(sent.length,1);
    assert.deepEqual(Object.keys(sent[0]).sort(),['game','index']);
    await ctx.close();
    console.log('PASS: '+mode+' opt-in, size, denial and a single roll');
  }
  const p=await open('potato');
  const answer=p.page.locator('.potato-choice').first();
  await answer.waitFor();await p.page.waitForTimeout(260);
  await swipe(p.page,answer,1);
  await p.page.waitForTimeout(500);
  assert.equal(p.sent.length,1);assert.equal(p.sent[0].action,'answer');assert.equal(p.sent[0].option,0);
  await p.ctx.close();
  console.log('PASS: flick submits just the chosen answer');
  const b=await open('bank');
  if (!b.view.bank.availableActions.includes('higher')) {
    await b.page.locator('[data-action=bank-replace]').tap();
    await b.page.locator('[data-action=bank-replace]').waitFor({state:'detached'});
    b.sent.length=0;
  }
  const card=b.page.locator('.swipe-card');
  await card.waitFor();await b.page.waitForTimeout(300);
  await swipe(b.page,card,1);await b.page.waitForTimeout(500);
  assert.equal(b.sent.length,1);
  assert.equal(b.sent[0].direction,'higher');
  await b.ctx.close();
  console.log('PASS: Bank card swipe chooses Higher');
  assert.deepEqual(problems,[]);
}finally{await browser.close();}
