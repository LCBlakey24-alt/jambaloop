// Real shuffled rooms and authenticated controllers. No fixture endpoint,
// injected deck or access to another player's unauthenticated hand is used.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {act as relicAct, createGame as createRelicGame, publicView as relicView} from '../relic-riot-game.js';

const site=process.env.SITE||'http://127.0.0.1:32000';
const output=process.env.CARD_TABLE_SCREENSHOTS||'browser-screenshots';
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage']});
await mkdir(output,{recursive:true});
const errors=[],failedAssets=[];
let commands=0;

async function api(path,key,body,status=body===undefined?200:204){
  const response=await fetch(site+'/api/rooms'+path,{method:body===undefined?'GET':'POST',
    headers:{'content-type':'application/json',...(key?{'x-game-key':key}:{})},
    ...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(15000)});
  assert.equal(response.status,status,path+': '+(response.ok?'':await response.clone().text()));
  return response.status===204?undefined:response.json();
}
const envelope=(state,type,extra={})=>({game:state.game,gameId:state.cardTable.gameId,
  turnId:state.cardTable.turnId,revision:state.cardTable.revision,actionId:'browser-table-'+(++commands),type,...extra});
const action=(page,name)=>page.locator(`[data-action="${name}"]:visible`).first();
const shot=(page,name)=>page.screenshot({animations:'disabled',path:`${output}/card-table-${name}.png`});
async function ready(page){
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
}
async function rendered(page,state){
  await page.waitForFunction(({gameId,revision})=>{
    const stage=document.querySelector('.ct-stage');
    return stage?.dataset.cardGameId===gameId&&Number(stage.dataset.cardRevision)===revision;
  },{gameId:state.cardTable.gameId,revision:state.cardTable.revision});
}

async function screen(phone=false){
  const context=await browser.newContext({viewport:phone?{width:320,height:568}:{width:1280,height:720},
    isMobile:phone,hasTouch:phone,reducedMotion:'reduce'});
  await context.addInitScript(()=>{
    window.cardTableAnimations=0;window.cardTableAudio=0;
    const animate=Element.prototype.animate;
    Element.prototype.animate=function(...args){
      if(this.closest('.ct-stage'))window.cardTableAnimations++;
      // Retain the committed keyframes so the full entrance, including its first frame,
      // can be measured even when the CI browser is slower than the 300ms cue.
      if(this.matches('.ct-circuit .ct-centre-card'))window.circuitEntryFrames=args[0];
      const movement=animate.apply(this,args);
      if(this.matches('.rr-action-projectile')){
        const arena=this.closest('.ct-arena,.ct-finale').getBoundingClientRect();
        const sprites=[...this.querySelectorAll('svg')];
        const originalTime=movement.currentTime;
        const extents=[.10,.25,.5,.75,.90].flatMap(fraction=>{
          movement.currentTime=args[1].delay+args[1].duration*fraction;
          return sprites.map(ink=>{
            const r=ink.getBoundingClientRect();
            return {left:r.left-arena.left,top:r.top-arena.top,right:arena.right-r.right,bottom:arena.bottom-r.bottom};
          });
        });
        movement.currentTime=originalTime??0;
        window.lastRelicFlight={move:this.dataset.move,extents};
      }
      return movement;
    };
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(...args){window.cardTableAudio++;return play.apply(this,args);};
  });
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{
    const path=new URL(response.url()).pathname;
    if(response.status()>=400&&/\.(svg|webp|css|js|mp3|mp4|png|jpg|vtt)$/.test(path))failedAssets.push(path+':'+response.status());
  });
  return page;
}
async function mount(page,room,seat,expectedState){
  if(!page.url().startsWith(site))await page.goto(site,{waitUntil:'domcontentloaded'});
  await page.evaluate(({code,key,host,name})=>{
    sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host,...(name?{name}:{})}));
    sessionStorage.setItem('jambaloop-welcomed',code);
  },{code:room.code,key:seat?.key??room.host,host:!seat,name:seat?.name});
  await page.goto(site+(seat?'':'/?tv'),{waitUntil:'domcontentloaded'});
  const state=expectedState??await api(room.path,seat?.key??room.host);
  await rendered(page,state);await ready(page);
  assert.equal(await page.evaluate(()=>window.cardTableAnimations),0,'hydration never replays an old move');
  return state;
}
async function makeRoom(mode,count){
  const created=await api('',null,{mode,category:'mixed',format:'choice',count:1,seconds:0,playStyle:'individual'},201);
  const room={...created,path:'/'+created.code,mode,count,seats:[]};
  for(let index=0;index<count;index++){
    const name=['Alexandria Coast','Bailey Rivers','Charlie Meadows','Darcy Lane','Ellis Woods','Frankie Bay','Georgie Park','Harper Vale'][index];
    const joined=await api(room.path+'/join',null,{name},201);
    const own=await api(room.path,joined.key);
    room.seats.push({...joined,name,id:own.player.id});
  }
  const lobby=await api(room.path,room.host);
  await api(room.path+'/advance',room.host,{game:lobby.game,phase:lobby.phase,index:lobby.index,lobbyVersion:lobby.lobbyVersion});
  return room;
}
async function active(room){
  const state=await api(room.path,room.host);
  if(state.phase==='finished')return {state};
  const seat=room.seats.find(player=>player.id===state.cardTable.currentPlayerId);
  assert.ok(seat);
  return {state:await api(room.path,seat.key),seat};
}
async function post(room,seat,state,type,extra){
  await api(room.path+'/card-table',seat.key,envelope(state,type,extra));
  return api(room.path,room.host);
}
function choice(state,card){
  const table=state.cardTable;
  return {cardId:card.id,...(card.requiresTarget?{targetId:table.targetIds[0]}:{}),
    ...(['wild','draw4'].includes(card.kind)?{colour:'teal'}:{})};
}

