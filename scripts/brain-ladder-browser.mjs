import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {brainPuzzleBank} from '../brain-ladder.js';
import { homeLauncherModes } from '../public/home-launcher.js';
import {settingsPage, fullResults, settled} from './settings-helpers.mjs';

const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({
  headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage'],
});
await mkdir('browser-screenshots',{recursive:true});

const correctIndex=q=>{
  const model=brainPuzzleBank.flat().find(p=>p.prompt===q.prompt);
  assert.ok(model,'Puzzle must originate in verified generator');
  return q.options.indexOf(model.answer);
};
const fit=async(page,width,height,label)=>{
  await settled(page);
  const stats=await page.evaluate(()=>{
    // The game ends on the shared results page.
    const stage=document.querySelector('.brain-game, #post-ceremony .results').getBoundingClientRect();
    return {bottom:stage.bottom,width:document.scrollingElement.scrollWidth,
      height:document.scrollingElement.scrollHeight};
  });
  assert.ok(stats.width<=width+2,label+' horizontally clipped: '+JSON.stringify(stats));
  assert.ok(stats.height<=height+2,label+' vertically scrolled: '+JSON.stringify(stats));
  assert.ok(stats.bottom<=height+3,label+' stage outside TV: '+JSON.stringify(stats));
};

async function checkAnswerDesk(page, phone) {
  // Measure the settled answer desk, not a frame partway through its entrance.
  await settled(page);
  const desk=await page.evaluate(()=>{
    const heading=document.querySelector('.brain-puzzle h1');
    const prompt=getComputedStyle(heading);
    const brand=getComputedStyle(document.querySelector('.brain-brand'));
    const keys=Array.from(document.querySelectorAll('.brain-answer'),el=>{
      const box=el.getBoundingClientRect();
      const key=el.querySelector('strong');
      const face=getComputedStyle(key);
      // On the TV's stage the whole answer is in its key's colour, with the letter on a white disc (22 December 2026).
      const colour=[face.backgroundColor,getComputedStyle(el).backgroundColor].find(c=>c!=='rgb(255, 255, 255)');
      return {letter:key.textContent,colour,w:box.width,h:box.height,
        fontSize:parseFloat(getComputedStyle(el.querySelector('span')).fontSize),
        fits:box.x>=0 && box.y>=0 && box.right<=innerWidth+1 && box.bottom<=innerHeight+1};
    });
    const advance=document.querySelector('.brain-next')?.getBoundingClientRect();
    const clock=document.querySelector('.phase-timer-bar')?.getBoundingClientRect();
    const puzzle=document.querySelector('.brain-puzzle').getBoundingClientRect();
    const stage=document.querySelector('.brain-stage').getBoundingClientRect();
    return {keys,type:prompt.fontFamily,brand:brand.fontFamily,caseStyle:prompt.textTransform,
      promptSize:parseFloat(prompt.fontSize),levelSize:parseFloat(getComputedStyle(document.querySelector('.brain-round')).fontSize),
      prompt:heading.textContent,shrunk:parseFloat(prompt.getPropertyValue('--fit-q')||1)<1,advanceBottom:advance?.bottom,height:innerHeight,
      width:innerWidth,active:document.querySelector('.game').dataset.phase==='brain-question',
      puzzleFits:puzzle.top>=stage.top-1 && puzzle.bottom<=stage.bottom+1,
      clockFits:!clock || (clock.y>=0 && clock.bottom<=innerHeight+1),clockBottom:clock?.bottom,
      advanceFits:!advance || (advance.y>=0 && advance.bottom<=innerHeight+1)};
  });
  assert.match(desk.type,/House Sans/);
  assert.equal(desk.caseStyle,'none');
  assert.match(desk.brand,/Show Brain/);
  assert.deepEqual(desk.keys.map(x=>x.letter),['A','B','C','D']);
  assert.equal(new Set(desk.keys.map(x=>x.colour)).size,4,'the four physical letter keys keep their matching colours');
  if(phone) {
    if(!desk.advanceFits || !desk.clockFits) await page.screenshot({path:'browser-screenshots/brain-phone-overflow.png'});
    assert.ok(desk.advanceFits,'the captain can also reach the solution control: '+JSON.stringify(desk));
    assert.ok(desk.clockFits,'the answer clock stays visible on phones: '+JSON.stringify(desk));
  }
  assert.ok(desk.keys.every(k=>k.fits && (!phone || (k.w>=44 && k.h>=44))),
    'every answer fits and every phone has four touch targets: '+JSON.stringify(desk.keys));
  if(!phone && desk.active) {
    // A long puzzle is drawn smaller to stay on its plate (--fit-q); checkWholeBankLayout holds the whole bank to the same floor.
    const minPrompt=desk.width*(desk.shrunk?.0298:.034);
    const minAnswer=desk.width*.0249;
    assert.ok(desk.promptSize>=minPrompt && desk.keys.every(k=>k.fontSize>=minAnswer),
      'TV puzzle and answer labels are readable from the sofa: '+JSON.stringify(desk));
    assert.ok(desk.levelSize>=(desk.width>=1280?18:16),'the current level is a visible part of the TV hierarchy');
    assert.ok(desk.puzzleFits && desk.advanceFits,'enlarged TV content remains inside the stage');
  }
}

