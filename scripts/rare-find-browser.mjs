import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {rareFindBank,panelBank} from '../rare-find-bank.js';
import { homeLauncherModes } from '../public/home-launcher.js';
import {settingsPage, fullResults} from './settings-helpers.mjs';

const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({
  headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage'],
});
await mkdir('browser-screenshots',{recursive:true});
const fit=async(page,width,height,label)=>{
  // Measure the page at rest: it slides up a little as it comes in.
  await page.evaluate(()=>Promise.allSettled(document.querySelector('.rare-game, .results').closest('.game').getAnimations({subtree:true})
    .filter(animation=>animation.effect?.getComputedTiming().endTime<=1500).map(animation=>animation.finished)));
  const metrics=await page.evaluate(()=>{
    const rect=document.querySelector('.rare-game, .results').getBoundingClientRect();
    return {bottom:rect.bottom,width:document.scrollingElement.scrollWidth,
      height:document.scrollingElement.scrollHeight};
  });
  assert.ok(metrics.bottom<=height+3,label+' TV stage clipped '+JSON.stringify(metrics));
  assert.ok(metrics.width<=width+2,label+' horizontal overflow '+JSON.stringify(metrics));
  assert.ok(metrics.height<=height+2,label+' vertical scroll '+JSON.stringify(metrics));
};
// Use the real room-scoring catalogue so longer future additions exercise the
// desk automatically. A captain needs the question, input, lock and close action.
const longestPrompt=rareFindBank.reduce((longest,row)=>row.prompt.length>longest.prompt.length?row:longest);
async function checkCompactEntry(page,width,height,prompt){
  await page.setViewportSize({width,height});
  await page.waitForFunction(h=>parseInt(document.documentElement.style.getPropertyValue('--phone-height'))===h,height);
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('.rare-prompt h1').innerText(),prompt);
  const boxes=await page.evaluate(()=>{
    const title=document.querySelector('.rare-prompt h1');
    const range=document.createRange();
    range.selectNodeContents(title);
    const text=range.getBoundingClientRect();
    const controls=[...document.querySelectorAll('#rare-answer, .rare-entry-form button, .rare-footer button, .phase-timer-bar [data-action="clock"]')].map(el=>{
      const r=el.getBoundingClientRect();
      const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return {label:el.id||el.innerText,height:r.height,top:r.top,bottom:r.bottom,reachable:!!hit&&el.contains(hit)};
    });
    const app=document.querySelector('#app');
    return {controls,textTop:text.top,textBottom:text.bottom,firstControl:document.querySelector('.rare-entry-form').getBoundingClientRect().top,
      pageHeight:app.scrollHeight, pageWidth:app.scrollWidth, titleWidth:text.width};
  });
  const note=width+'×'+height+' '+JSON.stringify(boxes);
  if (width===320 && height===540) {
    const team = await page.locator('.rare-prompt .rare-eyebrow').count();
    await page.screenshot({path:`browser-screenshots/rare-entry-phone-320x540${team ? '-team' : ''}.png`});
  }
  assert.equal(boxes.controls.length,4,note);
  assert.ok(boxes.textTop>=0 && boxes.textBottom<=boxes.firstControl && boxes.titleWidth<=width,note);
  assert.ok(boxes.pageHeight<=height+1 && boxes.pageWidth<=width+1,note);
  assert.ok(boxes.controls.every(c=>c.height>=44 && c.top>=0 && c.bottom<=height && c.reachable),note);
}
try{
  const menuContext=await browser.newContext({viewport:{width:1366,height:768}});
  const page=await menuContext.newPage();
  await page.goto(site,{waitUntil:'domcontentloaded',timeout:30000});
  // Big screens open on the game shelf; this workflow starts from the tile gallery.
  await page.locator('#game-carousel .carousel-card, .game-tile').first().waitFor({timeout:15000});
  if(await page.locator('[data-action="carousel-view"]').isVisible())await page.locator('[data-action="carousel-view"]').click();
  assert.deepEqual(await page.locator('.game-tile').evaluateAll(tiles=>tiles.map(tile=>tile.dataset.mode)),homeLauncherModes().map(([id])=>id),'The full home catalogue should appear on desktop in order');
  await page.locator('.game-tile[data-mode="rare"]').click();
  assert.match(await page.locator('#game-preview').innerText(),/Rare Find/);
  await page.locator('#game-preview [data-action="party"]').click();
  // Its settings page opens before the room.
  const setupForm=await settingsPage(page);
  assert.equal(await setupForm.locator('input[name="mode"]:checked').inputValue(),'rare');
  assert.deepEqual(await setupForm.locator('select[name="count"] option')
    .evaluateAll(options=>options.map(option=>option.value)),['3','5','7']);
  assert.equal(await setupForm.locator('select[name="rareScoring"]').inputValue(),'panel');
  await setupForm.locator('input[name="playStyle"][value="teams"]').check();
  assert.equal(await page.locator('#team-count-field').isVisible(),true);
  await menuContext.close();
  console.log('PASS: Rare Find discoverable, original preview and 3/5/7 rounds');

  for(const [width,height] of [[1280,720],[1920,1080],[1024,768]]){
    // Exercise reduced motion at full HD and capture settled panel-score screens.
    const ctx=await browser.newContext({viewport:{width,height},reducedMotion:width===1920?'reduce':'no-preference'});
    const errors=[];
    const teams=width===1280;
    const panel=width===1920;
    const bank=panel?panelBank:rareFindBank;
    const firstPrompt=panel?bank.find(row=>row.id==='panel-chemical-element'):longestPrompt;
    const seenQuestions=bank.filter(p=>p.id!==firstPrompt.id).map(p=>p.historyId);
    const alias=Object.entries(firstPrompt.aliases??{}).find(([,values])=>values.length);
    const singleCanonical=panel?'yttrium':alias?.[0]??firstPrompt.answers[0];
    const single=panel?'yttrium':alias?.[1][0]??singleCanonical.toUpperCase();
    const common=panel?'oxygen':firstPrompt.answers.find(answer=>answer!==singleCanonical);
    const phoneWidth=width===1024?320:390;
    const phoneHeight=width===1024?568:844;
    const created=await ctx.request.post(site+'/api/rooms',{data:{
      mode:'rare',rareScoring:panel?'panel':'room',category:'mixed',format:'choice',count:3,seconds:0,playStyle:teams?'teams':'individual',teamCount:2,
    }});
    assert.equal(created.status(),201,await created.text());
    const {code,host:hostKey}=await created.json();
    const keys=[];
    for(const name of ['Alex','Bailey','Charlie']){
      const joined=await ctx.request.post(site+'/api/rooms/'+code+'/join',{
        data:{name,seenQuestions},
      });
      assert.equal(joined.status(),201,await joined.text());
      keys.push((await joined.json()).key);
    }
    // The two API contestants stay present just like phones with an open room stream.
    const presence=new AbortController();
    for(const key of keys.slice(1)){
      const stream=await fetch(site+'/api/rooms/'+code+'/live',{headers:{'x-game-key':key},signal:presence.signal});
      assert.equal(stream.status,200);
    }
    const state=async(key=hostKey)=>{
      const response=await ctx.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':key}});
      assert.equal(response.status(),200);
      return response.json();
    };
    const answer=async(key,index,text)=>{
      const response=await ctx.request.post(site+'/api/rooms/'+code+'/party',{
        headers:{'x-game-key':key},data:{game:1,index,action:'write',text},
      });
      assert.equal(response.status(),204,await response.text());
    };
    await ctx.addInitScript(({code,key})=>{
      sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:true}));
    },{code,key:hostKey});
    const host=await ctx.newPage();
    host.on('pageerror',error=>errors.push('TV: '+error.message));
    await host.goto(site,{waitUntil:'domcontentloaded',timeout:30000});
    await host.locator('.ready-tv').waitFor({timeout:15000});
    const mobile=await browser.newContext({viewport:{width:phoneWidth,height:phoneHeight},isMobile:true});
    await mobile.addInitScript(({code,key})=>{
      sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false}));
      sessionStorage.setItem('jambaloop-welcomed',code);
    },{code,key:keys[0]});
    const phone=await mobile.newPage();
    phone.on('pageerror',error=>errors.push('Phone: '+error.message));
    await phone.goto(site,{waitUntil:'domcontentloaded',timeout:30000});

    const started=await ctx.request.post(site+'/api/rooms/'+code+'/advance',{
      headers:{'x-game-key':hostKey},data:{phase:'lobby',index:0,game:1},
    });
    assert.equal(started.status(),204,await started.text());

    for(let round=0;round<3;round++){
      await host.locator('.rare-game[data-rare-phase="rare-write"]').waitFor({timeout:15000});
      await phone.locator('#bluff-form textarea').waitFor({timeout:15000});
      const snapshot=await state();
      const prompt=bank.find(p=>p.prompt===snapshot.party.prompt);
      assert.ok(prompt,'Challenge must originate in the curated catalogue');
      assert.equal(snapshot.party.results,undefined,'TV must not see submissions during writing');
      await fit(host,width,height,'Rare Find entry '+round);
      await fit(phone,phoneWidth,phoneHeight,'Rare Find phone entry '+round);
      if(round===0){
        if(!panel){
          for(const reducedMotion of ['reduce','no-preference']){
            await phone.emulateMedia({reducedMotion});
            for(const [w,h] of [[320,540],[320,568],[360,600]]){
              await checkCompactEntry(phone,w,h,firstPrompt.prompt);
            }
          }
          await phone.setViewportSize({width:phoneWidth,height:phoneHeight});
        }
        if(width===1024){
          await phone.setViewportSize({width:844,height:390});
          await fit(phone,844,390,'Rare Find landscape entry');
          const submit=phone.locator('#bluff-form button[type="submit"]');
          await submit.focus();
          assert.ok(await submit.evaluate(button=>button.getBoundingClientRect().bottom<=innerHeight+1),'Landscape answer lock is on screen');
          await phone.setViewportSize({width:phoneWidth,height:phoneHeight});
        }
        await host.screenshot({path:'browser-screenshots/rare-entry-tv-'+width+'x'+height+'.png'});
        if(width===1280)await phone.screenshot({path:'browser-screenshots/rare-entry-phone.png'});
      }
      await phone.locator('#bluff-form textarea').fill(round===2?'Unrecognised fictional answer':round===0?common:prompt.answers[0]);
      await phone.locator('#bluff-form button[type="submit"]').click();
      await phone.locator('.rare-locked').waitFor({timeout:15000});
      assert.equal((await state()).party.results,undefined);
      await host.locator('.rare-cabinet li.is-in').first().waitFor();
      assert.equal(await host.locator('.rare-cabinet li.is-in').count(),1,'Only public lock status appears on a drawer');
      // A short valid answer can also be an avatar initial or the lock count.
      // Whitelist the entire visible cabinet instead of searching it for that word.
      const visibleCabinet=(await host.locator('.rare-cabinet').innerText()).replace(/\s+/g,' ').trim();
      assert.match(visibleCabinet,/^Alex ✓ Sealed Bailey … Writing Charlie … Writing 1 of 3 locked in$/,'The neutral TV exposes only contestant names and their lock status');

      await answer(keys[1],round,round===0?single:prompt.answers[0]);
      await answer(keys[2],round,round===0?common:prompt.answers[1]);
      if(round===2){
        await host.locator('.rare-game[data-rare-phase="rare-review"]').waitFor({timeout:15000});
        const before=await state(keys[1]);
        assert.equal(before.party.reviews,undefined,'Players never see the host review queue');
        assert.equal(before.party.results,undefined);
        assert.equal(await host.locator('.rare-review-row').count(),1);
        await fit(host,width,height,'Rare Find host review');
        await host.screenshot({path:'browser-screenshots/rare-review-tv-'+width+'x'+height+'.png'});
        await host.locator('[data-action="rare-review-reject"]').click();
        await host.locator('.rare-footer [data-action="advance"]:not(:disabled)').click();
      }
      await host.locator('.rare-game[data-rare-phase="rare-reveal"]').waitFor({timeout:15000});
      // The answers come up one at a time, and the scores wait for the last of them.
      const opening=await state();
      assert.equal(opening.party.results.responded,3);
      if(opening.party.showing==='some'){
        assert.ok(opening.party.results.sealed>0,'the reveal starts with drawers still shut');
        assert.equal(await host.locator('.rare-drawer').count()+await host.locator('.rare-answer-row').count(),opening.party.results.sealed+opening.party.results.groups.length);
        await fit(host,width,height,'Rare Find reveal, first drawers '+round);
      }
      if(round===1){
        // The captain or the host can have them all at once; the same button only then moves on.
        await host.locator('.rare-footer [data-action="advance"]',{hasText:'Show them all'}).click();
      }
      await host.locator('.rare-footer [data-action="advance"]',{hasText:/Next round|final standings/}).waitFor({timeout:25000});
      assert.equal((await state()).phase,'rare-reveal');
      assert.equal((await state()).party.showing,'all');
      assert.equal(await host.locator('.rare-drawer').count(),0);
      await fit(host,width,height,'Rare Find reveal '+round);
      await phone.locator('.rare-game[data-rare-phase="rare-reveal"] .rare-locked').waitFor();
      assert.equal(await phone.locator('.rare-reveal-rows').count(),0);
      await fit(phone,phoneWidth,phoneHeight,'Rare Find phone result');
      if(round===0){
        const reveal=(await state()).party.results;
        const commonGroup=reveal.groups.find(g=>g.answer===common);
        const reason=panel?`${commonGroup.mentions} of 20 panellists named this · Shared answer −5`:'2 players chose this';
        assert.equal(await phone.locator('.rare-result p').innerText(),reason);
        assert.equal(await host.locator('.rare-answer-row').filter({has:host.getByText(common,{exact:true})}).locator('.rare-score-reason').innerText(),reason);
        assert.equal(reveal.groups.find(g=>g.answer===common).count,2);
        assert.equal(reveal.groups.find(g=>g.answer===singleCanonical).points,panel?191:200);
        await host.screenshot({path:'browser-screenshots/rare-reveal-tv-'+width+'x'+height+'.png'});
        if(width===1280)await phone.screenshot({path:'browser-screenshots/rare-reveal-phone.png'});
      }
      await host.locator('.rare-footer [data-action="advance"]').click();
    }
    const rows=await fullResults(host);
    if(teams){
      assert.equal(await host.locator('.team-scoreboard li').count(),2);
      await phone.locator('.phone-results').waitFor();
    }else assert.equal(await rows.count(),3);
    await fit(host,width,height,'Rare Find final podium');
    await host.screenshot({path:'browser-screenshots/rare-finale-tv-'+width+'x'+height+'.png'});
    assert.deepEqual(errors,[],'No TV or phone JavaScript errors');
    console.log('PASS: Rare Find complete 3-round verified, rejected-review TV and phone session '+width+'x'+height);
    presence.abort();
    await mobile.close();
    await ctx.close();
  }
  await Promise.all([4,14,30].map(longNames));
} finally {await browser.close();}

