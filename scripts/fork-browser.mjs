import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {forkSentence, forkSentenceDecks} from '../fork-sentence-cards.js';
import {settingsPage,startParty} from './settings-helpers.mjs';

const site=process.env.SITE || 'http://127.0.0.1:32000';
const browser=await chromium.launch({
  headless:true,executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage'],
});
await mkdir('browser-screenshots',{recursive:true});

async function checkPhoneControls(page, selector, count) {
  const hits=()=>page.locator(selector).evaluateAll(buttons=>buttons.map(button=>{
    const rect=button.getBoundingClientRect();
    const centre=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
    return rect.height>=44 && rect.left>=0 && rect.right<=innerWidth && rect.top>=0 && rect.bottom<=innerHeight && button.contains(centre);
  }));
  // A turned phone, or a longer card, is fitted to the screen again on the next frame or two: judge where it settles.
  let hitTargets=await hits();
  for(let wait=0;wait<15&&!hitTargets.every(Boolean);wait++){ await page.waitForTimeout(100); hitTargets=await hits(); }
  assert.equal(hitTargets.length,count);
  if(!hitTargets.every(Boolean)) await page.screenshot({path:'browser-screenshots/fork-failed-'+page.viewportSize().width+'.png',fullPage:true});
  assert.ok(hitTargets.every(Boolean),'Every phone action must be visible and directly tappable before scrolling');
}

