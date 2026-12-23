// The voices are off since 23 December 2026 (owner: no voice-overs). Until they come back this check proves that none is
// offered, fetched or waited for (voices-off.mjs); everything below runs again once voicesOn in public/voices.js is true.
// Host reactions: with Sound on, Max or Poppy reacts on the TV when nobody
// gets a question right, and announces the final question. Sound off: silent.
import {whileVoicesAreOff} from './voices-off.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';
import {soundOn} from './sound-on.mjs';
await whileVoicesAreOff('host-reactions');

const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
const errors=[];
const streams=new AbortController();
try{
  const api=await browser.newContext();
  const quiz={title:'Reactions',questions:Array.from({length:3},(_,i)=>({type:'boolean',prompt:'Reaction question '+(i+1),correct:0}))};
  const run=async loudRoom=>{
    const {code,host}=await (await api.request.post(site+'/api/rooms',{data:{mode:'classic',category:'mixed',count:3,seconds:0,customQuiz:quiz}})).json();
    const players=[];for(const name of ['Ada','Bo','Cy'])players.push(await (await api.request.post(site+'/api/rooms/'+code+'/join',{data:{name}})).json());
    await keepTestSeatsOnline(site,code,players,streams.signal);
    const snap=async()=>(await api.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':host}})).json();
    const advance=async()=>{const s=await snap();const response=await api.request.post(site+'/api/rooms/'+code+'/advance',{headers:{'x-game-key':host},data:{game:s.game,phase:s.phase,index:s.index,lobbyVersion:s.lobbyVersion}});assert.equal(response.status(),204,await response.text());};
    const ctx=await browser.newContext({viewport:{width:1280,height:720}});
    await ctx.addInitScript(({code,host})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key:host,host:true})),{code,host});
    // The hosts' words are only on screen with subtitles on; these checks read them there.
    await ctx.addInitScript(()=>localStorage.setItem('jambaloop-subtitles','1'));
    const tv=await ctx.newPage();tv.on('pageerror',e=>errors.push(e.message));
    // Sound is on unless it was turned off, so the quiet room turns it off.
    if(!loudRoom)await ctx.addInitScript(()=>sessionStorage.setItem('jambaloop-sound','0'));
    await tv.goto(site,{waitUntil:'domcontentloaded'});await tv.locator('[data-action="sound"]').waitFor({timeout:15000});
    if(loudRoom)await soundOn(tv);
    await advance();await tv.locator('.game[data-phase="question"]').waitFor();
    for(const p of players){const s=await snap();await api.request.post(site+'/api/rooms/'+code+'/answer',{headers:{'x-game-key':p.key},data:{game:s.game,index:s.index,option:1}});}
    await advance();await tv.locator('.answers .answer.correct.is-flare').waitFor({timeout:8000});
    return {tv,advance};
  };
  const loud=await run(true);
  // Since 1 December the hosts may open question one with a kick-off line first; the reaction waits its turn in
  // the queue (no overlapping audio), so wait for it rather than reading the first caption.
  await loud.tv.waitForFunction(()=>/Nobody got that one|Not a single one|clean sweep/i.test(document.querySelector('.duo-caption')?.innerText??''),null,{timeout:25000});
  console.log('PASS: a host reacts when nobody is right');
  await loud.tv.locator('.duo-caption').waitFor({state:'detached',timeout:15000});
  await loud.advance();await loud.advance();await loud.advance();
  await loud.tv.waitForFunction(()=>/Reaction question 3/.test(document.body.innerText),null,{timeout:8000});
  await loud.tv.locator('.duo-caption').waitFor({timeout:6000});
  assert.match(await loud.tv.locator('.duo-caption').innerText(),/Last question|Final question/i);
  console.log('PASS: the final question is announced');
  const quiet=await run(false);
  await quiet.tv.waitForTimeout(3500);
  assert.equal(await quiet.tv.locator('.duo-caption').count(),0,'Sound off: no reactions');
  console.log('PASS: silent when Sound is off');
  assert.deepEqual(errors,[],'no page errors');
}finally{streams.abort();await browser.close();}
