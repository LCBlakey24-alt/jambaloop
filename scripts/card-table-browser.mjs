// Real shuffled rooms and authenticated controllers. No fixture endpoint,
// injected deck or access to another player's unauthenticated hand is used.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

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
      return animate.apply(this,args);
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
async function mount(page,room,seat){
  if(!page.url().startsWith(site))await page.goto(site,{waitUntil:'domcontentloaded'});
  await page.evaluate(({code,key,host,name})=>{
    sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host,...(name?{name}:{})}));
    sessionStorage.setItem('jambaloop-welcomed',code);
  },{code:room.code,key:seat?.key??room.host,host:!seat,name:seat?.name});
  await page.goto(site+(seat?'':'/?tv'),{waitUntil:'domcontentloaded'});
  const state=await api(room.path,seat?.key??room.host);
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
    assert.match(caption,/^(Lap \d+|Turn \d+( \/ \d+)?)$/,'The shared header shows progress for both active and waiting players');
  }
  const layout=await page.evaluate(()=>{
    const root=document.scrollingElement;
    const rows=[...document.querySelectorAll('.ct-stage button')].filter(el=>el.getClientRects().length).map(el=>{
      const b=el.getBoundingClientRect();return {label:el.dataset.action,width:b.width,height:b.height};
    });
    return {width:innerWidth,scrollWidth:root.scrollWidth,bad:rows.filter(row=>row.width<43.5||row.height<43.5)};
  });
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
  // Relic Riot has its own screens (a pick phase, then the rr- arena) and its own repeatable check,
  // scripts/relic-riot-browser.mjs, which plays 2, 6 and 12 players in both battles from the pick to the rematch.
  for(const [mode,count] of [['colourcircuit',2],['colourcircuit',8]]){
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
      for(const [width,height] of [[320,568],[390,844],[844,390]]){
        await phone.setViewportSize({width,height});await fitPhone(phone,label+'-'+width);await shot(phone,label+'-inspect-'+width);
      }
      await phone.setViewportSize({width:320,height:568});
      await tv.emulateMedia({reducedMotion:'no-preference'});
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
      await tv.emulateMedia({reducedMotion:'reduce'});
      await fitTv(tv,label+'-resolved');await shot(tv,label+'-resolved');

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