async function fitTv(page,label){
  await ready(page);
  await page.locator('.ct-stage img').evaluateAll(images=>Promise.all(images.map(image=>image.decode())));
  const layout=await page.evaluate(()=>{
    const root=document.scrollingElement;
    const boxes=[...document.querySelectorAll('.ct-stage,.ct-stage-heading,.ct-seat,.ct-centre-card,.ct-table-footer,.ct-finale,.ct-finale-title,.ct-results,.ct-replay button')]
      .filter(el=>el.getClientRects().length).map(el=>{const b=el.getBoundingClientRect();return {label:el.className,x:b.x,y:b.y,right:b.right,bottom:b.bottom};});
    const stage=document.querySelector('.ct-stage').getBoundingClientRect();
    const heading=document.querySelector('.ct-stage-heading').getBoundingClientRect();
    const finale=document.querySelector('.ct-finale')?.getBoundingClientRect();
    // A flex item can fit the viewport while its content overflows above or
    // below it and is clipped by the stage. Check the actual finale content,
    // including the complete button rectangles, inside its visible region.
    const clipped=finale?[...document.querySelectorAll('.ct-finale-title,.ct-finale-title p,.ct-results li,.ct-replay button')]
      .filter(el=>el.getClientRects().length).map(el=>{const b=el.getBoundingClientRect();return {label:el.dataset.action||el.className||el.tagName,x:b.x,y:b.y,right:b.right,bottom:b.bottom};})
      .filter(box=>box.x<Math.max(stage.left,finale.left)-1||box.y<Math.max(heading.bottom,finale.top)-1
        ||box.right>Math.min(stage.right,finale.right)+1||box.bottom>Math.min(stage.bottom,finale.bottom)+1):[];
    const covered=[...document.querySelectorAll('.ct-replay button')].filter(el=>el.getClientRects().length)
      .map(el=>{const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
        return {label:el.dataset.action,reachable:Boolean(hit&&(hit===el||el.contains(hit)))};})
      .filter(button=>!button.reachable);
    // Measure the lettering itself. At 720p the angled deck used to paint its
    // final word behind the discard even though both card boxes fit on screen.
    const publicLabel=document.querySelector('.ct-centre-card .ct-card-label');
    if(publicLabel){
      const text=document.createRange();text.selectNodeContents(publicLabel);
      const card=publicLabel.closest('.ct-card-face').getBoundingClientRect();
      for(const word of text.getClientRects()){
        if(word.left<card.left||word.right>card.right||word.bottom>card.bottom)
          clipped.push({label:'played card lettering extends past the card',text:publicLabel.textContent});
      }
    }
    const drawLabel=document.querySelector('.ct-draw-pile small');
    if(drawLabel){
      const text=document.createRange();
      text.selectNodeContents(drawLabel);
      const label=text.getBoundingClientRect(),card=document.querySelector('.ct-centre-card').getBoundingClientRect();
      if(label.right>card.left-4 && label.top<card.bottom && label.bottom>card.top)
        clipped.push({label:'draw count overlaps the played card',right:label.right,cardLeft:card.left});
    }
    return {width:innerWidth,height:innerHeight,scrollWidth:root.scrollWidth,scrollHeight:root.scrollHeight,
      bad:boxes.filter(box=>box.x<-.5||box.y<-.5||box.right>innerWidth+1||box.bottom>innerHeight+1),clipped,covered};
  });
  const okay=layout.scrollWidth<=layout.width+1&&layout.scrollHeight<=layout.height+1&&!layout.bad.length&&!layout.clipped.length&&!layout.covered.length;
  if(!okay)await shot(page,label+'-overflow');
  assert.ok(okay,'TV '+label+' '+JSON.stringify(layout));
}
async function fitPhone(page,label){
  await ready(page);
  assert.equal(await page.locator('.ct-phone .ct-stage-heading').count(),0,'The phone already names the show in its masthead');
  if (await page.locator('.ct-controller').count()) {
    const caption=await page.locator('.game-top .phase-caption').innerText();
    assert.match(caption,/^(Lap \d+|Turn \d+ \/ \d+)$/,'The shared header shows progress for both active and waiting players');
  }
  const layout=await page.evaluate(()=>{
    const root=document.scrollingElement;
    const rows=[...document.querySelectorAll('.ct-stage button')].filter(el=>el.getClientRects().length).map(el=>{
      const b=el.getBoundingClientRect();return {label:el.dataset.action,width:b.width,height:b.height};
    });
    return {width:innerWidth,scrollWidth:root.scrollWidth,bad:rows.filter(row=>row.width<43.5||row.height<43.5)};
  });
  const note = page.locator('.ct-controller-note');
  if (await note.isVisible()) {
    const inkAlpha = await note.evaluate(el => {
      // Sample a single CSS colour rather than comparing a browser-specific colour string.
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = getComputedStyle(el).backgroundColor;
      ctx.fillRect(0,0,1,1);
      return ctx.getImageData(0,0,1,1).data[3] / 255;
    });
    assert.ok(inkAlpha >= .8, 'phone rule text keeps its ink backing over the illustrated set');
  }
  const controlsFit=layout.scrollWidth<=layout.width+1&&!layout.bad.length;
  if(!controlsFit)await shot(page,label+'-controls');
  assert.ok(controlsFit,'Phone controls '+label+' '+JSON.stringify(layout));
  // A hand can scroll internally. Every inspector/action control must still
  // scroll into view and remain reachable rather than being clipped by a shell.
  for(const button of await page.locator('.ct-card-inspector button:visible,.ct-phone-actions button:visible,.ct-replay button:visible').all()){
    await button.scrollIntoViewIfNeeded();
    const reachable=await button.evaluate(el=>{
      const b=el.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
      const hit=document.elementFromPoint(x,y);
      return {x,y,width:innerWidth,height:innerHeight,hit:Boolean(hit&&(hit===el||el.contains(hit)))};
    });
    if(!reachable.hit)await shot(page,label+'-unreachable');
    assert.ok(reachable.hit,'Reachable phone control '+label+' '+JSON.stringify(reachable));
  }
}

