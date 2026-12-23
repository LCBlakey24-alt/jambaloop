// Symbol Dash power-ups on a phone: a boost armed for the next symbol, and shoves that
// only land when a rival is alongside. The TV sounds the hit (and its commentator calls it, once the voices are back).
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {soundOn} from './sound-on.mjs';
import {voicesOn} from '../public/voices.js';
const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
const errors=[];
// Which sound effects the TV really plays: each recording is known by the file it was read from.
function hearHits(){
  window.hits=[];
  const names=new WeakMap(),read=Response.prototype.arrayBuffer,decode=BaseAudioContext.prototype.decodeAudioData,start=AudioBufferSourceNode.prototype.start;
  Response.prototype.arrayBuffer=async function(){const data=await read.call(this);names.set(data,new URL(this.url).pathname);return data;};
  BaseAudioContext.prototype.decodeAudioData=async function(data,...rest){const name=names.get(data),buffer=await decode.call(this,data,...rest);names.set(buffer,name);return buffer;};
  AudioBufferSourceNode.prototype.start=function(...rest){window.hits.push(names.get(this.buffer));return start.apply(this,rest);};
}
const presence=new AbortController();
try{
  const api=await browser.newContext();
  const {code,host}=await (await api.request.post(site+'/api/rooms',{data:{mode:'quizrace',category:'mixed',count:5,seconds:0,format:'choice',raceLength:'long',raceQuestionSeconds:0}})).json();
  const players=[];for(const name of ['Ada','Bo'])players.push(await (await api.request.post(site+'/api/rooms/'+code+'/join',{data:{name}})).json());
  const snap=async key=>(await api.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':key}})).json();
  const open=async(key,isHost,options)=>{const ctx=await browser.newContext(options);await ctx.addInitScript(({code,key,isHost})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:isHost})),{code,key,isHost});if(isHost)await ctx.addInitScript(hearHits);const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(site,{waitUntil:'domcontentloaded'});return p;};
  // Keep the second kart in this room while the graphical clients load.
  const boLive=await fetch(site+'/api/rooms/'+code+'/live',{headers:{'x-game-key':players[1].key},signal:presence.signal});
  assert.equal(boLive.status,200);
  const tv=await open(host,true,{viewport:{width:1280,height:720},reducedMotion:'reduce'});
  // Record public UI events before the race. Reading the current caption after
  // three other assertions loses short voice lines on faster hosted machines.
  // The hosts' words are only on screen with subtitles on.
  await tv.evaluate(()=>localStorage.setItem('jambaloop-subtitles','1'));
  await tv.evaluate(()=>{
    window.racePowerCalls={start:0,ram:false,shield:false};
    new MutationObserver(()=>{
      const caption=document.querySelector('.duo-caption[data-host="vince"]');
      const text=caption?.textContent??'';
      if(!window.racePowerCalls.start && /away we go|they.re off/i.test(text))window.racePowerCalls.start=performance.now();
      if(/big hit|shunted|little bump/i.test(text))window.racePowerCalls.ram=true;
      const lane=document.querySelector('.dash-lane[data-shielded]');
      if(lane&&getComputedStyle(lane.querySelector('.dash-shield')).display!=='none')window.racePowerCalls.shield=lane.querySelector('.dash-name').textContent;
      const hit=document.querySelector('.dash-lane[data-shoved] .dash-name');
      if(hit)window.racePowerCalls.shoved=hit.textContent;
    }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['data-shielded','data-shoved']});
  });
  await soundOn(tv);
  const phone=await open(players[0].key,false,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const s=await snap(host);
  await api.request.post(site+'/api/rooms/'+code+'/advance',{headers:{'x-game-key':host},data:{game:s.game,phase:s.phase,index:s.index,lobbyVersion:s.lobbyVersion}});
  const ram=phone.locator('.race-power.is-ram'); const boost=phone.locator('.race-power.is-boost');
  await ram.waitFor({timeout:20000});
  await phone.waitForFunction(()=>!document.querySelector('.race-power.is-ram')?.disabled,null,{timeout:15000});
  assert.match(await ram.innerText(),/3 left/);
  assert.match(await phone.locator('.dash-near-row[data-target]').innerText(),/Bo/,'side by side off the line: Bo is marked as the one a shove would hit');
  await phone.screenshot({path:'browser-screenshots/race-powers-phone.png'});
  // Race commentary intentionally leaves five seconds after a call before a hit
  // can be announced. The opening line must also have left the narration channel.
  if(voicesOn)await tv.waitForFunction(()=>window.racePowerCalls.start>0 &&
    performance.now()-window.racePowerCalls.start>=5000 && !document.querySelector('.duo-caption'),null,{timeout:30000});
  const before=await tv.evaluate(()=>window.hits.length);
  await ram.click();
  await phone.waitForFunction(()=>/2 left/.test(document.querySelector('.race-power.is-ram')?.innerText??''),null,{timeout:8000});
  assert.equal((await snap(players[0].key)).race.own.rams,2);
  assert.equal((await snap(players[1].key)).race.own.rammedBy,'Ada','Bo is told who shoved them');
  await tv.waitForFunction(from=>window.hits.slice(from).some(name=>/\/audio\/sfx\/wrong\.mp3$/.test(name)),before,{timeout:12000});
  await tv.waitForFunction(()=>window.racePowerCalls.shoved==='Bo',null,{timeout:12000});
  if(voicesOn)await tv.waitForFunction(()=>window.racePowerCalls.ram,null,{timeout:12000});
  else assert.deepEqual([await tv.locator('.duo-caption').count(),await tv.evaluate(()=>window.racePowerCalls.start)],[0,0],'and nobody comments while the voices are off');
  console.log('PASS: Ada shoves Bo from her phone; Bo is slowed and told; the TV shows and sounds the hit'+(voicesOn?' and Vince calls it':''));
  // Every tap redraws the phone. The notes under the powers must be there in every frame, not only after the next update.
  await phone.evaluate(()=>{
    window.blankNotes=0;window.noteFrames=0;
    const look=()=>{const notes=[...document.querySelectorAll('.race-power [data-power-note]')];if(notes.length){window.noteFrames++;if(notes.some(note=>!note.textContent))window.blankNotes++;}window.noteWatch=requestAnimationFrame(look);};
    look();
  });
  for(let tap=0;tap<4;tap++){
    const id=await phone.locator('.race-question').getAttribute('data-question-id');
    await phone.locator('.race-symbol-tile:enabled').first().click();
    await phone.waitForFunction(id=>document.querySelector('.race-question')&&document.querySelector('.race-question').dataset.questionId!==id,id,{timeout:8000});
  }
  const notes=await phone.evaluate(()=>{cancelAnimationFrame(window.noteWatch);return {blank:window.blankNotes,frames:window.noteFrames};});
  assert.ok(notes.frames>10);assert.equal(notes.blank,0,'the power notes never blink after a tap: '+JSON.stringify(notes));
  console.log('PASS: the notes under the powers stay put while the player taps');
  // The boost is armed for the next symbol, and stays armed until that symbol is tapped.
  await boost.click();
  await phone.waitForFunction(()=>document.querySelector('.race-power.is-boost')?.disabled&&/ARMED/.test(document.querySelector('.race-power.is-boost').innerText),null,{timeout:8000});
  const armed=await snap(players[0].key);
  assert.equal(armed.race.own.armed,true);
  assert.equal(armed.race.own.boosts,1,'one of the two boosts is spent');
  assert.equal((await snap(host)).race.racers.find(r=>r.name==='Ada').armed,true,'the TV knows');
  console.log('PASS: the boost arms for the next symbol');
  // Shield: once per race, and it counts down on the button.
  const shield=phone.locator('.race-power.is-shield');
  assert.match(await shield.innerText(),/Blocks for 6s/);
  await shield.click();
  await phone.waitForFunction(()=>/Up · \d+s/.test(document.querySelector('.race-power.is-shield')?.innerText??''),null,{timeout:8000});
  assert.equal((await snap(players[0].key)).race.own.shields,0);
  await tv.waitForFunction(()=>window.racePowerCalls.shield==='Ada',null,{timeout:8000});
  console.log('PASS: the shield goes up from the phone and shows round her kart on the TV');
  const size=await phone.evaluate(()=>({doc:document.documentElement.scrollWidth,view:innerWidth}));assert.ok(size.doc<=size.view+1,'no sideways scroll');
  assert.deepEqual(errors,[],'no page errors');
}finally{presence.abort();await browser.close();}