async function checkWholeBankLayout(page) {
  // Use the real TV desk as a text-layout fixture; room state and answers stay unchanged.
  // A five-line puzzle can spill from its inner readout even when the outer stage fits.
  const result=await page.evaluate(async puzzles=>{
    // The app fits a question's plate and its answers after each draw; so does this fixture.
    const {fitHostQuestion}=await import('/question-fit.js');
    const sizes={prompt:Infinity,answer:Infinity};
    const heading=document.querySelector('.brain-puzzle h1');
    const choices=[...document.querySelectorAll('.brain-answer')];
    const round=document.querySelector('.brain-round');
    const original={prompt:heading.textContent,options:choices.map(el=>el.querySelector('span').textContent),round:round.textContent};
    const failures=[];
    for(const q of puzzles) {
      heading.textContent=q.prompt;choices.forEach((el,i)=>el.querySelector('span').textContent=q.options[i]);
      round.textContent='LEVEL '+q.level+' / 10';
      fitHostQuestion(document);
      sizes.prompt=Math.min(sizes.prompt,parseFloat(getComputedStyle(heading).fontSize));
      sizes.answer=Math.min(sizes.answer,...choices.map(el=>parseFloat(getComputedStyle(el.querySelector('span')).fontSize)));
      const readout=document.querySelector('.brain-readout').getBoundingClientRect();
      const title=heading.getBoundingClientRect();
      const answersTop=Math.min(...choices.map(el=>el.getBoundingClientRect().top));
      const glyphs=document.createRange();glyphs.selectNodeContents(heading);
      const text=glyphs.getBoundingClientRect();
      const stage=document.querySelector('.brain-stage').getBoundingClientRect();
      const status=document.querySelector('.brain-status').getBoundingClientRect();
      const advance=document.querySelector('.brain-next').getBoundingClientRect();
      const choicesFit=choices.every(el=>{
        const box=el.getBoundingClientRect(),text=el.querySelector('span').getBoundingClientRect();
        return text.left>=box.left && text.right<=box.right+1 && text.top>=box.top && text.bottom<=box.bottom+1 && box.bottom<=stage.bottom+1;
      });
      if(title.top<readout.top-1 || text.top<title.top || text.bottom>title.bottom-1 || text.left<title.left || text.right>title.right || title.bottom>readout.bottom+1 || readout.bottom>answersTop || status.bottom>stage.bottom+1 || advance.bottom>innerHeight || !choicesFit) {
        failures.push({id:q.id,level:q.level,prompt:q.prompt,titleHeight:title.height,readoutHeight:readout.height,choicesFit});
      }
    }
    heading.textContent=original.prompt;choices.forEach((el,i)=>el.querySelector('span').textContent=original.options[i]);round.textContent=original.round;fitHostQuestion(document);
    return {count:puzzles.length,failures,sizes};
  },brainPuzzleBank.flat().map(({id,level,prompt,options})=>({id,level,prompt,options})));
  assert.deepEqual(result.failures,[],'Every generated puzzle and choice must fit inside the TV readout');
  const wide=page.viewportSize().width;
  assert.ok(result.sizes.prompt>=wide*.0298,'even the longest puzzle is read from the sofa: '+JSON.stringify(result.sizes));
  console.log('PASS: all '+result.count+' authored Brain Ladder puzzles fit the '+page.viewportSize().width+'px TV desk');
}

