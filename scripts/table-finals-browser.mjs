// Pinfall Party's and Tumble Tray's results on the TV, with small rooms and full ones. Nobody can scroll a TV: with
// more than four bowlers, or eight at Tumble Tray, Replay, Choose another game and Change settings used to be below the
// bottom of it, and the tenth frame's three boxes were drawn over the ninth.
// It starts its own server, because a full ten-frame match takes many minutes unless replays are shortened.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {queuedSettings} from '../public/night-settings.js';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';
import {fullResults} from './settings-helpers.mjs';

const port=Number(process.env.FINALS_PORT)||34230;
const site='http://127.0.0.1:'+port;
const names=['Bartholomew Featherstone','Persephone Wyndham-Hayes','Maximilian Ashworth-Reid','Gwendolyn Fairweather','Jo','Christopher Wainwrights','Anastasia Bellweather','Montgomery Tattersall'];
const matches=[
  {strikeMode:'classic',players:2,strikeFrames:3}, {strikeMode:'classic',players:8,strikeFrames:10},
  {strikeMode:'classic',players:30,strikeFrames:10,strikeTeams:3}, {strikeMode:'classic',players:24,strikeFrames:10,strikeTeams:4},
  {strikeMode:'storm',players:6}, {strikeMode:'storm',players:30}, {strikeMode:'storm',players:30,strikeTeams:2},
  {strikeMode:'lastpin',players:12}, {strikeMode:'finalpin',players:12},
  {mode:'edge',players:4}, {mode:'edge',players:12}, {mode:'edge',players:30},
];
const server=spawn(process.execPath,['server.js'],{cwd:process.env.FINALS_TREE||new URL('..',import.meta.url).pathname,
  env:{...process.env,PORT:String(port),PUBLIC_URL:'',ROOM_HANDOVER_URL:'',RENDER_EXTERNAL_URL:'',STRIKE_REPLAY_SCALE:'0.01',STRIKE_WINDOW_MS:'4000'},
  stdio:['ignore','pipe','inherit']});
await once(server.stdout,'data');
server.stdout.resume();
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage']});
await mkdir('browser-screenshots',{recursive:true});
const pause=ms=>new Promise(done=>setTimeout(done,ms));