// Inspecting a real, private hand and its reference art must never spend a card or reveal that hand.
async function checkRelicGuide(phone, room, privateState, selected) {
  const table=privateState.cardTable;
  const hero=table.players.find(player=>player.id===privateState.player.id);
  const artwork=id=>'/card-table/relic-moves/'+id+'.webp';
  const cardArt=card=>artwork(card.type==='signature'?hero.heroId:card.type);
  for (const card of table.hand) {
    const illustration=phone.locator(`[data-card-id="${card.id}"] img.rr-card-art`);
    assert.equal(await illustration.getAttribute('src'),cardArt(card),'dealt card paints its own move');
    const displayed = await illustration.evaluate(async image => { await image.decode(); return new URL(image.currentSrc).pathname; });
    assert.equal(displayed,cardArt(card).replace('.webp','-small.webp'),'ordinary phone hands use the compact print');
  }
  const inverted=await phone.locator('.ct-phone button img.rr-card-art,.rr-guide-portrait img').evaluateAll(images=>
    images.filter(img=>getComputedStyle(img).filter!=='none').map(img=>img.getAttribute('src')));
  assert.deepEqual(inverted,[],'illustrations and hero portraits retain their original colours inside buttons');
  const chosen=table.hand.find(card=>card.id===selected.cardId);
  assert.equal(await phone.locator('.ct-card-inspector img.rr-card-art').getAttribute('src'),cardArt(chosen));

  const trigger=action(phone,'relic-guide');
  await trigger.tap();
  const guide=phone.locator('#dialog[open] .relic-field-guide');
  const index=guide.locator('[data-relic-guide-index]');
  await index.focus();
  for (const id of ['lantern','brass','cloud','spore','rattle','ward','mend','idea','jab']) {
    await index.selectOption(id);
    const entry=guide.locator(`[data-relic-entry-id="${id}"]`);
    const image=entry.locator('img').first();
    assert.equal(await image.getAttribute('src'),artwork(id),id+' has its own illustration');
    await image.evaluate(img=>img.decode());
    assert.ok(await index.evaluate(select=>document.activeElement===select),'browsing the book preserves keyboard focus');
  }
  await phone.keyboard.press('Escape');
  await guide.waitFor({state:'detached'});
  assert.ok(await trigger.evaluate(button=>document.activeElement===button),'the book closes back to the hero control');
  assert.ok(await action(phone,'table-play').isEnabled(),'chosen card and rival survive a trip to the guide');
  const publicState=await api(room.path,room.host);
  assert.equal(publicState.cardTable.revision,table.revision,'reading the field guide is private and costs no turn');
  assert.deepEqual(publicState.cardTable.hand,[],'the shared screen still receives no hand');
}

