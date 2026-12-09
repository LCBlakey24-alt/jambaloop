// Deterministic visual cases use a real sealed restore under a local test key.
// Production has no fixture route or client-selected deck. Every play below
// uses the ordinary authenticated phone controls and public room snapshots.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {setTimeout as pause} from 'node:timers/promises';
import {chromium} from 'playwright';
import {act,createDeck,createGame} from '../bank-game.js';
import {keepRoom,openKept,sealingKey} from '../room-handover.js';

const port = process.env.BANK_PRESENTATION_PORT || '32110';
const site = 'http://127.0.0.1:' + port;
const secret = 'bank-presentation-browser-test-key';
const seal = sealingKey(secret);
const output = process.env.BANK_SCREENSHOTS || 'browser-screenshots';
let server, browser;
const errors = [];
const failedAssets = [];

async function startServer() {
  server = spawn(process.execPath,['server.js'],{cwd:new URL('..',import.meta.url).pathname,
    env:{...process.env,PORT:port,PUBLIC_URL:site,ROOM_SEAL_KEY:secret,ROOM_HANDOVER_URL:'',RENDER_EXTERNAL_URL:''},
    stdio:['ignore','pipe','pipe']});
  let message = '';
  server.stderr.on('data',chunk => {message += String(chunk);});
  const [line] = await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([status]) => {throw Error('Bank browser server exited '+status+': '+message);})]);
  assert.match(String(line),/http:\/\/localhost:/);
  server.stdout.resume();
}
async function stopServer() {
  if (server?.exitCode === null) {const ended = once(server,'exit');server.kill('SIGTERM');await ended;}
}
async function api(path,key,body,status=body===undefined?200:204) {
  const response = await fetch(site+'/api/rooms'+path,{method:body===undefined?'GET':'POST',
    headers:{'content-type':'application/json',...(key&&{'x-game-key':key})},
    ...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(10000)});
  assert.equal(response.status,status,path+': '+(response.ok?'':await response.clone().text()));
  return status===204 ? undefined : response.json();
}
async function prepare({name,prefix,bank=0,guesses=0,count=2,target=20}) {
  const created = await api('',null,{mode:'bank',category:'mixed',format:'choice',count:1,seconds:0,
    playStyle:'individual',bankTarget:target,bankJokerCount:2},201);
  const path = '/'+created.code;
  const seats = [];
  for (let index=0;index<count;index++) seats.push(await api(path+'/join',null,{name:'Player '+(index+1)},201));
  const lobby = await api(path,created.host);
  await api(path+'/advance',created.host,{game:lobby.game,phase:lobby.phase,index:lobby.index,lobbyVersion:lobby.lobbyVersion});
  const kept = await api(path+'/keep',created.host);
  const {room} = openKept(seal,kept.room,kept.faces);
  const deck = createDeck({jokerCount:2});
  const ordered = [...prefix.map(id=>deck.find(card=>card.id===id)),...deck.filter(card=>!prefix.includes(card.id))];
  let state = createGame({gameId:room.bank.gameId,players:[...room.players.values()],target,jokerCount:2},
    {deckFactory:()=>structuredClone(ordered)});
  state.players[0].bank = bank;
  for(let index=0;index<guesses;index++) {
    const result = act(state,{role:'player',playerId:state.currentPlayerId},{gameId:state.gameId,turnId:state.turnId,
      revision:state.revision,actionId:'prepared-'+index,type:'predict',direction:'higher'});
    assert.equal(result.ok,true);state=result.state;
  }
  room.bank=state;room.phase='bank-turn';
  for(const player of room.players.values()) player.score=state.players.find(entry=>entry.id===player.id).bank;
  return {name,path,...created,seats,kept:keepRoom(seal,room)};
}
async function screen(fixture,phone=false) {
  const context = await browser.newContext({viewport:phone?{width:320,height:568}:{width:1280,height:720},
    isMobile:phone,hasTouch:phone,reducedMotion:'no-preference'});
  await context.addInitScript(({code,key,host})=>{
    sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host}));
    sessionStorage.setItem('jambaloop-welcomed',code);
    window.bankImageMotions=0;
    window.bankStageMotions=0;
    window.bankAudioCalls=0;
    const animate=Element.prototype.animate;
    Element.prototype.animate=function(...args){
      if(this.matches('.bank-card img'))window.bankImageMotions++;
      if(this.closest('.bank-stage'))window.bankStageMotions++;
      return animate.apply(this,args);
    };
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(...args){window.bankAudioCalls++;return play.apply(this,args);};
  },{code:fixture.code,key:phone?fixture.seats[0].key:fixture.host,host:!phone});
  const page = await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{
    const path=new URL(response.url()).pathname;
    if(response.status()>=400&&/\.(svg|webp|css|js|mp3|jpg)$/.test(path))failedAssets.push(path+':'+response.status());
  });
  await page.goto(site+(phone?'':'/?tv'),{waitUntil:'domcontentloaded'});
  await page.locator('.bank-stage').waitFor();
  await page.evaluate(()=>document.fonts.ready);
  return page;
}
async function rendered(page,state) {
  await page.waitForFunction(revision=>Number(document.querySelector('.bank-stage')?.dataset.bankRevision)===revision,state.bank.revision);
}
async function fit(page,controls=false) {
  await page.evaluate(()=>document.fonts.ready);
  // After a viewport change, let finite transitions and entrances settle before hit-testing:
  // a control mid-transition can briefly sit under a neighbour and read as unreachable.
  await page.evaluate(()=>Promise.all(document.getAnimations()
    .filter(a=>a.effect?.getTiming?.().iterations!==Infinity)
    .map(a=>a.finished.catch(()=>{})))
    .then(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))));
  const result=await page.evaluate(controls=>{
    const root=document.scrollingElement;
    const selector=controls?'[data-bank-actions] button, .bank-next, .bank-replay button':'.bank-stage, .bank-head, .bank-card, .bank-trail, .bank-scores, .bank-standings, .bank-progress, .bank-call';
    const rows=[...document.querySelectorAll(selector)].filter(el=>el.getClientRects().length).map(el=>{
      const b=el.getBoundingClientRect();return {label:el.className,x:b.x,y:b.y,right:b.right,bottom:b.bottom,w:b.width,h:b.height,
        reachable:!controls||el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))};
    });
    return {width:innerWidth,height:innerHeight,scroll:[root.scrollWidth,root.scrollHeight],
      bad:rows.filter(r=>r.x<-.5||r.y<-.5||r.right>innerWidth+1||r.bottom>innerHeight+1||(controls&&(r.w<43.5||r.h<43.5||!r.reachable)))};
  },controls);
  const okay=result.scroll[0]<=result.width+1&&result.scroll[1]<=result.height+1&&!result.bad.length;
  if(!okay)await shot(page,'layout-failure');
  assert.ok(okay,JSON.stringify(result));
}
async function checkRegisters(page, bank, host) {
  const observed = await page.locator('.bank-stage').evaluate((stage, host) => {
    const marker = stage.querySelector('.bank-lock-tick').getBoundingClientRect();
    const labels = stage.querySelector('.bank-progress-labels');
    const threshold = labels.firstElementChild.getBoundingClientRect();
    const win = labels.lastElementChild.getBoundingClientRect();
    const text = document.createRange();
    text.selectNodeContents(labels.firstElementChild);
    const pocket = stage.querySelector('.bank-card-pocket');
    const face = pocket.querySelector('img');
    return {
      thresholdError:Math.abs(threshold.right - (marker.left + marker.width / 2)),
      labelsOverlap:text.getBoundingClientRect().right > win.left + 1,
      face:face.getAttribute('src'),
      stock:getComputedStyle(pocket,'::after').backgroundImage,
      art:getComputedStyle(stage.querySelector(host ? '.bank-table-card' : '.bank-phone-cardline')).backgroundImage,
      score:[...stage.querySelectorAll('.bank-scores dt')].map(label=>label.textContent),
    };
  },host);
  assert.ok(observed.thresholdError < 2.5,'last-bank label must point to its tick: '+JSON.stringify(observed));
  assert.equal(observed.labelsOverlap,false,'threshold and goal labels must stay readable');
  assert.equal(observed.face,'/bank/cards/'+bank.currentCard.id+'.svg');
  assert.match(observed.stock,/\/bank\/cards\/back\.svg/,'the stock shows only card backs');
  assert.match(observed.art,host ? /counting-desk\.webp/ : /phone\/bank\.webp/);
  assert.deepEqual(observed.score,['Banked','Run at risk','Combined']);
}

