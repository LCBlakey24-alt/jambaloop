// Exercise completed games through their public room endpoints, with a real
// TV, two browser phones and authenticated NDJSON connections for other seats.
// This is local simulation coverage, not physical-device or human playtesting.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {setTimeout as pause} from 'node:timers/promises';
import {mkdir} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {openAllResults,putAwayAwards} from './settings-helpers.mjs';

const site=process.env.SITE||'http://127.0.0.1:32000';
const origin=new URL(site);
assert.ok(origin.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(origin.hostname)
 && !origin.username&&!origin.password&&origin.pathname==='/'&&!origin.search&&!origin.hash,
 'Games-night rehearsal must target a local HTTP server, with no credentials or extra URL components');
const started=Date.now();
const out='browser-screenshots/games-night-rehearsal';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
const quiz={title:'Rehearsal questions',questions:[
  {type:'boolean',prompt:'REHEARSAL_PRIVATE_ANGLE: A triangle has three sides.',correct:0},
  {type:'boolean',prompt:'REHEARSAL_PRIVATE_ANGLE: A square has four sides.',correct:0},
]};
async function api(path,key,body,expected=body===undefined?200:204){
 const response=await fetch(site+'/api/rooms'+path,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json',...(key?{'x-game-key':key}:{})},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(15000)});
 assert.equal(response.status,expected,`${body===undefined?'GET':'POST'} ${path.replace(/\d{6}/g,'ROOM')}: status ${response.status}`);
 return response.status===204?undefined:response.json();
}
async function screen(code,key,host,size){
 const context=await browser.newContext({viewport:size,isMobile:!host,hasTouch:!host,reducedMotion:'reduce'});
 await context.addInitScript(s=>{if(!sessionStorage.getItem('quizmas-session'))sessionStorage.setItem('quizmas-session',JSON.stringify(s));sessionStorage.setItem('jambaloop-welcomed',s.code);if(s.host)localStorage.setItem('jambaloop-screen','tv');},{code,key,host});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto(site+(host?'/?tv':''),{waitUntil:'domcontentloaded'});
 await page.locator('.game[data-phase="lobby"]').waitFor({timeout:20000});
 return {page,context,key};
}
async function phase(view,value){await view.page.locator(`.game[data-phase="${value}"]`).waitFor({timeout:15000});}
async function until(read,accept){const end=Date.now()+8000;let s;do{s=await read();if(accept(s))return s;await pause(80);}while(Date.now()<end);throw Error('Expected room condition was not reached; phase '+s.phase);}
async function keepSeat(code,key){const abort=new AbortController();const response=await fetch(site+'/api/rooms/'+code+'/live',{headers:{'x-game-key':key},signal:abort.signal});assert.equal(response.status,200);response.body.pipeTo(new WritableStream(),{signal:abort.signal}).catch(e=>{if(!abort.signal.aborted)errors.push('Test seat stream: '+e.message);});return abort;}
async function identity(room,baseline){
 const host=await room.state();assert.equal(host.playerCount,baseline.length);
 for(const [i,seat] of room.seats.entries()){
  const s=await room.state(seat.key);const row=baseline[i];
  assert.equal(s.player.id,row.id);assert.equal(s.player.name,row.name);assert.equal(s.player.avatar,row.avatar);
  assert.equal(s.isCaptain,i===0);assert.equal(s.code,room.code);
 }
 assert.equal(host.captainId,baseline[0].id);
}
async function checkNight(room,expected){
 const full=(await api(room.path+'/recap',room.host)).night;
 assert.equal(full.completed,expected.completed);assert.equal(full.results.length,expected.completed);
 assert.equal(full.recap.participants.length,room.seats.length);
 for(const row of full.standings){const e=expected.players.get(row.id);assert.ok(e,'standings only contain registered people');assert.equal(row.stars,e.stars,row.name+' cumulative stars');assert.equal(row.wins,e.wins,row.name+' cumulative wins');assert.equal(row.games,expected.completed);}
 const encoded=JSON.stringify(full);
 assert.ok(!/REHEARSAL_PRIVATE_ANGLE|"correct"|"customQuiz"|"questions"|"answers"|"ballots"|"roles"/.test(encoded),'The recap contains no private quiz or game payload');
 for(const key of [room.host,...room.seats.map(s=>s.key)])assert.ok(!encoded.includes(key),'Recap never contains authentication keys');
 for(const key of [room.seats[0].key,room.seats[1].key])assert.ok(isDeepStrictEqual((await api(room.path+'/recap',key)).night,full),'Every authenticated audience receives the same safe recap');
 return full;
}
function award(expected,ids,ranks){expected.completed++;for(const [i,id]of ids.entries()){const row=expected.players.get(id);row.stars+=Math.max(0,4-ranks[i]);row.wins+=Number(ranks[i]===1);}}
async function advance(room,key=room.host){const s=await room.state();await api(room.path+'/advance',key,{game:s.game,index:s.index,phase:s.phase,lobbyVersion:s.lobbyVersion});}
async function begin(room){await advance(room);const s=await room.state();assert.ok(!['lobby','finished'].includes(s.phase));}
async function submitQuiz(room,winners,{reload=false}={}){
 let firstBody;
 for(let round=0;round<2;round++){
  const current=await room.state();assert.equal(current.phase,'question');assert.equal(current.question.correct,undefined);
  const bodies=[];
  for(const [i,seat]of room.seats.entries()){
   const own=await room.state(seat.key);assert.equal(own.question.correct,undefined);
   const body={game:own.game,index:own.index,questionVersion:own.questionVersion,option:winners(i,own)?0:1};bodies.push(body);
   await api(room.path+'/answer',seat.key,body);
  }
  if(round===0){firstBody=bodies[1];await api(room.path+'/answer',room.seats[1].key,{...firstBody,option:1-firstBody.option});}
  if(reload&&round===0){
   const before=await room.state(room.seats[1].key);
   await room.ordinary.page.reload({waitUntil:'domcontentloaded'});await phase(room.ordinary,'question');
   const after=await room.state(room.seats[1].key);assert.equal(after.player.id,before.player.id);assert.equal(after.answered,room.seats.length);assert.equal(after.selection,firstBody.option);
  }
  await advance(room);assert.equal((await room.state()).phase,'reveal');
  await advance(room);
  if(round===0)await api(room.path+'/answer',room.seats[1].key,firstBody,409);
 }
 assert.equal((await room.state()).phase,'finished');
 return firstBody;
}
async function next(room,expectedMode,baseline,expected,oldAnswer){
 const done=await room.state();const body={game:done.game,version:done.night.version};
 await api(room.path+'/playlist/next',room.seats[1].key,body,403);
 await Promise.all([api(room.path+'/playlist/next',room.host,body),api(room.path+'/playlist/next',room.seats[0].key,body)]);
 const lobby=await room.state();assert.equal(lobby.game,done.game+1);assert.equal(lobby.phase,'lobby');assert.equal(lobby.mode,expectedMode);
 await phase(room.tv,'lobby');await phase(room.captain,'lobby');await phase(room.ordinary,'lobby');
 await identity(room,baseline);await checkNight(room,expected);
 if(oldAnswer)await api(room.path+'/answer',room.seats[1].key,oldAnswer,409);
}

async function finaleLayout(room,size,teamCount){
 for(const viewport of [{width:1280,height:720},{width:1920,height:1080},{width:1024,height:768}]){
  await room.tv.page.setViewportSize(viewport);
  await room.tv.page.keyboard.press('Tab');
  await room.tv.page.waitForFunction(()=>document.body.classList.contains('tv-chrome-visible'));
  await room.tv.page.evaluate(()=>document.fonts.ready);
  await room.tv.page.waitForTimeout(500);
  const layout=await room.tv.page.evaluate(()=>{
   const rect=node=>{const r=node.getBoundingClientRect();return{top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height};};
   const teams=document.querySelector('.results > .team-scoreboard');
   // Everything else on the last page: the awards, the evening's standings and the buttons on the stage floor.
   const others=[...document.querySelectorAll('.awards-panel li, .awards-panel article, .night-panel .night-standings, .game.host-screen :is(.results,.night-panel) > .actions > .button')].map(node=>({name:node.className||node.tagName,...rect(node)})).filter(box=>box.height);
   return{teams:rect(teams),cards:[...teams.children].map(rect),others,panel:rect(document.querySelector('.results')),
    points:[...teams.children].map(card=>({card:rect(card),points:rect(card.querySelector('.team-points'))})),width:document.scrollingElement.scrollWidth,height:document.scrollingElement.scrollHeight};
  });
  await room.tv.page.screenshot({path:`${out}/night-${size}p-${teamCount}t-tv-results-${viewport.width}.png`});
  assert.equal(layout.cards.length,teamCount,'Every team has its total');
  for(const card of layout.cards)for(const other of layout.others)
   assert.ok(card.right<=other.left+1||other.right<=card.left+1||card.bottom<=other.top+1||other.bottom<=card.top+1,`Team totals overlap ${other.name} at ${viewport.width}: ${JSON.stringify(layout)}`);
  for(const {card,points} of layout.points)assert.ok(points.top>=card.top-1&&points.bottom<=card.bottom+1&&points.right<=card.right+1,'Each full team total fits in its own card');
  assert.ok(layout.others.some(box=>/button/.test(box.name)),'The room can carry on from here');
  for(const box of [...layout.cards,...layout.others])assert.ok(box.top>=-1&&box.left>=-1&&box.right<=viewport.width+1&&box.bottom<=viewport.height+1,`Nothing on the finished TV is off its screen at ${viewport.width}: ${JSON.stringify(box)}`);
  assert.ok(layout.width<=viewport.width+1&&layout.height<=viewport.height+1,'The finished TV fits its viewport');
 }
 await room.tv.page.setViewportSize({width:1280,height:720});
 await phoneReview(room);
}

// The question review and the players' own places are on the phones, under "All results" (22 December 2026).
async function phoneReview(room){
 const page=room.ordinary.page;
 const box=await openAllResults(page);
 const review=box.locator('.review-details:not(.full-standings)');
 await review.locator('summary').focus();
 await page.keyboard.press('Enter');
 assert.ok(await review.evaluate(node=>node.open),'Question review opens from the keyboard');
 const readable=async(target,message)=>{
  await target.scrollIntoViewIfNeeded();
  assert.ok(await target.evaluate(node=>{
   const r=node.getBoundingClientRect(),frame=document.querySelector('#dialog').getBoundingClientRect();
   return r.height>0&&r.top>=frame.top-1&&r.bottom<=frame.bottom+1&&r.bottom<=innerHeight+1&&r.left>=-1&&r.right<=innerWidth+1
    &&node.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
  }),message);
 };
 await readable(review.locator('.review-list li:last-child p'),'The last reviewed answer is readable inside the results box');
 await readable(box.locator('.ranking > li').last(),'The last individual place is reachable in the results box');
 await page.keyboard.press('Escape');
 await page.locator('#dialog[open]').waitFor({state:'detached'});
}

async function recapScreens(room,size,teamCount){
 for(const view of [room.tv,room.ordinary]){
  // On a phone the recap is inside "All results", so that is where closing it goes back to.
  const phone=view===room.ordinary;
  if(phone){await putAwayAwards(view.page);await view.page.locator('[data-action="phone-results"]').focus();await view.page.keyboard.press('Enter');await view.page.locator('#dialog[open]').waitFor();}
  const opener=view.page.locator(phone?'[data-action="phone-results"]':'[data-action="night-recap"]').first();
  await view.page.locator((phone?'#dialog ':'')+'[data-action="night-recap"]').first().click();
  const dialog=view.page.locator('#dialog.night-recap-dialog');
  await dialog.waitFor();
  const rows=dialog.locator('.night-recap-person');
  await rows.last().waitFor();
  assert.equal(await rows.count(),size,'Every player appears in the evening recap');
  await rows.last().scrollIntoViewIfNeeded();
  assert.ok(await rows.last().evaluate(node=>{
   const r=node.getBoundingClientRect(),content=document.querySelector('#dialog-content').getBoundingClientRect();
   return r.top>=content.top-1&&r.bottom<=content.bottom+1&&r.left>=-1&&r.right<=innerWidth+1;
  }),'The final participant remains reachable in the recap');
  assert.ok(await dialog.evaluate(node=>{
   const r=node.getBoundingClientRect();return r.top>=-1&&r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;
  }),'The recap dialog remains inside the TV or phone');
  await view.page.screenshot({path:`${out}/night-${size}p-${teamCount}t-${view===room.tv?'tv':'phone'}-recap.png`});
  await view.page.keyboard.press('Escape');
  await dialog.waitFor({state:'hidden'});
  // The box is hidden a moment before its close event hands the focus back.
  await opener.evaluate(async node=>{const until=performance.now()+2000;while(node!==document.activeElement&&performance.now()<until)await new Promise(requestAnimationFrame);});
  assert.ok(await opener.evaluate(node=>node===document.activeElement),'Closing recap returns focus to its opener');
 }
}
async function rehearsal(size,teamCount=2){
 const room=await api('',null,{mode:'classic',category:'mixed',count:2,seconds:0,autoReveal:false,scoreInterval:1,customQuiz:quiz},201);
 room.path='/'+room.code;room.seats=[];room.state=(key=room.host)=>api(room.path,key);
 const controllers=[];const streams=[];
 try{
  for(let i=0;i<size;i++)room.seats.push(await api(room.path+'/join',null,{name:'Rehearsal '+String(i+1).padStart(2,'0')},201));
  room.tv=await screen(room.code,room.host,true,{width:1280,height:720});controllers.push(room.tv);
  room.captain=await screen(room.code,room.seats[0].key,false,{width:390,height:844});controllers.push(room.captain);
  room.ordinary=await screen(room.code,room.seats[1].key,false,{width:320,height:568});controllers.push(room.ordinary);
  for(const seat of room.seats.slice(2))streams.push(await keepSeat(room.code,seat.key));
  const baseline=await Promise.all(room.seats.map(async seat=>(await room.state(seat.key)).player));
  const ids=baseline.map(s=>s.id);const expected={completed:0,players:new Map(ids.map(id=>[id,{stars:0,wins:0}]))};
  const lobby=await room.state();
  const plan={game:lobby.game,version:lobby.night.version,entries:[
   {mode:'samepage',settings:{count:3,seconds:0,phaseTimers:{write:0}}},
   {mode:'showdown',settings:{count:2,seconds:0,autoReveal:false,scoreInterval:1,teamCount,privateQuestions:false,customQuiz:quiz}},
  ]};
  await api(room.path+'/playlist',room.seats[1].key,plan,403);
  await api(room.path+'/playlist',room.seats[0].key,plan);
  await api(room.path+'/playlist',room.host,plan,409);
  const publicLobby=await room.state(room.seats[1].key);
  assert.equal(publicLobby.night.entries[1].hasQuiz,true);assert.equal(publicLobby.night.entries[1].settings.customQuiz,undefined);
  await begin(room);
  const oldAnswer=await submitQuiz(room,i=>i===0,{reload:true});
  award(expected,ids,ids.map((_,i)=>i===0?1:2));await checkNight(room,expected);
  const done=await room.state();await advance(room);assert.equal((await room.state()).game,done.game);await checkNight(room,expected);
  console.log(`PASS ${size}: complete quiz, locked refresh, duplicate/stale answers, private saved playlist, normalized stars`);
  await next(room,'samepage',baseline,expected,oldAnswer);await begin(room);
  const unique=['REHEARSAL_PRIVATE_REPLY','REHEARSAL_PRIVATE_REPLY','mountain','river','meadow','volcano','ocean','forest','desert','valley','island','canyon'];
  let staleParty;
  for(let round=0;round<3;round++){
   const s=await room.state();assert.equal(s.phase,'party-write');
   await phase(room.ordinary,'party-write');
   if(round===0){
    await room.ordinary.page.locator('.samepage-answer-form textarea').fill('draft survives stream');
    await room.ordinary.context.setOffline(true);
    await pause(500);
    // The host can continue the show while one browser is briefly offline.
   }
   for(const [i,seat]of room.seats.entries()){
    if(i===1&&round===0)continue;
    const body={game:s.game,index:s.index,action:'write',text:unique[i]};
    await api(room.path+'/party',seat.key,body);
    if(i===0){assert.equal(JSON.stringify(await room.state()).includes('REHEARSAL_PRIVATE_REPLY'),false,'unrevealed answer stays off TV');staleParty=body;await api(room.path+'/party',seat.key,body,409);}
   }
   if(round===0){
    assert.equal((await room.state()).phase,'party-write');
    await room.ordinary.context.setOffline(false);
    await phase(room.ordinary,'party-write');
    assert.equal(await room.ordinary.page.locator('.samepage-answer-form textarea').inputValue(),'draft survives stream');
    await room.ordinary.page.locator('.samepage-answer-form textarea').fill('REHEARSAL_PRIVATE_REPLY');
    await room.ordinary.page.locator('.samepage-answer-form button[type="submit"]').click();
   }
   await until(room.state,s=>s.phase==='party-reveal');
   await phase(room.ordinary,'party-reveal');
   await advance(room);
   await api(room.path+'/party',room.seats[0].key,staleParty,409);
  }
  award(expected,ids,ids.map((_,i)=>i<2?1:3));await checkNight(room,expected);
  console.log(`PASS ${size}: complete Same Page, private answers, real phone submit, offline draft recovery and refreshed reveal`);
  await next(room,'showdown',baseline,expected,oldAnswer);await begin(room);
  const teams=await Promise.all(room.seats.map(async seat=>(await room.state(seat.key)).player.team));
  assert.equal(new Set(teams).size,teamCount);assert.equal(teams.filter(v=>v===0).length,size/teamCount);
  await submitQuiz(room,(_i,s)=>s.player.team===0);
  award(expected,ids,teams.map(t=>t===0?1:2));await checkNight(room,expected);
  await phase(room.tv,'finished');await phase(room.ordinary,'finished');
  await finaleLayout(room,size,teamCount);
  await room.ordinary.page.screenshot({path:`${out}/night-${size}p-${teamCount}t-phone-results.png`});
  const beforeRematch=await room.state();
  const replay={game:beforeRematch.game,sameGame:true};
  await Promise.all([api(room.path+'/rematch',room.host,replay),api(room.path+'/rematch',room.seats[0].key,replay)]);
  assert.equal((await room.state()).game,beforeRematch.game+1);await identity(room,baseline);await checkNight(room,expected);
  await begin(room);const rematchTeams=await Promise.all(room.seats.map(async seat=>(await room.state(seat.key)).player.team));
  await submitQuiz(room,(_i,s)=>s.player.team===1);
  award(expected,ids,rematchTeams.map(t=>t===1?1:2));const recap=await checkNight(room,expected);
  await room.tv.page.reload({waitUntil:'domcontentloaded'});await phase(room.tv,'finished');
  await room.ordinary.page.reload({waitUntil:'domcontentloaded'});await phase(room.ordinary,'finished');
  assert.ok(isDeepStrictEqual((await api(room.path+'/recap',room.host)).night,recap),'Refreshing results never changes the evening awards');
  await identity(room,baseline);
  await recapScreens(room,size,teamCount);
  const final=await room.state();assert.equal(final.night.queue.length,0);assert.equal(final.night.completed,4);
  console.log(`PASS ${size}: complete ${teamCount}-team game and concurrent rematch, roster/avatar/captain retention, four exactly-once results`);
 }finally{for(const stream of streams)stream.abort();for(const view of controllers)await view.context.close();}
}
try{for(const [size,teams] of [[6,2],[12,2],[6,3],[12,4]])await rehearsal(size,teams);assert.equal(errors.length,0,'No browser JavaScript exceptions or unexpected test-stream errors');console.log(`PASS: four games-night rehearsals; no browser JavaScript exceptions (${Date.now()-started}ms)`);}finally{await browser.close();}