async function visibleWithoutScrolling(button) {
  const reach=await button.evaluate(el=>{
    // Check at the top of the real layout, before Playwright scrolls for a click.
    for(let parent=el.parentElement;parent;parent=parent.parentElement)parent.scrollTop=0;
    const rect=el.getBoundingClientRect(),hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
    return {control:el.getAttribute('aria-label')||el.textContent.trim(),width:innerWidth,height:innerHeight,top:rect.top,bottom:rect.bottom,
      within:rect.top>=0 && rect.bottom<=innerHeight+1 && rect.left>=0 && rect.right<=innerWidth+1,
      touchSize:rect.width>=43.5 && rect.height>=43.5,hit:el.contains(hit)};
  });
  assert.ok(reach.within && reach.touchSize && reach.hit,'Control visible without scrolling '+JSON.stringify(reach));
}

// Replay a deal in the authoritative engine to cover the longest move copy, a full hand,
// three opponents and an optional End turn together, on every run regardless of the live shuffles.
async function checkMaxHand(room) {
  let seed=84;
  const randomInt=max=>{
    seed=(seed*16807)%2147483647;
    return seed%max;
  };
  // 24 is the room nickname limit. Wide, unbroken names exercise both wrapping columns.
  const players=room.seats.map(({id},i)=>({id,name:'W'.repeat(23)+(i+1)}));
  let game=createRelicGame({gameId:'mox-layout',players},{randomInt});
  for(const move of ['signature','end','ward','idea','ward','mend','signature']){
    const table=relicView(game,game.currentPlayerId);
    const card=table.hand.find(item=>item.type===move);
    const target=table.players.find(player=>player.heroId!=='spore' && table.targetIds.includes(player.id));
    const outcome=relicAct(game,{role:'player',playerId:game.currentPlayerId},{
      gameId:game.gameId,turnId:game.turnId,revision:game.revision,actionId:'layout-'+game.revision,
      type:move==='end'?'end':'play',...(card?{cardId:card.id}:{}),...(card?.requiresTarget?{targetId:target.id}:{})
    },{randomInt});
    assert.ok(outcome.ok,outcome.error?.message);
    game=outcome.state;
  }
  const table=relicView(game,game.currentPlayerId);
  const seat=room.seats.find(player=>player.id===game.currentPlayerId);
  const signature=table.hand.find(card=>card.type==='signature');
  assert.equal(signature?.label,'Parcel Pounce');
  assert.equal(table.hand.length,7);
  assert.equal(table.targetIds.length,3);
  assert.ok(table.canEnd);
  // Substitute just this owner's projected room snapshot at the browser boundary.
  // No server fixture route, private deck or live-game mutation is needed for a layout test.
  const projection={...await api(room.path,seat.key),cardTable:table};
  const phone=await screen(true);
  try {
    await phone.route(site+'/api/rooms'+room.path,route=>route.fulfill({json:projection}));
    await phone.route(site+'/api/rooms'+room.path+'/live',route=>route.fulfill({status:409,headers:{'retry-after':'60'}}));
    await mount(phone,room,seat,projection);
    await chooseUi(phone,{cardId:signature.id,targetId:table.targetIds[0]});
    for(const rival of table.players.filter(player=>table.targetIds.includes(player.id))){
      const target=phone.getByRole('button',{name:new RegExp(rival.name)});
      assert.equal(await target.getAttribute('data-target-id'),rival.id,'each full nickname identifies the correct rival');
    }
    for(const [width,height] of [[320,568],[390,844],[568,320],[844,390]]){
      await phone.setViewportSize({width,height});
      await ready(phone);
      const controls=phone.locator('.ct-hand-card,[data-action="table-target"],[data-action="table-play"],[data-action="table-end"]');
      assert.equal(await controls.count(),12,'seven cards, three rivals, Play and End turn');
      try {
        for(const control of await controls.all())await visibleWithoutScrolling(control);
      } catch(error){
        await shot(phone,'mox-full-hand-'+width+'-clipped');
        throw error;
      }
    }
  } finally {await phone.context().close();}
}

