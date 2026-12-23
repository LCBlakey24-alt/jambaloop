// Sketch Sprint phone ergonomics with the longest real prompt, real captain
// transfers and a simulated keyboard. No room state or DOM content fixtures.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {sketchPrompts} from '../sketch-prompts.js';
const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox']});
const contexts=[],streams=[],errors=[];
const out=process.env.CAPTURE_DIR||'browser-screenshots/sketch-phone';
await mkdir(out,{recursive:true});
const api=async(path,key,data)=>{
 const r=await fetch(site+'/api/rooms'+path,{method:data===undefined?'GET':'POST',headers:{'content-type':'application/json',...(key?{'x-game-key':key}:{})},...(data===undefined?{}:{body:JSON.stringify(data)})});
 assert.ok(r.ok,path+' returned '+r.status);
 return r.status===204?undefined:r.json();
};
async function keep(key,path){
 const controller=new AbortController();streams.push(controller);
 const response=await fetch(site+'/api/rooms'+path+'/live',{headers:{'x-game-key':key},signal:controller.signal});
 assert.equal(response.status,200);
 void response.body.pipeTo(new WritableStream({write(){}})).catch(error=>{if(error.name!=='AbortError')errors.push(error.message);});
}
async function open(code,key){
 const context=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'});contexts.push(context);
 await context.addInitScript(({code,key})=>{sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false}));sessionStorage.setItem('jambaloop-welcomed',code);},{code,key});
 const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
 await page.goto(site,{waitUntil:'domcontentloaded'});await page.locator('.sketch-game').waitFor();await page.evaluate(()=>document.fonts.ready);
 return page;
}
async function fit(page,label){
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const report=await page.evaluate(()=>{
  const problems=[],app=document.querySelector('#app');
  for(const button of document.querySelectorAll('.sketch-tools button')){
   const r=button.getBoundingClientRect();
   const name=button.getAttribute('aria-label')||button.textContent.trim();
   if(r.height<44||r.width<44)problems.push(name+' has a small touch target');
   if(r.top<0||r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+1)problems.push(name+' outside viewport at '+r.bottom);
   if(!button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))problems.push(name+' is covered');
  }
  const canvas=document.querySelector('#sketch-board').getBoundingClientRect();
  if(innerWidth>innerHeight && Math.abs(canvas.width*.68-canvas.height)>1)problems.push('drawing canvas is distorted');
  if(canvas.width<160||canvas.height<100)problems.push('drawing canvas is too small');
  if(canvas.bottom>innerHeight+1)problems.push('drawing canvas outside viewport');
  const prompt=document.querySelector('.sketch-secret strong');const range=document.createRange();range.selectNodeContents(prompt);
  if([...range.getClientRects()].some(r=>r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1))problems.push('private prompt is clipped');
  if(document.documentElement.scrollWidth>innerWidth+1)problems.push('sideways overflow');
  return{problems,scroll:app.scrollTop,canvas:{width:canvas.width,height:canvas.height},clearBottom:document.querySelector('[data-action="sketch-clear"]').getBoundingClientRect().bottom};
 });
 await page.screenshot({path:out+'/'+label+'.png'});
 assert.deepEqual(report.problems,[],label+': '+JSON.stringify(report));assert.equal(report.scroll,0,label+' fits without scrolling');
}
try{
 const longest=[...sketchPrompts].sort((a,b)=>b.answer.length-a.answer.length)[0];
 const seenQuestions=sketchPrompts.filter(p=>p!==longest).map(p=>p.historyId);
 const {code,host}=await api('',null,{mode:'sketch',format:'choice',category:'mixed',count:3,seconds:0,phaseTimers:{draw:120},seenQuestions});const path='/'+code;
 await keep(host,path);
 const seats=[];for(const name of ['Maya','Oliver','Rory'])seats.push(await api(path+'/join',null,{name}));
 let state=await api(path,host);await api(path+'/advance',host,{game:state.game,index:state.index,phase:state.phase,lobbyVersion:state.lobbyVersion});
 const views=await Promise.all(seats.map(seat=>api(path,seat.key)));
 const artistIndex=views.findIndex(s=>s.party.drawing);assert.ok(artistIndex>=0);assert.equal(views[artistIndex].party.prompt,longest.answer);
 const artist=seats[artistIndex],others=seats.filter(seat=>seat!==artist);
 await keep(others[1].key,path);
 const phone=await open(code,artist.key),guesser=await open(code,others[0].key);
 for(const captain of [false,true]){
  const target=await api(path,captain?artist.key:others[0].key);
  await api(path+'/captain',host,{game:target.game,player:target.player.id});
  await phone.waitForFunction(isCaptain=>Boolean(document.querySelector('.captain-tag, .captain-pass-open'))===isCaptain,captain);
  const notice=phone.locator('[data-action="captain-notice-ok"]');if(await notice.isVisible())await notice.click();
  for(const [width,height] of [[320,568],[390,844],[568,320],[844,390]]){
   await phone.setViewportSize({width,height});await phone.evaluate(()=>{document.querySelector('#app').scrollTop=0;window.scrollTo(0,0);});
   await fit(phone,(captain?'captain':'artist')+'-'+width+'x'+height);
  }
 }
 await phone.getByRole('button',{name:'Green ink'}).tap();await phone.getByRole('button',{name:'Thick',exact:true}).tap();
 assert.equal(await phone.getByRole('button',{name:'Green ink'}).getAttribute('aria-pressed'),'true');
 assert.equal(await phone.getByRole('button',{name:'Thick',exact:true}).getAttribute('aria-pressed'),'true');
 await phone.locator('[data-action="sketch-clear"]').tap();
 assert.equal((await api(path,artist.key)).party.clearsLeft,2,'Compact Clear still reaches the server');
 const input=guesser.locator('#sketch-guess-input');await input.fill('unfinished drawing guess');await input.evaluate(node=>node.setSelectionRange(2,8));
 await guesser.evaluate(()=>{Object.defineProperty(visualViewport,'height',{configurable:true,value:280});visualViewport.dispatchEvent(new Event('resize'));});
 await guesser.waitForFunction(()=>document.documentElement.classList.contains('mobile-keyboard'));
 await input.scrollIntoViewIfNeeded();
 await api(path+'/party',others[1].key,{game:1,index:0,action:'guess',text:longest.answer});
 await guesser.getByText(/1 correct guess$/).waitFor();
 assert.equal(await input.inputValue(),'unfinished drawing guess');
 assert.deepEqual(await input.evaluate(node=>[node===document.activeElement,node.selectionStart,node.selectionEnd]),[true,2,8]);
 for(const control of [input,guesser.getByRole('button',{name:'Guess',exact:true})]){
  await control.scrollIntoViewIfNeeded();
  assert.ok(await control.evaluate(node=>{const r=node.getBoundingClientRect();return r.top>=0&&r.bottom<=visualViewport.height+1&&node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'Typed guess and submit remain reachable above the simulated keyboard');
 }
 await guesser.screenshot({path:out+'/keyboard-320x280.png'});
 await guesser.getByRole('button',{name:'Guess',exact:true}).tap();await guesser.getByText('1 of 5 tries used').waitFor();assert.equal(await input.inputValue(),'');
 await guesser.evaluate(()=>{delete visualViewport.height;visualViewport.dispatchEvent(new Event('resize'));});
 assert.deepEqual(errors,[],'No JavaScript errors');
 console.log('PASS: longest Sketch prompt, nine 44px drawing controls and canvas at four phone sizes for artist/captain; keyboard draft, caret and real submission');
}finally{for(const stream of streams)stream.abort();for(const context of contexts)await context.close();await browser.close();}
