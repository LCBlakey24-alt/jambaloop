import {openMore, closeMore, fullResults} from './settings-helpers.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';

const site=process.env.SITE||'http://127.0.0.1:32000';
const jpeg='/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAACAAIDAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAAB//EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAVAQEBAAAAAAAAAAAAAAAAAAAGCP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AFAwQU//2Q==';
const browser=await chromium.launch({
  headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage'],
});
await mkdir('browser-screenshots',{recursive:true});
const streams=new AbortController();
const unsealedKeepProbes=new Set();

async function request(context,path,key,data,status=200){
  const response=await context.request.fetch(site+'/api/rooms'+path,{
    method:data===undefined?'GET':'POST',headers:key?{'x-game-key':key}:{},
    ...(data===undefined?{}:{data}),
  });
  assert.equal(response.status(),status,`${path}: ${await response.text()}`);
  return status===204?undefined:response.json();
}

async function memberPage(context,session,errors){
  await context.addInitScript(value=>sessionStorage.setItem('quizmas-session',JSON.stringify(value)),session);
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{
    // A server without ROOM_SEAL_KEY deliberately answers this host-only
    // capability probe with 404. Check the actual response and exact endpoint;
    // unrelated missing resources and all JavaScript errors remain failures.
    const url=new URL(response.url());
    if(session.host&&response.status()===404&&response.request().method()==='GET'
      &&url.origin===new URL(site).origin&&url.pathname===`/api/rooms/${session.code}/keep`
      &&/^\d{6}$/.test(session.code))unsealedKeepProbes.add(response.url());
  });
  page.on('console',message=>{if(message.type()==='error')errors.push({kind:'console',message:message.text(),url:message.location().url});});
  await page.goto(site,{waitUntil:'domcontentloaded',timeout:30000});
  return page;
}

async function recapLayout(page,width,height,label){
  await page.setViewportSize({width,height});
  const dialog=page.locator('#dialog.night-recap-dialog');
  await dialog.waitFor();
  // mobileDeck applies the visible phone height on its next animation frame.
  // A viewport command can finish before that frame, leaving the old height
  // temporarily in the dialog's CSS. Wait for that input, not for a fit result.
  await page.waitForFunction(({width,height})=>{
    const root=document.documentElement;
    const visibleHeight=Math.round(window.visualViewport?.height??innerHeight);
    const phoneHeight=parseFloat(getComputedStyle(root).getPropertyValue('--phone-height'));
    return innerWidth===width&&innerHeight===height&&Math.abs(visibleHeight-height)<=1
      &&(!root.classList.contains('mobile-deck')||Math.abs(phoneHeight-visibleHeight)<=1);
  },{width,height},{polling:'raf',timeout:5000});
  const geometry=await page.evaluate(()=>{
    const dialog=document.querySelector('#dialog');
    const content=document.querySelector('#dialog-content');
    const box=dialog.getBoundingClientRect();
    return {width:innerWidth,height:innerHeight,documentWidth:document.scrollingElement.scrollWidth,
      x:box.x,y:box.y,right:box.right,bottom:box.bottom,contentWidth:content.clientWidth,contentScrollWidth:content.scrollWidth};
  });
  assert.ok(geometry.documentWidth<=geometry.width+2,`${label}: page overflows horizontally ${JSON.stringify(geometry)}`);
  assert.ok(geometry.x>=-1&&geometry.y>=-1&&geometry.right<=geometry.width+1&&geometry.bottom<=geometry.height+1,
    `${label}: recap dialog leaves the viewport ${JSON.stringify(geometry)}`);
  assert.ok(geometry.contentScrollWidth<=geometry.contentWidth+1,`${label}: recap content overflows horizontally ${JSON.stringify(geometry)}`);
  const rows=page.locator('.night-recap-person');
  for(let index=0;index<await rows.count();index++){
    const row=rows.nth(index);
    await row.scrollIntoViewIfNeeded();
    const reachable=await row.evaluate(node=>{
      const box=node.getBoundingClientRect();
      const parent=document.querySelector('#dialog-content').getBoundingClientRect();
      return box.top>=parent.top-1&&box.bottom<=parent.bottom+1&&box.left>=parent.left-1&&box.right<=parent.right+1;
    });
    assert.ok(reachable,`${label}: participant ${index+1} cannot be reached by scrolling`);
  }
  const detail=page.locator('.night-recap-places').first();
  await detail.locator('summary').scrollIntoViewIfNeeded();
  if(!await detail.evaluate(node=>node.open))await detail.locator('summary').click();
  const lastDetail=detail.locator('li').last();
  await lastDetail.scrollIntoViewIfNeeded();
  assert.ok(await lastDetail.isVisible(),`${label}: the last per-game participant is reachable`);
  const contentFit=await page.locator('#dialog-content').evaluate(node=>node.scrollWidth<=node.clientWidth+1);
  assert.ok(contentFit,`${label}: expanded per-game results overflow horizontally`);
  await page.locator('#dialog-content').evaluate(node=>{node.scrollTop=0;});
  await page.screenshot({path:`browser-screenshots/game-night-recap-${label}.png`});
}

