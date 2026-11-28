// Symbol Dash on a phone and a TV: tap the match (a shape, a number or a letter), the grid reshuffles,
// the kart speeds up on TV, and the driver's-eye view leaves the entire grid usable.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {touchRaceAnswer} from './race-touch-test.mjs';
const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('browser-screenshots',{recursive:true});
const errors=[];
const simulatorPresence=new AbortController();
try{
  const api=await browser.newContext();
  const bad=await api.request.post(site+'/api/rooms',{data:{mode:'quizrace',category:'mixed',count:5,seconds:0,format:'choice',raceStyle:'karts'}});
  assert.equal(bad.status(),400,'an unknown race type is refused');
  const {code,host}=await (await api.request.post(site+'/api/rooms',{data:{mode:'quizrace',category:'mixed',count:5,seconds:0,format:'choice',raceLength:'long',raceStyle:'symbols',raceDifficulty:'medium'}})).json();
  const players=[];for(const name of ['Ada','Bo','Cy'])players.push(await (await api.request.post(site+'/api/rooms/'+code+'/join',{data:{name}})).json());
  // API racers stay connected while the TV and phone compile their first 3D scenes.
  for(const player of players.slice(1)) {
    const stream=await fetch(site+'/api/rooms/'+code+'/live',{
      headers:{'x-game-key':player.key},signal:simulatorPresence.signal,
    });
    assert.equal(stream.status,200);
  }
  const snap=async key=>(await api.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':key}})).json();
  const open=async(key,isHost,options)=>{const ctx=await browser.newContext(options);await ctx.addInitScript(({code,key,isHost})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:isHost})),{code,key,isHost});const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(site,{waitUntil:'domcontentloaded'});return p;};
  // Drive on the phone before opening the live TV. A software GPU can take
  // several question deadlines to build the TV's first full circuit.
  const phone=await open(players[0].key,false,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await phone.locator('.game.player-only').waitFor();
  const s=await snap(host);
  const started=await api.request.post(site+'/api/rooms/'+code+'/advance',{headers:{'x-game-key':host},data:{game:s.game,phase:s.phase,index:s.index,lobbyVersion:s.lobbyVersion}});
  assert.equal(started.status(),204,await started.text());
  await phone.locator('.race-symbol-grid [data-action="race-answer"]').first().waitFor({timeout:30000});
  assert.equal(await phone.locator('.race-symbol-grid [data-action="race-answer"]').count(),9,'a medium grid has nine squares');
  assert.equal(await phone.locator('[data-action="race-pass"]').count(),0);
  const driver=phone.locator('.race-driver-view[data-race3d="ready"] > canvas');
  await driver.waitFor({timeout:20000});
  const initialCanvas=await driver.elementHandle();
  // Select the server's actual target on the current grid. Wait for its POST
  // before reading the next state. Each accepted input must be counted exactly once.
  const chooseSymbol = correct => async id => {
    const {question}=(await snap(players[0].key)).race.own;
    if(question?.id!==id)return null;
    const {target,tiles}=question.symbols;
    const match=tiles.indexOf(target);
    assert.ok(match>=0);
    return {index:correct?match:(match+1)%tiles.length,kind:target.split(':')[0]};
  };
  let previous, hits=0;
  const kinds=new Set();
  while(hits<8 || (kinds.size<2 && hits<24)){
    const tap=await touchRaceAnswer(phone,chooseSymbol(true),previous);
    previous=tap.id;hits++;kinds.add(tap.kind);
  }
  assert.ok(await initialCanvas.evaluate(canvas=>canvas===document.querySelector('.race-driver-view canvas')),'new symbol questions retain the WebGL canvas');
  assert.ok(kinds.size>=2,'grids change between shapes, numbers and letters: '+[...kinds]);
  const after=await snap(players[0].key);
  assert.equal(after.race.own.correct,hits,'the server counts every right touch');
  assert.equal(after.race.racers[0].name,'Ada','tapping correctly puts Ada in front');
  await touchRaceAnswer(phone,chooseSymbol(false),previous);
  await phone.waitForFunction(()=>document.querySelector('[data-race-speed]')?.textContent==='SLOWED',null,{timeout:8000});
  assert.equal((await snap(players[0].key)).race.own.wrong,1);
  await phone.locator('.race-symbol-round[data-question-id]').waitFor();
  await phone.screenshot({path:'browser-screenshots/symbol-race-phone.png'});
  const size=await phone.evaluate(()=>({doc:document.documentElement.scrollWidth,view:innerWidth}));assert.ok(size.doc<=size.view+1,'no sideways scroll');
  // The grid and powers fit a small phone without the grid being pushed off screen.
  await phone.setViewportSize({width:360,height:640});
  await phone.locator('.race-symbol-grid [data-action="race-answer"]').first().waitFor({timeout:8000});
  const fit=await phone.evaluate(()=>{const g=document.querySelector('.race-symbol-grid').getBoundingClientRect();return {top:g.top,bottom:g.bottom,height:innerHeight};});
  await phone.screenshot({path:'browser-screenshots/symbol-race-phone-small.png'});
  assert.ok(fit.top>=0&&fit.bottom<=fit.height+1,'the whole grid is on screen at 360x640: '+JSON.stringify(fit));
  // The TV joins this same in-progress room. Pause using its normal host API
  // so shader compilation on a software renderer cannot finish the race first.
  const live=await snap(host);
  assert.equal(live.phase,'race');
  const paused=await api.request.post(site+'/api/rooms/'+code+'/pause',{headers:{'x-game-key':host},
    data:{game:live.game,phase:live.phase,index:live.index,clockVersion:live.clockVersion,paused:true}});
  assert.equal(paused.status(),204);
  const tv=await open(host,true,{viewport:{width:1280,height:720},deviceScaleFactor:0.75,reducedMotion:'reduce'});
  await tv.bringToFront();
  const broadcast=tv.locator('.race-broadcast');
  await broadcast.waitFor({timeout:30000});
  assert.match(await broadcast.locator('.eyebrow').innerText(),/SYMBOL DASH/i);
  const tvCanvas=broadcast.locator('.race-track-wrap[data-race3d="ready"] canvas');
  await tvCanvas.waitFor({timeout:45000});
  assert.ok(await tvCanvas.evaluate(canvas=>Boolean(canvas.getContext('webgl2'))),'TV also uses real WebGL');
  assert.match(await broadcast.locator('.race-rank-row').filter({hasText:'Ada'}).innerText(),/1/);
  await tv.screenshot({path:'browser-screenshots/symbol-race-tv.png'});
  assert.deepEqual(errors,[],'no page errors');
  console.log('PASS: Symbol Dash: nine-tile grids of shapes, numbers and letters, a new grid on every tap, right taps lead, a wrong tap slows, and the compact phone viewport survives grid changes');
}finally{simulatorPresence.abort();await browser.close();}
