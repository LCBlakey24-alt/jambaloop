// A Symbol Dash league played through on a TV and a phone: three races, each longer than the last,
// the table between races, and a champion on points. The isolated server holds its
// race clock at each input so a slow machine cannot use up a player’s twelve seconds.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright';
const port=process.env.LEAGUE_PORT||'32011';
const site='http://127.0.0.1:'+port;
// Only the child process receives this private test clock. HTTP, presence and the
// application run normally, with the real race lengths.
const clock = `let wall = 0; Object.defineProperty(performance, 'now', {value:()=>wall});
  process.on('message', time => { wall = time; process.send(wall); });`;
const server = spawn(process.execPath, ['--import','data:text/javascript,'+encodeURIComponent(clock),'server.js'], {
  cwd:new URL('..',import.meta.url), env:{...process.env, PORT:port, PUBLIC_URL:'',RACE_LENGTH_SCALE:'1'},
  stdio:['ignore','pipe','inherit','ipc'],
});
process.once('exit',()=>server.kill());
await once(server.stdout,'data',{signal:AbortSignal.timeout(15000)});
server.stdout.resume();
let elapsed = 0;
async function advanceClock(ms) {
  elapsed += ms;
  const acknowledged = once(server,'message',{signal:AbortSignal.timeout(5000)});
  server.send(elapsed);
  assert.equal((await acknowledged)[0],elapsed);
}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
try{
  const api=await browser.newContext();
  const {code,host}=await (await api.request.post(site+'/api/rooms',{data:{mode:'quizrace',category:'mixed',count:5,seconds:0,format:'choice',raceLength:'long',raceTrack:'desert',raceLeague:true,raceQuestionSeconds:0}})).json();
  const players=[];for(const name of ['Ada','Bo','Cy'])players.push(await (await api.request.post(site+'/api/rooms/'+code+'/join',{data:{name}})).json());
  const snap=async key=>(await api.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':key}})).json();
  const open=async(key,isHost,options)=>{const ctx=await browser.newContext(options);await ctx.addInitScript(({code,key,isHost})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:isHost})),{code,key,isHost});const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(site,{waitUntil:'domcontentloaded'});return p;};
  const tv=await open(host,true,{viewport:{width:1280,height:720}});
  const phone=await open(players[1].key,false,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await tv.locator('.ready-tv').waitFor({timeout:15000});
  assert.match(await tv.locator('.ready-tv').innerText(),/league of 3 races/i,'the lobby says it is a league');
  const s=await snap(host);
  await api.request.post(site+'/api/rooms/'+code+'/advance',{headers:{'x-game-key':host},data:{game:s.game,phase:s.phase,index:s.index,lobbyVersion:s.lobbyVersion}});
  const circuits=['short','medium','long'],themes=['desert','snow','jungle'];
  async function playPhoneLeg(race) {
    const racer = phone.locator(`.game[data-phase="race"] .race-phone[data-race-round="${race-1}"]`);
    await racer.locator('.race-power.is-shield:enabled').waitFor();
    assert.match(await racer.locator('.race-power.is-ram').innerText(),/3 left/);
    for (const [selector, endpoint] of [['.race-power.is-shield','race-power'], ['[data-action="race-pass"]','race-answer']]) {
      // Poll actual hit testing: the button might still be behind an entrance
      // transition. The race clock stays on this question until the tap lands.
      const visiblePad = await phone.waitForFunction(({round,selector}) => {
        const view = document.querySelector(`.game[data-phase="race"] .race-phone[data-race-round="${round}"]`);
        const button = view?.querySelector(selector);
        if (!button || button.disabled) return false;
        const box = button.getBoundingClientRect();
        const x = box.left + box.width/2, y = box.top + box.height/2;
        return button.contains(document.elementFromPoint(x,y)) ? {x,y} : false;
      },{round:race-1,selector},{polling:100,timeout:30000});
      const {x,y} = await visiblePad.jsonValue();
      await visiblePad.dispose();
      const sent = phone.waitForRequest(request=>request.method()==='POST' && request.url().endsWith('/'+endpoint));
      const [request] = await Promise.all([sent, phone.touchscreen.tap(x,y)]);
      const response = await request.response();
      assert.equal(response?.status(),204,'the phone action works in race '+race);
      const action = request.postDataJSON();
      assert.equal(action.raceRound,race-1,'the phone sends its displayed race');
      if (endpoint === 'race-answer') return action.questionId;
    }
  }
  async function verifyBroadcast(race) {
    await tv.waitForFunction(n=>new RegExp('Race '+n+' of 3').test(document.querySelector('.dash-show .dash-round')?.textContent??''),race,{timeout:20000});
    const running=await snap(host);
    assert.deepEqual([running.race.course,running.race.track],[circuits[race-1],themes[race-1]],'race '+race+' has its own length and track');
    assert.equal(await tv.locator('.dash-lane').count(),3,'a lane for each of the three racers');
    if(race===3) await tv.screenshot({path:'browser-screenshots/race-league-long.png'});
  }
  async function finishHeat() {
    // The engine caps one movement update at 60s. Observe each tick before
    // advancing again, preserving crossings, individual finish times and scoring.
    for (let step=0;step<6;step++) {
      const before=await snap(host);
      if (before.phase!=='race') return;
      await advanceClock(50000);
      const timeout = AbortSignal.timeout(8000);
      let next;
      do {
        await delay(80,undefined,{signal:timeout});
        next=await snap(host);
      } while (next.phase==='race' && next.race.time<before.race.time+50000);
    }
    assert.notEqual((await snap(host)).phase,'race','the full race reached its finish');
  }
  let pointsSoFar=0;
  for(let race=1;race<=3;race++){
    await tv.waitForFunction(round=>document.querySelector('.game')?.dataset.phase==='race-countdown'
      && document.querySelector('.dash-show .dash-round')?.textContent.includes('Race '+round+' of 3'),race);
    await advanceClock(4000);
    const [,questionId]=await Promise.all([verifyBroadcast(race), playPhoneLeg(race)]);
    // A repeated older question in this heat must leave the accepted pass intact.
    const own=await snap(players[1].key);
    assert.equal(own.race.own.passed,1);
    const repeated=await api.request.post(site+'/api/rooms/'+code+'/race-answer',{
      headers:{'x-game-key':players[1].key},data:{game:own.game,raceRound:race-1,questionId,pass:true},
    });
    assert.equal(repeated.status(),409);
    assert.equal((await repeated.json()).error,'This question is no longer active.');
    assert.equal((await snap(players[1].key)).race.own.passed,1);
    await finishHeat();
    const finish=await snap(host);
    assert.equal(finish.phase,race<3?'race-standings':'finished');
    // The table comes straight after the line; the replay waits to be asked for and has a test of its own.
    assert.equal(finish.raceReplay,undefined);
    console.log('PASS: heat '+race+' accepted shield and pass, rejected its stale duplicate and reached its result');
    if(race<3){
      await tv.waitForFunction(n=>document.querySelector('.game')?.dataset.phase==='race-standings'&&new RegExp('wins race '+n+'!').test(document.querySelector('.dash-results h1')?.textContent??''),race,{timeout:35000});
      const table=(await snap(host)).league;
      assert.equal(table.round,race);
      assert.equal(table.next,circuits[race]);
      const total=table.table.reduce((sum,row)=>sum+row.points,0);
      assert.equal(total-pointsSoFar,10+8+6,'ten, eight and six points handed out');
      pointsSoFar=total;
      assert.deepEqual(table.table.map(row=>row.points),[...table.table.map(row=>row.points)].sort((a,b)=>b-a),'the table is in points order');
      assert.deepEqual(await tv.locator('.dash-results .ranking li').evaluateAll(rows=>rows.map(row=>row.innerText.replace(/\s+/g,' ').trim().match(/(\d+)\. (\w+).* (\d+) pts$/).slice(1).join(' '))),
        table.table.map(row=>row.position+' '+row.name+' '+row.points),'the TV shows the server’s table');
      assert.match(await tv.locator('.dash-next').innerText(),/^Next race: /);
      await phone.waitForFunction(()=>/YOUR LEAGUE POSITION/i.test(document.body.innerText),null,{timeout:8000});
      assert.equal(await phone.locator('[data-action="advance"]').count(),(await snap(players[1].key)).isCaptain?1:0,'only the captain or the TV starts the next race');
      if(race===1){await tv.waitForTimeout(1600);await tv.screenshot({path:'browser-screenshots/race-league-table.png'});await phone.screenshot({path:'browser-screenshots/race-league-phone.png'});}
      await tv.locator('.dash-results [data-action="advance"]').click();
    }
  }
  await tv.waitForFunction(()=>/wins the league!/.test(document.querySelector('.dash-results h1')?.textContent??''),null,{timeout:35000});
  const final=await snap(host);
  assert.equal(final.phase,'finished');
  assert.equal(final.league.table.reduce((sum,row)=>sum+row.points,0),72,'three races scored');
  const champion=final.league.table[0];
  assert.match(await tv.locator('.dash-results h1').innerText(),new RegExp(champion.name+' wins the league','i'));
  assert.equal(await tv.locator('.dash-results [data-action="advance"]').count(),0,'no fourth race');
  await tv.waitForTimeout(1600);await tv.screenshot({path:'browser-screenshots/race-league-final.png'});
  // The podium builds up on the TV first (owner, 23 December 2026); the phone has its own result once it is over.
  await phone.locator('.phone-results').waitFor({timeout:35000});
  assert.equal(await phone.locator('.phone-results h1').textContent(),champion.name==='Bo'?'You won!':champion.name+' wins!');
  assert.deepEqual(await phone.locator('.phone-results .hand-top li').evaluateAll(rows=>rows.map(row=>[row.querySelector('span:not(.player-avatar)')?.textContent.trim(),row.querySelector('strong').textContent])),
    final.league.table.map(row=>[row.name,String(row.points)]),'and the three of them with their points');
  const size=await phone.evaluate(()=>({doc:document.documentElement.scrollWidth,view:innerWidth}));assert.ok(size.doc<=size.view+1,'no sideways scroll');
  console.log('PASS: three league races of three lengths, the table between them, and a champion on points ('+champion.name+', '+champion.points+')');
  assert.deepEqual(errors,[],'no page errors');
}finally{await browser.close();server.kill();}