/** A closed dialog gives the focus back in its close event, which can come just after it leaves the screen. */
async function backOn(opener,why){
  let back=false;
  for(let i=0;i<20&&!(back=await opener.evaluate(node=>node===document.activeElement));i++)await new Promise(done=>setTimeout(done,50));
  assert.ok(back,why);
}

async function openRecap(page,expectedParticipants,{keyboard=false}={}){
  // A phone's results are one screen; the recap is under "All results".
  const phone=await page.locator('.phone-results').count()>0;
  const recap=page.locator((phone?'#dialog ':'')+'[data-action="night-recap"]').first();
  const all=page.locator('[data-action="phone-results"]').first();
  // An award of their own lands on the phone first, over the results.
  if(phone){
    const award=page.locator('#award-moment[open] [data-award-close]');
    await award.waitFor({timeout:2500}).catch(()=>{});
    while(await award.isVisible())await award.click();
    await all.focus();await page.keyboard.press('Enter');
  }
  const opener=phone?all:recap;
  await recap.waitFor();
  await recap.scrollIntoViewIfNeeded();
  const loaded=page.waitForResponse(response=>response.url().endsWith('/recap')&&response.request().method()==='GET');
  if(keyboard){await recap.focus();await page.keyboard.press('Enter');}
  else await recap.click();
  assert.equal((await loaded).status(),200,'the recap loads through its authenticated endpoint');
  await page.locator('.night-recap-person').last().waitFor();
  assert.equal(await page.locator('.night-recap-person').count(),expectedParticipants);
  return opener;
}

async function finishQuiz(context,room,keys,{wrong=false}={}){
  const state=()=>request(context,'/'+room.code,room.host);
  let snapshot=await state();
  for(let step=0;step<80&&snapshot.phase!=='finished';step++){
    if(snapshot.phase==='question'&&wrong){
      await Promise.all(keys.map(key=>request(context,'/'+room.code+'/answer',key,
        {game:snapshot.game,index:snapshot.index,option:1},204)));
    }
    await request(context,'/'+room.code+'/advance',room.host,
      {game:snapshot.game,index:snapshot.index,phase:snapshot.phase},204);
    snapshot=await state();
  }
  assert.equal(snapshot.phase,'finished','the fixture reaches a real completed-game result');
  return snapshot;
}

