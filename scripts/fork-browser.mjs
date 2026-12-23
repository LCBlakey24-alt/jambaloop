import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {forkSentence, forkSentenceDecks} from '../fork-sentence-cards.js';
import {settingsPage} from './settings-helpers.mjs';

const site=process.env.SITE || 'http://127.0.0.1:32000';
const browser=await chromium.launch({
  headless:true,executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage'],
});
await mkdir('browser-screenshots',{recursive:true});

async function checkPhoneControls(page, selector, count) {
  const hitTargets=await page.locator(selector).evaluateAll(buttons=>buttons.map(button=>{
    const rect=button.getBoundingClientRect();
    const centre=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
    return rect.height>=44 && rect.left>=0 && rect.right<=innerWidth && rect.top>=0 && rect.bottom<=innerHeight && button.contains(centre);
  }));
  assert.equal(hitTargets.length,count);
  if(!hitTargets.every(Boolean)) await page.screenshot({path:'browser-screenshots/fork-failed-'+page.viewportSize().width+'.png',fullPage:true});
  assert.ok(hitTargets.every(Boolean),'Every phone action must be visible and directly tappable before scrolling');
}

try {
  for(const [width,height] of [[1280,720],[1366,768],[1920,1080],[1024,768]]) {
    const ctx=await browser.newContext({viewport:{width,height}});
    const host=await ctx.newPage();
    const errors=[];
    host.on('pageerror',err=>errors.push(err.message));
    await host.goto(site,{waitUntil:'networkidle',timeout:30000});
    // Big screens open on the game shelf; this workflow starts from the tile gallery.
    await host.locator('#game-carousel .carousel-card, .game-tile').first().waitFor({timeout:15000});
    if(await host.locator('[data-action="carousel-view"]').isVisible())await host.locator('[data-action="carousel-view"]').click();
    const forkTile=host.locator('#mode-list .game-tile[data-action="preview-mode"][data-mode="tracks"]');
    const visitedPages=new Set();
    // Small desktops retain the same real page controls as phones. Catalogue
    // additions can move Fork beyond the first page without changing gameplay.
    while(!await forkTile.isVisible()){
      const previous=await host.locator('#mode-page-output').innerText();
      assert.ok(!visitedPages.has(previous),'The gallery must advance while looking for Fork');
      visitedPages.add(previous);
      const next=host.getByRole('button',{name:'Next games page',exact:true});
      assert.ok(await next.isVisible() && await next.isEnabled(),'Fork must remain reachable through the game pages');
      await next.click();
      await host.waitForFunction(previous=>document.querySelector('#mode-page-output')?.textContent!==previous,previous);
    }
    await forkTile.click();
    assert.match(await host.locator('#game-preview').innerText(),/three|sabotage|driver/i);
    // Hosting from the tile opens the game's settings page; its button creates the room.
    await host.locator('#game-preview [data-action="party"]').click();
    const form=await settingsPage(host);
    const creating=host.waitForResponse(res=>new URL(res.url()).pathname==='/api/rooms'&&res.request().method()==='POST');
    assert.equal(await form.locator('input[name="playStyle"][value="individual"]').isDisabled(),true);
    assert.equal(await form.locator('input[name="playStyle"][value="teams"]').isChecked(),true);
    assert.equal(await form.locator('select[name="teamCount"]').inputValue(),'2');
    // One round per joined player is automatic, so the count field is hidden.
    assert.equal(await form.locator('select[name="count"]').isVisible(),false);
    await form.locator('button[type="submit"]').click();
    const create=await creating;
    assert.equal(create.status(),201,await create.text());
    const {code,host:hostKey}=await create.json();
    await host.locator('[data-action="party-skip"]').click();
    await host.locator('[data-action="configure"]').waitFor({timeout:15000});
    await host.locator('.room-code').waitFor({timeout:15000});
    const players=[];
    for(let i=0;i<4;i++){
      const join=await ctx.request.post(site+'/api/rooms/'+code+'/join',{data:{name:'Track Player '+i}});
      assert.equal(join.status(),201,await join.text());
      players.push((await join.json()).key);
    }
    const snap=async(key)=> {
      const res=await ctx.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':key}});
      assert.equal(res.status(),200);
      return res.json();
    };
    const phone=async key=>{
      const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true});
      await c.addInitScript(({code,key})=>{
        sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false}));
      },{code,key});
      const page=await c.newPage();page.on('pageerror',err=>errors.push(err.message));
      await page.goto(site,{waitUntil:'domcontentloaded',timeout:30000});
      return {context:c,page};
    };
    await host.locator('.roster-panel [data-action="advance"]').click();
    await host.locator('.fork-game[data-fork-phase="party-build"]').waitFor({timeout:15000});
    const states=await Promise.all(players.map(snap));
    assert.equal(states[0].total,4);
    const driver=states.findIndex(s=>s.party.driverTurn);
    assert.ok(driver>=0);
    const picker=states.findIndex((s,i)=>i!==driver&&s.player.team===0);
    // The two seats driven by API calls still need their normal live streams.
    // Otherwise the reconnect window can expire while the browsers navigate.
    const connections=new AbortController();
    const streams=[];
    ctx.on('close',()=>connections.abort());
    for(const key of players.filter((_,i)=>i!==driver&&i!==picker)){
      const live=await fetch(site+'/api/rooms/'+code+'/live',{headers:{'x-game-key':key},signal:connections.signal});
      assert.equal(live.status,200);
      streams.push(live.body.pipeTo(new WritableStream()).catch(error=>{
        if(!connections.signal.aborted) throw error;
      }));
    }
    const pickerPhone=await phone(players[picker]);
    const driverPhone=await phone(players[driver]);
    await pickerPhone.page.locator('.fork-card-pick').first().waitFor({timeout:15000});
    assert.equal(await driverPhone.page.locator('.fork-card-pick').count(),0);

    if(width===1280){
      for(const {page} of [pickerPhone,driverPhone]) await page.setViewportSize({width:320,height:568});
    }
    const game=states[0].game;
    for(let step=0;step<3;step++){
      assert.equal(await pickerPhone.page.locator('.fork-route-stops [aria-current="step"]').getAttribute('data-station'),String(step));
      await checkPhoneControls(pickerPhone.page,'.fork-card-pick',3);
      if(width===1280){
        const longest=Object.values(forkSentenceDecks).flatMap(edition=>Object.values(edition)[step])
          .sort((a,b)=>b.length-a.length).slice(0,3);
        const picks=pickerPhone.page.locator('.fork-card-pick span');
        const restore=await picks.allTextContents();
        const setCards=values=>picks.evaluateAll((nodes,text)=>nodes.forEach((n,i)=>{n.textContent=text[i];}),values);
        await setCards(longest);
        await checkPhoneControls(pickerPhone.page,'.fork-card-pick',3);
        await pickerPhone.page.setViewportSize({width:568,height:320});
        await checkPhoneControls(pickerPhone.page,'.fork-card-pick',3);
        await pickerPhone.page.setViewportSize({width:320,height:568});
        await setCards(restore);
      }
      if (step === 0) await pickerPhone.page.screenshot({path:`browser-screenshots/fork-hand-${width}.png`});
      if(step>0){
        const log=pickerPhone.page.locator('.fork-track-log');
        await log.locator('summary').click();
        assert.equal(await log.locator('.fork-slot.filled:visible').count(),step*2,'Both teams can inspect the public placements');
        await log.locator('summary').click();
      }
      await pickerPhone.page.locator('.fork-card-pick').first().click();
      // The tap has to reach the server: reading it back in the same instant failed one busy run in three.
      let chosen=await snap(players[picker]);
      for(const until=Date.now()+5000;!chosen.party.voted&&Date.now()<until;) {
        await pickerPhone.page.waitForTimeout(50);
        chosen=await snap(players[picker]);
      }
      assert.equal(chosen.party.voted,true,'Phone card must be submitted');
      for(let i=0;i<players.length;i++){
        if(i===driver||i===picker)continue;
        const res=await ctx.request.post(site+'/api/rooms/'+code+'/party',{
          headers:{'x-game-key':players[i]},data:{game,index:0,action:'card',step,option:0},
        });
        assert.equal(res.status(),204,await res.text());
      }
      const placed=await snap(hostKey);
      assert.equal(placed.phase,'party-placed','each placement gets its own reveal');
      await host.locator('.fork-game[data-fork-phase="party-placed"] .fork-slot.is-new').first().waitFor({timeout:15000});
      assert.equal(await host.locator('.fork-slot.is-new').count(),2,'both new cards are revealed');
      await pickerPhone.page.locator('.fork-game[data-fork-phase="party-placed"]').waitFor({timeout:15000});
      assert.equal(await pickerPhone.page.locator('.fork-card-pick').count(),0,'no picking during the reveal');
      const moved=await ctx.request.post(site+'/api/rooms/'+code+'/advance',{headers:{'x-game-key':hostKey},data:{game,index:0,phase:'party-placed'}});
      assert.equal(moved.status(),204,await moved.text());
      const stage=await snap(hostKey);
      assert.equal(stage.phase,step===2?'party-judge':'party-build');
      if(step<2){
        assert.equal(stage.party.step,step+1);
        await pickerPhone.page.locator('.fork-card-pick').first().waitFor({timeout:15000});
      }
    }
    await host.locator('.fork-game[data-fork-phase="party-judge"]').waitFor({timeout:15000});
    assert.equal(await host.locator('.fork-tile.filled').count(),6);
    await host.screenshot({path:`browser-screenshots/fork-junction-${width}x${height}.png`});
    const boardFit = await host.locator('.fork-junction').evaluate(async junction => {
      const board = junction.getBoundingClientRect();
      const image = new Image();
      image.src = '/live-art/tracks-junction.webp';
      await image.decode();
      const tickets=[...junction.querySelectorAll('.fork-track-sentence')].map(node=>node.getBoundingClientRect());
      return {
        ticketFit:tickets.length===2 && tickets[0].top>=board.top && tickets[1].bottom<=board.bottom &&
          tickets[0].bottom<=tickets[1].top && tickets.every(rect=>rect.height>0 && rect.left>=board.left &&
            rect.right<=junction.querySelector('.fork-slot').getBoundingClientRect().left),
        imageLoaded:image.naturalWidth > 1000,
        squares:[...junction.querySelectorAll('.fork-slot')].map(slot => {
          const rect = slot.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(slot.querySelector('strong'));
          const text = range.getBoundingClientRect();
          return {square:Math.abs(rect.width - rect.height) < 2,
            readable:text.top >= rect.top && text.bottom <= rect.bottom + 1 && text.left >= rect.left && text.right <= rect.right + 1,
            within:rect.left >= board.left && rect.right <= board.right && rect.bottom <= board.bottom};
        }),
      };
    });
    assert.ok(boardFit.ticketFit,'The two complete sentences fit beside their tracks');
    assert.ok(boardFit.imageLoaded, 'The original railway illustration decodes');
    assert.equal(boardFit.squares.length,6);
    assert.ok(boardFit.squares.every(slot => slot.square && slot.readable && slot.within), 'Square railway slots fit every public card: ' + JSON.stringify(boardFit));
    // Stress the same rendered public slots with the six longest authored phrases.
    const longCards = Object.values(forkSentenceDecks).flatMap(edition => Object.values(edition).flat())
      .sort((a,b) => b.length-a.length).slice(0,6);
    const longFit = await host.locator('.fork-slot strong').evaluateAll((cards, phrases) => {
      const original = cards.map(card => card.textContent);
      cards.forEach((card,i) => {card.textContent = phrases[i];});
      const fit = cards.every(card => {
        const slot = card.closest('.fork-slot').getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(card);
        const text = range.getBoundingClientRect();
        return text.top >= slot.top && text.bottom <= slot.bottom && text.left >= slot.left && text.right <= slot.right;
      });
      cards.forEach((card,i) => {card.textContent = original[i];});
      return fit;
    }, longCards);
    assert.ok(longFit, 'The longest Family and After Hours sentence tiles remain inside their square slots');
    await pickerPhone.page.screenshot({path:`browser-screenshots/fork-player-${width}.png`});
    await driverPhone.page.screenshot({path:`browser-screenshots/fork-driver-${width}.png`});
    const sentences=(await host.locator('.fork-track-sentence').allInnerTexts()).map(v=>v.replace(/\s+/g,' ').trim());
    assert.equal(sentences.length,2);
    const board=(await snap(hostKey)).party.placements;
    assert.deepEqual(sentences,board.map((track,i)=>forkSentence(track,'AB'[i])));
    const metrics=await host.evaluate(()=>{
      const board=document.querySelector('.fork-game').getBoundingClientRect();
      return {scrollHeight:document.scrollingElement.scrollHeight,
        scrollWidth:document.scrollingElement.scrollWidth,bottom:board.bottom};
    });
    assert.ok(metrics.scrollHeight<=height+2,'Host TV page scrolls: '+JSON.stringify(metrics));
    assert.ok(metrics.scrollWidth<=width+2,'Host TV overflows horizontally: '+JSON.stringify(metrics));
    assert.equal(await host.locator('.fork-judge-choice').count(),0,'Host must not judge while Driver connected');
    await driverPhone.page.locator('.fork-judge-choice').first().waitFor();
    assert.equal(await driverPhone.page.locator('.game-top .phase-caption').innerText(),'Driver chooses track', 'The phone uses the same Driver role name as the TV');
    await checkPhoneControls(driverPhone.page,'.fork-judge-choice',2);
    const publicCards=(await snap(hostKey)).party.placements.flat();
    assert.deepEqual(await driverPhone.page.locator('.fork-cab-story').allInnerTexts(),sentences,
      'The Driver reads exactly the two public TV sentences');
    const driverLog=await driverPhone.page.locator('.fork-driver-routes').innerText();
    for(const card of publicCards) assert.ok(driverLog.includes(card),'The Driver can read every placed card before pulling the lever');
    await driverPhone.page.locator('.fork-judge-choice[data-track="0"]').click();
    await host.locator('.fork-game[data-fork-phase="party-reveal"]').waitFor({timeout:15000});
    const final=await snap(hostKey);
    assert.equal(final.party.saved,1);
    assert.deepEqual(final.teams.map(x=>x.roundPoints),[0,1]);
    await host.screenshot({path:`browser-screenshots/fork-judge-${width}x${height}.png`});
    assert.deepEqual(errors,[]);
    console.log(`PASS: rotating Driver, 3-card stages, reveal and TV layout ${width}×${height}`);
    await pickerPhone.context.close();
    await driverPhone.context.close();
    connections.abort();
    await Promise.all(streams);
    await ctx.close();
  }
} finally {await browser.close();}
