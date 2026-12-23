// Actual room APIs and shuffled decks throughout; no fixture endpoint or hidden draw access.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {playWithSettings,startParty} from './settings-helpers.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const output = process.env.BANK_SCREENSHOTS || 'browser-screenshots';
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome', args:['--no-sandbox','--disable-dev-shm-usage']});
await mkdir(output,{recursive:true});
const errors = [];
const failedAssets = [];
const action = (page,name) => page.locator(`[data-action="${name}"]:visible`).first();
const session = page => page.evaluate(()=>JSON.parse(sessionStorage.getItem('quizmas-session')));
const capture = (page,name) => page.screenshot({animations:'disabled',path:`${output}/bank-${name}.png`});
let requestNumber = 0;

async function screen(width,height,mobile=false) {
  const context = await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
  const page = await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{
    const path = new URL(response.url()).pathname;
    if (response.status() >= 400 && /\.(svg|webp|css|js|mp3|mp4|jpg|vtt)$/.test(path)) failedAssets.push(path+':'+response.status());
  });
  return page;
}

async function send(page,button,endpoint,touch=false) {
  const [response] = await Promise.all([
    page.waitForResponse(res=>res.request().method()==='POST' && new URL(res.url()).pathname.endsWith('/'+endpoint)),
    touch ? button.tap() : button.click(),
  ]);
  // Successful 204 responses have no body. Chromium may discard that network
  // resource before CDP can retrieve it; only read a body when diagnosing failure.
  if (!response.ok()) assert.fail(endpoint+' returned '+response.status()+' '+await response.text());
  return response.request().postDataJSON();
}

async function fit(page,selector,interactive=false) {
  if (selector === '.bank-stage') selector = '.bank-stage, .bank-card, .bank-scores, .bank-standings, .bank-head';
  await page.evaluate(()=>document.fonts.ready);
  const result = await page.evaluate(({selector,interactive})=>{
    const {innerWidth:width,innerHeight:height}=window;
    const root=document.scrollingElement;
    const metrics=[...document.querySelectorAll(selector)].filter(el=>el.getClientRects().length).map(el=>{
      const {x,y,right,bottom,width:w,height:h}=el.getBoundingClientRect();
      return {x,y,right,bottom,w,h,label:el.getAttribute('aria-label')||el.textContent.slice(0,50)};
    });
    return {width,height,overflow:root.scrollWidth>width+1||root.scrollHeight>height+1,count:metrics.length,
      bad:metrics.filter(m=>m.x < -1||m.y < -1||m.right > width+1||m.bottom > height+1||(interactive&&(m.w<43.5||m.h<43.5)))};
  },{selector,interactive});
  assert.ok(result.count>0&&!result.overflow&&!result.bad.length,selector+' layout '+JSON.stringify(result));
}

async function rendered(page,state) {
  await page.waitForFunction(({gameId,revision})=>{
    const stage=document.querySelector('.bank-stage');
    return stage?.dataset.bankGameId===gameId&&Number(stage.dataset.bankRevision)===revision;
  },{gameId:state.bank.gameId,revision:state.bank.revision});
  await page.locator('.bank-card img').evaluateAll(images=>Promise.all(images.map(image=>image.decode())));
}

function envelope(state,type,extra={}) {
  return {game:state.game,gameId:state.bank.gameId,turnId:state.bank.turnId,revision:state.bank.revision,
    actionId:'browser-'+(++requestNumber),type,...extra};
}

function assertPublic(state) {
  assert.equal(state.mode,'bank');
  assert.equal(state.question,undefined,'Bank must never send a quiz question');
  assert.equal(state.party,undefined);
  for (const secret of ['deck','cursor','receipts','activeIndex']) assert.equal(state.bank[secret],undefined,secret+' stays server-private');
  assert.equal(state.bank.combined,state.bank.bank+state.bank.run);
  assert.ok([20,30,40].includes(state.bank.target));
}

function assertPrediction(before,after,direction) {
  const card=after.bank.currentCard;
  const correct=card.suit!=='joker'&&card.rank!==before.bank.currentCard.rank
    &&(direction==='higher')===(card.rank>before.bank.currentCard.rank);
  if (card.suit==='joker') {
    assert.equal(after.bank.bank,0);assert.equal(after.bank.run,0);assert.equal(after.bank.latestEvent.type,'joker');
  } else if (!correct) {
    assert.equal(after.bank.bank,before.bank.bank);assert.equal(after.bank.run,0);
    assert.equal(after.bank.latestEvent.type,card.rank===before.bank.currentCard.rank?'pair':'wrong');
  } else {
    assert.equal(after.bank.bank,before.bank.bank);assert.equal(after.bank.run,before.bank.run+1);
    assert.equal(after.phase,after.bank.combined===after.bank.target?'finished':'bank-turn');
  }
}