try {
  // Make sure users can reach the game and choose a short or long climb.
  const startCtx=await browser.newContext({viewport:{width:1366,height:768}});
  const setup=await startCtx.newPage();
  await setup.goto(site,{waitUntil:'domcontentloaded',timeout:30000});
  // Big screens open on the game shelf; this workflow starts from the tile gallery.
  await setup.locator('#game-carousel .carousel-card, .game-tile').first().waitFor({timeout:15000});
  if(await setup.locator('[data-action="carousel-view"]').isVisible())await setup.locator('[data-action="carousel-view"]').click();
  assert.deepEqual(await setup.locator('.game-tile').evaluateAll(tiles=>tiles.map(tile=>tile.dataset.mode)),homeLauncherModes().map(([id])=>id),'The full home catalogue should appear on desktop in order');
  await setup.locator('.game-tile[data-mode="brain"]').click();
  assert.match(await setup.locator('#game-preview').innerText(),/Brain Ladder/i);
  await setup.locator('#game-preview [data-action="party"]').click();
  // Its settings page opens before the room.
  const form=await settingsPage(setup);
  assert.equal(await form.locator('input[name="mode"]:checked').inputValue(),'brain');
  assert.equal(await form.locator('select[name="count"]').isVisible(),true);
  assert.deepEqual(await form.locator('select[name="count"] option').evaluateAll(options=>options.map(o=>o.value)),['5','7','10']);
  assert.equal(await form.locator('input[name="playStyle"][value="teams"]').isDisabled(),true);
  await startCtx.close();
  console.log('PASS: Brain Ladder is discoverable and supports 5, 7 and 10 levels');

  for(const [width,height] of [[1280,720],[1920,1080],[1024,768]]){
    const levelCount=width===1280?10:5;
    const seenQuestions=brainPuzzleBank.flatMap(tier=>tier.slice(0,-1).map(puzzle=>puzzle.historyId));
    const ctx=await browser.newContext({viewport:{width,height}});
    const errors=[];
    const created=await ctx.request.post(site+'/api/rooms',{data:{
      mode:'brain',category:'mixed',format:'choice',count:levelCount,seconds:0,playStyle:'individual',
    }});
    assert.equal(created.status(),201,await created.text());
    const {code,host:hostKey}=await created.json();
    const keys=[];
    for(const name of ['Alex','Bailey','Charlie']){
      const joined=await ctx.request.post(site+'/api/rooms/'+code+'/join',{data:{name,...(!keys.length?{seenQuestions}:{})}});
      assert.equal(joined.status(),201,await joined.text());
      keys.push((await joined.json()).key);
    }
    // The API contestants also keep a phone connection open during TV screenshots.
    const presence = new AbortController();
    ctx.once('close', () => presence.abort());
    for (const key of keys.slice(1)) {
      const stream = await fetch(site + '/api/rooms/' + code + '/live', {
        headers: { 'x-game-key': key }, signal: presence.signal,
      });
      assert.equal(stream.status, 200);
    }
    const state=async(key=hostKey)=>{
      const response=await ctx.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':key}});
      assert.equal(response.status(),200);
      return response.json();
    };
    const postAnswer=async(key,index,option)=>{
      const response=await ctx.request.post(site+'/api/rooms/'+code+'/party',{
        headers:{'x-game-key':key},data:{game:1,index,action:'answer',option},
      });
      assert.equal(response.status(),204,await response.text());
    };
    await ctx.addInitScript(({code,key})=>{
      sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:true}));
    },{code,key:hostKey});
    const host=await ctx.newPage();
    host.on('pageerror',error=>errors.push(error.message));
    await host.goto(site,{waitUntil:'domcontentloaded',timeout:30000});
    await host.locator('.ready-tv').waitFor({timeout:15000});

    const phoneCtx=await browser.newContext({viewport:width===1280?{width:320,height:568}:{width:390,height:844},isMobile:true,hasTouch:true});
    await phoneCtx.addInitScript(({code,key})=>{
      sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false}));
    },{code,key:keys[0]});
    const phone=await phoneCtx.newPage();
    phone.on('pageerror',error=>errors.push(error.message));
    await phone.goto(site,{waitUntil:'domcontentloaded',timeout:30000});

    const started=await ctx.request.post(site+'/api/rooms/'+code+'/advance',{
      headers:{'x-game-key':hostKey},data:{game:1,index:0,phase:'lobby'},
    });
    assert.equal(started.status(),204,await started.text());
    await host.locator('.brain-game[data-brain-phase="brain-question"]').waitFor({timeout:15000});
    await phone.locator('button[data-action="brain-answer"]').first().waitFor({timeout:15000});
    assert.equal(await host.locator('button[data-action="brain-answer"]').count(),0,'TV never accepts answers');
    assert.equal((await state()).party.question.correct,undefined,'TV cannot see the secret answer before reveal');
    await fit(host,width,height,'Brain Ladder question');
    await host.locator('.show-sting').waitFor({state:'hidden'});
    await checkAnswerDesk(host,false);
    await checkWholeBankLayout(host);
    await checkAnswerDesk(phone,true);
    if(width===1280) {
      await phone.setViewportSize({width:844,height:390});
      await phone.waitForFunction(()=>innerWidth===844);
      await checkAnswerDesk(phone,true);
      await phone.screenshot({path:'browser-screenshots/brain-phone-answer-844x390.png'});
      await phone.setViewportSize({width:320,height:568});
      await phone.waitForFunction(()=>innerWidth===320);
    }

    await host.screenshot({path:'browser-screenshots/brain-tv-question-'+width+'x'+height+'.png'});
    if(width===1280)await phone.screenshot({path:'browser-screenshots/brain-phone-answer.png'});
    if(width===1920)await phone.screenshot({path:'browser-screenshots/brain-phone-answer-390.png'});

    const seen=new Set();
    for(let level=0;level<levelCount;level++){
      const live=await state();
      assert.equal(live.index,level);
      assert.equal(live.party.level,level+1);
      assert.equal(live.party.question.prompt,brainPuzzleBank[level].at(-1).prompt,'the new puzzle structure is selected at each level');
      assert.ok(!seen.has(live.party.question.prompt));
      seen.add(live.party.question.prompt);
      await phone.getByText(live.party.question.prompt,{exact:true}).waitFor();
      await fit(host,width,height,'Brain Ladder level '+(level+1)+' question');
      if (level>0) {
        await checkAnswerDesk(host,false);
        await checkAnswerDesk(phone,true);
      }
      assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'New puzzles fit the phone width');
      if(level===9){
        await host.screenshot({path:'browser-screenshots/brain-tv-question-level-10.png'});
        await phone.screenshot({path:'browser-screenshots/brain-phone-answer-level-10.png'});
      }
      const correct=correctIndex(live.party.question);
      const phonePick=width===1920 && level===0 ? (correct+1)%live.party.question.options.length : correct;
      await phone.locator('button[data-action="brain-answer"][data-option="'+phonePick+'"]').tap();
      await phone.locator('.brain-locked').waitFor({timeout:15000});
      assert.equal((await state()).party.question.correct,undefined,'Early answer must remain secret');
      await postAnswer(keys[1],level,correct);
      await postAnswer(keys[2],level,correct);
      await host.locator('.brain-game[data-brain-phase="brain-reveal"]').waitFor({timeout:15000});
      assert.equal(await host.locator('.brain-answer.is-correct').count(),1);
      assert.equal(await host.locator('.brain-explanation').count(),1);
      await phone.locator('.brain-game[data-brain-phase="brain-reveal"]').waitFor();
      assert.equal(await host.getByText('Your pick',{exact:true}).count(),0,'personal picks stay off the TV');
      if(phonePick!==correct) {
        await phone.locator('.brain-answer.is-chosen').getByText('Your pick',{exact:true}).waitFor();
      }
      assert.equal(await phone.locator('.brain-answer.is-correct small').innerText(),'Correct');
      if (level===0) {
        const review=phone.locator('.brain-review');
        await review.locator('summary').tap();
        assert.equal(await review.locator('p').innerText(),live.party.question.prompt);
        await review.locator('summary').tap();
      }
      if (width===1280) {
        const next=await phone.locator('.brain-next').boundingBox();
        assert.ok(next && next.y+next.height<=569,'captain can advance after reading the solution at 320px, level '+(level+1)+' '+JSON.stringify(next));
      }
      await fit(host,width,height,'Brain Ladder solution');
      if(level===0||level===9) {
        await host.screenshot({path:'browser-screenshots/brain-tv-reveal-'+width+'x'+height+'-level-'+(level+1)+'.png'});
        if(width===1280) await phone.screenshot({path:'browser-screenshots/brain-phone-reveal-level-'+(level+1)+'.png'});
      }
      await host.locator('.brain-next').click();
      if(level<levelCount-1)await host.locator('.brain-game[data-brain-phase="brain-question"]').waitFor({timeout:15000});
    }
    assert.equal(await (await fullResults(host)).count(),3);
    assert.equal((await state()).party.remaining,3,'Every contestant with a life remaining survives');
    await fit(host,width,height,'Brain Ladder final results');
    await host.screenshot({path:'browser-screenshots/brain-tv-final-'+width+'x'+height+'.png'});
    assert.deepEqual(errors,[],'Browser must not throw while rendering');
    console.log('PASS: Brain Ladder full '+levelCount+'-level TV and mobile session '+width+'x'+height);
    await phoneCtx.close();
    await ctx.close();
  }
}finally{await browser.close();}