async function shot(page,name) {await page.screenshot({path:`${output}/bank-polish-${name}.png`,animations:'disabled'});}
async function choose(fixture,phone,tv,action,direction) {
  const before=await api(fixture.path,fixture.host);
  const selector=`[data-action="${action}"]${direction?`[data-bank-direction="${direction}"]`:''}`;
  const [response]=await Promise.all([phone.waitForResponse(res=>res.request().method()==='POST'&&new URL(res.url()).pathname.endsWith('/bank')),
    phone.locator(selector).tap()]);
  assert.equal(response.status(),204);
  const state=await api(fixture.path,fixture.host);
  assert.ok(state.bank.revision>before.bank.revision);
  await Promise.all([rendered(phone,state),rendered(tv,state)]);
  return state;
}

try {
  await mkdir(output,{recursive:true});
  await startServer();
  const cases=[];
  cases.push(await prepare({name:'run',prefix:['clubs-2','hearts-8','spades-5','diamonds-11','hearts-4','spades-10','diamonds-3','hearts-9','spades-6'],count:12}));
  cases.push(await prepare({name:'wrong',prefix:['clubs-2','hearts-8','spades-3'],bank:9,guesses:1}));
  cases.push(await prepare({name:'pair',prefix:['clubs-2','hearts-8','spades-8'],bank:9,guesses:1}));
  cases.push(await prepare({name:'joker',prefix:['clubs-2','hearts-8','joker-1'],bank:9,guesses:1}));
  cases.push(await prepare({name:'replacement',prefix:['joker-1','hearts-8','spades-5'],bank:9}));
  cases.push(await prepare({name:'last-bank',prefix:['clubs-1','clubs-2','clubs-3','clubs-4','clubs-5'],bank:12,guesses:3}));
  for(const target of [30,40]) cases.push(await prepare({name:'target-'+target,prefix:['clubs-2'],target}));
  cases.push(await prepare({name:'win',prefix:['clubs-1','clubs-2','clubs-3','clubs-4','clubs-5','clubs-6'],bank:15,guesses:4}));
  await stopServer();
  await startServer();
  for(const fixture of cases)await api('/restore',fixture.host,{room:fixture.kept.room,faces:fixture.kept.faces},201);
  browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
  for(const fixture of cases) {
    const tv=await screen(fixture),phone=await screen(fixture,true);
    assert.equal(await tv.evaluate(()=>window.bankImageMotions),0,'hydration does not re-flip an old card');
    assert.equal(await phone.evaluate(()=>window.bankImageMotions),0);
    await fit(tv);await fit(phone);await fit(phone,true);
    let state;
    if(fixture.name==='run') {
      for(let index=0;index<8;index++) {
        state=await choose(fixture,phone,tv,'bank-predict',index%2?'lower':'higher');
        assert.equal(state.bank.run,index+1);
        assert.equal(await tv.evaluate(()=>window.bankImageMotions),index+1);
        assert.equal(await phone.evaluate(()=>window.bankImageMotions),index+1);
        assert.match(await phone.locator('.bank-call').innerText(),/chosen/);
        assert.equal(await phone.locator('[data-action="bank-save"]').isEnabled(),true,'controls remain usable during the short effect');
      }
      assert.equal(await tv.locator('.bank-trail-card').count(),6);
      assert.match(await tv.locator('.bank-trail-label').innerText(),/Last 6 of 9/);
      assert.equal(state.bank.trailTotal,9);
      for(const size of [{width:320,height:568},{width:390,height:844},{width:568,height:320},{width:844,height:390}]) {
        await phone.setViewportSize(size);await fit(phone);await fit(phone,true);await checkRegisters(phone,state.bank,false);await shot(phone,'run-phone-'+size.width);
      }
      for(const size of [{width:1024,height:768},{width:1280,height:720},{width:1920,height:1080}]) {
        await tv.setViewportSize(size);await fit(tv);await checkRegisters(tv,state.bank,true);await shot(tv,'run-tv-'+size.width);
      }
      await phone.emulateMedia({reducedMotion:'reduce'});
      const motions=await phone.evaluate(()=>window.bankStageMotions);
      state=await choose(fixture,phone,tv,'bank-save');
      assert.equal(state.bank.bank,8);
      assert.equal(state.bank.run,0);
      for (const page of [phone,tv]) {
        for (const field of ['bank','combined']) {
          const transform=await page.locator(`[data-bank-fill="${field}"]`).evaluate(el=>el.style.transform);
          assert.equal(transform,`scaleX(${state.bank[field]/state.bank.target})`);
        }
      }
      assert.equal(await phone.evaluate(()=>window.bankStageMotions),motions,'reduced motion shows the settled outcome');
      await shot(tv,'banked-tv');
      await phone.setViewportSize({width:390,height:844});await fit(phone,true);await shot(phone,'banked-phone-390');
    } else if(fixture.name==='replacement') {
      for(const size of [{width:320,height:568},{width:390,height:844},{width:568,height:320},{width:844,height:390}]) {
        await phone.setViewportSize(size);await fit(phone);await fit(phone,true);await shot(phone,'opening-joker-'+size.width);
      }
      state=await choose(fixture,phone,tv,'bank-replace');
      assert.equal(state.bank.run,0);assert.equal(state.bank.bank,9);
      assert.deepEqual(state.bank.turnTrail.map(entry=>entry.kind),['opening','replacement']);
      assert.equal(await phone.locator('[data-action="bank-replace"]').count(),0);
      await shot(tv,'replaced-tv');
    } else if(fixture.name.startsWith('target-')) {
      state=await api(fixture.path,fixture.host);
      assert.equal(state.bank.lastBankTotal,state.bank.target-5);
      for(const [page,host] of [[phone,false],[tv,true]]) await checkRegisters(page,state.bank,host);
    } else if(fixture.name==='last-bank') {
      assert.match(await phone.locator('.bank-instruction').innerText(),/Bank now at 15/);
      assert.equal(await phone.locator('[data-action="bank-save"]').isEnabled(),true);
      await shot(phone,'last-bank-phone-320');
      state=await choose(fixture,phone,tv,'bank-predict','higher');
      assert.equal(state.bank.finalStretch,true);
      assert.equal(await phone.locator('[data-action="bank-save"]').count(),0);
      assert.match(await phone.locator('h1').innerText(),/Banking is locked/i);
      await fit(phone);await fit(phone,true);await shot(phone,'final-stretch-phone-320');
    } else {
      if(fixture.name==='wrong') {
        const count=await tv.evaluate(()=>window.bankImageMotions);
        await api(fixture.path+'/join',null,{name:'Waiting player'},201);
        await pause(350);
        assert.equal(await tv.evaluate(()=>window.bankImageMotions),count,'presence/count updates do not re-flip cards');
      }
      state=await choose(fixture,phone,tv,'bank-predict','higher');
      const outcome=fixture.name==='win'?'won':fixture.name;
      assert.equal(state.bank.latestEvent.type,outcome);
      assert.equal(state.bank.bank,fixture.name==='joker'?0:fixture.name==='win'?15:9);
      assert.equal(state.bank.run,fixture.name==='win'?5:0);
      if(fixture.name==='win'){
        assert.equal(state.phase,'finished');
        for(const page of [tv,phone]) assert.equal(await page.locator('.bank-finale .bank-ranks').getAttribute('aria-label'),'5 of clubs to 6 of clubs');
      }
      for(const size of [{width:320,height:568},{width:390,height:844},{width:568,height:320},{width:844,height:390}]) {
        await phone.setViewportSize(size);await fit(phone);await fit(phone,true);await shot(phone,fixture.name+'-phone-'+size.width);
      }
      await fit(tv);await shot(tv,fixture.name+'-tv');
    }
    assert.equal(await phone.evaluate(()=>window.bankAudioCalls),0,'phones stay silent');
    for(const key of [fixture.host,...fixture.seats.map(seat=>seat.key)]) {
      const view=(await api(fixture.path,key)).bank;
      assert.ok(view.turnTrail.length<=6);
      for(const field of ['deck','cursor','receipts','activeIndex'])assert.equal(view[field],undefined);
    }
    await tv.context().close();await phone.context().close();
  }
  assert.deepEqual(errors,[]);assert.deepEqual([...new Set(failedAssets)],[]);
  console.log('PASS: Bank public trail, accepted choice feedback, distinct bank/wrong/pair/Joker/win, 12-player TV, 320px/landscape phones, once-per-action effects, reduced motion and silent phones.');
} finally {
  await browser?.close();
  await stopServer();
}
