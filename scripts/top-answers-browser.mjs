import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import { homeLauncherModes } from '../public/home-launcher.js';

const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({
  headless:true,
  executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage'],
});
await mkdir('browser-screenshots',{recursive:true});

async function fit(page,width,height,label) {
  const metrics=await page.evaluate(()=>{
    const stage=document.querySelector('.top-game').getBoundingClientRect();
    return {bottom:stage.bottom,scrollWidth:document.scrollingElement.scrollWidth,
      scrollHeight:document.scrollingElement.scrollHeight};
  });
  assert.ok(metrics.scrollWidth<=width+2,label+' horizontal overflow '+JSON.stringify(metrics));
  assert.ok(metrics.scrollHeight<=height+2,label+' vertical page overflow '+JSON.stringify(metrics));
  assert.ok(metrics.bottom<=height+3,label+' stage beyond viewport '+JSON.stringify(metrics));
}

async function openBallot(page,label){
  const cards=page.locator('.top-options>.top-option');
  const keys=await cards.evaluateAll(nodes=>{
    const luminance=rgb=>{
      const [r,g,b]=rgb.match(/[\d.]+/g).slice(0,3).map(Number).map(c=>c/255)
        .map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
      return .2126*r+.7152*g+.0722*b;
    };
    const contrast=(ink,face)=>{
      const a=luminance(ink),b=luminance(face);
      return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    };
    return nodes.map(node=>{
      const face=getComputedStyle(node),text=getComputedStyle(node.querySelector('.top-option-body strong'));
      const letter=getComputedStyle(node.querySelector('.top-option-letter'));
      const stops=face.backgroundImage.match(/rgba?\([^)]+\)/g)||[face.backgroundColor];
      return {paint:[face.backgroundColor,face.backgroundImage,text.color,face.borderColor].join('/'),
        contrast:Math.min(...stops.map(rgb=>contrast(text.color,rgb)),contrast(letter.color,letter.backgroundColor))};
    });
  });
  assert.equal(keys.length,4,label+' shows four choices');
  assert.equal(new Set(keys.map(key=>key.paint)).size,1,label+' choices have equal visual weight before the reveal');
  assert.ok(keys.every(key=>key.contrast>=4.5),label+' text contrast: '+JSON.stringify(keys));
  assert.equal(await page.locator('.top-vote-tally,.top-number-one,.top-option.is-leader,.top-bar-track').count(),0,
    label+' does not show a tally or leader');
}