// Long names, long answers and big groups on the TV (23 December 2026): faces sat on top of the names while people
// wrote, the count of locked answers was pushed off the screen, a long answer pushed its points off the bottom, the
// chosen Accept and Reject could not be read, and twenty-four people were slivers.
async function longNames(size){
  const call=async(path,key,data)=>{const r=await fetch(site+'/api/rooms'+path,{method:data?'POST':'GET',headers:{'content-type':'application/json',...(key?{'x-game-key':key}:{})},...(data?{body:JSON.stringify(data)}:{})});if(!r.ok)throw new Error(path+' '+r.status+' '+await r.text());return r.status===204?null:r.json();};
  const names=['Bartholomew Featherstone','Persephone Wyndham-Hayes','Maximilian Oakenshield','Gwendolyn Fairweather'], keys=[];
  const {code,host:key}=await call('',null,{mode:'rare',rareScoring:'panel',category:'mixed',count:3,format:'choice',seconds:0}), base='/'+code;
  for(let i=0;i<size;i++)keys.push((await call(base+'/join',null,{name:i<4?names[i]:names[i%4].slice(0,20)+' '+i})).key);
  const ctx=await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  await ctx.addInitScript(({code,key})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:true})),{code,key});
  const tv=await ctx.newPage(); await tv.goto(site,{waitUntil:'domcontentloaded'});
  await call(base+'/advance',key,{game:1,index:0,phase:'lobby'});
  await tv.locator('.rare-game[data-rare-phase="rare-write"]').waitFor({timeout:15000});
  await tv.locator('.game[data-lead]').waitFor({state:'detached',timeout:15000});
  const write=(i,text)=>call(base+'/party',keys[i],{game:1,index:0,action:'write',text});
  await write(0,'An exceptionally obscure answer that nobody else would give');
  await tv.locator('.rare-cabinet li.is-in').waitFor(); await tv.waitForTimeout(700);
  const faults=await tv.evaluate(()=>{
    const box=element=>element.getBoundingClientRect(), found=[], floor=innerHeight*.926+1;
    const over=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
    for(const seat of document.querySelectorAll('.rare-cabinet li')){
      const face=box(seat.querySelector('.player-avatar')), name=box(seat.querySelector(':scope > span:not(.player-avatar)'));
      if(over(face,name))found.push('a face covers '+seat.innerText);
      if(Math.abs(face.width-face.height)>1)found.push('a squashed face: '+face.width+'x'+face.height);
      if(name.width<30&&!/^(Al|Jo)/.test(seat.innerText))found.push('no room for a name: '+name.width);
      if(name.bottom>floor||face.top<0)found.push('off the stage: '+seat.innerText);
    }
    const count=box(document.querySelector('.rare-cabinet .answer-wall > p'));
    if(count.bottom>floor||count.top<0||!count.height)found.push('the count of locked answers is off the screen');
    return found;
  });
  assert.deepEqual(faults,[],size+' people writing');
  await tv.screenshot({path:'browser-screenshots/rare-long-write-'+size+'.png'});
  for(let i=1;i<size;i++)await write(i,i===2?'Moonlit obsidian':'Quartz');
  await tv.locator('.rare-review-row').nth(2).waitFor({timeout:15000});
  // With a slow connection the judge presses all three before the first is back, and none of them may be lost.
  const slow=size===4, choices=[[0,'approve'],[1,'reject'],[2,'approve']];
  const chosen=([row,choice])=>tv.locator('.rare-review-row').nth(row).locator('[data-action="rare-review-'+choice+'"][aria-pressed="true"]').waitFor();
  if(slow)await tv.route('**/party',async route=>{await new Promise(done=>setTimeout(done,500));await route.continue();});
  for(const pick of choices){
    await tv.locator('.rare-review-row').nth(pick[0]).locator('[data-action="rare-review-'+pick[1]+'"]').click(); if(!slow)await chosen(pick);
  }
  if(slow){for(const pick of choices)await chosen(pick);await tv.unroute('**/party');}
  await tv.mouse.move(640,500);
  const contrast=await tv.locator('.rare-review-buttons button[aria-pressed="true"]').evaluateAll(all=>all.map(button=>{
    const light=colour=>{const [r,g,b]=colour.match(/[\d.]+/g).slice(0,3).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;};
    const {color,backgroundColor}=getComputedStyle(button), [a,b]=[light(color),light(backgroundColor)].sort((x,y)=>y-x); return (a+.05)/(b+.05);
  }));
  assert.equal(contrast.length,3); assert.ok(contrast.every(ratio=>ratio>=4.5),'the chosen button can be read: '+contrast);
  await tv.locator('.rare-footer [data-action="advance"]:not(:disabled)').click();
  await tv.locator('.rare-footer [data-action="advance"]',{hasText:'Show them all'}).click();
  await tv.locator('.rare-footer [data-action="advance"]',{hasText:'Next round'}).waitFor({timeout:15000}); await tv.waitForTimeout(700);
  const lost=await tv.locator('.rare-answer-row').evaluateAll(rows=>rows.flatMap(row=>{
    const edge=row.getBoundingClientRect(); return [...row.querySelectorAll('.rare-answer-name,.rare-answer-who,.rare-score-reason,.rare-answer-score')].filter(part=>{const b=part.getBoundingClientRect();return b.height&&(b.bottom>edge.bottom+1||b.bottom>innerHeight*.926+1);}).map(part=>part.className+': '+part.innerText);
  }));
  assert.deepEqual(lost,[],'every answer keeps its points on its step');
  await tv.screenshot({path:'browser-screenshots/rare-long-reveal-'+size+'.png'});
  await ctx.close(); console.log('PASS: Rare Find with long names, '+size+' people');
}