async function recoveryCase(tv,jokerPhone) {
  await tv.goto(site,{waitUntil:'domcontentloaded'});
  // Finish the visual coverage with a second real room at the twelve-player cap.
  // Only the first turn is needed to check the full bank table. Seats are normal
  // authenticated joins; no deck or score is injected.
  const create=await tv.request.post(site+'/api/rooms',{data:{mode:'bank',category:'mixed',format:'choice',count:1,seconds:0,playStyle:'individual',bankTarget:20,bankJokerCount:2}});
  assert.equal(create.status(),201);const large=await create.json();
  const largeUrl=site+'/api/rooms/'+large.code;
  const seats=[];
  for (let i=0;i<12;i++) {
    const name='Player '+String(i+1).padStart(2,'0');
    const joined=await tv.request.post(largeUrl+'/join',{data:{name}});
    assert.equal(joined.status(),201);seats.push({...await joined.json(),name});
  }
  await tv.evaluate(large=>sessionStorage.setItem('quizmas-session',JSON.stringify({code:large.code,key:large.host,host:true})),large);
  await tv.goto(site,{waitUntil:'domcontentloaded'});
  await tv.locator('.game[data-phase="lobby"]').waitFor();
  await send(tv,action(tv,'advance'),'advance');
  await tv.locator('.bank-standings li').last().waitFor();
  assert.equal(await tv.locator('.bank-standings li').count(),12);
  await fit(tv,'.bank-stage');await capture(tv,'twelve-player-tv');
  const largeSnapshot=async()=>{
    const response=await tv.request.get(largeUrl,{headers:{'x-game-key':large.host}});
    assert.equal(response.status(),200);return response.json();
  };
  const largePost=async(endpoint,key,data,expected=204)=>{
    const response=await tv.request.post(largeUrl+'/'+endpoint,{headers:{'x-game-key':key},data});
    assert.equal(response.status(),expected,endpoint+' '+await response.text());
  };
  let largeState=await largeSnapshot();
  // Find a naturally shuffled opening Joker for real UI/recovery coverage.
  // These are ordinary authenticated turns, never access to a future draw.
  for (let draws=0;draws<1200&&!(largeState.bank?.phase==='opening'&&largeState.bank.currentCard.suit==='joker');draws++) {
    if (largeState.phase==='finished') {
      await largePost('rematch',large.host,{game:largeState.game,sameGame:true});
      largeState=await largeSnapshot();
    }
    if (['lobby','bank-result'].includes(largeState.phase)) {
      await largePost('advance',large.host,{game:largeState.game,index:largeState.index,phase:largeState.phase,lobbyVersion:largeState.lobbyVersion});
    } else {
      const current=largeState.bank.players.find(player=>player.id===largeState.bank.currentPlayerId);
      const seat=seats.find(player=>player.name===current.name);
      const bankNow=largeState.bank.run>0&&largeState.bank.combined<=largeState.bank.lastBankTotal;
      await largePost('bank',seat.key,envelope(largeState,bankNow?'bank':'predict',bankNow?{}:{direction:largeState.bank.currentCard.rank<=7?'lower':'higher'}));
    }
    largeState=await largeSnapshot();
  }
  assert.equal(largeState.bank.currentCard.suit,'joker','an actual shuffled opening Joker is required for this browser case');
  assert.equal(largeState.bank.phase,'opening');
  const active=largeState.bank.players.find(player=>player.id===largeState.bank.currentPlayerId);
  const activeSeat=seats.find(seat=>seat.name===active.name);
  await jokerPhone.goto(site,{waitUntil:'domcontentloaded'});
  await jokerPhone.evaluate(({large,activeSeat})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code:large.code,key:activeSeat.key,name:activeSeat.name,host:false})),{large,activeSeat});
  await jokerPhone.goto(site,{waitUntil:'domcontentloaded'});
  await rendered(jokerPhone,largeState);await rendered(tv,largeState);
  for (const [width,height] of [[320,568],[390,844],[844,390]]) {
    await jokerPhone.setViewportSize({width,height});
    await fit(jokerPhone,'.bank-stage');await fit(jokerPhone,'[data-bank-actions] button',true);await capture(jokerPhone,'joker-'+width);
  }
  await fit(tv,'.bank-stage');await capture(tv,'twelve-player-opening-joker');
  const bankBeforePass=largeState.bank.bank;
  const pass=envelope(largeState,'pass',{confirm:true});
  await jokerPhone.goto('about:blank');
  await largePost('bank-pass',large.host,pass,409);
  await action(tv,'bank-pass').waitFor({timeout:45000});
  const otherSeat=seats.find(seat=>seat.key!==activeSeat.key);
  await largePost('bank-pass',otherSeat.key,pass,403);
  tv.once('dialog',dialog=>dialog.dismiss());
  await action(tv,'bank-pass').click();
  assert.equal((await largeSnapshot()).bank.revision,largeState.bank.revision,'cancelling recovery does not end the turn');
  tv.once('dialog',dialog=>{
    assert.match(dialog.message(),/Joker/);
    assert.match(dialog.message(),new RegExp(String(bankBeforePass)));
    dialog.accept();
  });
  await send(tv,action(tv,'bank-pass'),'bank-pass');
  largeState=await largeSnapshot();
  assert.equal(largeState.bank.latestEvent.type,'joker');
  assert.equal(largeState.bank.latestEvent.reason,'disconnected');
  assert.equal(largeState.bank.latestEvent.bankLost,bankBeforePass);
  assert.equal(largeState.bank.bank,0);
  await jokerPhone.goto(site,{waitUntil:'domcontentloaded'});
  await rendered(jokerPhone,largeState);
  assert.equal((await session(jokerPhone)).key,activeSeat.key);
  await rendered(tv,largeState);await fit(tv,'.bank-stage');await capture(tv,'disconnected-joker-result');
}