try{
  // Ensure there is a working navigation and a real length selector.
  const menu=await browser.newContext({viewport:{width:1366,height:768}});
  const launcher=await menu.newPage();
  await launcher.goto(site,{waitUntil:'domcontentloaded',timeout:30000});
  // Big screens open on the game shelf; this workflow starts from the tile gallery.
  await launcher.locator('#game-carousel .carousel-card, .game-tile').first().waitFor({timeout:15000});
  if(await launcher.locator('[data-action="carousel-view"]').isVisible())await launcher.locator('[data-action="carousel-view"]').click();
  assert.deepEqual(await launcher.locator('.game-tile').evaluateAll(tiles=>tiles.map(tile=>tile.dataset.mode)),homeLauncherModes().map(([id])=>id),'The full home catalogue should appear on desktop in order');
  await launcher.locator('.game-tile[data-mode="topanswers"]').click();
  assert.match(await launcher.locator('#game-preview').innerText(),/Top Answers/);
  await launcher.locator('#game-preview [data-action="party"]').click();
  await launcher.locator('[data-action="party-skip"]').click(); await launcher.locator('[data-picker-tv] [data-action="picker-settings"]').click();
  assert.equal(await launcher.locator('#configure-form input[name="mode"]:checked').inputValue(),'topanswers');
  assert.deepEqual(await launcher.locator('#configure-form select[name="count"] option')
    .evaluateAll(options=>options.map(option=>option.value)),['3','5','7']);
  assert.equal(await launcher.locator('#configure-form input[name="playStyle"][value="teams"]').isDisabled(),true);
  await menu.close();
  console.log('PASS: Top Answers can be hosted from the game menu in 3, 5 or 7 rounds');

  for(const [width,height] of [[1280,720],[1920,1080],[1024,768]]){
    const ctx=await browser.newContext({viewport:{width,height}});
    const errors=[];
    const made=await ctx.request.post(site+'/api/rooms',{data:{
      mode:'topanswers',category:'mixed',count:3,seconds:0,format:'choice',playStyle:'individual',
    }});
    assert.equal(made.status(),201,await made.text());
    const {code,host:hostKey}=await made.json();
    const keys=[];
    for(const name of ['Alex','Bailey','Charlie']){
      const joined=await ctx.request.post(site+'/api/rooms/'+code+'/join',{data:{name}});
      assert.equal(joined.status(),201,await joined.text());
      keys.push((await joined.json()).key);
    }
    // The two API-operated contestants keep a live connection like real phones,
    // including while the screenshot pass resizes the captain's controller.
    const feeds=await Promise.all(keys.slice(1).map(key=>fetch(site+'/api/rooms/'+code+'/live',{headers:{'x-game-key':key}})));
    for(const feed of feeds)assert.equal(feed.status,200);
    const snap=async(key=hostKey)=>{
      const response=await ctx.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':key}});
      assert.equal(response.status(),200);
      return response.json();
    };
    const submit=async(key,index,action,option)=>{
      const response=await ctx.request.post(site+'/api/rooms/'+code+'/party',{
        headers:{'x-game-key':key},data:{game:1,index,action,option},
      });
      assert.equal(response.status(),204,await response.text());
    };
    await ctx.addInitScript(({code,key})=>{
      sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:true}));
    },{code,key:hostKey});
    const host=await ctx.newPage();
    host.on('pageerror',error=>errors.push(error.message));
    await host.goto(site,{waitUntil:'domcontentloaded',timeout:30000});
    await host.locator('.roster-panel').waitFor({timeout:15000});

    const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    await mobile.addInitScript(({code,key})=>{
      sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false}));
    },{code,key:keys[0]});
    const phone=await mobile.newPage();
    phone.on('pageerror',error=>errors.push(error.message));
    await phone.goto(site,{waitUntil:'domcontentloaded',timeout:30000});

    const started=await ctx.request.post(site+'/api/rooms/'+code+'/advance',{
      headers:{'x-game-key':hostKey},data:{phase:'lobby',game:1,index:0},
    });
    assert.equal(started.status(),204,await started.text());
    const prompts=new Set();
    for(let round=0;round<3;round++){
      await host.locator('.top-game[data-top-phase="top-poll"]').waitFor({timeout:15000});
      await phone.locator('button[data-action="top-poll"]').first().waitFor({timeout:15000});
      const question=await snap();
      assert.ok(!prompts.has(question.party.prompt));
      prompts.add(question.party.prompt);
      assert.equal(question.party.counts,undefined,'Poll votes must not leak to TV');
      assert.equal(question.party.results,undefined);
      await fit(host,width,height,'Top Answers polling');
      if(round===0){
        await openBallot(host,'TV ballot');
        await openBallot(phone,'Phone ballot');
        if(width===1280){
          for(const [w,h] of [[320,568],[740,360],[390,844]]){
            await phone.setViewportSize({width:w,height:h});
            await phone.waitForFunction(([width,height])=>innerWidth===width&&innerHeight===height,[w,h]);
            await phone.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
            const taps=await phone.locator('button[data-action="top-poll"]').evaluateAll(nodes=>nodes.map(node=>{
              const r=node.getBoundingClientRect();
              return {height:r.height,x:r.x,y:r.y,bottom:r.bottom,right:r.right,
                inside:r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&r.x>=0&&r.y>=0};
            }));
            assert.ok(taps.every(tap=>tap.height>=44&&tap.inside),'All four ballot keys fit '+w+'×'+h+': '+JSON.stringify(taps));
          }
        }
        await host.screenshot({path:'browser-screenshots/top-poll-tv-'+width+'x'+height+'.png'});
        if(width===1280)await phone.screenshot({path:'browser-screenshots/top-poll-phone.png'});
      }
      await phone.locator('button[data-action="top-poll"][data-option="0"]').click();
      await phone.locator('.top-progress-locked').waitFor({timeout:15000});
      assert.match(await phone.locator('.top-progress-locked').innerText(),/Ballot sealed/i);
      assert.equal(await phone.locator('[data-action="top-poll"],.top-progress-locked .top-option').count(),0);
      assert.equal(await host.locator('.top-option.is-selected,.top-progress-locked').count(),0);
      await submit(keys[1],round,'poll',0);
      await submit(keys[2],round,'poll',1);
      await host.locator('.top-game[data-top-phase="top-guess"]').waitFor({timeout:15000});
      await phone.locator('button[data-action="top-guess"]').first().waitFor({timeout:15000});
      assert.equal((await snap()).party.counts,undefined,'TV cannot see room-vote totals during predictions');
      await fit(host,width,height,'Top Answers predicting');
      if(round===0){
        await openBallot(host,'TV prediction');
        await openBallot(phone,'Phone prediction');
        await host.screenshot({path:'browser-screenshots/top-guess-tv-'+width+'x'+height+'.png'});
      }
      await phone.locator('button[data-action="top-guess"][data-option="0"]').click();
      await phone.locator('.top-progress-locked').waitFor();
      assert.match(await phone.locator('.top-progress-locked').innerText(),/Prediction sealed/i);
      await submit(keys[1],round,'guess',0);
      await submit(keys[2],round,'guess',1);
      await host.locator('.top-game[data-top-phase="top-reveal"]').waitFor({timeout:15000});
      const outcome=await snap();
      assert.deepEqual(outcome.party.counts,[2,1,0,0]);
      assert.deepEqual(outcome.party.results.leaders,[0]);
      assert.equal(outcome.party.results.totalVotes,3);
      assert.deepEqual(await host.locator('.top-vote-tally strong').allTextContents(),['67%','33%','0%','0%']);
      assert.deepEqual(await host.locator('.top-vote-tally small').allTextContents(),['2 votes','1 vote','0 votes','0 votes']);
      assert.equal(await host.locator('.top-option.is-leader').count(),1);
      assert.equal((await snap(keys[0])).party.earned,140);
      await fit(host,width,height,'Top Answers reveal');
      if(round===0){
        await host.screenshot({path:'browser-screenshots/top-reveal-tv-'+width+'x'+height+'.png'});
        if(width===1280)await phone.screenshot({path:'browser-screenshots/top-reveal-phone.png'});
      }
      await host.locator('.top-advance [data-action="advance"]').click();
    }
    await host.locator('.top-game[data-top-phase="finished"]').waitFor({timeout:15000});
    assert.equal(await host.locator('.top-final-scores li').count(),3);
    await fit(host,width,height,'Top Answers final');
    // Every final score is whole: nothing cut by the list or its panel (10 December 2026: ~11px cut at 1280x720).
    const cut=await host.evaluate(()=>{
      const out=[];
      for(const li of document.querySelectorAll('.top-final-scores li')){
        const box=li.getBoundingClientRect();
        for(let el=li.parentElement;el&&el!==document.body;el=el.parentElement){
          const style=getComputedStyle(el);
          if(!/hidden|clip|auto|scroll/.test(style.overflowY+style.overflow))continue;
          const frame=el.getBoundingClientRect();
          if(box.bottom>frame.bottom+1||box.top<frame.top-1)out.push(li.textContent.trim().slice(0,30)+' cut by '+el.className+' '+Math.round(box.bottom-frame.bottom)+'px');
        }
        if(box.bottom>innerHeight+1)out.push(li.textContent.trim().slice(0,30)+' below the screen');
        const controls=document.querySelector('.top-final-controls')?.getBoundingClientRect();
        if(controls&&box.bottom>controls.top+1)out.push(li.textContent.trim().slice(0,30)+' runs under the replay buttons');
      }
      return out;
    });
    await host.screenshot({path:'browser-screenshots/top-final-tv-'+width+'x'+height+'.png'});
    assert.deepEqual(cut,[],'Top Answers final scores are whole at '+width+'x'+height);
    assert.deepEqual(errors,[],'Host TV and private phone must run without JavaScript errors');
    console.log('PASS: Top Answers full poll/predict/reveal and standings at '+width+'x'+height);
    await Promise.all(feeds.map(feed=>feed.body.cancel()));
    await mobile.close();
    await ctx.close();
  }
}finally{await browser.close();}
