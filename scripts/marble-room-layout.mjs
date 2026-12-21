// Screen-fit and remote-focus regression using the real room engine. Each phone
// and TV receives its ordinary role-filtered snapshot from a frozen heat.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import QRCode from 'qrcode';
import {marbleAction, marbleSnapshot, newMarbleRoom} from '../marble-room.js';
import {createHeat, marbles, resolveCourse, standings} from '../public/marble-preview/heat.js';

const site=process.env.SITE || 'http://127.0.0.1:32000';
const output=process.env.SCREENSHOT_DIR;
const code='529861';
const invite=new URL('/marble-preview/room.html?room='+code,site);
const names=['Christopher Montgomery','Alexandria Greensborough','Elizabeth Wetherington',
  'SophisticatedSnowLeopard','NameWithoutAnySpacesHere','Maximilian Harrington',
  'TheSpeediestMarbleRacer','Vivienne Winterbottom','MarblesMcMarbleface',
  'Emilia Double-Barrelled','Eleanor Spinmeister','Poppy Starling',
  ...Array.from({length:12},(_,i)=>'Driver '+(i+13)), 'Race observer'];
function raceRandom() {
  let seed=38;
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
const ids=marbles.map(marble=>marble.id);
// The room's default Random course draws once before the grid, as the server does.
const draw=raceRandom();
const first=standings(createHeat(draw,ids,resolveCourse('random',draw)),130000)[0];
const winner=first.id;
// Keep the TV away notice long even if a different racer wins the seeded heat.
names[23]='W'.repeat(23)+'M';
names[winner]='W'.repeat(24); // longest permitted unbroken wide-character name
// Every phone here has its live stream open: the frozen heat never depends on the wall clock.
const everyoneHere={get:()=>({destroyed:false,writableEnded:false})};
const room={code,host:'host',captain:'p0',players:new Map(names.map((name,i)=>['p'+i,{name}])),
  lastSeen:new Map(),liveConnections:everyoneHere,marble:newMarbleRoom()};
for (const id of ids) assert.equal(marbleAction(room,'p'+id,'pick',{heat:1,id},0),undefined);
const host='host',captain='p0',driver='p23',spectator='p24';
function snapshot(time) {
  return Object.fromEntries([host,captain,driver,spectator].map(key=>[key,marbleSnapshot(room,key,time)]));
}
// An away player owns the last pick. Its release must bring the waiting
// spectator to that page, without asking them to browse five full ones.
const awayRoom={...room,marble:structuredClone(room.marble),
  liveConnections:{get:key=>key===driver?undefined:everyoneHere.get(key)}};
const awayViews=()=>Object.fromEntries([host,captain,spectator].map(key=>[key,marbleSnapshot(awayRoom,key,0,20000)]));
const away=awayViews();
assert.equal(marbleAction(awayRoom,captain,'release',{heat:1,id:ids.at(-1)},0,raceRandom(),20000),undefined);
const released=awayViews();
const lobby=snapshot(0);
lobby.host.joinUrl=invite.href;
lobby.host.qr=await QRCode.toDataURL(invite.href);
assert.equal(marbleAction(room,host,'start',{heat:1},0,raceRandom()),undefined);
const racing=snapshot(35000),crossing=snapshot(first.finish+20),finished=snapshot(130000);
assert.equal(crossing.host.phase,'racing');
assert.ok(crossing.host.racers.some(row=>row.finished) && crossing.host.racers.some(row=>!row.finished));
assert.deepEqual(finished.host.winners,[winner]);
const scenes={lobby,racing,crossing,finished};
const cases=[
  [320,568,captain],[320,568,spectator],[390,844,driver],[390,844,spectator],
  [667,375,captain],[667,375,spectator],[844,390,driver],[1024,768,captain],
  [1024,768,host],[1280,720,host],[1920,1080,host],
];
if (output) await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'],
});
const errors=[];

async function checkFit(page,label) {
  const problems=await page.evaluate(()=>{
    const {scrollWidth,scrollHeight}=document.documentElement;
    const issues=[];
    if (scrollWidth>innerWidth+1 || scrollHeight>innerHeight+1) issues.push('document '+scrollWidth+'×'+scrollHeight);
    const controls=document.querySelectorAll('main > header button, #room button, #room a[href]');
    for (const element of controls) {
      if (!element.getClientRects().length) continue;
      const {left,top,right,bottom,width,height}=element.getBoundingClientRect();
      if (left< -1 || top< -1 || right>innerWidth+1 || bottom>innerHeight+1) issues.push('offscreen '+element.outerHTML.slice(0,65));
      if (element.matches('button') && (width<43.99 || height<43.99)) issues.push('small '+element.id);
      const hit=document.elementFromPoint(left+width/2,top+height/2);
      if (hit!==element && !element.contains(hit)) issues.push('covered '+(element.id||element.dataset.pick));
    }
    return issues;
  });
  if (problems.length && output) await page.screenshot({path:join(output,'layout-failure-'+label.replace(/[^a-z0-9]+/gi,'-')+'.png')});
  assert.deepEqual(problems,[],label);
}

