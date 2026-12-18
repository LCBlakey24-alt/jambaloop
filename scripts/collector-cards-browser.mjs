// Check every unlocked Showstopper and every pick page without advancing a real room's clock.
// main-event-browser.mjs separately checks live phone actions, TV mounting and the match result.
import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createGame, publicView, act} from '../main-event-game.js';
import {SHOWSTOPPERS} from '../public/main-event-roster.js';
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
    const table = document.querySelector('#table');
    window.show = (view,host) => {
      const ctx = {host, now:0, rerender(){table.innerHTML=mainEventView({game:1,mainEvent:view},ctx);}};
      ctx.rerender();
    };
    table.addEventListener('click',e=>{
      const button = e.target.closest('[data-action="me-page"]');
      if (button) mainEventAction(button);
    });
    await Promise.all(['Show Potato','Show Wheel','Club Knockout'].map(name => document.fonts.load('400 20px "'+name+'"')));
  });
  const players = ['Alexandria Coast','Bailey Rivers','Charlie Meadows'].map((name,i)=>({name,id:'p'+i}));
  let game = createGame({players,seed:36409,gameId:'proof',reaction:true,house:{matches:20,unlocked:SHOWSTOPPERS.map(w=>w.id)}});
  const pick = publicView(game, game.seatOrder[0]);
  assert.equal(pick.pool.length, SHOWSTOPPERS.length);
  const show = async (view,host=false) => page.evaluate(({view,host})=>window.show({...view, deadline:view.me?.canReact ? 5000 : 18000},host),{view,host});
  const shot = async name=>page.locator('#table').screenshot({path:out+'/cards-'+name+'.png'});
  const issues=[];
  for (const [width,height] of [[1280,720],[1920,1080],[1024,768]]) {
    await page.setViewportSize({width,height});
    for (const n of [8,10,12,14,18,20]) {
      await show({...pick,pool:pick.pool.slice(0,n)},true);
      const fit=await page.evaluate(()=>[...document.querySelectorAll('.me-card')].every(el=>{
        const box=el.getBoundingClientRect();
        return box.bottom<=innerHeight && el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1;
      }));
      if (!fit) issues.push([width,n,'TV']);
      if(width===1280 && [8,20].includes(n)) await shot('draft-'+n);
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
  const hands=SHOWSTOPPERS.map(w=>{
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
  for(const [width,height] of [[320,568],[390,844],[568,320],[844,390]]) {
    await page.setViewportSize({width,height});
    await show(pick);
    const ids=[];
    for(let i=0;i<5;i++) {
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
  // Render the actual game textures for review, with three-player starting HP.
  const sheet=await page.evaluate(async()=>{
    const {default:TT}=await import('/main-event-show.js');
    const {portraitPath}=await import('/slam-deck-art.js');
    const sheet=document.createElement('canvas');
    sheet.width=5*344; sheet.height=4*508;
    const c=sheet.getContext('2d');
    c.fillStyle='#120a25'; c.fillRect(0,0,sheet.width,sheet.height);
    for (const [i,w] of Object.values(TT.WRESTLERS).entries()) {
      const art=new Image(); art.src=portraitPath(w.id); await art.decode();
      const face=TT.drawCardFace(document.createElement('canvas'),w.id,{art,rarity:'standard',maxHp:150});
      c.drawImage(face,12+i%5*344,14+Math.floor(i/5)*508,320,480);
    }
    return sheet.toDataURL('image/webp',.94).split(',')[1];
  });
  await writeFile(out+'/wrestler-collection.webp',Buffer.from(sheet,'base64'));
  assert.deepEqual(errors,[]);
  assert.deepEqual(issues,[]);
  console.log('PASS 20 wrestler cards, six TV deck sizes, five keyboard pages and the six-move hand on four phones.');
} finally {await browser.close();}
