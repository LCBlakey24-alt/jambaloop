import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const base=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const tvContext=await browser.newContext({viewport:{width:1280,height:720}});
const phoneContext=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
const guessContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
const otherConnection=new AbortController();
const errors=[];
let releaseDelayedStroke;
await mkdir('browser-screenshots',{recursive:true});
try{
 const api=async(path,key,data,status=200)=>{
  const res=await tvContext.request.fetch(base+'/api/rooms'+path,{method:data===undefined?'GET':'POST',headers:{...(key?{'x-game-key':key}:{})},...(data===undefined?{}:{data})});
  const body=status===204?undefined:await res.json();
  assert.equal(res.status(),status,path+' '+JSON.stringify(body));
  return body;
 };
 const created=await api('',undefined,{mode:'sketch',category:'mixed',format:'choice',count:3,seconds:0,phaseTimers:{draw:0},playStyle:'individual'},201);
 const path='/'+created.code;
 const keys=[];for(let i=0;i<3;i++)keys.push((await api(path+'/join',undefined,{name:'Sketch Guest '+(i+1)},201)).key);
 const state=async(key=created.host)=>api(path,key);
 await api(path+'/advance',created.host,{phase:'lobby',index:0,game:1},204);
 const clients=await Promise.all(keys.map(key=>state(key)));
 const artistIndex=clients.findIndex(s=>s.party.drawing);
 assert.ok(artistIndex>=0);
 const artist=keys[artistIndex],answer=clients[artistIndex].party.prompt;
 const [writer, otherGuesser]=keys.filter(key=>key!==artist);
 const live=await fetch(base+'/api/rooms'+path+'/live',{headers:{'x-game-key':otherGuesser},signal:otherConnection.signal});
 assert.equal(live.status,200,'The third player stays in the room for the next drawing');
 assert.equal((await state()).party.prompt,undefined);
 await tvContext.addInitScript(({code,key})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:true})),{code:created.code,key:created.host});
 await phoneContext.addInitScript(({code,key})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false})),{code:created.code,key:artist});
 const tv=await tvContext.newPage(),phone=await phoneContext.newPage();
 tv.on('pageerror',e=>errors.push('TV: '+e.message));
 phone.on('pageerror',e=>errors.push('Phone: '+e.message));
 await tv.goto(base,{waitUntil:'domcontentloaded'});
 await phone.goto(base,{waitUntil:'domcontentloaded'});
 await tv.locator('.sketch-game').waitFor();
 await phone.locator('canvas[data-sketch-interactive]').waitFor();
 assert.ok(!(await tv.locator('.sketch-game').innerText()).includes(answer),'Private prompt must not appear on the TV');
 assert.ok((await phone.locator('.sketch-secret').innerText()).toLowerCase().includes(answer.toLowerCase()));
 await guessContext.addInitScript(({code,key})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false})),{code:created.code,key:writer});
 const guessingPhone=await guessContext.newPage();
 guessingPhone.on('pageerror',e=>errors.push('Guesser: '+e.message));
 await guessingPhone.goto(base,{waitUntil:'domcontentloaded'});
 const guess=guessingPhone.getByRole('textbox',{name:'Your guess'});
 await guess.fill('unfinished sketch');
 await guess.evaluate(input=>input.setSelectionRange(2,7));
 const blue = phone.getByRole('button',{name:'Blue ink'});
 const thick = phone.getByRole('button',{name:'Thick'});
 await blue.tap();
 await thick.tap();
 const heldCanvas=await phone.locator('#sketch-board').elementHandle();
 await heldCanvas.evaluate(node=>node.addEventListener('pointerdown',event=>{node.dataset.testPointer=String(event.pointerId);},{once:true}));
 const rect=await phone.locator('#sketch-board').boundingBox();
 assert.ok(rect.width>200&&rect.height>100);
 await phone.mouse.move(rect.x+rect.width*.15,rect.y+rect.height*.25);
 await phone.mouse.down();
 for(let i=1;i<=8;i++){
  await phone.mouse.move(rect.x+rect.width*(.15+.06*i),rect.y+rect.height*(.25+.035*i),{steps:2});
  if(i===4){
   // Another player's correct guess updates the count while the artist still
   // holds the pen. Replacing this canvas used its detached zero-size bounds
   // for the rest of the gesture, sending the stroke straight to the edge.
   await api(path+'/party',otherGuesser,{game:1,index:0,action:'guess',text:answer},204);
   await phone.getByText(/1 correct guess$/).waitFor();
   assert.ok(await heldCanvas.evaluate(node=>node.isConnected),'A live held sketch canvas survives another correct guess');
   assert.equal(await phone.locator('#sketch-board').evaluate((node,original)=>node===original,heldCanvas),true);
   assert.ok(await heldCanvas.evaluate(node=>node.hasPointerCapture(Number(node.dataset.testPointer))),'The held pointer remains captured after the count update');
  }
 }
 await phone.mouse.up();
 await tv.waitForFunction(()=>Number(document.querySelector('#sketch-board')?.dataset.sketchKey?.split(':')[0])>0,{timeout:15000});
 const strokes=(await state()).party.strokes;
 assert.ok(strokes.length>=1,'Drawing strokes should reach the server');
 assert.ok(strokes.every(s=>s.colour==='#258dd3' && s.weight===8),'The artist draws with the selected brush');
 const points=strokes.flatMap(stroke=>stroke.points);
 assert.ok(Math.abs(Math.max(...points.map(point=>point[0]))-630)<=2,'The held stroke keeps real coordinates instead of jumping to x=1000');
 assert.ok(Math.abs(points.at(-1)[1]-530)<=2,'The held stroke keeps its final vertical coordinate');
 const pixels=await tv.locator('#sketch-board').evaluate(node=>{
  const data=node.getContext('2d').getImageData(0,0,node.width,node.height).data;let count=0;
  for(let i=3;i<data.length;i+=4)if(data[i])count++;return count;
 });
 assert.ok(pixels>15,'TV must display the real drawn lines');
 await tv.screenshot({path:'browser-screenshots/sketch-drawing-tv-1280x720.png'});
 await phone.screenshot({path:'browser-screenshots/sketch-drawing-phone-390x844.png'});
 await guessingPhone.getByText(/1 correct guess$/).waitFor();
 await phone.getByText(/1 correct guess$/).waitFor();
 assert.equal(await blue.getAttribute('aria-pressed'),'true','A new correct guess preserves the selected ink');
 assert.equal(await thick.getAttribute('aria-pressed'),'true','A new correct guess preserves the selected width');
 assert.equal(await guess.inputValue(),'unfinished sketch','Another player solving the sketch must preserve the draft');
 assert.deepEqual(await guess.evaluate(input=>[input===document.activeElement,input.selectionStart,input.selectionEnd]),[true,2,7]);
 await guessingPhone.getByRole('button',{name:'Guess',exact:true}).click();
 await guessingPhone.getByText('1 of 5 tries used').waitFor();
 assert.equal(await guess.inputValue(),'','A submitted wrong guess clears for the next try');
 // Hold the response for one real accepted stroke. Later stroke/clear taps
 // remain in the phone's queue while the host moves to another game instance.
 let releaseStroke, strokeAccepted;
 const accepted=new Promise(resolve=>{strokeAccepted=resolve;});
 const responseGate=new Promise(resolve=>{releaseStroke=resolve;releaseDelayedStroke=resolve;});
 let delayedStroke=false;
 const sentAfterDelayed=[];
 await phone.route(base+'/api/rooms'+path+'/party',async route=>{
  const data=route.request().postDataJSON();
  if(data.action==='stroke'&&!delayedStroke){
   delayedStroke=true;
   const response=await route.fetch();
   assert.equal(response.status(),204,'The held response belongs to a real accepted old-round stroke');
   strokeAccepted();
   await responseGate;
   await route.fulfill({response});
  }else{sentAfterDelayed.push(data.action);await route.continue();}
 });
 await phone.mouse.move(rect.x+rect.width*.2,rect.y+rect.height*.2);
 await phone.mouse.down();
 await phone.waitForTimeout(160);
 await phone.mouse.move(rect.x+rect.width*.35,rect.y+rect.height*.3,{steps:3});
 await accepted;
 await phone.mouse.move(rect.x+rect.width*.55,rect.y+rect.height*.4,{steps:4});
 await phone.mouse.up();
 const queuedClear=await phone.locator('[data-action="sketch-clear"]').elementHandle();
 await phone.locator('[data-action="sketch-clear"]').click();
 await guess.fill(answer);
 await guessingPhone.getByRole('button',{name:'Guess',exact:true}).click();
 await tv.locator('.sketch-reveal').waitFor();
 const revealed=await state();assert.equal(revealed.phase,'sketch-reveal');
 assert.equal(await heldCanvas.evaluate(node=>node.isConnected),false,'The old live canvas is discarded at the reveal');
 assert.equal(await phone.locator('canvas[data-sketch-interactive]').count(),0,'Revealed drawings cannot accept new strokes');
 assert.equal(revealed.party.answer,answer);
 assert.equal(revealed.players.reduce((n,p)=>n+p.score,0),300,'150 + 100 for guesses and 50 for the artist');
 await tv.locator('.sketch-reveal').waitFor();
 const fit=async(page,width,height,label)=>{
  const m=await page.evaluate(()=>({w:document.scrollingElement.scrollWidth,h:document.scrollingElement.scrollHeight,y:document.querySelector('#sketch-board').getBoundingClientRect().bottom}));
  assert.ok(m.w<=width+2,label+' horizontal overflow '+JSON.stringify(m));
  assert.ok(m.h<=height+2,label+' vertical overflow '+JSON.stringify(m));
  assert.ok(m.y<=height+2,label+' canvas offscreen '+JSON.stringify(m));
 };
 await fit(tv,1280,720,'TV 720p');
 await tv.screenshot({path:'browser-screenshots/sketch-reveal-tv-1280x720.png'});
 await fit(phone,390,844,'Phone 390px');
 await phone.screenshot({path:'browser-screenshots/sketch-reveal-phone-390x844.png'});
 await tv.setViewportSize({width:1920,height:1080});
 await fit(tv,1920,1080,'TV 1080p');
 await tv.screenshot({path:'browser-screenshots/sketch-reveal-tv-1920x1080.png'});
 await api(path+'/advance',created.host,{phase:'sketch-reveal',index:0,game:1},204);
 const next=await state();
 assert.equal(next.phase,'sketch-draw');
 assert.equal(next.index,1);
 assert.equal(next.party.prompt,undefined);
 assert.equal(next.party.strokes.length,0,'The next artist gets a clean drawing board');
 await phone.locator('.game[data-phase="sketch-draw"]').waitFor();
 assert.equal(await phone.locator('canvas[data-sketch-interactive]').count(),0,'The previous artist loses drawing controls on rotation');
 const advanceCurrent=async()=>{
  const current=await state();
  await api(path+'/advance',created.host,{phase:current.phase,index:current.index,game:current.game,lobbyVersion:current.lobbyVersion},204);
 };
 const ownTurn=async()=>{
  // The server rotates every connected artist. Complete real rounds/rematch,
  // never inject a preferred artist or change the server's private queue.
  for(let attempts=0;attempts<14;attempts++){
   const current=await state(artist);
   if(current.phase==='sketch-draw'&&current.party.drawing){
    await phone.waitForFunction(prefix=>document.querySelector('.game')?.dataset.deckKey?.startsWith(prefix),created.code+'/'+current.game+'/'+current.index+'/sketch-draw');
    await phone.locator('canvas[data-sketch-interactive]').waitFor();
    return current;
   }
   if(current.phase==='finished')await api(path+'/rematch',created.host,{game:current.game,sameGame:true},204);
   else await advanceCurrent();
  }
  assert.fail('The original artist must receive another turn within the fair rotation');
 };
 const replay=await ownTurn();
 assert.ok(replay.game>1,'The delayed queue crosses a genuine same-room rematch');
 releaseStroke();
 await phone.waitForFunction(node=>!node.disabled,queuedClear);
 assert.equal(await phone.locator('#game-error').textContent(),'');
 assert.deepEqual(sentAfterDelayed,[],'Old queued strokes and Clear cannot be retargeted to a later drawing turn');
 assert.equal((await state()).party.strokes.length,0,'A rematch starts clean even after a delayed response');
 assert.equal((await state(artist)).party.clearsLeft,3,'The old Clear does not spend a new round clear');
 await phone.unroute(base+'/api/rooms'+path+'/party');
 const fresh=await phone.locator('#sketch-board').boundingBox();
 await phone.mouse.move(fresh.x+20,fresh.y+20);await phone.mouse.down();
 await phone.mouse.move(fresh.x+70,fresh.y+55,{steps:4});
 // Leaving to the same-room lobby during a gesture must not leave the painter
 // permanently busy. The next valid artist can draw normally after restart.
 await api(path+'/end-game',created.host,{game:replay.game,confirm:true},204);
 await phone.locator('.game[data-phase="lobby"]').waitFor();
 await phone.mouse.up();
 const lobby=await state();
 await api(path+'/configure',created.host,{mode:'sketch',category:'mixed',format:'choice',count:3,seconds:0,phaseTimers:{draw:0},playStyle:'individual',game:lobby.game,lobbyVersion:lobby.lobbyVersion},204);
 await advanceCurrent();
 await ownTurn();
 const restarted=await phone.locator('#sketch-board').boundingBox();
 await phone.mouse.move(restarted.x+20,restarted.y+20);await phone.mouse.down();
 await phone.mouse.move(restarted.x+80,restarted.y+60,{steps:5});await phone.mouse.up();
 for(let tries=0;tries<30&&!(await state()).party.strokes.length;tries++)await phone.waitForTimeout(50);
 assert.ok((await state()).party.strokes.length>0,'The artist can draw after leaving mid-gesture and restarting');
 assert.deepEqual(errors,[]);
 console.log('PASS: Sketch Sprint live phone drawing, TV pixels, secrets, scoring 720p/1080p/390px layouts, held strokes, delayed input, rematch and early-exit recovery');
}finally{releaseDelayedStroke?.();otherConnection.abort();await guessContext.close();await phoneContext.close();await tvContext.close();await browser.close();}
