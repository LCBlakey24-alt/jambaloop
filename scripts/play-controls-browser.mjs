import assert from 'node:assert/strict';
import {settingsOptions} from '../settings-options.js';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {queuedSettings} from '../public/game-night.js';

const site=process.env.SITE||'http://127.0.0.1:3000';
const shots=process.env.SHOTS||'browser-screenshots';
await mkdir(shots,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox']});
const errors=[];
const api=async(path,key,data)=>{
 const response=await fetch(site+'/api/rooms'+path,{method:data===undefined?'GET':'POST',
  headers:{'content-type':'application/json',...(key?{'x-game-key':key}:{})},body:JSON.stringify(data)});
 assert.ok(response.ok,await response.clone().text());return response.status===204?null:response.json();
};
async function screen(room,key,host,width=390){
 const page=await browser.newPage({viewport:host?{width:1280,height:720}:{width,height:844},isMobile:!host,hasTouch:!host,reducedMotion:'reduce'});
 page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(({code,key,host})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host})),{code:room.code,key,host});
 await page.goto(site+'/?room='+room.code);return page;
}
async function roomFor(settings){
 const room=await api('',null,settings);room.path='/'+room.code;room.seats=[];
 for(const name of ['Alex','Morgan','Taylor'])room.seats.push(await api(room.path+'/join',null,{name}));
 room.tv=await screen(room,room.host,true);room.phone=await screen(room,room.seats[0].key,false,320);
 room.other=await screen(room,room.seats[1].key,false);
 room.state=()=>api(room.path,room.host);
 room.advance=async()=>{const {game,index,phase}=await room.state();await api(room.path+'/advance',room.host,{game,index,phase});};
 return room;
}
async function settings(room){
 await room.phone.locator('[data-action="configure"]').click();
 const form=room.phone.locator('#configure-form');await form.waitFor();return form;
}
async function save(form){await form.getByRole('button',{name:'Save settings',exact:true}).click();await form.waitFor({state:'hidden'});}
const fit=async(page,selector)=>{
 const size=await page.evaluate(()=>({width:innerWidth,doc:document.documentElement.scrollWidth}));assert.ok(size.doc<=size.width+1);
 const box=await page.locator(selector).last().boundingBox();assert.ok(box && box.x>=0 && box.x+box.width<=size.width && box.y>=0 && box.y+box.height<=844,selector+' remains reachable');
};
try{
 const estimate=await roomFor(queuedSettings('soclose','club'));
 let form=await settings(estimate);
 assert.equal(await form.locator('[name="timerEnabled"]').inputValue(),'on');
 assert.equal(await form.locator('[name="seconds"]').inputValue(),'30');
 assert.equal(await form.locator('[name="questionDifficulty"]').inputValue(),'easy');
 await form.locator('[name="seconds"]').selectOption('90');await save(form);
 assert.equal((await estimate.state()).seconds,90);
 form=await settings(estimate);assert.equal(await form.locator('[name="seconds"]').inputValue(),'90');
 await form.locator('[name="timerEnabled"]').selectOption('off');
 await form.locator('[name="category"]').selectOption('nba');
 // The NBA Easy pool keeps growing as sourced estimates are added (5 since 30 November), so the expected size
 // comes from the same settings code the server uses rather than a fixed number.
 const nbaEasy=settingsOptions({mode:'soclose',category:'nba',format:'estimate',questionDifficulty:'easy'});
 await form.locator('[data-supply-note]').filter({hasText:nbaEasy.unseen<15?`${nbaEasy.unseen} unseen questions remain`:`${nbaEasy.available} questions available`}).waitFor();
 assert.equal(await form.getByRole('button',{name:'Save settings',exact:true}).isDisabled(),false);
 assert.deepEqual(await form.locator('[name="count"] option').evaluateAll(options=>options.map(option=>option.value)),nbaEasy.counts.map(String),'The newly filled topic offers its real pool size');
 assert.equal(await form.locator('[name="questionDifficulty"]').inputValue(),'easy','No harder automatic fallback');
 await estimate.phone.screenshot({path:shots+'/play-controls-nba-easy-phone.png'});
 await form.locator('[name="category"]').selectOption('mixed');
 await form.getByRole('button',{name:'Save settings',exact:true}).waitFor();
 await estimate.phone.screenshot({path:shots+'/estimate-settings-phone.png'});
 await save(form);await estimate.advance();
 await estimate.phone.locator('.so-close-editor').waitFor();
 assert.equal((await estimate.state()).ends,0);
 await fit(estimate.phone,'.so-close-editor [data-action="submit-special"]');
 await estimate.tv.screenshot({path:shots+'/estimate-untimed-tv.png'});

 const comparison=await roomFor({...queuedSettings('moreless','club'),phaseTimers:{answer:30}});
 form=await settings(comparison);
 assert.equal(await form.locator('[name="phase-answer-enabled"]').inputValue(),'on');
 assert.equal(await form.locator('[name="phase-answer-seconds"]').inputValue(),'30');
 await save(form);await comparison.advance();
 await comparison.phone.locator('[data-action="moreless-vote"]').first().waitFor();
 await fit(comparison.phone,'[data-action="moreless-vote"]');
 await fit(comparison.phone,'.phase-timer-bar [data-action="clock"]');
 await comparison.phone.screenshot({path:shots+'/comparison-timer-phone.png'});
 await comparison.tv.locator('[data-action="clock"]').click();
 await comparison.tv.getByRole('heading',{name:'Timer paused'}).waitFor();
 assert.ok((await comparison.state()).pausedAt);
 await comparison.tv.locator('[data-action="clock"]').click();
 await comparison.tv.locator('.moreless-stage').waitFor();
 await comparison.tv.waitForFunction(()=>document.querySelector('[data-action="advance"]')?.textContent.includes('Next question'),{},{timeout:36000});
 assert.equal((await comparison.state()).phase,'moreless-reveal','The 30-second timer closes the unanswered round');
 assert.equal((await estimate.state()).phase,'question','Untimed So Close remains open beyond the other game deadline');

 const chase=await roomFor({...queuedSettings('catchup','club'),phaseTimers:{turn:0},questionDifficulty:'easy'});
 await chase.advance();await chase.advance();
 await chase.tv.getByText('No timer',{exact:true}).first().waitFor();
 assert.equal((await chase.state()).ends,0);
 await chase.tv.screenshot({path:shots+'/catchup-untimed-tv.png'});
 await chase.advance();assert.equal((await chase.state()).phase,'catch-ready');

 const rare=await roomFor({...queuedSettings('rare','club')});
 form=await settings(rare);
 // The panel had no hard categories until 6 December (now 12), so Hard is offered for both scorings.
 await form.locator('[name="questionDifficulty"] option[value="hard"]:not([disabled])').waitFor({state:'attached'});
 await form.locator('[name="rareScoring"]').selectOption('room');
 await form.locator('[name="questionDifficulty"] option[value="hard"]:not([disabled])').waitFor({state:'attached'});
 await form.locator('[name="questionDifficulty"]').selectOption('hard');
 // Hard room sets grew from 5 to 27 on 30 November; the expected round lengths come from the server's settings code.
 const rareHard=settingsOptions({...queuedSettings('rare','club'),mode:'rare',questionDifficulty:'hard',rareScoring:'room'});
 await rare.phone.waitForFunction(counts=>JSON.stringify([...document.querySelectorAll('#configure-form [name="count"] option')].map(option=>option.value))===counts,
   JSON.stringify(rareHard.counts.map(String)));
 if(rareHard.note)await form.locator('[data-supply-note]').filter({hasText:`${rareHard.available} questions available`}).waitFor();
 await form.locator('[name="count"]').selectOption('5');await save(form);
 assert.equal((await rare.state()).rareScoring,'room');assert.equal((await rare.state()).questionDifficulty,'hard');
 assert.equal((await rare.state()).total,5,'Authored Hard room prompts are offered without panel substitution');

 const potato=await roomFor({...queuedSettings('potato','club')});
 form=await settings(potato);
 await form.locator('[name="potatoTimerEnabled"]').selectOption('off');
 assert.match(await form.locator('#scoring-note').textContent(),/Untimed practice/);
 await save(form);assert.equal((await potato.state()).potatoSeconds,0);

 // The smallest grid and the largest, untimed, on the smallest phone.
 for(const [raceDifficulty,tiles] of [['easy',6],['expert',16]]){
  const race=await roomFor({...queuedSettings('quizrace','club'),raceQuestionSeconds:0,raceDifficulty});
  await race.advance();
  // Pass keeps its place during the countdown, greyed out, and works once the first symbol is up.
  await race.phone.locator('[data-action="race-pass"]:enabled').waitFor({timeout:15000});
  const view=await api(race.path,race.seats[0].key);
  assert.equal(view.race.own.question.deadline,0);
  assert.equal(view.race.own.question.symbols.tiles.length,tiles);
  await fit(race.phone,'[data-action="race-pass"]');
  await race.phone.locator('[data-action="race-pass"]').click();
  // The tap has to reach the race: the pass is counted and a new symbol arrives.
  await race.phone.waitForFunction(id=>Number(document.querySelector('.race-question')?.dataset.questionId)>id,view.race.own.question.id,{timeout:8000});
  assert.equal((await api(race.path,race.seats[0].key)).race.own.passed,1);
  await race.tv.close();await race.phone.close();await race.other.close();
 }

 assert.deepEqual(errors,[]);
 console.log('PASS: TV and 320px phone timer settings, 90-second retention, strict topic supply, timed expiry/pause, untimed estimation and Catch Up, source-preserving Rare Find bands, Potato practice, and untimed Symbol Dash Pass.');
}finally{await browser.close();}