async function toPageBoundary(page,button,label) {
  for (let i=0;i<ids.length && await button.isEnabled();i++) {
    await button.focus();
    await page.keyboard.press('Enter');
  }
  assert.ok(await button.isDisabled(),label+' pager reached its boundary');
}

async function checkPages(page,label,snapshot) {
  const list=page.locator('#rankings li');
  const observed=[];
  const next=page.locator('#rank-next'),prev=page.locator('#rank-prev');
  assert.ok(await prev.isDisabled(),label+' begins at the first page');
  for (let i=0;i<ids.length;i++) {
    const pageRows=await list.evaluateAll(rows=>rows.map(row=>({
      id:Number(row.dataset.marbleId),rank:row.firstElementChild.textContent,owner:row.querySelector('b').textContent,
      result:row.querySelector('small').textContent, winner:row.classList.contains('heat-winner'),
    })));
    observed.push(...pageRows);
    if (await next.isDisabled()) break;
    await next.focus();
    await page.keyboard.press('Enter');
  }
  assert.ok(await next.isDisabled(),label+' last ranking page');
  const starting=snapshot.phase==='lobby', rows=starting?snapshot.picks:snapshot.racers;
  const expected=rows.map((row,index)=>({
    id:row.id,
    rank:starting?'':String(row.finished ? rows.filter(r=>r.finished && r.finish<row.finish).length+1 : index+1),
    owner:snapshot.picks.find(p=>p.id===row.id).player,
    winner:Boolean(row.finished && row.finish === rows[0].finish),
    result:starting?marbles.find(m=>m.id===row.id).name:row.finished?(row.finish/1000).toFixed(2)+' s':(snapshot.phase==='finished'?'DNF · ':'')+Math.min(99,Math.floor(row.progress*100))+'%',
  }));
  assert.deepEqual(observed,expected,label+' every racer, position and result across all pages');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'rank-prev',label+' focus stays in the pager');
  await toPageBoundary(page,prev,label);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'rank-next',label+' focus at the first page');
}

