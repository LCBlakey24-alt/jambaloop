// Complete a four-person match, keeping all phones live and voting through the controller.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {debateScenarios} from '../debate-scenarios.js';
import {questionHistoryId} from '../public/question-history.js';

const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox']});
const errors=[];
const captureDir=process.env.CAPTURE_DIR||'browser-screenshots';
async function api(path,key,data){
 const response=await fetch(site+'/api/rooms'+path,{method:data?'POST':'GET',headers:{'content-type':'application/json',...(key&&{'x-game-key':key})},body:data&&JSON.stringify(data)});
 assert.ok(response.ok,await response.clone().text());
 return response.status===204?null:response.json();
}
// A click returns once it is dispatched, not when its request has finished: wait for the room to get there.
async function reaches(path,key,phase){
 for(let i=0;i<50;i++){const s=await api(path,key);if(s.phase===phase)return s;await new Promise(r=>setTimeout(r,100));}
 return api(path,key);
}
async function checkBallot(page) {
 const targets=await page.locator('[data-action="debate-vote"]').evaluateAll(buttons=>buttons.map(button=>{
   const r=button.getBoundingClientRect();
   return r.height>=44 && r.left>=0 && r.right<=innerWidth+1 && r.top>=0 && r.bottom<=innerHeight+1
     && button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
 }));
 assert.deepEqual(targets,[true,true], 'Both secret ballot buttons must be directly tappable at '+page.viewportSize().width);
}
await mkdir(captureDir,{recursive:true});
try{
 const {code,host}=await api('',null,{mode:'debate',category:'mixed',format:'choice',count:1,seconds:0});
 const path='/'+code;
 async function screen(key,isHost,viewport){
   const page=await browser.newPage({viewport,isMobile:!isHost,hasTouch:!isHost,reducedMotion:'reduce'});
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(({code,key,isHost})=>{
     sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:isHost}));
     sessionStorage.setItem('jambaloop-welcomed',code);
   },{code,key,isHost});
   await page.goto(site+'/?room='+code);
   return page;
 }
 const tv=await screen(host,true,{width:1280,height:720});
 // Use the normal replay-history input to make the creator's new door debate
 // the only unseen first matchup, without a production-only test hook.
 const seenQuestions=debateScenarios.flatMap(scenario=>scenario.choices.flatMap((_,left)=>
   scenario.choices.flatMap((__,right)=>right>left&&scenario.id!=='closed-door-on-off'
     ? [questionHistoryId('debate:pair:'+scenario.id+':'+left+'-'+right)] : [])));
 const seats=[];
 for(const [i,name] of ['Alex','Morgan','Jo','Sam'].entries()){
   const {key}=await api(path+'/join',null,{name,...(i===0?{seenQuestions}:{})});
   seats.push({name,key,page:await screen(key,false,i%2?{width:390,height:844}:{width:320,height:568})});
 }
 let s=await api(path,host);
 for(const page of [tv,...seats.map(seat=>seat.page)]){
   // Phones keep editorial dates in their optional guide; the TV retains the
   // full setup summary. Verify disclosure rather than requiring extra chrome.
   if(page!==tv){
     await page.locator('.player-game-guide').waitFor();
     assert.equal(await page.getByText('Debates updated 20 December 2026',{exact:true}).isVisible(),false);
     await page.locator('.player-game-guide summary').click();
   }
   await page.getByText('Debates updated 20 December 2026',{exact:true}).waitFor();
   assert.equal(await page.locator('.facts-checked').count(),0,'an opinion debate never claims a factual review');
   if(page!==tv)await page.locator('.player-game-guide summary').click();
 }
 await tv.screenshot({path:captureDir+'/floor-time-updated-lobby.png'});
 await api(path+'/advance',host,{phase:'lobby',game:s.game,index:0,lobbyVersion:s.lobbyVersion});
 for(let i=0;i<4;i++){
   await tv.getByRole('button',{name:'Next speaker'}).waitFor();
   s=await api(path,host);
   const {premise,choices}=s.party.scenario;
   if(i===0)assert.equal(s.party.scenario.id,'closed-door-on-off','new fixed two-sided debate is drawn and playable');
   assert.equal(await tv.locator('.debate-stage h1').textContent(),premise);
   assert.deepEqual(await tv.locator('.debate-side strong').allTextContents(),choices);
   const speaking=seats.find(seat=>seat.name===s.party.speakers[0]).page;
   await speaking.getByText('Make the case for your side').waitFor();
   assert.deepEqual(await speaking.locator('.debate-side strong').allTextContents(),[choices[0]]);
   for(const page of [tv,...seats.map(seat=>seat.page)]) {
     await page.waitForFunction(id=>JSON.parse(localStorage.getItem('jambaloop-question-history-v1')??'[]').includes(id), s.party.historyId);
   }
   if(i===0){
     assert.deepEqual(await tv.locator('.debate-mic-light').allTextContents(),['Has the floor','Up next']);
     for(const seat of seats){
       const side=s.party.speakers.indexOf(seat.name);
       await seat.page.getByRole('heading',{name:side===0?'First speaker':side===1?'Second speaker':'Audience',exact:true}).waitFor();
     }
     await tv.screenshot({path:captureDir+'/floor-time-tv.png'});
     await speaking.screenshot({path:captureDir+'/floor-time-speaker.png'});
     for(const viewport of [{width:1024,height:768},{width:1920,height:1080}]){
       await tv.setViewportSize(viewport);
       const button=await tv.getByRole('button',{name:'Next speaker'}).boundingBox();
       assert.ok(button.y>=0&&button.y+button.height<=viewport.height, 'Host control fits at '+viewport.width);
       assert.equal(await tv.evaluate(()=>document.documentElement.scrollWidth),viewport.width);
     }
     await tv.setViewportSize({width:1280,height:720});
   }
   await tv.getByRole('button',{name:'Next speaker'}).click();
   if(i===0){
     await tv.locator('.debate-side[data-side="1"][data-speaking]').waitFor();
     assert.deepEqual(await tv.locator('.debate-mic-light').allTextContents(),['Pitch complete','Has the floor']);
   }
   await tv.getByRole('button',{name:'Open ballot'}).click();
   s=await reaches(path,host,'debate-vote');
   assert.equal(s.phase,'debate-vote');
   for(const seat of seats){
     const vote=seat.page.locator('[data-action="debate-vote"]');
     if(s.party.speakers.includes(seat.name)){assert.equal(await vote.count(),0);continue;}
     await vote.first().waitFor();
     await vote.last().waitFor();
     await checkBallot(seat.page);
     if(i===0){
       const original=seat.page.viewportSize();
       for(const viewport of [{width:320,height:568},{width:390,height:844},{width:568,height:320}]){
         await seat.page.setViewportSize(viewport);
         await checkBallot(seat.page);
       }
       await seat.page.setViewportSize(original);
       await seat.page.screenshot({path:captureDir+'/floor-time-phone.png'});
     }
     await vote.first().click();
   }
   assert.equal((await reaches(path,host,'debate-reveal')).phase,'debate-reveal');
   await tv.getByRole('button',{name:i===3?'Final standings':'Next debate'}).click();
 }
 await tv.getByRole('heading',{name:'Final verdict'}).waitFor();
 assert.equal((await api(path,host)).phase,'finished');
 assert.deepEqual(errors,[]);
 console.log('PASS: four debates on five connected screens, secret voting, results and phone reachability');
}finally{await browser.close();}
