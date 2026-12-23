// Knockout's hearts end to end (owner, 23 December 2026): when a question closes the TV shows everyone still in under
// three pixel hearts, holds its breath, and breaks one for each wrong answer before any answer is given away. A
// knocked-out player gets an X and is gone from the next scene, phones break their own heart, and nobody has points.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';

const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
await mkdir('browser-screenshots',{recursive:true});
const errors=[];
const watch=page=>{page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push(m.text());});};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
try{
  const api=await browser.newContext();
  const quiz={title:'Knockout check',questions:Array.from({length:5},(_,i)=>({type:'boolean',prompt:'Knockout question '+(i+1),correct:0}))};
  const created=await api.request.post(site+'/api/rooms',{data:{mode:'knockout',category:'mixed',format:'choice',count:5,seconds:0,customQuiz:quiz}});
  assert.equal(created.status(),201,await created.text());
  const {code,host}=await created.json();
  const players={};
  for(const name of ['Ada','Bo','Cy','Dee']) players[name]=await (await api.request.post(site+'/api/rooms/'+code+'/join',{data:{name}})).json();
  const snap=async key=>(await api.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':key}})).json();
  const advance=async()=>{const s=await snap(host);const r=await api.request.post(site+'/api/rooms/'+code+'/advance',{headers:{'x-game-key':host},data:{game:s.game,phase:s.phase,index:s.index,lobbyVersion:s.lobbyVersion}});assert.ok(r.ok(),await r.text());};
  const answer=async(name,option)=>{const s=await snap(players[name].key);await api.request.post(site+'/api/rooms/'+code+'/answer',{headers:{'x-game-key':players[name].key},data:{game:s.game,index:s.index,option}});};
  const open=async(key,isHost,options)=>{const ctx=await browser.newContext(options);await ctx.addInitScript(({code,key,isHost})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:isHost})),{code,key,isHost});const p=await ctx.newPage();watch(p);await p.goto(site,{waitUntil:'domcontentloaded'});return p;};
  const tv=await open(host,true,{viewport:{width:1280,height:720}});
  const bo=await open(players.Bo.key,false,{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  // The TV's question may start on the introduction page: go on until it is up.
  for(let i=0;i<6&&(await snap(host)).phase!=='question';i++) await advance();
  await tv.locator('.game[data-phase="question"]').waitFor();
  await bo.locator('.game[data-phase="question"]').waitFor();
  assert.equal(await tv.locator('.hearts-show, .hearts-line').count(),0,'the question has the TV to itself');
  assert.equal(await bo.locator('.ko-phone-hearts .pixel-heart[data-heart="full"]').count(),3,'a phone shows its own three hearts');
  const wrong={1:['Bo','Cy'],2:['Bo','Dee'],3:['Bo','Dee']};
  const names=()=>tv.locator('.hearts-line > li .ko-name').allTextContents();
  for(const round of [1,2,3,4]){
    const playing=round<4?['Ada','Bo','Cy','Dee']:['Ada','Cy','Dee'];
    for(const name of playing) await answer(name,wrong[round]?.includes(name)?1:0);
    // Everybody in may close the question by itself; otherwise the host does.
    if((await snap(host)).phase==='question') await advance();
    await tv.locator('.game[data-phase="hearts"] .hearts-show').waitFor();
    const shown=await snap(host),phone=await snap(players.Ada.key);
    assert.equal(shown.phase,'hearts');
    for(const state of [shown,phone]){
      assert.equal(state.question?.correct,undefined,'the hearts come before the answer');
    }
    assert.equal(phone.hearts,undefined,'phones never get everyone’s hearts');
    assert.equal(await tv.locator('.answer.correct, .answers').count(),0,'no answer is on the TV yet');
    assert.deepEqual(await names(),playing,'everyone who was still in, and nobody who was already out');
    assert.equal(await tv.locator('.hearts-line > li[data-lost]').count(),wrong[round]?.length??0,`round ${round}: a heart for each wrong answer`);
    if(round===1){
      assert.equal(await tv.locator('.hearts-line > li').first().locator('.pixel-heart').count(),3,'three hearts each');
      assert.equal(await tv.locator('.hearts-hold').isVisible(),true,'the TV holds its breath first');
      assert.equal(await tv.locator('.hearts-told').isVisible(),false,'and does not say who lost one');
    }
    if(round===3) await tv.screenshot({path:'browser-screenshots/knockout-1-drumroll.png'});
    if(round<4){
      await tv.locator('.pixel-heart.is-shattering').first().waitFor({timeout:6000});
      if(round===3) await tv.screenshot({path:'browser-screenshots/knockout-2-shatter.png'});
    }
    if(round===3){
      await tv.locator('.hearts-line > li.is-ko').waitFor({timeout:6000});
      assert.deepEqual(await tv.locator('.hearts-line > li.is-ko .ko-name').allTextContents(),['Bo'],'only Bo is knocked out');
      await tv.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.hearts-line > li.is-ko .ko-x')).opacity)===1,null,{timeout:4000});
      await tv.screenshot({path:'browser-screenshots/knockout-3-ko.png'});
      await bo.locator('.hearts-phone h1 .hearts-told',{hasText:'You’re knocked out!'}).waitFor({timeout:6000});
      await bo.screenshot({path:'browser-screenshots/knockout-phone.png'});
    }
    await tv.locator('.hearts-show:not([data-stage="hold"]) .hearts-told').waitFor({timeout:8000});
    assert.equal(await tv.locator('.hearts-told').textContent(),['2 hearts broken','2 hearts broken','Bo is knocked out!','Every heart is safe!'][round-1]);
    if(round===4) await tv.screenshot({path:'browser-screenshots/knockout-4-safe.png'});
    // The answers follow by themselves once the hearts have been read.
    await tv.locator('.game[data-phase="reveal"] .answer.correct').first().waitFor({timeout:9000});
    assert.equal((await snap(players.Ada.key)).question.correct,0,'then everyone gets the answer');
    if(round<4){
      for(let i=0;i<4&&(await snap(host)).phase!=='question';i++) await advance();
      await tv.locator('.game[data-phase="question"]').waitFor();
      if(round===1) assert.equal(await bo.locator('.ko-phone-hearts .pixel-heart[data-heart="full"]').count(),2,'Bo’s phone keeps the two that are left');
    }
  }
  // Hearts decide this game: no points are kept or shown.
  const end=await snap(host);
  assert.deepEqual(end.players.map(player=>[player.name,player.lives]).sort(),[['Ada',3],['Bo',0],['Cy',2],['Dee',1]]);
  for(const page of [tv,bo]) assert.doesNotMatch(await page.locator('.game').innerText(),/\b(pts|points)\b/i,'Knockout has no points');
  console.log('PASS: the hearts break one by one before the answer is shown, Bo is knocked out with an X and gone from the next scene, and nobody has points');
  assert.deepEqual(errors,[],'no console errors');
}finally{await browser.close();}