async function expandedNightChecks(errors){
  const tvContext=await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  const phoneContext=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  try{
    const quiz={title:'Saved evening quiz',questions:[{type:'boolean',prompt:'RECAP_PRIVATE_PROMPT_4821',correct:0}]};
    const room=await request(tvContext,'',null,{mode:'classic',category:'mixed',format:'choice',count:1,seconds:0,
      playStyle:'individual',autoReveal:false,customQuiz:quiz},201);
    const names=['Ada','Bo','Cal','Dara','Eli','Frankie','Gabrielle Longname','Harper'];
    const seats=[];
    for(const [index,name] of names.entries())seats.push(await request(tvContext,'/'+room.code+'/join',null,
      {name,seenQuestions:[],...(index===0?{avatar:'data:image/jpeg;base64,'+jpeg}:{})},201));
    // The ordinary phone below owns its real stream; duplicate connections
    // for one seat are correctly rejected by the production server.
    await keepTestSeatsOnline(site,room.code,seats.filter((_,index)=>index!==1),streams.signal);
    const tv=await memberPage(tvContext,{code:room.code,key:room.host,host:true},errors);
    const phone=await memberPage(phoneContext,{code:room.code,key:seats[1].key,host:false},errors);
    await tv.locator('.ready-tv').waitFor();
    const state=key=>request(tvContext,'/'+room.code,key??room.host);
    let snapshot=await state();
    assert.equal((await state(seats[1].key)).isCaptain,false,'the recap phone is not a captain');
    await request(tvContext,'/'+room.code+'/advance',room.host,{game:snapshot.game,index:snapshot.index,phase:snapshot.phase},204);
    const waiting=await request(tvContext,'/'+room.code+'/join',null,{name:'Late arrival',seenQuestions:[]},201);
    snapshot=await finishQuiz(tvContext,room,seats.map(seat=>seat.key),{wrong:true});
    assert.deepEqual(snapshot.night.queue,[],'ordinary phone recap starts with an empty queue');
    assert.equal(snapshot.night.standings.length,8);
    assert.ok(snapshot.night.standings.every(row=>row.stars===3&&row.wins===1&&row.rank===1),'all eight equal results share the existing first-place stars');
    await tv.locator('[data-action="night-recap"]').first().waitFor();
    await phone.locator('.phone-results').waitFor();

    // All three compact podium slots are joint winners. Their order must not make two look like runners-up.
    assert.equal(await tv.locator('.podium-place.place-1').count(),3);
    await request(tvContext,'/'+room.code+'/recap',null,undefined,403);
    const copies=[];
    for(const key of [room.host,seats[0].key,seats[1].key,waiting.key])copies.push(await request(tvContext,'/'+room.code+'/recap',key));
    for(const copy of copies)assert.deepEqual(copy.night,copies[0].night,'host, captain, ordinary phone and waiting phone receive the same safe recap');
    const full=copies[0].night;
    assert.equal(full.recap.participants.length,9);
    assert.equal(full.results[0].participants.length,8);
    assert.equal(full.results[0].winners.length,8);
    assert.equal(full.recap.participants.find(row=>row.name==='Late arrival').rank,null);
    const publicJSON=JSON.stringify(full);
    assert.doesNotMatch(publicJSON,/RECAP_PRIVATE_PROMPT_4821|"correct"|"customQuiz"|"questions"|"answers"|"ballots"|"roles"/);
    for(const key of [room.host,...seats.map(seat=>seat.key),waiting.key])assert.equal(publicJSON.includes(key),false,'authentication keys never enter the recap');

    let opener=await openRecap(tv,9,{keyboard:true});
    assert.equal(await tv.locator('.night-recap-rank[aria-label="Shared place 1"]').count(),8);
    assert.match(await tv.locator('.night-honours').innerText(), /8 players tied/);
    assert.equal(await tv.locator('.night-honours .night-cup').evaluate(cup => getComputedStyle(cup).animationName),'none');
    await tv.locator('#dialog-content').screenshot({path:'browser-screenshots/broadcast-recap.png'});
    assert.match(await tv.locator('.night-recap-outcome').innerText(),/Shared victory/);
    await tv.locator('.night-recap-person img.player-avatar').first().waitFor();
    await recapLayout(tv,1280,720,'tv-1280x720');
    await recapLayout(tv,1920,1080,'tv-1920x1080');
    await tv.keyboard.press('Escape');
    await tv.locator('#dialog').waitFor({state:'hidden'});
    await backOn(opener,'Escape returns TV focus to the recap opener');

    opener=await openRecap(phone,9,{keyboard:true});
    for(let orientation=0;orientation<2;orientation++){
      await recapLayout(phone,320,568,'phone-320x568');
      await recapLayout(phone,844,390,'phone-844x390');
    }
    await phone.keyboard.press('Escape');
    await phone.locator('#dialog').waitFor({state:'hidden'});
    await backOn(opener,'Escape returns ordinary-phone focus to the opener');
    const beforeRefresh=await state();
    await phone.reload({waitUntil:'domcontentloaded'});
    await phone.locator('.phone-results').waitFor();
    await openRecap(phone,9);
    const afterRefresh=await state();
    assert.deepEqual(afterRefresh.night.standings,beforeRefresh.night.standings,'phone refresh and stream reconnect do not award more stars');
    assert.equal(afterRefresh.night.completed,1);
    assert.equal(afterRefresh.night.results.length,1);
    await phone.keyboard.press('Escape');
    console.log('PASS: complete tied recap, waiting member, four authenticated audiences, responsive dialog, keyboard focus and refresh');

    // Two entries for the same mode must keep separate settings and quiz sources.
    await tv.setViewportSize({width:1280,height:720});
    await tv.locator('.night-panel [data-action="night"]').click();
    const surprise = tv.locator('[data-night-edit="surprise"]');
    await surprise.click();
    assert.equal(await tv.locator('.playlist-editor > li').count(),5);
    assert.equal(await surprise.evaluate(el => el === document.activeElement),true);
    assert.equal(await tv.locator('.playlist-unfit').count(),0);
    assert.match(await tv.locator('[data-night-status]').textContent(),/New draft/);
    assert.deepEqual((await state()).night.queue,afterRefresh.night.queue);
    await tv.keyboard.press('Escape');
    await tv.locator('.night-panel [data-action="night"]').click();
    assert.equal(await tv.locator('.playlist-editor > li').count(),0);
    await tv.locator('[data-night-edit="current"]').click();
    await tv.locator('#night-form [name="queuedMode"]').selectOption('classic');
    await tv.locator('[data-night-edit="add"]').click();
    assert.equal(await tv.locator('.playlist-editor > li').count(),2);
    await tv.locator('#night-form [name="nightPace"]').selectOption('relaxed');
    await tv.locator('[data-night-edit="settings"][data-index="0"]').click();
    let form=tv.locator('#night-entry-form');
    await form.waitFor();
    assert.equal(await form.locator('[name="quiz"]').inputValue(),'current','copy-current retains the private room quiz by reference');
    assert.equal(await form.locator('.mode-options').isVisible(),false,'queued settings cannot change the entry mode accidentally');
    assert.equal(await form.locator('[data-action="library"]').count(),0,'queued quiz editing cannot jump into current-game setup');
    await form.locator('[name="timerEnabled"]').selectOption('on');
    await form.locator('[name="seconds"]').selectOption('30');
    await form.locator('[name="phoneView"]').selectOption('full');
    await form.locator('button[type="submit"]').click();
    await tv.locator('#night-form').waitFor();
    assert.equal(await tv.locator('[name="nightPace"]').inputValue(),'relaxed','opening entry settings keeps the unsaved pace');
    await tv.locator('[name="nightPace"]').selectOption('game');
    await tv.locator('[data-night-edit="settings"][data-index="1"]').click();
    form=tv.locator('#night-entry-form');
    await form.waitFor();
    assert.equal(await form.locator('[name="quiz"]').inputValue(),'');
    await form.locator('[name="difficulty"]').selectOption('standard');
    await form.locator('[name="category"]').selectOption('sports');
    await form.locator('[name="questionDifficulty"]').selectOption('easy');
    await form.locator('[name="timerEnabled"]').selectOption('on');
    await form.locator('[name="seconds"]').selectOption('60');
    await form.locator('[name="count"]').selectOption('5');
    await form.locator('[name="autoReveal"]').uncheck();
    await form.locator('button[type="submit"]').click();
    await tv.locator('#night-form').waitFor();
    await tv.locator('[data-night-edit="up"][data-index="1"]').click();
    assert.match(await tv.locator('.playlist-editor > li').first().innerText(),/60s answers/);
    await tv.locator('[data-night-edit="down"][data-index="0"]').click();
    assert.match(await tv.locator('.playlist-editor > li').first().innerText(),/Saved evening quiz/);
    assert.equal((await state()).seconds,0,'editing queued games leaves the current game settings intact');
    const saved=tv.waitForResponse(response=>response.url().endsWith('/playlist')&&response.request().method()==='POST');
    await tv.locator('#night-form button[type="submit"]').click();
    assert.equal((await saved).status(),204);
    await tv.locator('#dialog').waitFor({state:'hidden'});
    snapshot=await state();
    assert.deepEqual(snapshot.night.queue,['classic','classic']);
    const ids=snapshot.night.entries.map(entry=>entry.id);
    assert.equal(new Set(ids).size,2);
    assert.equal(snapshot.night.entries[0].settings.seconds,30);
    assert.equal(snapshot.night.entries[0].hasQuiz,true);
    assert.equal(snapshot.night.entries[0].settings.customQuiz,undefined,'saved quiz answers stay server-private');
    assert.equal(snapshot.night.entries[1].settings.seconds,60);
    assert.equal(snapshot.night.entries[1].settings.category,'sports');

    await tv.locator('.night-panel [data-action="night"]').click();
    for(const [index,seconds,source] of [[0,'30','current'],[1,'60','']]){
      await tv.locator(`[data-night-edit="settings"][data-index="${index}"]`).click();
      form=tv.locator('#night-entry-form');
      await form.waitFor();
      assert.equal(await form.locator('[name="seconds"]').inputValue(),seconds,`entry ${index+1} retains its own timer`);
      assert.equal(await form.locator('[name="quiz"]').inputValue(),source,`entry ${index+1} retains its own question source`);
      if(index===1){
        assert.equal(await form.locator('[name="category"]').inputValue(),'sports');
        assert.equal(await form.locator('[name="questionDifficulty"]').inputValue(),'easy');
        assert.equal(await form.locator('[name="count"]').inputValue(),'5');
      }
      await form.locator('[data-night-edit="cancel-settings"]').click();
    }
    await tv.keyboard.press('Escape');
    for(const [index,seconds] of [[0,30],[1,60]]){
      const loaded=tv.waitForResponse(response=>response.url().endsWith('/playlist/next')&&response.request().method()==='POST');
      await tv.locator('.night-panel [data-action="night-next"]').click();
      assert.equal((await loaded).status(),204);
      await tv.locator('.host-screen[data-mode="classic"][data-phase="lobby"]').waitFor();
      snapshot=await state();
      assert.equal(snapshot.seconds,seconds);
      assert.equal(snapshot.playerCount,9,'the waiting member joins the next lobby');
      assert.equal(snapshot.night.completed,index+1,'loading a lobby never fabricates a completed game');
      if(index===0){
        assert.equal(snapshot.quizTitle,'Saved evening quiz');
        assert.equal(snapshot.phoneView,'full');
        assert.equal(snapshot.total,1);
        assert.equal(snapshot.night.entries[0].id,ids[1]);
        await finishQuiz(tvContext,room,[...seats.map(seat=>seat.key),waiting.key],{wrong:true});
        await tv.locator('.night-panel [data-action="night-next"]').waitFor();
      }else{
        assert.equal(snapshot.quizTitle,undefined);
        assert.equal(snapshot.category,'sports');
        assert.equal(snapshot.questionDifficulty,'easy');
        assert.equal(snapshot.total,5);
        assert.deepEqual(snapshot.night.queue,[]);
      }
    }
    // In the lobby the evening is on the More page.
    await openMore(tv);
    await openRecap(tv,9);
    assert.equal(await tv.locator('.night-recap-game').count(),2);
    assert.equal(await tv.locator('.night-recap-person').filter({hasText:'Late arrival'}).count(),1);
    await tv.screenshot({path:'browser-screenshots/game-night-two-classic-recap.png'});
    await tv.keyboard.press('Escape');
    assert.doesNotMatch(await tv.locator('.night-panel').innerText(), /lineup is complete/i);
    await closeMore(tv);
    await finishQuiz(tvContext,room,[]);
    // The last page keeps the evening to one line of stars above its buttons; the recap crowns whoever won the night.
    await fullResults(tv);
    await tv.locator('.night-panel[data-night-champions]').waitFor({state:'attached'});
    assert.deepEqual(await tv.locator('.night-panel .night-standings li').evaluateAll(rows=>rows.map(row=>row.innerText.replace(/\s+/g,' ').trim()).map(row=>/^1 .+ 9/.test(row))),
      Array(5).fill(true),'the five shown are level at the top on nine stars');
    assert.ok(await tv.locator('.night-panel .night-standings').isVisible(),'the evening’s stars are on the last page');
    await tv.screenshot({path:'browser-screenshots/broadcast-champions.png'});
    await openRecap(tv,9);
    assert.match(await tv.locator('#dialog .night-honours').innerText(), /8 players tied/);
    await tv.keyboard.press('Escape');
    console.log('PASS: duplicate Classic entries keep distinct settings and private quiz sources through editing, reorder, save, reopen and loading');
  }finally{await phoneContext.close();await tvContext.close();}
}