async function check({players,mode='strike',...settings}) {
  const label=[settings.strikeMode??'tumble-tray',players,settings.strikeFrames&&settings.strikeFrames+'-frames',settings.strikeTeams&&settings.strikeTeams+'-teams'].filter(Boolean).join('-');
  const streams=new AbortController();
  const context=await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  try {
    let code;
    const call=async(suffix,key,body,mayRefuse)=>{
      const response=await context.request.fetch(site+'/api/rooms'+(code?'/'+code:'')+suffix,{method:body?'POST':'GET',headers:key?{'x-game-key':key}:{},...(body?{data:body}:{})});
      const text=await response.text();
      // A throw or an advance can lose a race with the end of the ball before it; joining and setup may not fail.
      if(mayRefuse&&response.status()===409) return null;
      assert.ok(response.ok(),`${label} ${suffix||'state'}: ${response.status()} ${text.slice(0,200)}`);
      return text?JSON.parse(text):true;
    };
    const room=await call('',null,{...queuedSettings(mode,'club',players),...(mode==='strike'?{strikeTeams:0,strikeFrames:3}:{}),...settings,mode,seconds:0});
    code=room.code;
    const seats=[];
    for(let i=0;i<players;i++) seats.push(await call('/join',null,{name:names[i]??names[i%8].split(' ')[0]+' '+(i+1)}));
    await keepTestSeatsOnline(site,code,seats,streams.signal);
    let state;
    for(let step=0,until=Date.now()+90_000;;step++) {
      state=await call('',room.host);
      if(state.phase==='finished') break;
      assert.ok(Date.now()<until,label+' finishes');
      if(state.phase==='strike-roll') { await pause(20); continue; }
      let thrown=0;
      await Promise.all(seats.map(async(seat,i)=>{
        if(mode!=='strike') return;
        const own=await call('',seat.key), throwId=own.strike?.volley?.throwId??own.strike?.active?.throwId;
        if(!throwId) return;
        thrown++;
        await call('/strike',seat.key,{game:state.game,throwId,aim:((i*3+step)%7-3)/6,power:.7,style:'standard'},true);
      }));
      if(!thrown&&!await call('/advance',room.host,{game:state.game,phase:state.phase,index:state.index,lobbyVersion:state.lobbyVersion},true)) await pause(40);
    }
    await context.addInitScript(session=>{
      sessionStorage.setItem('quizmas-session',JSON.stringify(session));
      sessionStorage.setItem('jambaloop-welcomed',session.code);
    },{code,key:room.host,host:true});
    const tv=await context.newPage();
    await tv.goto(site+'/?tv',{waitUntil:'domcontentloaded'});
    // Tumble Tray ends on the shared results page, after the places are counted down: everybody up to twelve, and
    // above that the teams or the top ten, with "Full standings" one press away.
    if(mode==='edge') await fullResults(tv); else await tv.locator('.strike-standings').waitFor();
    const everyone=tv.locator('.results > .full-standings > summary'),drawer=mode==='edge'&&await everyone.count()>0;
    const all=mode==='edge'?players:settings.strikeTeams||players, first=state.party?.teams?.length||10;
    for(const [width,height,wanted] of [[1280,720],[1920,1080]].flatMap(size=>drawer?[[...size,first],[...size,all]]:[[...size,all]])) {
      await tv.setViewportSize({width,height});
      if(drawer&&await everyone.evaluate(node=>node.parentElement.open)!==(wanted===all)) await everyone.click();
      let seen;
      for(let tries=0;tries<20;tries++) {
        seen=await tv.evaluate(()=>{
          const cut=node=>{
            const box=node.getBoundingClientRect();
            let bottom=innerHeight,right=innerWidth;
            for(let parent=node.parentElement;parent&&parent!==document.documentElement;parent=parent.parentElement) {
              const style=getComputedStyle(parent),edge=parent.getBoundingClientRect();
              if(style.overflowY!=='visible') bottom=Math.min(bottom,edge.bottom);
              if(style.overflowX!=='visible') right=Math.min(right,edge.right);
            }
            return !box.height||box.bottom>bottom+2||box.right>right+2||box.top<-2||box.left<-2;
          };
          const rows=[...document.querySelectorAll('.strike-standings > li, .results > :is(.ranking,.team-scoreboard) > li, .results > .full-standings[open] .ranking > li')].filter(row=>row.checkVisibility());
          const nameOf=row=>row.querySelector('.name')??row;
          return {
            rows:rows.length, cutRows:rows.filter(cut).map(row=>nameOf(row).textContent),
            small:rows.map(row=>parseFloat(getComputedStyle(nameOf(row)).fontSize)).filter(size=>size<15.9*innerHeight/720),
            card:[...document.querySelectorAll('.strike-finale .strike-card')].filter(cut).length,
            spilled:[...document.querySelectorAll('.strike-finale td.frame')].filter(cell=>Math.min(...[...cell.querySelectorAll('.boxes > *')].map(box=>box.getBoundingClientRect().left))<cell.getBoundingClientRect().left-1).length,
            buttons:[...document.querySelectorAll('.strike-replay button, .results > .actions button')].filter(button=>button.checkVisibility()).map(button=>({label:button.textContent.trim(),cut:cut(button)})),
          };
        });
        if(!seen.cutRows.length&&!seen.small.length&&!seen.card&&!seen.spilled&&!seen.buttons.some(button=>button.cut)) break;
        await pause(100);
      }
      const where=`${label}, ${width}x${height}${drawer?wanted===all?', everybody':', first list':''}`;
      await tv.screenshot({path:`browser-screenshots/table-final-${label}-${width}${drawer&&wanted===all?'-everybody':''}.png`});
      assert.equal(seen.rows,wanted,where+': everybody is in the standings');
      assert.deepEqual(seen.cutRows,[],where+': no bowler is cut off');
      assert.deepEqual(seen.small,[],where+': the standings can be read across a room');
      assert.equal(seen.card,0,where+': the scorecard is whole');
      assert.equal(seen.spilled,0,where+': each frame keeps to its own column');
      assert.equal(seen.buttons.length,3,where+': all three next choices are offered');
      assert.deepEqual(seen.buttons.filter(button=>button.cut),[],where+': every button is on the screen');
    }
    console.log('PASS '+label);
  } finally {
    streams.abort();
    await context.close();
  }
}

try {
  const jobs=[...matches];
  await Promise.all(Array.from({length:3},async()=>{ while(jobs.length) await check(jobs.shift()); }));
  console.log('Pinfall Party and Tumble Tray results: everybody, the scorecards and the buttons fit on the TV');
} finally {
  await browser.close();
  server.kill('SIGTERM');
}