try {
  const tv=await screen(1280,720);
  if (process.env.BANK_RECOVERY_ONLY === '1') {
    await recoveryCase(tv,await screen(320,568,true));
    assert.deepEqual(errors,[]);
    assert.deepEqual([...new Set(failedAssets)],[]);
    console.log('PASS: twelve-player table, all opening-Joker phone layouts, actual disconnection grace, cancellation and confirmed host-only Joker recovery.');
  } else {
  await tv.goto(site,{waitUntil:'domcontentloaded'});
  await tv.locator('#game-carousel .carousel-card, #mode-list .game-tile').first().waitFor();
  if (await action(tv,'carousel-view').isVisible()) await action(tv,'carousel-view').click();
  await tv.locator('#mode-list [data-mode="bank"]').click();
  // Its settings page opens before the room; the TV chooses Bank with them once the party has started.
  await tv.locator('#game-preview [data-action="party"]').click();
  await playWithSettings(tv);
  await tv.locator('[data-gather-tv]').waitFor();
  const host=await session(tv);
  const url=site+'/api/rooms/'+host.code;
  async function snapshot(key=host.key) {
    const response=await tv.request.get(url,{headers:{'x-game-key':key}});
    assert.equal(response.status(),200);return response.json();
  }
  async function post(endpoint,key,body,expected=204) {
    const response=await tv.request.post(url+'/'+endpoint,{headers:{'x-game-key':key},data:body});
    assert.equal(response.status(),expected,endpoint+' '+await response.text());
    return response;
  }
  const phones=[];
  for (const [name,width,height] of [['Ada',390,844],['Bo',320,568],['Cy',844,390]]) {
    const page=await screen(width,height,true);
    await page.goto(site+'/?join='+host.code,{waitUntil:'domcontentloaded'});
    const form=page.locator('#join-form');
    await form.locator('input[name="name"]').fill(name);
    await send(page,form.locator('button[type="submit"]').first(),'join',true);
    if (!phones.length) {
      // The first player in is the captain; the TV starts the party and the game chosen from the tile is loaded.
      await page.locator('[data-gather-phone]').waitFor();
      await startParty(tv);
      await action(tv,'configure').waitFor();
    }
    await page.locator('.hand-lobby').waitFor();
    const seat=await session(page);
    const personal=await snapshot(seat.key);
    phones.push({name,page,key:seat.key,id:personal.player.id,isCaptain:personal.isCaptain});
  }
  const captain=phones.find(phone=>phone.isCaptain);
  const normal=phones.find(phone=>!phone.isCaptain);
  assert.ok(captain&&normal);
  assert.equal((await snapshot()).mode,'bank');
  await captain.page.locator('.game[data-phase="lobby"]').waitFor();
  await action(captain.page,'configure').tap();
  const settings=captain.page.locator('#configure-form');
  await settings.locator('select[name="bankTarget"]').selectOption('30');
  await settings.locator('select[name="bankJokerCount"]').selectOption('1');
  for (const name of ['seconds','count','difficulty','quiz','phoneView']) assert.equal(await settings.locator(`[name="${name}"]`).isVisible(),false,name+' is not a Bank setting');
  await send(captain.page,settings.locator('button[type="submit"]'),'configure',true);
  assert.equal((await snapshot()).bankTarget,30);
  assert.equal((await snapshot()).bankJokerCount,1);
  await action(captain.page,'configure').tap();
  await settings.locator('select[name="bankTarget"]').selectOption('20');
  await settings.locator('select[name="bankJokerCount"]').selectOption('2');
  await send(captain.page,settings.locator('button[type="submit"]'),'configure',true);
  await send(captain.page,action(captain.page,'advance'),'advance',true);
  await tv.locator('.bank-stage').waitFor();
  let state=await snapshot();
  assertPublic(state);
  const initialGame=state.game;
  const initialBankGame=state.bank.gameId;
  assert.equal(state.bank.target,20);
  let driver=phones.find(phone=>phone.id===state.bank.currentPlayerId);
  const watcher=phones.find(phone=>phone!==driver);
  for (const phone of phones) {
    await rendered(phone.page,state);
    await fit(phone.page,'.bank-stage');
    await capture(phone.page,'opening-'+phone.page.viewportSize().width);
  }
  for (const [width,height] of [[1280,720],[1920,1080]]) {
    await tv.setViewportSize({width,height});await fit(tv,'.bank-stage');await capture(tv,'opening-'+width+'x'+height);
  }
  await tv.setViewportSize({width:1280,height:720});
  assert.equal(await watcher.page.locator('[data-bank-action="predict"]').count(),0);
  assert.equal(await tv.locator('[data-bank-action="predict"]').count(),0);
  for (const key of [host.key,watcher.key]) await post('bank',key,envelope(state,'predict',{direction:'higher'}),403);
  await post('bank',driver.key,envelope(state,'bank'),409);

  // Hold a real request, then lose its HTTP acknowledgement after the real
  // server publishes the card over the stream. Fresh state must unlock controls
  // and the late network error must not report failure on that successful draw.
  let releaseRequest,releaseResponse,processed,firstCommand;
  const requestGate=new Promise(resolve=>{releaseRequest=resolve;});
  const responseGate=new Promise(resolve=>{releaseResponse=resolve;});
  const serverProcessed=new Promise(resolve=>{processed=resolve;});
  await driver.page.route('**/api/rooms/*/bank',async route=>{
    firstCommand=route.request().postDataJSON();
    await requestGate;
    const response=await route.fetch();
    assert.equal(response.status(),204);
    processed();
    await responseGate;
    await route.abort('failed');
  });
  await action(driver.page,'bank-replace').tap();
  await driver.page.locator('[data-bank-actions][aria-busy="true"]').waitFor();
  assert.equal(await driver.page.locator('[data-bank-actions] button:enabled').count(),0);
  releaseRequest();
  await serverProcessed;
  state=await snapshot();
  await rendered(driver.page,state);
  assert.equal(await driver.page.locator('[data-bank-actions][aria-busy="true"]').count(),0,'authoritative progress releases the old request lock');
  const recoveryRefresh=driver.page.waitForResponse(response=>response.request().method()==='GET'&&new URL(response.url()).pathname==='/api/rooms/'+host.code);
  releaseResponse();
  await (await recoveryRefresh).finished();
  await driver.page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
  assert.equal(await driver.page.locator('#game-error').textContent(),'','lost old acknowledgement must not put an error on the successful card');
  await driver.page.unroute('**/api/rooms/*/bank');
  state=await snapshot();
  assert.equal(state.bank.run,0,'replacement earns no point');
  assert.equal(state.bank.revision,1);
  assert.equal(state.bank.latestEvent.type,state.bank.currentCard.suit==='joker'?'joker':'replaced');
  const firstResult=JSON.stringify(state.bank);
  await post('bank',driver.key,firstCommand);
  assert.equal(JSON.stringify((await snapshot()).bank),firstResult,'duplicate choice does not draw or score again');
  await post('bank',driver.key,{...firstCommand,actionId:'late-command'},409);
  await rendered(driver.page,state);
  await driver.page.reload({waitUntil:'domcontentloaded'});
  await rendered(driver.page,state);
  assert.equal((await session(driver.page)).key,driver.key,'refresh preserves the phone’s original seat');

  const captured=new Set();
  let turnResults=0;
  let choices=0;
  const usedPhones=new Set();
  while (state.phase!=='finished'&&choices<2400) {
    assertPublic(state);
    driver=phones.find(phone=>phone.id===state.bank.currentPlayerId);
    assert.ok(driver);
    await rendered(driver.page,state);
    if (state.phase==='bank-result') {
      if (!captured.has('result')) {
        await rendered(tv,state);await fit(tv,'.bank-stage');await capture(tv,'turn-result-tv');
        await fit(driver.page,'.bank-stage');await capture(driver.page,'turn-result-phone');captured.add('result');
      }
      if (!turnResults) await post('advance',normal.key,{game:state.game,index:state.index,phase:state.phase},403);
      const controller=turnResults++%2?tv:captain.page;
      await send(controller,action(controller,'advance'),'advance',controller!==tv);
      state=await snapshot();
      continue;
    }
    if (state.bank.phase==='opening'&&state.bank.currentCard.suit==='joker'&&!captured.has('opening-joker')) {
      await rendered(tv,state);await fit(tv,'.bank-stage');await capture(tv,'opening-joker-tv');
      await fit(driver.page,'[data-bank-actions] button',true);await capture(driver.page,'opening-joker-phone');captured.add('opening-joker');
    }
    if (state.bank.finalBankDecision&&!captured.has('last-bank')) {
      await rendered(tv,state);await fit(tv,'.bank-stage');await capture(tv,'last-bank-tv');
      await fit(driver.page,'[data-bank-actions] button',true);await capture(driver.page,'last-bank-phone');captured.add('last-bank');
    }
    if (state.bank.finalStretch&&!captured.has('final-stretch')) {
      assert.equal(await driver.page.locator('[data-bank-action="bank"]').count(),0);
      await capture(driver.page,'final-stretch-phone');captured.add('final-stretch');
    }
    if (!usedPhones.has(driver.id)&&state.bank.currentCard.suit!=='joker') {
      await fit(driver.page,'[data-bank-actions] button',true);await capture(driver.page,'controls-'+driver.page.viewportSize().width);usedPhones.add(driver.id);
    }
    const before=state;
    const {phase,currentCard:card,run,combined,lastBankTotal}=state.bank;
    if (phase==='opening'&&(card.suit==='joker'||(card.rank>=5&&card.rank<=9))) {
      await send(driver.page,action(driver.page,'bank-replace'),'bank',true);
      state=await snapshot();
      assert.equal(state.bank.run,0);
    } else if (run>0&&combined<=lastBankTotal&&(combined===lastBankTotal||run>=3||(run>=2&&card.rank>=5&&card.rank<=9))) {
      await send(driver.page,action(driver.page,'bank-save'),'bank',true);
      state=await snapshot();
      assert.equal(state.bank.bank,before.bank.bank+before.bank.run);assert.equal(state.bank.run,0);
    } else {
      const direction=card.rank<=7?'higher':'lower';
      await send(driver.page,driver.page.locator(`[data-bank-action="predict"][data-bank-direction="${direction}"]`),'bank',true);
      state=await snapshot();
      assertPrediction(before,state,direction);
    }
    choices++;
    if (choices%100===0) console.log(`Bank: independently checked ${choices} real card choices across ${turnResults} turns.`);
  }
  assert.equal(state.phase,'finished','real shuffled play must reach a winner within the generous action cap');
  assert.equal(state.bank.combined,20);
  assert.equal(state.players[0].id,state.bank.winnerId);
  assert.equal(state.players[0].score,20,'the normal final score includes the winning run');
  await rendered(tv,state);await fit(tv,'[data-bank-final]');await capture(tv,'winner-tv');
  for (const phone of phones) {await rendered(phone.page,state);await fit(phone.page,'[data-bank-final]');await capture(phone.page,'winner-'+phone.page.viewportSize().width);}
  console.log(`Bank reached a real winner after ${choices} choices and ${turnResults} turns.`);

  await send(captain.page,action(captain.page,'quick-replay'),'rematch',true);
  for (const phone of phones) {
    await phone.page.locator('.game[data-phase="lobby"]').waitFor();
    assert.equal((await session(phone.page)).key,phone.key);
  }
  await send(tv,action(tv,'advance'),'advance');
  state=await snapshot();
  assert.ok(state.game>initialGame);assert.notEqual(state.bank.gameId,initialBankGame);
  assert.ok(state.bank.players.every(player=>player.bank===0));
  await post('bank',driver.key,firstCommand,409);
  await rendered(tv,state);await capture(tv,'replay-fresh');

  await recoveryCase(tv,phones[1].page);
  assert.deepEqual(errors,[],'no browser exceptions');
  assert.deepEqual([...new Set(failedAssets)],[],'no missing Bank or shared assets');
  console.log('PASS: real gallery setup, TV plus three phone layouts, card-only controls, permissions, lost-acknowledgement recovery, retry/stale protection, seat refresh, full scored match, captain/TV progression, fresh replay, twelve-player TV table and confirmed host-only disconnected-Joker recovery.');
  }
} finally {
  await browser.close();
}
