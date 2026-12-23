import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import { homeLauncherModes } from '../public/home-launcher.js';
import {settingsPage} from './settings-helpers.mjs';

const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,
  executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage']});
await mkdir('browser-screenshots',{recursive:true});

async function checkChoiceContrast(page,screen) {
  const ratios=await page.locator('.spotlight-options > .spotlight-choice').evaluateAll(items=>{
    const luminance=rgb=>{
      const [r,g,b]=rgb.match(/[0-9.]+/g).map(Number).map(n=>{
        const channel=n/255;
        return channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4;
      });
      return .2126*r+.7152*g+.0722*b;
    };
    const contrast=(ink,paper)=>{
      const a=luminance(ink),b=luminance(paper);
      return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    };
    return items.map(el=>{
      const letter=getComputedStyle(el.querySelector('.spotlight-choice-letter'));
      return {
        text:contrast(getComputedStyle(el.children[1]).color,getComputedStyle(el).backgroundColor),
        letter:contrast(letter.color,letter.backgroundColor),
      };
    });
  });
  assert.equal(ratios.length,4);
  for(const {text,letter} of ratios)assert.ok(text>=4.5&&letter>=4.5,screen+' answer contrast '+JSON.stringify(ratios));
}

const sizes=[[1280,720],[1920,1080],[1024,768]];
try{
  // Validate that a real player can discover and configure the new game.
  const setupContext=await browser.newContext({viewport:{width:1366,height:768}});
  const setupPage=await setupContext.newPage();
  await setupPage.goto(site,{waitUntil:'domcontentloaded',timeout:30000});
  // Big screens open on the game shelf; this workflow starts from the tile gallery.
  await setupPage.locator('#game-carousel .carousel-card, .game-tile').first().waitFor({timeout:15000});
  if(await setupPage.locator('[data-action="carousel-view"]').isVisible())await setupPage.locator('[data-action="carousel-view"]').click();
  assert.deepEqual(await setupPage.locator('.game-tile').evaluateAll(tiles=>tiles.map(tile=>tile.dataset.mode)),homeLauncherModes().map(([id])=>id),'The full home catalogue should appear on desktop in order');
  await setupPage.locator('.game-tile[data-mode="spotlight"]').click();
  await setupPage.locator('#game-preview [data-action="party"]').click();
  // Its settings page opens before the room.
  const setupForm=await settingsPage(setupPage);
  assert.equal(await setupForm.locator('input[name="mode"]:checked').inputValue(),'spotlight');
  assert.equal(await setupForm.locator('select[name="count"]').isVisible(),true);
  assert.deepEqual(await setupForm.locator('select[name="count"] option')
    .evaluateAll(options=>options.map(option=>option.value)),['1','2','3']);
  assert.equal(await setupForm.locator('select[name="count"]').inputValue(),'1');
  assert.equal(await setupForm.locator('input[name="playStyle"][value="teams"]').isDisabled(),true);
  await setupContext.close();
  console.log('PASS: Spotlight Wheel launches from the menu with 1–3 turns per contestant');

  for(const [width,height] of sizes){
    const ctx=await browser.newContext({viewport:{width,height}});
    const errors=[];
    const created=await ctx.request.post(site+'/api/rooms',{data:{
      mode:'spotlight',category:'mixed',format:'choice',count:1,seconds:0,playStyle:'individual',
    }});
    assert.equal(created.status(),201,await created.text());
    const {code,host:hostKey}=await created.json();
    const keys=[];
    for(const name of ['Alex','Blake','Charlie']) {
      const joined=await ctx.request.post(site+'/api/rooms/'+code+'/join',{data:{name}});
      assert.equal(joined.status(),201,await joined.text());
      keys.push((await joined.json()).key);
    }
    const snap=async key=>{
      const reply=await ctx.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':key}});
      assert.equal(reply.status(),200);return reply.json();
    };
    const phoneFor=async key=>{
      const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true});
      await context.addInitScript(({code,key})=>{
        sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false}));
      },{code,key});
      const page=await context.newPage();
      page.on('pageerror',error=>errors.push(error.message));
      await page.goto(site,{waitUntil:'domcontentloaded',timeout:30000});
      return {context,page};
    };
    await ctx.addInitScript(({code,key})=>{
      sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:true}));
    },{code,key:hostKey});
    const host=await ctx.newPage();
    host.on('pageerror',error=>errors.push(error.message));
    await host.goto(site,{waitUntil:'domcontentloaded',timeout:30000});
    await host.locator('.ready-tv').waitFor({timeout:15000});
    assert.match(await host.locator('.studio-publisher').textContent(),/ROOKIE QUEST GAMES/,'TV lobby credits the publishing label');
    // API-joined phones have no live stream until their browser opens below. Refresh their
    // presence after loading the TV, as a real connected phone does during the lobby.
    await Promise.all(keys.map(snap));
    const start=await ctx.request.post(site+'/api/rooms/'+code+'/advance',{
      headers:{'x-game-key':hostKey},data:{phase:'lobby',game:1,index:0},
    });
    assert.equal(start.status(),204,await start.text());
    await host.locator('.spotlight-game[data-spotlight-phase="spotlight-ready"]').waitFor({timeout:15000});
    assert.equal(await host.locator('.studio-publisher').count(),0,'Publisher credit should not cover an active TV game');
    assert.equal(await host.locator('.spotlight-person[data-desk="contestant"][data-on-air] .player-avatar').count(),1);
    assert.equal(await host.locator('.spotlight-person[data-desk="expert"] .spotlight-unassigned').count(),1);
    const artResponse=await ctx.request.get(site+'/live-art/spotlight-presenter.webp');
    assert.equal(artResponse.status(),200);
    assert.match(artResponse.headers()['content-type'],/image\/webp/);
    await host.screenshot({path:'browser-screenshots/spotlight-ready-'+width+'x'+height+'.png'});
    await host.locator('.spotlight-game [data-action="advance"]').click();
    await host.locator('.spotlight-game[data-spotlight-phase="spotlight-expert"]').waitFor({timeout:15000});
    const game=await snap(hostKey);
    assert.equal(game.party.type,'spotlight');
    assert.notEqual(game.party.expert.id,game.party.contestant.id);
    const identities=await Promise.all(keys.map(async key=>({key,view:await snap(key)})));
    const expertKey=identities.find(x=>x.view.player.id===game.party.expert.id).key;
    const contestantKey=identities.find(x=>x.view.player.id===game.party.contestant.id).key;
    const expert=await phoneFor(expertKey);
    const contestant=await phoneFor(contestantKey);
    await expert.page.locator('button[data-action="spotlight-advice"]').first().waitFor({timeout:15000});
    await checkChoiceContrast(expert.page,'Expert phone');
    await checkChoiceContrast(host,'Host TV');
    assert.equal(await contestant.page.locator('button[data-action="spotlight-answer"]').count(),0);
    assert.equal(await expert.page.locator('.spotlight-wheel-wrap').count(),0,'Only the TV renders the working wheel');
    assert.match(await expert.page.locator('[data-desk="expert"][data-on-air] small').innerText(),/you/i);
    assert.equal(await expert.page.locator('.spotlight-role-note[data-your-cue]').count(),1);
    assert.equal(await contestant.page.locator('.spotlight-role-note[data-your-cue]').count(),0);
    assert.equal(await contestant.page.locator('.spotlight-playbill li').count(),game.party.question.options.length,
      'Waiting phones get a legible list of options without false tap targets');
    if(width===1280) {
      for(const [w,h] of [[320,568],[390,844],[667,375]]) {
        await expert.page.setViewportSize({width:w,height:h});
        for(const choice of await expert.page.locator('button[data-action="spotlight-advice"]').all()) {
          await choice.scrollIntoViewIfNeeded();
          const fit=await choice.evaluate(el=>{
            const rect=el.getBoundingClientRect();
            const center=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2);
            return rect.height>=44 && rect.left>=0 && rect.right<=innerWidth+1 && el.contains(center);
          });
          assert.ok(fit,'Each expert answer has a reachable 44px touch target at '+w+'x'+h);
        }
      }
      await expert.page.setViewportSize({width:390,height:844});
    }
    assert.equal((await snap(hostKey)).party.advice,undefined);
    assert.equal((await snap(contestantKey)).party.advice,undefined);
    await expert.page.locator('button[data-action="spotlight-advice"]').first().click();
    await contestant.page.locator('button[data-action="spotlight-answer"]').first().waitFor({timeout:15000});
    assert.ok((await contestant.page.locator('.spotlight-expert-tip').innerText()).includes('Expert advice'));
    assert.equal(await host.locator('.spotlight-expert-tip').count(),0);
    assert.equal(await expert.page.locator('.spotlight-expert-tip').count(),0);
    assert.match(await contestant.page.locator('[data-desk="contestant"][data-on-air] small').innerText(),/you/i);
    assert.equal(await contestant.page.locator('.spotlight-role-note[data-your-cue]').count(),1);
    assert.equal((await snap(hostKey)).party.advice,undefined,'Expert hint must stay private from TV');
    // Portrait phones must always be able to scroll an answer button into view, even for long prompts.
    await contestant.page.locator('button[data-action="spotlight-answer"]').first().scrollIntoViewIfNeeded({timeout:15000});
    assert.equal(await contestant.page.locator('button[data-action="spotlight-answer"]').first().isVisible(),true);
    await contestant.page.locator('button[data-action="spotlight-answer"]').first().click();
    await host.locator('.spotlight-game[data-spotlight-phase="spotlight-reveal"]').waitFor({timeout:15000});
    const reveal=await snap(hostKey);
    assert.ok(Number.isInteger(reveal.party.points));
    assert.ok(Number.isInteger(reveal.party.expertPoints));
    assert.ok(reveal.party.question.correct>=0);
    assert.equal(await host.locator('.spotlight-awards>div').count(),2);
    await host.waitForFunction(()=>!document.querySelector('.spotlight-game').getAnimations({subtree:false}).some(a=>a.playState==='running')&&!document.querySelector('section.game').getAnimations().some(a=>a.playState==='running'),null,{timeout:5000});
    const metrics=await host.evaluate(()=>{
      const main=document.querySelector('.spotlight-game').getBoundingClientRect();
      return {bottom:main.bottom,width:document.scrollingElement.scrollWidth,
        height:document.scrollingElement.scrollHeight};
    });
    assert.ok(metrics.bottom<=height+3,'Spotlight stage clipped '+JSON.stringify(metrics));
    assert.ok(metrics.width<=width+2,'Spotlight horizontal overflow '+JSON.stringify(metrics));
    assert.ok(metrics.height<=height+2,'Spotlight page scroll '+JSON.stringify(metrics));
    await host.screenshot({path:'browser-screenshots/spotlight-reveal-'+width+'x'+height+'.png'});
    if(width===1280) {
      await contestant.page.screenshot({path:'browser-screenshots/spotlight-contestant-phone.png'});
      await expert.page.screenshot({path:'browser-screenshots/spotlight-expert-phone.png'});
    }
    // Complete the full game and verify the final standings fit the TV stage.
    for(let turn=1;turn<3;turn++) {
      await host.locator('.spotlight-game [data-action="advance"]').click(); // next contestant
      await host.locator('.spotlight-game[data-spotlight-phase="spotlight-ready"]').waitFor({timeout:15000});
      await host.locator('.spotlight-game [data-action="advance"]').click(); // spin for expert
      await host.locator('.spotlight-game[data-spotlight-phase="spotlight-expert"]').waitFor({timeout:15000});
      await host.locator('.spotlight-game [data-action="advance"]').click(); // skip advice
      await host.locator('.spotlight-game[data-spotlight-phase="spotlight-answer"]').waitFor({timeout:15000});
      await host.locator('.spotlight-game [data-action="advance"]').click(); // reveal unanswered question
      await host.locator('.spotlight-game[data-spotlight-phase="spotlight-reveal"]').waitFor({timeout:15000});
    }
    await host.locator('.spotlight-game [data-action="advance"]').click(); // show final standings
    await host.locator('[data-action="ceremony-skip"]').click({timeout:15000});
    await host.locator('.spotlight-game[data-spotlight-phase="finished"]').waitFor({timeout:15000});
    assert.equal(await host.locator('.spotlight-final-ranking li').count(),3);
    assert.equal(await host.locator('.results-winner-banner').count(),1,'TV gets a scored winner highlight');
    await contestant.page.locator('.phone-results').waitFor({timeout:15000});
    assert.equal(await contestant.page.locator('.results-player-finish').count(),1,'Player sees their final score and rank');
    for(const [pw,ph] of [[390,844],[844,390]]){
      await contestant.page.setViewportSize({width:pw,height:ph});
      await contestant.page.waitForFunction(()=>
        document.querySelector('.results-player-finish')?.getClientRects().length>0);
      const layout=await contestant.page.evaluate(()=>{
        const app=document.querySelector('#app');
        const compact=document.documentElement.classList.contains('mobile-deck');
        return {compact, scrollMode:getComputedStyle(app).overflowY,
          appWidth:app.scrollWidth,clientWidth:app.clientWidth,
          documentWidth:document.scrollingElement.scrollWidth,
          viewportWidth:document.documentElement.clientWidth,
          hidden:document.querySelectorAll('.results-player-finish [data-deck-hidden]').length,
          isHidden:Boolean(document.querySelector('.results-player-finish')?.closest('[data-deck-hidden]')),
          resultVisible:document.querySelector('.results-player-finish')?.getClientRects().length>0,
          pagerVisible:[...document.querySelectorAll('.mobile-pager')].some(pager=>!pager.hidden)};
      });
      assert.ok(layout.resultVisible&&!layout.isHidden,'Player final position is reachable: '+JSON.stringify(layout));
      assert.equal(layout.hidden,0,'Result details may not be split into pages');
      assert.equal(layout.pagerVisible,false,'Final results should not show a mobile page pager');
      assert.ok(layout.appWidth<=layout.clientWidth+2,'Phone final results overflow '+pw+'x'+ph+': '+JSON.stringify(layout));
      assert.ok(layout.documentWidth<=layout.viewportWidth+2,'Final results overflow the document: '+JSON.stringify(layout));
      await contestant.page.locator('.results-player-finish').scrollIntoViewIfNeeded();
      await contestant.page.screenshot({path:'browser-screenshots/spotlight-final-phone-'+pw+'x'+ph+'.png'});
    }
    assert.match(await host.locator('.studio-publisher').textContent(),/ROOKIE QUEST GAMES/,'Final TV screen restores publisher credit');
    const finalFit=await host.evaluate(()=>{
      const board=document.querySelector('.spotlight-game').getBoundingClientRect();
      return {bottom:board.bottom,scrollWidth:document.scrollingElement.scrollWidth,
        scrollHeight:document.scrollingElement.scrollHeight};
    });
    assert.ok(finalFit.bottom<=height+3,'Spotlight final board clipped: '+JSON.stringify(finalFit));
    assert.ok(finalFit.scrollWidth<=width+2&&finalFit.scrollHeight<=height+2,
      'Spotlight final results overflow TV: '+JSON.stringify(finalFit));
    await host.screenshot({path:'browser-screenshots/spotlight-final-'+width+'x'+height+'.png'});
    assert.deepEqual(errors,[],'No JavaScript errors in the TV and phone flow');
    console.log('PASS: Spotlight Wheel complete phone/TV match, reveal and final leaderboard at '+width+'x'+height);
    await expert.context.close();
    await contestant.context.close();
    await ctx.close();
  }
}finally{await browser.close();}