try {
  const screens=[[1280,720],[1366,768],[1920,1080],[1024,768]].filter(([width])=>!process.env.SCREEN||String(width)===process.env.SCREEN);
  for(const [width,height] of screens) {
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
    const players=[];
    for(let i=0;i<4;i++){
      const join=await ctx.request.post(site+'/api/rooms/'+code+'/join',{data:{name:'Track Player '+i}});
      assert.equal(join.status(),201,await join.text());
      players.push((await join.json()).key);
    }
    await startParty(host);
    await host.locator('[data-action="configure"]').waitFor({timeout:15000});
    await host.locator('.room-code').waitFor({timeout:15000});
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
    await host.locator('.ready-tv [data-action="advance"]').click();
    await host.locator('.fork-game[data-fork-phase="party-teams"]').waitFor({timeout:15000});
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
    if(width===1280) for(const {page} of [pickerPhone,driverPhone]) await page.setViewportSize({width:320,height:568});

    // Nothing on the TV or a phone is cut off, and neither ever scrolls.
    const fits=async(page,label)=>{
      await page.waitForFunction(()=>document.fonts.status==='loaded'&&!document.getAnimations().some(a=>a.playState==='running'&&a.effect.getTiming().iterations!==Infinity),undefined,{timeout:8000}).catch(()=>{});
      const seen=await page.evaluate(()=>{
        const board=document.querySelector('.fork-game'),box=board.getBoundingClientRect();
        const spilt=[...board.querySelectorAll('h1,h2,p,li,button,.fork-said')].filter(node=>{
          const r=node.getBoundingClientRect();
          return r.width>0&&(r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1);
        }).map(node=>node.className+':'+node.textContent.trim().slice(0,40));
        return {height:document.scrollingElement.scrollHeight,width:document.scrollingElement.scrollWidth,bottom:box.bottom,spilt,view:[innerWidth,innerHeight]};
      });
      if(seen.height>seen.view[1]+2||seen.width>seen.view[0]+2||seen.spilt.length) await page.screenshot({path:`browser-screenshots/fork-spill-${width}.png`});
      assert.ok(seen.height<=seen.view[1]+2&&seen.width<=seen.view[0]+2,label+' scrolls: '+JSON.stringify(seen));
      assert.deepEqual(seen.spilt,[],label+' is cut off');
    };
    const heading=page=>page.locator('.fork-game > h1').innerText();
    const phase=(page,name,extra='')=>page.locator(`.fork-game[data-fork-phase="${name}"]${extra}`).waitFor({timeout:15000});
    const next=async()=>{const button=host.locator('.fork-game [data-action="advance"]');await button.waitFor();await button.click();};

    // First the teams, with everybody's name on the TV and time to move seats.
    const names=await host.locator('.fork-sides li').allInnerTexts();
    assert.equal(names.length,3,'everyone but the Driver is on a side');
    assert.match(await host.locator('.fork-the-driver').innerText(),/drives the trolley/);
    await fits(host,'The teams on the TV');
    await host.screenshot({path:`browser-screenshots/fork-teams-${width}x${height}.png`});
    assert.match(await heading(pickerPhone.page),/You’re on Track A/);
    assert.match(await heading(driverPhone.page),/You’re the Trolley Driver/);
    assert.equal(await pickerPhone.page.locator('.fork-card-pick').count(),0,'nobody chooses until the teams are ready');
    await next();

    const game=states[0].game, typed='free pizza for every street!';
    const titles=[/Save Track A/i,/Ruin Track B/i,/Save Track A again/i];
    for(let step=0;step<3;step++){
      await phase(host,'party-build');
      await phase(pickerPhone.page,'party-build');
      await pickerPhone.page.locator(`.fork-card-pick[data-fork-step="${step}"]`).first().waitFor({timeout:15000});
      assert.match(await heading(pickerPhone.page),titles[step],'the phone says what to do now');
      assert.match(await heading(driverPhone.page),/Sit tight/);
      assert.equal(await driverPhone.page.locator('.fork-card-pick').count(),0);
      await checkPhoneControls(pickerPhone.page,'.fork-card-pick',3);
      await checkPhoneControls(pickerPhone.page,'.fork-own',1);
      await fits(host,`Step ${step+1} on the TV`);
      await fits(pickerPhone.page,`Step ${step+1} on a phone`);
      if(width===1280){
        const longest=Object.values(forkSentenceDecks).flatMap(edition=>Object.values(edition)[step])
          .sort((a,b)=>b.length-a.length).slice(0,3);
        const picks=pickerPhone.page.locator('.fork-card-pick > span');
        const restore=await picks.allTextContents();
        const setCards=values=>picks.evaluateAll((nodes,text)=>nodes.forEach((n,i)=>{n.textContent=text[i];}),values);
        await setCards(longest);
        await checkPhoneControls(pickerPhone.page,'.fork-card-pick',3);
        await pickerPhone.page.setViewportSize({width:568,height:320});
        await checkPhoneControls(pickerPhone.page,'.fork-card-pick',3);
        await pickerPhone.page.setViewportSize({width:320,height:568});
        await setCards(restore);
      }
      if(step===0){
        await pickerPhone.page.screenshot({path:`browser-screenshots/fork-hand-${width}.png`});
        // A player writes their own prompt; it counts as their vote and only their team can see it.
        await pickerPhone.page.locator('.fork-own').click();
        await pickerPhone.page.locator('.fork-write textarea').fill(typed);
        await pickerPhone.page.screenshot({path:`browser-screenshots/fork-write-${width}.png`});
        await pickerPhone.page.locator('.fork-write button[type="submit"]').click();
        await pickerPhone.page.locator('.fork-card-pick[aria-pressed="true"]',{hasText:'Free pizza for every street'}).waitFor({timeout:15000});
        for(const [i,key] of [hostKey,...players].entries()) {
          const view=await snap(key), mate=i>0&&states[i-1].player.team===0&&i-1!==driver;
          assert.equal(JSON.stringify(view).includes('Free pizza'),mate,'a typed prompt stays with the team that wrote it');
        }
        assert.ok(!(await host.locator('#app').innerText()).includes('pizza'));
        await fits(pickerPhone.page,'A typed prompt among the cards');
      } else {
        await pickerPhone.page.locator('.fork-card-pick').first().click();
        await pickerPhone.page.locator('.fork-card-pick[aria-pressed="true"]').waitFor({timeout:15000});
      }
      for(let i=0;i<players.length;i++){
        if(i===driver||i===picker)continue;
        const mine=states[i].player.team===0&&step===0;
        const res=await ctx.request.post(site+'/api/rooms/'+code+'/party',{
          headers:{'x-game-key':players[i]},data:{game,index:0,action:'card',step,option:mine?3:0},
        });
        assert.equal(res.status(),204,await res.text());
      }
      // One new prompt at a time: Track A's, then Track B's.
      for(const track of [0,1]){
        await phase(host,'party-placed',` .fork-lane[data-track="${track}"]`);
        assert.equal(await host.locator('.fork-lane').count(),1,'one track at a time');
        assert.equal(await host.locator('.fork-said.is-new').count(),1,'and one new prompt on it');
        const placed=await snap(hostKey);
        assert.equal(placed.party.showing,track);
        if(track===0) assert.equal(placed.party.placements[1][step],null,'Track B waits its turn');
        await phase(pickerPhone.page,'party-placed');
        assert.equal(await pickerPhone.page.locator('.fork-card-pick').count(),0,'no picking while a prompt is read');
        await fits(host,'A new prompt on the TV');
        if(step===0&&track===0){
          assert.match(await host.locator('.fork-lane').innerText(),/Free pizza for every street/);
          await pickerPhone.page.getByRole('heading',{name:'Read it out loud!'}).waitFor();
          await host.screenshot({path:`browser-screenshots/fork-prompt-${width}x${height}.png`});
        }
        // The TV moves on by itself after a few seconds, so its button may already have gone.
        const moved=await ctx.request.post(site+'/api/rooms/'+code+'/advance',{headers:{'x-game-key':hostKey},data:{game,index:0,phase:'party-placed',showing:track}});
        assert.equal(moved.status(),204,await moved.text());
      }
      const stage=await snap(hostKey);
      assert.equal(stage.phase,step===2?'party-judge':'party-build');
      if(step<2) assert.equal(stage.party.step,step+1);
    }
    await phase(host,'party-judge');
    assert.equal(await host.locator('.fork-lane').count(),2);
    await fits(host,'The two finished tracks');
    await host.screenshot({path:`browser-screenshots/fork-junction-${width}x${height}.png`});
    const words=text=>text.replace(/\s+/g,' ').trim();
    const board=(await snap(hostKey)).party.placements;
    const expected=board.map((track,i)=>forkSentence(track,'AB'[i]).replace(/^Track [AB]: /,''));
    assert.deepEqual((await host.locator('.fork-lane p').allInnerTexts()).map(words),expected);
    // Stress the finished tracks with the longest authored sentence of each edition.
    const longest=Object.values(forkSentenceDecks).map(edition=>Object.values(edition).map(cards=>cards.toSorted((a,b)=>b.length-a.length)[0]));
    const longFit=await host.locator('.fork-lane').evaluateAll((lanes,sentences)=>lanes.map((lane,i)=>{
      const said=[...lane.querySelectorAll('.fork-said')],before=said.map(node=>node.textContent),had=lane.classList.contains('is-long');
      said.forEach((node,slot)=>{node.textContent=sentences[i][slot].replace(/^, /,'')+(slot<2?',':'.');});lane.classList.add('is-long');
      const box=lane.querySelector('p').getBoundingClientRect(),outer=lane.getBoundingClientRect(),rail=lane.querySelector('.fork-rail').getBoundingClientRect();
      const fit={inside:box.top>=outer.top-1&&box.bottom<=outer.bottom+1&&box.left>=outer.left-1&&box.right<=outer.right+1,clear:box.bottom<=rail.top+1||box.right<=rail.left+1,box:[box.top,box.bottom],outer:[outer.top,outer.bottom],rail:rail.top};
      said.forEach((node,slot)=>{node.textContent=before[slot];});lane.classList.toggle('is-long',had);
      return fit;
    }),longest);
    assert.ok(longFit.every(fit=>fit.inside&&fit.clear),'The longest sentences stay above the rails: '+JSON.stringify(longFit));
    await pickerPhone.page.getByRole('heading',{name:'Plead your case!'}).waitFor();
    await fits(pickerPhone.page,'Pleading on a phone');
    await pickerPhone.page.screenshot({path:`browser-screenshots/fork-player-${width}.png`});
    await driverPhone.page.locator('.fork-judge-choice').first().waitFor();
    await driverPhone.page.screenshot({path:`browser-screenshots/fork-driver-${width}.png`});
    assert.equal(await host.locator('.fork-judge-choice').count(),0,'Host must not judge while Driver connected');
    assert.equal(await driverPhone.page.locator('.game-top .phase-caption').innerText(),'Driver chooses track', 'The phone uses the same Driver role name as the TV');
    await checkPhoneControls(driverPhone.page,'.fork-judge-choice',2);
    assert.deepEqual((await driverPhone.page.locator('.fork-cab-story').allInnerTexts()).map(words),expected,
      'The Driver reads exactly the two public TV sentences');
    await driverPhone.page.locator('.fork-judge-choice[data-track="0"]').click();
    await phase(host,'party-reveal');
    const final=await snap(hostKey);
    assert.equal(final.party.saved,1);
    assert.deepEqual(final.teams.map(x=>x.roundPoints),[0,1]);
    await pickerPhone.page.getByRole('heading',{name:'Splat!'}).waitFor();
    await fits(host,'The verdict on the TV');
    await host.screenshot({path:`browser-screenshots/fork-judge-${width}x${height}.png`});
    await next();
    await phase(host,'party-teams');
    assert.equal((await snap(hostKey)).index,1,'the next round starts with its own teams');
    assert.deepEqual(errors,[]);
    console.log(`PASS: teams first, cards and typed prompts, one prompt at a time, rotating Driver and TV layout ${width}×${height}`);
    await pickerPhone.context.close();
    await driverPhone.context.close();
    connections.abort();
    await Promise.all(streams);
    await ctx.close();
  }
} finally {await browser.close();}
