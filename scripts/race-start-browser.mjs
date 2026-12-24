// Race start on the TV: every player has a lane from the first moment, nobody moves on the grid, and then the lanes
// follow the server. A TV that joins part-way through is put where the race has got to.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const presence=new AbortController(),errors=[];
try{
  const api=await browser.newContext();
  const made=await api.request.post(site+'/api/rooms',{data:{mode:'quizrace',raceStyle:'symbols',category:'mixed',count:5,seconds:0,format:'choice',raceLength:'long'}});
  assert.equal(made.status(),201);const {code,host}=await made.json(),url=site+'/api/rooms/'+code;
  for(const name of ['Ada','Bo']){
    const joined=await api.request.post(url+'/join',{data:{name}});assert.equal(joined.status(),201);const p=await joined.json();
    const live=await fetch(url+'/live',{headers:{'x-game-key':p.key},signal:presence.signal});assert.equal(live.status,200);
  }
  const open=async()=>{
    const ctx=await browser.newContext({viewport:{width:1280,height:720}});
    await ctx.addInitScript(({code,host})=>{
      sessionStorage.setItem('quizmas-session',JSON.stringify({code,key:host,host:true}));
      sessionStorage.setItem('jambaloop-welcomed',code);
      sessionStorage.setItem('jambaloop-screen','tv');
      // What is really on the screen, once a frame.
      window.raceFrames=[];
      const shift=node=>Number(/translate3d\(([\d.]+)%/.exec(node.style.transform)?.[1]??0);
      const look=()=>{
        const phase=document.querySelector('.game')?.dataset.phase;
        if(/^race/.test(phase??'')){
          const lanes=[...document.querySelectorAll('.dash-lanes .dash-lane')];
          window.raceFrames.push({phase,lanes:lanes.filter(lane=>lane.getBoundingClientRect().height>0).length,cars:lanes.map(lane=>shift(lane.querySelector('.dash-car')))});
        }
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    },{code,host});
    const tv=await ctx.newPage();tv.on('pageerror',e=>errors.push(e.message));
    await tv.goto(site,{waitUntil:'domcontentloaded'});
    await tv.locator('.game[data-mode="quizrace"]').waitFor({timeout:15000});
    return tv;
  };
  const tv=await open();
  const lobby=await (await api.request.get(url,{headers:{'x-game-key':host}})).json();
  const start=await api.request.post(url+'/advance',{headers:{'x-game-key':host},data:{game:lobby.game,phase:lobby.phase,index:lobby.index,lobbyVersion:lobby.lobbyVersion}});
  assert.equal(start.status(),204);
  await tv.waitForFunction(()=>window.raceFrames.some(f=>f.phase==='race'&&f.cars.length===2&&f.cars.every(x=>x>.3)),null,{timeout:20000});
  const frames=await tv.evaluate(()=>window.raceFrames);
  const grid=frames.filter(f=>f.phase==='race-countdown');
  assert.ok(grid.length>=10,'the countdown was on the screen: '+grid.length+' frames');
  assert.ok(frames.every(f=>f.lanes===2),'both lanes are drawn in every frame of the race, the first included');
  assert.ok(grid.every(f=>f.cars.every(x=>x===0)),'nobody moves on the starting grid');
  const racing=frames.filter(f=>f.phase==='race').map(f=>f.cars[0]);
  assert.ok(new Set(racing).size>10,'the karts slide between the server’s updates: '+new Set(racing).size+' places drawn');
  assert.ok(racing.every((x,i)=>i===0||x>=racing[i-1]-.5),'and never jump back');
  console.log('PASS: two lanes from the first frame; all '+grid.length+' countdown frames stand still; then the karts slide');
  const late=await open();
  await late.locator('.dash-lanes').waitFor({timeout:15000});
  await late.waitForFunction(()=>window.raceFrames.at(-1)?.cars.every(x=>x>.3),null,{timeout:10000});
  const seen=await late.evaluate(()=>window.raceFrames.at(-1).cars[0]),state=await (await api.request.get(url,{headers:{'x-game-key':host}})).json();
  const server=100*state.race.racers.find(r=>r.name==='Ada').distance/state.race.length;
  assert.ok(Math.abs(seen-server)<4,'a TV that joins late shows where the race is: '+seen+' of '+server);
  assert.equal(await late.locator('canvas').count(),0);
  assert.deepEqual(await late.evaluate(()=>performance.getEntriesByType('resource').map(entry=>entry.name).filter(name=>/three|\.glb/.test(name))),[],'and loads no 3D library or model');
  console.log('PASS: a TV that joins part-way through starts from where the race has got to');
  assert.deepEqual(errors,[]);
}finally{presence.abort();await browser.close();}