async function chooseUi(page,selection){
  await page.locator(`[data-action="table-select"][data-card-id="${selection.cardId}"]`).tap();
  if(selection.targetId){
    assert.equal(await action(page,'table-play').isDisabled(),true,'attack waits for an explicit rival');
    await page.locator(`[data-action="table-target"][data-target-id="${selection.targetId}"]`).tap();
  }
  if(selection.colour){
    assert.equal(await action(page,'table-play').isDisabled(),true,'Prism waits for an explicit colour');
    await page.locator(`[data-action="table-colour"][data-colour="${selection.colour}"]`).tap();
  }
  assert.equal(await action(page,'table-play').isEnabled(),true);
}
async function sendUi(page,name){
  const [response]=await Promise.all([page.waitForResponse(res=>res.request().method()==='POST'&&new URL(res.url()).pathname.endsWith('/card-table')),
    action(page,name).tap()]);
  assert.equal(response.status(),204,name+': '+(response.ok()?'':await response.text()));
}
async function pendingPlay(page,tv,room,state){
  let release,arrived,done,requests=0;
  const gate=new Promise(resolve=>release=resolve);
  const entered=new Promise(resolve=>arrived=resolve);
  const completed=new Promise(resolve=>done=resolve);
  await page.route('**/api/rooms/*/card-table',async route=>{
    requests++;arrived();await gate;
    const response=await route.fetch();assert.equal(response.status(),204);
    await route.fulfill({response});done();
  });
  try{
    await action(page,'table-play').tap();await entered;
    assert.equal(await page.locator('.ct-stage button:enabled').count(),0,'pending disables cards, targets and other actions');
    await page.evaluate(()=>{
      document.querySelector('[data-action="table-play"]')?.click();
      document.querySelector('[data-action="table-play"]')?.click();
    });
    assert.equal(requests,1,'a double tap cannot send another move');
    assert.equal((await api(room.path,room.host)).cardTable.revision,state.cardTable.revision);
    release();await completed;
    const after=await api(room.path,room.host);
    assert.equal(after.cardTable.revision,state.cardTable.revision+1);
    await Promise.all([rendered(page,after),rendered(tv,after)]);
    return after;
  }finally{release();await page.unroute('**/api/rooms/*/card-table');}
}