try {
  for (const [width,height,key] of cases) {
    const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',hasTouch:key!==host});
    try {
      await context.addInitScript(data=>sessionStorage.setItem('quizmas-session',JSON.stringify(data)),{code,key,host:key===host});
      const page=await context.newPage();
      page.on('pageerror',error=>errors.push(error.message));
      let current=lobby[key];
      await page.route('**/api/rooms/'+code+'/marble',route=>route.fulfill({json:current}));
      await page.goto(invite.href,{waitUntil:'domcontentloaded'});
      for (const [phase,set] of Object.entries(scenes)) {
        const label=width+'×'+height+' '+key+' '+phase;
        current=set[key];
        await page.evaluate(()=>window.dispatchEvent(new Event('online')));
        await page.waitForFunction(phase=>document.querySelector('main').dataset.phase===phase,current.phase);
        if (phase==='crossing') {
          const sec=Math.floor(current.elapsed/1000);
          const clock=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
          await page.waitForFunction(clock=>document.querySelector('#clock').textContent===clock,clock);
          if (key===spectator) assert.equal(await page.evaluate(()=>document.activeElement.id),'rank-next',label+' spectator focus stays put');
        }
        await page.evaluate(()=>document.fonts.ready);
        await checkFit(page,label);
        if (phase==='lobby' && key===host && width>=1280) {
          assert.equal((await page.locator('#display-join-code').innerText()).trim(),code,label+' shows the full manual invitation');
          const qr=await page.locator('#qr').boundingBox();
          assert.ok(qr && qr.width>=200 && qr.height>=200 && qr.x>=0 && qr.y>=0 && qr.x+qr.width<=width && qr.y+qr.height<=height,
            label+' keeps the full-size square QR inside the screen');
          // Read from across the room (bug hunt, 9 December 2026): the course names were 11.5px on a 720p TV.
          // 16px there is the same share of a 1080p screen as 24px.
          const floor=16*height/720;
          const small=await page.locator('#course-choice .course-name').evaluateAll((names,floor)=>names
            .map(name=>[name.textContent.trim(),parseFloat(getComputedStyle(name).fontSize)]).filter(([,size])=>size<floor-.25),floor);
          assert.deepEqual(small,[],label+' course names are at least '+floor+'px on the TV');
        }
        if (phase!=='lobby') {
          // Quality pass (16 December 2026): the race picture is the main thing on the TV, and its caption,
          // course map and podium stay inside it, clear of the standings and the controls.
          const boxes=await page.evaluate(()=>Object.fromEntries(['circuit','race-caption','podium','mini-map','table','status','exit','rematch']
            .map(id=>{const element=document.getElementById(id);const box=element?.getClientRects().length?element.getBoundingClientRect():null;
              return [id,box&&box.width&&box.height?{left:box.left,top:box.top,right:box.right,bottom:box.bottom}:null];})));
          const circuit=boxes.circuit;
          if (key===host && width>=1280 && circuit)
            assert.ok((circuit.right-circuit.left)*(circuit.bottom-circuit.top)>=.4*width*height,label+' race picture is at least 40% of the TV: '+JSON.stringify(circuit));
          for (const overlay of ['race-caption','podium','mini-map']) {
            const box=boxes[overlay];
            if (!box) continue;
            assert.ok(circuit && box.left>=circuit.left-1 && box.right<=circuit.right+1 && box.top>=circuit.top-1 && box.bottom<=circuit.bottom+1,label+' '+overlay+' inside the race picture');
            for (const other of ['table','status','exit','rematch']) {
              const o=boxes[other];
              if (o) assert.ok(Math.min(box.right,o.right)-Math.max(box.left,o.left)<=1 || Math.min(box.bottom,o.bottom)-Math.max(box.top,o.top)<=1,label+' '+overlay+' clear of '+other);
            }
          }
          if (key===host && phase==='finished') assert.equal(await page.locator('#podium li').count(),3,label+' podium shows the first three');
        }
        const table=page.locator('#table');
        if (key===spectator) {
          assert.ok(await table.isVisible(),label+' spectator has standings');
          assert.ok(await page.locator('#pick-panel').isHidden(),label+' no unusable picks');
          assert.ok(await page.locator('#phone-lane').isHidden(),label+' no driver controls');
        }
        if (phase==='racing' || phase==='finished') {
          const focus=phase==='finished' && current.canControl ? 'rematch' : 'phase-heading';
          assert.equal(await page.evaluate(()=>document.activeElement.id),focus,label+' phase focus');
          // The title takes focus so a screen reader announces the new phase. It is not a control: the browser's
          // own focus box must not sit round "Downhill race" for the whole heat (bug hunt, 9 December 2026).
          if (focus==='phase-heading') assert.equal(await page.evaluate(()=>getComputedStyle(document.activeElement).outlineStyle),'none',label+' no focus box round the title');
        }
        if (current.phase==='racing' && key!==host && key!==spectator) {
          if (current.racers.find(row=>row.id===current.own).finished) {
            assert.ok(await page.locator('#phone-lane').isHidden() && await table.isVisible(),label+' finished driver watches the field');
          } else {
            // Gravity edition (6 December 2026): a racing phone watches its marble, place and progress.
            assert.ok(await page.locator('#phone-lane').isVisible() && await page.locator('#place').isVisible(),label+' still-racing phone');
            assert.equal(await page.locator('#boost, #jump, #phone-lane button').count(),0,label+' no race buttons');
          }
        }
        if (phase==='lobby' && key!==host && key!==spectator) {
          assert.ok(await page.locator('[data-pick][aria-pressed=true]').isVisible(), label+' returning phone opens its own pick');
          const back=page.locator('#previous-picks'),next=page.locator('#next-picks');
          await toPageBoundary(page,back,label);
          await toPageBoundary(page,next,label);
          assert.equal(await page.evaluate(()=>document.activeElement.id),'previous-picks',label+' pick pager end');
          await toPageBoundary(page,back,label);
          assert.equal(await page.evaluate(()=>document.activeElement.id),'next-picks',label+' pick pager beginning');
        }
        if (await table.isVisible()) await checkPages(page,label,current);
        if (output) await page.screenshot({path:join(output,[width,key,phase].join('-')+'.png')});
        if (phase==='lobby' && [captain,spectator,host].includes(key)) {
          current=away[key];
          await page.evaluate(()=>window.dispatchEvent(new Event('online')));
          if (key===spectator) {
            assert.equal(await page.locator('#manage-away:visible,.free-pick:visible').count(),0,label+' no spectator release controls');
            current=released[key];
            await page.evaluate(()=>window.dispatchEvent(new Event('online')));
            await page.locator('#pick-panel').waitFor();
            assert.ok(await page.locator('[data-pick="23"]:enabled').isVisible(),label+' spectator sees the freed slot on the last page');
            await checkFit(page,label+' newly available slot');
          } else {
            if (key===captain) {
              await page.locator('#manage-away').waitFor();
              await checkFit(page,label+' captain with away player');
              await page.locator('#manage-away').click();
            } else {
              await toPageBoundary(page,page.locator('#rank-next'),label);
            }
            const free=page.locator('li[data-marble-id="23"] .free-pick');
            await free.waitFor();
            await checkFit(page,label+' away player');
            if (output) await page.screenshot({path:join(output,[width,key,'away'].join('-')+'.png')});
            await page.route('**/api/rooms/'+code+'/marble/release',route=>{
              assert.deepEqual(route.request().postDataJSON(),{heat:1,id:23});
              current=released[key];
              return route.fulfill({json:current});
            });
            await free.click();
            await free.waitFor({state:'hidden'});
            assert.ok(await page.locator('#start').isVisible(),label+' returns to the grid');
            await checkFit(page,label+' after release');
          }
        }
      }
    } finally { await context.close(); }
  }
  assert.deepEqual(errors,[]);
  console.log('44 reduced-motion room layouts passed with 24 racers, a spectator, maximum-length winner, paged rankings and remote focus.');
} finally {await browser.close();}
