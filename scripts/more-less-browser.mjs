import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {fullResults} from './settings-helpers.mjs';
import {comparisons} from '../more-less-bank.js';

const site=process.env.SITE||'http://127.0.0.1:32776';
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox']});
const errors=[];
const api=async(path,key,data)=>{
  const r=await fetch(site+'/api/rooms'+path,{method:data?'POST':'GET',headers:{'content-type':'application/json',...(key&&{'x-game-key':key})},body:data&&JSON.stringify(data)});
  assert.ok(r.ok,await r.clone().text());
  return r.status===204?null:r.json();
};
await mkdir('browser-screenshots',{recursive:true});
try {
 for (const [style,tier,levels] of [['points','regular',[3,4]],['points','easy',[1,2]],['elimination','easy',[1,2]],['points','medium',[3,4]],['points','hard',[5,6]]]) {
  const {code,host}=await api('',null,{mode:'moreless',moreLessStyle:style,category:'mixed',format:'choice',count:3,seconds:0});
  const path='/'+code;
  async function screen(key,isHost) {
   const page=await browser.newPage({viewport:isHost?{width:1280,height:720}:{width:390,height:844},isMobile:!isHost,hasTouch:!isHost,reducedMotion:'reduce'});
   page.on('pageerror',error=>errors.push(error.message));
   await page.addInitScript(({code,key,isHost})=>{
    sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:isHost}));
    sessionStorage.setItem('jambaloop-welcomed',code);
   },{code,key,isHost});
   await page.goto(site+'/?room='+code);
   return page;
  }
  const tv=await screen(host,true);
  const seats=[];
  for(const name of ['Alex','Morgan','Jo']){
   const {key}=await api(path+'/join',null,{name});
   seats.push({key,page:await screen(key,false)});
  }
  assert.equal((await api(path,host)).moreLessDifficulty,'regular','Every fresh quick-start room defaults to Regular');
  // Exercise the captain's actual phone settings, including reopening them.
  const captain=seats[0].page;
  await captain.locator('[data-action="configure"]').click();
  const select=captain.locator('select[name="moreLessDifficulty"]');
  await select.waitFor({state:'visible'});
  assert.equal(await select.inputValue(),'regular');
  assert.deepEqual(await select.locator('option').allTextContents(),['Regular · close calls 3–4','Easy · levels 1–2','Medium · mixed 3–4','Hard · levels 5–6']);
  await select.selectOption(tier);
  await captain.getByRole('button',{name:'Save settings',exact:true}).click();
  await captain.locator('#configure-form').waitFor({state:'hidden'});
  assert.equal((await api(path,host)).moreLessDifficulty,tier);
  await captain.locator('[data-action="configure"]').click();
  assert.equal(await select.inputValue(),tier,'Selected tier survives reopening settings');
  await captain.getByRole('button',{name:'Save settings',exact:true}).click();
  await captain.locator('#configure-form').waitFor({state:'hidden'});
  let s=await api(path,host);
  await api(path+'/advance',host,{phase:'lobby',game:s.game,index:0,lobbyVersion:s.lobbyVersion});
  const rounds=style==='points'?3:1;
  for(let i=0;i<rounds;i++) {
   await tv.getByRole('button',{name:'Reveal answer'}).waitFor();
   s=await api(path,host);
   assert.equal(s.moreLessDifficulty,tier);
   assert.ok(levels.includes(s.party.difficulty),`${tier} only serves its chosen levels`);
   if (tier==='regular') assert.equal(s.party.difficulty,3+i%2,'fresh Regular starts at 3 and alternates with 4');
   const q=comparisons.find(item=>item.id===s.party.id);
   const values=q.options.map(item=>item.value);
   const wanted=q.direction==='less'?Math.min(...values):Math.max(...values);
   const choice=s.party.options.indexOf(q.options.find(item=>item.value===wanted).label);
   if(i===0 && style==='points')await tv.screenshot({path:`browser-screenshots/more-less-${tier}-tv.png`});
   for(const [seatIndex,seat] of seats.entries()) {
    const buttons=seat.page.locator('[data-action="moreless-vote"]');
    await buttons.first().waitFor();
    assert.equal(await seat.page.getByText('undefined',{exact:true}).count(),0,'Phone phase label is present');
    // A live answer-count update may replace the buttons between separate
    // locator calls. Measure the complete pair in one browser task, without
    // retaining a handle that can detach before its bounding box is read.
    const measure=()=>buttons.evaluateAll(nodes=>({
     width:innerWidth,height:innerHeight,
     boxes:nodes.map(node=>{
      const {left,top,right,bottom,width,height}=node.getBoundingClientRect();
      return {left,top,right,bottom,width,height};
     }),
    }));
    const fits=({boxes,width,height})=>boxes.length===2&&boxes.every(box=>box.width>0 && box.height>0 &&
     box.left>=0 && box.top>=0 && box.right<=width && box.bottom<=height);
    let fit=await measure();
    // A new question slides in and its fonts may still be arriving, so give the phone two seconds to settle.
    for(let tries=0;tries<20&&!fits(fit);tries++) { await seat.page.waitForTimeout(100); fit=await measure(); }
    assert.equal(fit.boxes.length,2,'Both answer controls are present');
    assert.ok(fits(fit),'Each answer has a positive size and fits completely on the phone: '+JSON.stringify(fit));
    if(i===0 && style==='points' && seatIndex===0)await seat.page.screenshot({path:`browser-screenshots/more-less-${tier}-phone.png`});
    await buttons.nth(style==='elimination'&&seatIndex>0?1-choice:choice).click();
   }
   // On the TV the right answer's podium rises and the other sinks and greys (23 December 2026); phones say CORRECT.
   await tv.locator('.moreless-option.is-correct').waitFor();
   assert.equal(await tv.locator('.moreless-option.is-correct > strong').textContent(),s.party.options[choice]);
   await tv.waitForFunction(()=>{
    const [right,wrong]=['.is-correct',':not(.is-correct)'].map(which=>document.querySelector('.moreless-option'+which));
    return right.getBoundingClientRect().height>wrong.getBoundingClientRect().height*1.3&&getComputedStyle(right).backgroundColor!==getComputedStyle(wrong).backgroundColor;
   },null,{timeout:8000});
   await seats[0].page.getByText('CORRECT',{exact:true}).waitFor();
   await tv.getByRole('button',{name:i===rounds-1?'Final results':'Next question'}).click();
  }
  assert.equal(await (await fullResults(tv)).count(),seats.length,'everyone is on the TV’s last page');
  s=await api(path,host);
  assert.equal(s.phase,'finished');
  assert.equal(s.players[0].score,rounds*100);
  for(const page of [tv,...seats.map(seat=>seat.page)]) await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: More or Less Regular quick start, phone tier settings and persistence, all four settings, points and elimination on TV and phone');
} finally {await browser.close();}