async function findPlay(room,battle){
  for(let step=0;step<180;step++){
    const current=await active(room);assert.notEqual(current.state.phase,'finished','find a real playable card before the match ends');
    const {state,seat}=current,table=state.cardTable;
    const legal=table.hand.filter(card=>table.legalCardIds.includes(card.id));
    const card=legal.find(card=>battle?card.requiresTarget:card.kind==='wild');
    if(card)return {...current,card};
    if(!battle)await post(room,seat,state,table.canKeep?'keep':'draw');
    else if(legal.length)await post(room,seat,state,'play',choice(state,legal[0]));
    else {assert.equal(table.canEnd,true);await post(room,seat,state,'end');}
  }
  assert.fail('Could not find the requested legal card through ordinary turns');
}
async function finishRoom(room){
  for(let step=0;step<1000;step++){
    const {state,seat}=await active(room);
    if(state.phase==='finished')return state;
    const table=state.cardTable;
    const legal=table.hand.filter(card=>table.legalCardIds.includes(card.id));
    const card=legal.sort((a,b)=>(b.attack??0)-(a.attack??0))[0];
    if(card)await post(room,seat,state,'play',choice(state,card));
    else await post(room,seat,state,table.canKeep?'keep':table.canEnd?'end':'draw');
  }
  assert.fail('A complete card game exceeded its bounded action budget');
}

