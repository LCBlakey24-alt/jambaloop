// The action replay, asked for after a race: the TV plays the whole race back in the same lanes, at race
// speed; phones point at the TV; the captain can skip it and the TV can watch it again.
// Starts its own server with very short races (RACE_LENGTH_SCALE), so it does not need the shared test server.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {replayRacers,replayTimeline} from '../public/race-replay.js';
import {chromium} from 'playwright';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';
const port=process.env.REPLAY_PORT||'32012';
const site='http://127.0.0.1:'+port;
// The first replay is held at chosen moments of the recording so that what the lanes draw can be compared with it.
// Physics, network timers, animation frames and the second replay run normally.
const startWall = Date.now();
function installReplayClock(initial) {
  const realNow = Date.now.bind(Date);
  let held = initial;
  let offset = 0;
  Date.now = () => held ?? realNow() + offset;
  globalThis.setReplayWall = value => {
    if (value === null) offset = Date.now() - realNow();
    held = value;
  };
}
const preloader = `(${installReplayClock})(${startWall});
  process.on('message', ({value}) => { setReplayWall(value); process.send({value}); });`;
const server=spawn(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(preloader),'server.js'],{
  cwd:new URL('..',import.meta.url).pathname,env:{...process.env,PORT:port,PUBLIC_URL:'',RACE_LENGTH_SCALE:'0.08'},
  stdio:['ignore','pipe','inherit','ipc'],
});
process.once('exit',()=>server.kill());
await once(server.stdout,'data',{signal:AbortSignal.timeout(15000)});
server.stdout.resume();
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
const connections=new AbortController();
try{
  const api=await browser.newContext();
  const {code,host}=await (await api.request.post(site+'/api/rooms',{data:{mode:'quizrace',category:'mixed',count:5,seconds:0,format:'choice',raceLength:'medium',raceStyle:'symbols',raceDifficulty:'easy'}})).json();
  const players=[];for(const name of ['Ada','Bo','Cy'])players.push(await (await api.request.post(site+'/api/rooms/'+code+'/join',{data:{name}})).json());
  const snap=async key=>(await api.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':key}})).json();
  const open=async(key,isHost,options)=>{const ctx=await browser.newContext(options);await ctx.addInitScript(installReplayClock,startWall);await ctx.addInitScript(({code,key,isHost})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:isHost})),{code,key,isHost});const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(site,{waitUntil:'domcontentloaded'});return p;};
  const tv=await open(host,true,{viewport:{width:1280,height:720}});
  const captainKey=(await Promise.all(players.map(async p=>((await snap(p.key)).isCaptain?p.key:undefined)))).find(Boolean);
  const phone=await open(captainKey,false,{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await keepTestSeatsOnline(site,code,players.filter(player => player.key !== captainKey),connections.signal);
  const s=await snap(host);
  await api.request.post(site+'/api/rooms/'+code+'/advance',{headers:{'x-game-key':host},data:{game:s.game,phase:s.phase,index:s.index,lobbyVersion:s.lobbyVersion}});
  // Ada taps every right tile, Bo every other one, Cy sits still: a race with a winner and a straggler.
  let state;
  for(let i=0;i<600;i++){
    state=await snap(host);
    if(['finished'].includes(state.phase))break;
    for(const [index,player] of players.entries()){
      if(index===2)continue;
      const q=(await snap(player.key)).race?.own?.question;
      if(state.phase!=='race'||!q?.symbols)continue;
      const right=q.symbols.tiles.indexOf(q.symbols.target);
      const option=index===0||i%2?right:(right+1)%q.symbols.tiles.length;
      await api.request.post(site+'/api/rooms/'+code+'/race-answer',{headers:{'x-game-key':player.key},data:{game:1,questionId:q.id,option}});
    }
    await new Promise(r=>setTimeout(r,40));
  }
  assert.equal(state.phase,'finished');
  // The podium and the times come first (owner, 23 December 2026), and nothing plays over them. The TV asks for the replay.
  assert.equal(state.raceReplay,undefined);
  await tv.locator('.dash-results').waitFor({state:'attached',timeout:15000});
  assert.equal(await tv.locator('.dash-replay').count(),0);
  assert.equal((await api.request.post(site+'/api/rooms/'+code+'/ceremony',{headers:{'x-game-key':host},data:{game:state.game}})).status(),204,'the podium is over');
  assert.equal((await api.request.post(site+'/api/rooms/'+code+'/race-replay',{headers:{'x-game-key':host},data:{game:state.game,action:'again'}})).status(),204);
  state=await snap(host);
  // The phone and the TV run against the same server deadline, so watch both together.
  const checkPhone = async () => {
    const panel = phone.locator('.race-replay-phone');
    await panel.waitFor({timeout:15000});
    assert.match(await panel.innerText(),/Watch the TV/i);
    await phone.screenshot({path:'browser-screenshots/race-replay-phone.png'});
  };
  const checkScreen = async () => {
    await tv.locator('.dash-replay').waitFor({state:'attached',timeout:15000});
    assert.equal(await tv.locator('.dash-show h1').innerText(),'Watch it again');
    assert.equal(await tv.locator('.results-winner-banner, .game-night').count(),0,'no results or Game Night panel during the replay');
    assert.equal(await tv.locator('.dash-show .dash-lane').count(),3,'everybody is in their own lane again');
  };
  async function setReplayTime(value) {
    const ack = once(server,'message',{signal:AbortSignal.timeout(10000)});
    server.send({value});
    await Promise.all([tv,phone].map(page=>page.evaluate(t=>window.setReplayWall(t),value)));
    assert.equal((await ack)[0].value,value);
  }
  await Promise.all([checkScreen(),checkPhone()]);
  // Only the app writes this width, after it loads the genuine recorded frames.
  await tv.waitForFunction(()=>Number.isFinite(parseFloat(document.querySelector('[data-replay-progress]')?.style.width)),null,{timeout:30000});
  const first = await tv.locator('[data-replay-progress]').evaluate(el=>parseFloat(el.style.width));
  const recorded = await api.request.get(site+'/api/rooms/'+code+'/race-replay',{headers:{'x-game-key':host}});
  assert.equal(recorded.status(),200);
  const recording = await recorded.json(), timeline = replayTimeline(recording);
  assert.equal(timeline.duration,state.raceReplay.until-state.raceReplay.startedAt);
  const gridHold = 1200;
  const finishAt = gridHold + timeline.first - timeline.at(0).at;
  assert.ok(finishAt >= gridHold && finishAt < timeline.duration);
  const sampleAt = Math.max(gridHold, finishAt - 500);
  assert.equal(timeline.at(sampleAt + 250).at - timeline.at(sampleAt).at, 250,
    'the replay uses the recorded clock as it approaches the finish');
  // Just past the line, not on it: at that exact instant a rounding error decides whether the winner is home yet.
  const homeAt = finishAt + 50;
  await setReplayTime(state.raceReplay.startedAt + homeAt);
  await tv.waitForFunction(p=>parseFloat(document.querySelector('[data-replay-progress]')?.style.width)>p &&
    document.querySelector('[data-replay-slow]')?.hidden===true,first,{timeout:30000});
  // The lanes show where the recording has everybody at that very moment, with Ada at the flag and Cy on the way.
  const recordedAt=Object.fromEntries(replayRacers(recording,timeline.at(homeAt).at).map(racer=>[racer.name,100*Math.min(1,racer.distance/recording.length)]));
  await tv.waitForFunction(expected=>[...document.querySelectorAll('.dash-show .dash-lane')].every(lane=>
    Math.abs(Number(/translate3d\(([\d.]+)%/.exec(lane.querySelector('.dash-car').style.transform)?.[1]??0)-expected[lane.querySelector('.dash-name').textContent])<1),recordedAt,{timeout:15000});
  assert.ok(recordedAt.Ada===100&&recordedAt.Cy>0&&recordedAt.Cy<recordedAt.Ada,JSON.stringify(recordedAt));
  await tv.screenshot({path:'browser-screenshots/race-replay-tv.png'});
  // The captain skips it from the phone: the results come up on the TV.
  await phone.locator('[data-action="replay-skip"]').click();
  await tv.locator('.dash-results').waitFor({timeout:10000});
  assert.match(await tv.locator('.dash-results h1').innerText(),/Ada wins/i);
  await phone.locator('.phone-results').waitFor({timeout:10000});
  // Watch it again from the TV, and this time let it run to the end.
  await setReplayTime(null);
  await tv.locator('[data-action="replay-again"]').click();
  await tv.locator('.dash-replay').waitFor({state:'attached',timeout:10000});
  const replay=await snap(host);
  const remaining=replay.raceReplay.until-replay.now;
  assert.ok(remaining>1000&&remaining<=timeline.duration,'the encore uses the full recorded replay clock: '+remaining);
  await phone.locator('.race-replay-phone').waitFor({timeout:10000});
  // No skip on the encore. The server's running clock must end the same
  // replay unaided, then both actual clients must display the final results.
  await new Promise(resolve=>setTimeout(resolve,remaining+100));
  const ended = await snap(host);
  assert.equal(ended.raceReplay.id,replay.raceReplay.id);
  assert.equal(ended.raceReplay.playing,false);
  await Promise.all([
    tv.locator('.dash-results').waitFor({timeout:30000}),
    phone.locator('.phone-results').waitFor({timeout:30000}),
  ]);
  await tv.waitForTimeout(800);
  await tv.screenshot({path:'browser-screenshots/race-replay-after-tv.png'});
  assert.equal(await tv.locator('.dash-replay').count(),0);
  assert.deepEqual(errors,[],'no page errors');
  console.log('PASS: action replay plays on the TV when it is asked for (original race speed), phones point at the TV, captain skips, TV watches it again');
}finally{connections.abort();await browser.close();server.kill();}