try{
  const context=await browser.newContext({viewport:{width:1280,height:720}});
  const errors=[];
  const created=await context.request.post(site+'/api/rooms',{data:{
    mode:'classic',category:'mixed',format:'choice',count:1,seconds:0,playStyle:'individual',
    customQuiz:{title:'Game night browser check',questions:[{type:'boolean',prompt:'This is the final round.',correct:0}]},
  }});
  assert.equal(created.status(),201,await created.text());
  const {code,host}=await created.json();
  const players=[];
  for(const [index,name] of ['Alex','Bailey','Charlie'].entries()){
    const joined=await context.request.post(site+'/api/rooms/'+code+'/join',{data:{
      name,seenQuestions:[],...(index===0?{avatar:'data:image/jpeg;base64,'+jpeg}:{}),
    }});
    assert.equal(joined.status(),201,await joined.text());
    players.push((await joined.json()).key);
  }
  await keepTestSeatsOnline(site,code,players.slice(1).map(key => ({key})),streams.signal);
  const state=async key=>{
    const response=await context.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':key||host}});
    assert.equal(response.status(),200);
    return response.json();
  };
  await context.addInitScript(session=>sessionStorage.setItem('quizmas-session',JSON.stringify(session)),{code,key:host,host:true});
  const tv=await context.newPage();
  tv.on('pageerror',error=>errors.push(error.message));
  await tv.goto(site,{waitUntil:'domcontentloaded',timeout:30000});
  await tv.locator('.ready-tv').waitFor({timeout:15000});
  // Everyone has a mascot; a photo sent by an old page is not kept (owner, 23 December 2026).
  const lobbyFace=tv.locator('img.player-avatar').first();
  await lobbyFace.waitFor({timeout:10000});
  assert.ok(await lobbyFace.evaluate(async node=>{await node.decode();return !node.src.startsWith('blob:')&&node.naturalWidth>0;}));
  let snapshot=await state();
  let response=await context.request.post(site+'/api/rooms/'+code+'/advance',{headers:{'x-game-key':host},data:{game:1,index:0,phase:'lobby'}});
  assert.equal(response.status(),204,await response.text());
  snapshot=await state();
  for(const [index,key] of players.entries()){
    response=await context.request.post(site+'/api/rooms/'+code+'/answer',{headers:{'x-game-key':key},data:{game:1,index:0,option:index?1:0}});
    assert.equal(response.status(),204,await response.text());
  }
  response=await context.request.post(site+'/api/rooms/'+code+'/advance',{headers:{'x-game-key':host},data:{game:1,index:0,phase:'question'}});
  assert.equal(response.status(),204,await response.text());
  response=await context.request.post(site+'/api/rooms/'+code+'/advance',{headers:{'x-game-key':host},data:{game:1,index:0,phase:'reveal'}});
  assert.equal(response.status(),204,await response.text());
  await tv.locator('[data-action="ceremony-skip"]').click({timeout:10000});
  await tv.locator('.night-standings').waitFor({timeout:15000});
  const standings=await tv.locator('.night-standings').innerText();
  assert.match(standings,/Alex[\s\S]*3 ★/);
  assert.match(standings,/Bailey[\s\S]*2 ★/);
  assert.match((await state()).players.find(player=>player.name==='Alex').avatar,/mascot/,'the photo that was sent is replaced by a mascot');
  const bounds=await tv.evaluate(()=>({height:document.scrollingElement.scrollHeight,width:document.scrollingElement.scrollWidth}));
  assert.ok(bounds.width<=1282,'TV results overflow horizontally: '+JSON.stringify(bounds));
  await tv.screenshot({path:'browser-screenshots/game-night-standings-1280x720.png'});

  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await mobile.addInitScript(session=>sessionStorage.setItem('quizmas-session',JSON.stringify(session)),{code,key:players[0],host:false});
  const phone=await mobile.newPage();
  phone.on('pageerror',error=>errors.push(error.message));
  await phone.goto(site,{waitUntil:'domcontentloaded',timeout:30000});
  await phone.locator('.phone-results').waitFor({timeout:15000});
  assert.ok((await phone.evaluate(()=>document.scrollingElement.scrollWidth))<=392);
  await phone.screenshot({path:'browser-screenshots/game-night-phone-390x844.png'});
  // Way Off used to queue successfully but fail when loaded. Exercise the
  // editor and next-game button, and keep the same captain and game-night stars.
  const before = await state();
  await tv.locator('.night-panel [data-action="night"]').click();
  await tv.locator('#night-form [name="queuedMode"]').selectOption('wayoff');
  await tv.locator('[data-night-edit="add"]').click();
  await tv.locator('#night-form button[type="submit"]').click();
  const load = tv.locator('.night-panel [data-action="night-next"]');
  await load.waitFor();
  const poster = tv.locator('.night-panel img.night-cover');
  await poster.evaluate(img => img.decode());
  assert.match(await poster.getAttribute('src'), /^\/covers\/wayoff\.svg(\?|$)/, 'the drawn cover, not a painted one');
  assert.equal(await phone.locator('.night-cover').count(),0);
  await tv.screenshot({path:'browser-screenshots/broadcast-next.png'});
  const loaded = tv.waitForResponse(r => r.url().endsWith('/playlist/next') && r.request().method() === 'POST');
  await load.click();
  const nextResponse = await loaded;
  assert.equal(nextResponse.status(), 204, 'next queued game loads');
  await tv.locator('.host-screen[data-mode="wayoff"][data-phase="lobby"]').waitFor();
  await phone.locator('.player-only[data-mode="wayoff"] .hand-lobby').waitFor();
  const after = await state();
  assert.equal(after.game, before.game + 1);
  assert.equal(after.night.played, before.night.played + 1);
  assert.deepEqual(after.night.queue, []);
  assert.deepEqual(after.night.standings, before.night.standings);
  assert.equal((await state(players[0])).isCaptain, true);
  assert.deepEqual(after.players.map(p => p.id).sort(), before.players.map(p => p.id).sort());
  console.log('PASS: loading queued Way Off preserves phone membership, captain and evening standings');
  assert.deepEqual(errors,[]);
  await mobile.close();
  await context.close();
  console.log('PASS: mascots and normalized game-night standings at 1280x720 and 390x844');
  await expandedNightChecks(errors);
  const unexpected=errors.filter(error=>!(error?.kind==='console'
    &&/^Failed to load resource: the server responded with a status of 404\b/.test(error.message)
    &&unsealedKeepProbes.has(error.url)));
  assert.deepEqual(unexpected,[],'no page or unexpected console errors during the complete Game Night flow');
}finally{streams.abort();await browser.close();}