try{
  for(const [mode,count] of [['relicriot',2],['relicriot',4],['colourcircuit',2],['colourcircuit',8]]){
    const room=await makeRoom(mode,count),battle=mode==='relicriot',label=mode+'-'+count;
    const tv=await screen(),phone=await screen(true),watcher=await screen(true);
    try{
      let state=await mount(tv,room);
      assert.equal(await tv.locator('.ct-seat').count(),count);
      assert.equal(await tv.locator('[data-action="table-select"]').count(),0,'the TV has no private hand markup');
      for(const [width,height] of [[1280,720],[1920,1080],[1024,768]]){
        await tv.setViewportSize({width,height});await fitTv(tv,label);await shot(tv,label+'-tv-'+width);
      }
      await tv.setViewportSize({width:1280,height:720});
      let current=await active(room);
      const other=room.seats.find(seat=>seat.id!==current.seat.id);
      await mount(watcher,room,other);
      const beforeInspection=state.cardTable.revision;
      await watcher.locator('[data-action="table-select"]').last().tap();
      assert.equal(await watcher.locator('[data-action="table-play"]').count(),0);
      assert.equal((await api(room.path,room.host)).cardTable.revision,beforeInspection,'inspection makes no game move');
      await fitPhone(watcher,label+'-waiting');

      current=await findPlay(room,battle);
      state=await mount(phone,room,current.seat);await rendered(tv,state);
      const selected=choice(state,current.card);
      await chooseUi(phone,selected);
      if(battle && count===4){
        await checkRelicGuide(phone,room,state,selected);
        await checkMaxHand(room);
      }
      const phoneSizes=[[320,568],[390,844],[844,390]];
      if(battle)phoneSizes.push([568,320]);
      for(const [width,height] of phoneSizes){
        await phone.setViewportSize({width,height});
        if(battle)await visibleWithoutScrolling(action(phone,'table-play'));
        await fitPhone(phone,label+'-'+width);await shot(phone,label+'-inspect-'+width);
      }
      await phone.setViewportSize({width:320,height:568});
      await tv.emulateMedia({reducedMotion:'no-preference'});
      const waitingGuide=battle && count===2;
      if(waitingGuide){
        const waiting=room.seats.find(player=>player.id!==current.seat.id);
        await mount(watcher,room,waiting);
        await action(watcher,'relic-guide').tap();
        await watcher.locator('.relic-field-guide').waitFor();
      }
      const animationsBefore=await tv.evaluate(()=>window.cardTableAnimations);
      const resolved=await pendingPlay(phone,tv,room,state);
      assert.ok(await tv.evaluate(()=>window.cardTableAnimations)>animationsBefore,'an accepted card animates on TV');
      assert.equal(await phone.evaluate(()=>window.cardTableAnimations),0,'reduced motion shows the settled play without movement');
      if(battle&&resolved.cardTable.latestEvent.type==='played'){
        const target=resolved.cardTable.latestEvent.effects.find(effect=>effect.playerId===selected.targetId);
        if(target.damage||target.blocked||target.openingPrevented){
          const stamp=tv.locator(`[data-seat-id="${selected.targetId}"] [data-ct-impact]`);
          assert.equal(await stamp.count(),1,'the rival sees the resolved public blow');
          if(target.damage)assert.ok((await stamp.textContent()).includes('−'+target.damage+' health'));
        }
      }else if(!battle){
        assert.match(await tv.locator('.ct-signal-label').innerText(),/Teal/,'the Prism lights the chosen route');
        const clear=await tv.evaluate(()=>{
          const slot=document.querySelector('.ct-centre-card');
          const draw=document.createRange();draw.selectNodeContents(document.querySelector('.ct-draw-pile small'));
          const movement=slot.animate(window.circuitEntryFrames,{duration:300});movement.pause();
          try{
            return [0,75,150,225,299].every(time=>{
              movement.currentTime=time;
              return draw.getBoundingClientRect().right+3<=slot.getBoundingClientRect().left;
            });
          }finally{movement.cancel();}
        });
        assert.ok(clear,'the card stays clear of the draw-count lettering throughout its entrance');
      }
      if(battle){
        const flight=await tv.evaluate(()=>window.lastRelicFlight);
        assert.ok(flight && flight.extents.every(box=>Object.values(box).every(margin=>margin>=-1)),
          'the public move stays inside the arena throughout its flight '+JSON.stringify(flight));
      }
      await tv.emulateMedia({reducedMotion:'reduce'});
      await fitTv(tv,label+'-resolved');await shot(tv,label+'-resolved');
      if(waitingGuide){
        // A Chain can leave the sender with an optional extra play. They may finish it normally.
        if(resolved.cardTable.currentPlayerId===current.seat.id){
          const owner=await api(room.path,current.seat.key);
          await post(room,current.seat,owner,'end');
        }
        await watcher.locator('#dialog[open] .relic-field-guide').waitFor({state:'hidden'});
        await watcher.locator('.ct-phone-status[data-your-turn]').waitFor();
      }

      if(!battle){
        // Draw on a real phone, then seek an actually playable drawn card using
        // ordinary draws only. Keep must retain it and advance exactly once.
        current=await active(room);state=await mount(phone,room,current.seat);
        await sendUi(phone,'table-draw');
        for(let step=0;step<180;step++){
          current=await active(room);state=current.state;
          assert.notEqual(state.phase,'finished','the real draw/keep example stays in the current match');
          if(state.cardTable.canKeep)break;
          const table=state.cardTable;
          const legal=table.hand.filter(card=>table.legalCardIds.includes(card.id));
          // An unusually late Prism can leave most cards in hands. Play an
          // ordinary legal card to replenish the public discard, rather than
          // forcing an empty-pile stalemate while looking for a draw example.
          if(table.drawCount===0&&legal.length)await post(room,current.seat,state,'play',choice(state,legal[0]));
          else await post(room,current.seat,state,'draw');
        }
        assert.equal(state.cardTable.canKeep,true);
        await mount(phone,room,current.seat);
        await phone.locator(`[data-action="table-select"][data-card-id="${state.cardTable.drawnCardId}"]`).tap();
        assert.equal(await phone.locator('.ct-drawn-tag').count(),1);
        assert.deepEqual(state.cardTable.legalCardIds,[state.cardTable.drawnCardId]);
        await fitPhone(phone,label+'-drawn');await shot(phone,label+'-drawn-card');
        const countBefore=state.cardTable.hand.length,revision=state.cardTable.revision,seat=current.seat;
        await sendUi(phone,'table-keep');
        const kept=await api(room.path,seat.key);
        assert.equal(kept.cardTable.hand.length,countBefore);
        assert.equal(kept.cardTable.revision,revision+1);
        assert.equal(kept.cardTable.latestEvent.type,'kept');
      }

      state=await finishRoom(room);await rendered(tv,state);await fitTv(tv,label+'-finished');
      assert.equal(await tv.locator('.ct-results li').count(),count);
      await shot(tv,label+'-finished-tv');
      await mount(phone,room,room.seats[0]);await fitPhone(phone,label+'-finished-phone');await shot(phone,label+'-finished-phone');
      await phone.reload({waitUntil:'domcontentloaded'});await rendered(phone,state);
      assert.equal(await phone.evaluate(()=>window.cardTableAnimations),0,'reconnect never replays the result');
      assert.equal(await phone.evaluate(()=>window.cardTableAudio),0,'controllers stay silent');
      console.log('PASS: '+label+' real table, TV fit, private inspection, legal choices, pending lock and completed result.');
    }finally{await tv.context().close();await phone.context().close();await watcher.context().close();}
  }
  assert.deepEqual(errors,[]);assert.deepEqual([...new Set(failedAssets)],[]);
}finally{await browser.close();}
