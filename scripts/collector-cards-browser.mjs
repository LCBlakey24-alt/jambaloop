// Check every unlocked wrestler and every pick page without advancing a real room's clock.
// main-event-browser.mjs separately checks live phone actions, TV mounting and the match result.
import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createGame, publicView, act} from '../main-event-game.js';
import {CLEARED,HALL_OF_FAME,SHOWSTOPPERS,UNLOCK_TRACK} from '../public/main-event-roster.js';
const site = process.env.SITE || 'http://127.0.0.1:32000';
const out = process.env.CARD_SHOTS || 'browser-screenshots';
await mkdir(out,{recursive:true});
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
try {
  const errors = [];
  const page = await browser.newPage({reducedMotion:'reduce'});
  page.on('pageerror', e=>errors.push(e.message));
  page.on('response', r=>{ if (r.status() >= 400) errors.push(new URL(r.url()).pathname); });
  await page.route(site+'/card-proof', route=>route.fulfill({contentType:'text/html',body:`<!doctype html><meta charset="utf-8">
    <link rel="stylesheet" href="/fonts.css"><link rel="stylesheet" href="/style.css">
    <link rel="stylesheet" href="/slam-deck.css"><link rel="stylesheet" href="/main-event.css">
    <style>body { display:block; min-height:0; padding:0; margin:0; background:#100821; } #table {margin:0 18px;} h2,p {margin:0}</style>
    <div id="table"></div>`}));
  await page.goto(site+'/card-proof');
  await page.evaluate(async () => {
    const {mainEventView, mainEventAction} = await import('/main-event-view.js');
    const {enforceTvLegibility} = await import('/tv-legibility.js');
    const table = document.querySelector('#table');
    window.show = (view,host) => {
      const ctx = {host, now:0, rerender(){table.innerHTML=mainEventView({game:1,mainEvent:view},ctx);}};
      ctx.rerender();
      if(host) enforceTvLegibility(table);
    };
    table.addEventListener('click',e=>{
      const button = e.target.closest('[data-action="me-page"]');
      if (button) mainEventAction(button);
    });
    await Promise.all(['Show Potato','Show Wheel','Club Knockout'].map(name => document.fonts.load('400 20px "'+name+'"')));
  });
  const players = ['Alexandria Coast','Bailey Rivers','Charlie Meadows'].map((name,i)=>({name,id:'p'+i}));
  let game = createGame({players,seed:36409,gameId:'proof',reaction:true,house:{matches:20,unlocked:CLEARED.map(w=>w.id)}});
  const pick = publicView(game, game.seatOrder[0]);
  assert.equal(pick.pool.length, CLEARED.length);
  const show = async (view,host=false) => page.evaluate(({view,host})=>window.show({...view, deadline:view.me?.canReact ? 5000 : 18000},host),{view,host});
  const shot = async name=>page.locator('#table').screenshot({path:out+'/cards-'+name+'.png'});
  const issues=[];
  // Check the legacy Showstopper collections as well as every Hall of Fame unlock tier.
  const decks=UNLOCK_TRACK.flatMap(({showstoppers,hallOfFame})=>{
    const classic=SHOWSTOPPERS.slice(0,showstoppers);
    return hallOfFame ? [classic,classic.concat(HALL_OF_FAME.slice(0,hallOfFame))] : [classic];
  });
  for (const [width,height] of [[1280,720],[1920,1080],[1024,768]]) {
    await page.setViewportSize({width,height});
    for (const deck of decks) {
      const n=deck.length;
      await show({...pick,pool:deck.map(w=>({id:w.id,takenBy:null}))},true);
      assert.equal(await page.locator('.me-card').count(),n);
      const fit=await page.evaluate(()=>[...document.querySelectorAll('.me-card')].every(el=>{
        const box=el.getBoundingClientRect();
        return box.left>=0 && box.right<=innerWidth && box.bottom<=innerHeight && el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1;
      }));
      if (!fit) issues.push([width,n,'TV']);
      if(width===1280 && [8,20,CLEARED.length].includes(n)) await shot('draft-'+n);
    }
  }
  function advance(type) {
    const r=act(game,{role:'host'},{gameId:game.gameId,turnId:game.turnId,actionId:'try-'+game.revision,type});
    assert.ok(r.ok); game=r.state;
  }
  while(game.phase==='pick') advance('timeout');
  advance('begin');
  const attacker=publicView(game,game.activeId);
  // Let the engine supply the six real options and all lock descriptions for every face.
  const hands=CLEARED.map(w=>{
    const sample=structuredClone(game);
    sample.players.find(p=>p.id===sample.activeId).wrestlerId=w.id;
    return publicView(sample,sample.activeId);
  });
  const watcher=publicView(game,game.players.find(p=>p.id!==game.activeId).id);
  const targetId=attacker.me.targets[0];
  const hit=act(game,{role:'player',playerId:game.activeId},{
    type:'attack',gameId:game.gameId,turnId:game.turnId,actionId:'hit',moveId:'basic-1',targetId
  });
  assert.ok(hit.ok);
  const defender=publicView(hit.state,targetId);
  assert.ok(defender.me.canReact);
  // Seven simultaneous targets and both ringside choices must fit with room
  // for the real phone toolbar. Exercise the actual engine views, including HP.
  function field(matchType) {
    const players=Array.from({length:8},(_,i)=>({id:'p'+i,name:'Player '+(i+1)+' Riverside'}));
    game=createGame({players,seed:415,gameId:matchType,matchType});
    while(game.phase==='pick') advance('timeout');
    const view=players.map(p=>publicView(game,p.id)).find(v=>v.me.canCall || v.me.canAct);
    assert.ok(view);
    return view;
  }
  const royal=field('battle-royal'), ringside=field('tournament');
  const pages=Math.ceil(pick.pool.length/4);
  for(const [width,height] of [[320,568],[390,844],[568,320],[844,390]]) {
    await page.setViewportSize({width,height});
    await show(pick);
    const ids=[];
    for(let i=0;i<pages;i++) {
      const visible=await page.locator('.me-pick').evaluateAll(nodes=>nodes.map(n=>({
        id:n.dataset.wrestler, bottom:n.getBoundingClientRect().bottom,
        overflow:n.scrollWidth>n.clientWidth+1 || n.scrollHeight>n.clientHeight+1,
        photo:n.querySelector('.me-print').getBoundingClientRect().height
      })));
      for(const card of visible) {
        if (card.bottom>height-80 || card.overflow || card.photo<45) issues.push([width,card]);
        ids.push(card.id);
      }
      if (!i) await shot('phone-'+width);
      if (i===pages-1) await shot('veterans-'+width);
      await page.locator('[data-dir="1"]').press('Enter');
      assert.equal(await page.evaluate(()=>document.activeElement.dataset.dir),'1');
    }
    assert.deepEqual(ids,pick.pool.map(p=>p.id));
    assert.equal(await page.locator('.me-pick').first().getAttribute('data-wrestler'),ids[0]);
    await show(attacker);
    assert.equal(await page.locator('.me-move').count(),6);
    await shot('moves-'+width);
    const problems=await page.evaluate(hands=>hands.flatMap(view=>{
      window.show({...view, deadline:18000},false);
      const moves=[...document.querySelectorAll('.me-move')];
      const bottom=Math.max(...moves.map(el=>el.getBoundingClientRect().bottom));
      const fit=moves.length===6 && moves.every(el=>el.clientHeight>=44 && el.scrollWidth<=el.clientWidth+1);
      return fit && bottom<=innerHeight-80 ? [] : [[innerWidth,view.me.wrestlerId,bottom,fit]];
    }),hands);
    issues.push(...problems);
    for(const [kind,view,count] of [['targets',royal,7],['call',ringside,2]]) {
      await show(view);
      const buttons=await page.locator('button.me-target').evaluateAll(nodes=>nodes.map(node=>{
        const b=node.getBoundingClientRect();
        return b.top>=0 && b.bottom<=innerHeight-80 && b.height>=44 && b.left>=0 &&
          b.right<=innerWidth && node.scrollWidth<=node.clientWidth+1 ? true : [b.x,b.y,b.width,b.height];
      }));
      if (buttons.length!==count || buttons.some(x=>x!==true)) issues.push([width,kind,buttons]);
      await shot(kind+'-'+width);
    }
    await show(defender);
    const reactions=await page.locator('.me-react button').evaluateAll(nodes=>nodes.map(node=>{
      const box=node.getBoundingClientRect();
      return box.top>=0 && box.bottom<=innerHeight-80 && box.height>=44 && node.scrollWidth<=node.clientWidth+1;
    }));
    if (!reactions.every(Boolean) || reactions.length !== 5) issues.push([width,'defence',reactions]);
    await shot('counter-'+width);
    await show(watcher);
    await shot('watch-'+width);
    assert.equal(await page.locator('.me-keepsake').count(),1);
  }
  // Render both sets. A tournament changes HP between bouts, so its badge must never print a fixed value.
  for(const [file,set,columns] of [['wrestler',SHOWSTOPPERS,5],['hall-of-fame',HALL_OF_FAME,3]]) {
    const sheet=await page.evaluate(async({ids,columns})=>{
      const {default:TT}=await import('/main-event-show.js');
      const {portraitPath}=await import('/slam-deck-art.js');
      const sheet=document.createElement('canvas');
      sheet.width=columns*344; sheet.height=Math.ceil(ids.length/columns)*508;
      const c=sheet.getContext('2d');
      c.fillStyle='#120a25'; c.fillRect(0,0,sheet.width,sheet.height);
      for (const [i,id] of ids.entries()) {
        const art=new Image(); art.src=portraitPath(id); await art.decode();
        const face=document.createElement('canvas'), ctx=face.getContext('2d');
        const labels=[], draw=ctx.fillText.bind(ctx);
        ctx.fillText=(label,...args)=>{ labels.push(String(label)); draw(label,...args); };
        const veteran=TT.WRESTLERS[id].set==='hall-of-fame';
        TT.drawCardFace(face,id,{art,rarity:veteran?'foil':'standard',maxHp:veteran?undefined:150});
        const serial=(veteran?'H':'#')+String(TT.WRESTLERS[id].no).padStart(2,'0');
        if (!labels.includes(serial) || !labels.includes(veteran?'HALL OF FAME · FOIL':'SHOWSTOPPER')
          || (veteran ? labels.some(l=>l.endsWith(' HP')) : !labels.includes('150 HP'))) throw Error('Incorrect card badge: '+id);
        c.drawImage(face,12+i%columns*344,14+Math.floor(i/columns)*508,320,480);
      }
      return sheet.toDataURL('image/webp',.94).split(',')[1];
    },{ids:set.map(w=>w.id),columns});
    await writeFile(out+'/'+file+'-collection.webp',Buffer.from(sheet,'base64'));
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(issues,[]);
  console.log(`PASS ${hands.length} wrestler cards, ${decks.length} TV deck sizes, ${pages} keyboard pages and the six-move hand on four phones.`);
} finally {await browser.close();}
