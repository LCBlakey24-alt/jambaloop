// Live choice, private lock and personal result on short portrait and landscape phones.
import {comparisons} from '../more-less-bank.js';
import {regularTopic} from '../more-less-regular.js';
import {comparisonValue} from '../public/more-less-view.js';
import {questionHistoryId} from '../public/question-history.js';
import {brainPuzzleBank} from '../brain-ladder.js';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';
import {questionCounts} from '../public/game-config.js';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome', args:['--no-sandbox','--disable-dev-shm-usage']});
const errors = [];
const streams = new AbortController();
await mkdir('browser-screenshots', {recursive:true});

// Exercise every authored prompt inside the captain's actual live layout,
// retaining the real controls, fonts, padding and clock. No gameplay data changes.
async function checkBrainBank(page) {
  const problems = await page.evaluate(puzzles=>{
    const find = selector => document.querySelector(selector);
    const rect = selector => find(selector).getBoundingClientRect();
    const prompt = find('.brain-readout h1');
    const choices = [...document.querySelectorAll('.brain-answer > span')];
    const original = [prompt,...choices].map(node=>node.textContent);
    const failures = [];
    for (const {id,text,options} of puzzles) {
      prompt.textContent=text;
      choices.forEach((choice,index)=>{choice.textContent=options[index];});
      const timer=rect('.phase-timer-bar');
      const action=rect('.brain-next');
      const status=rect('.brain-status');
      const heading=rect('.brain-readout h1');
      const keys=rect('.brain-answers');
      const fit=timer.top>=action.bottom-1 && timer.bottom<=innerHeight+1 &&
        action.top>=status.bottom-1 && status.top>=keys.bottom-1 &&
        keys.top>=heading.bottom-1 && heading.top>=rect('.brain-micro').bottom-1 &&
        choices.every(choice=>{
          const key=choice.parentElement.getBoundingClientRect();
          const text=choice.getBoundingClientRect();
          return key.width>=44 && key.height>=44 && text.top>=key.top && text.bottom<=key.bottom+1 &&
            choice.scrollWidth<=choice.clientWidth+1;
        });
      if (!fit) failures.push({id,bottom:timer.bottom,action:action.top,status:status.bottom,keys:keys.bottom});
    }
    [prompt,...choices].forEach((node,index)=>{node.textContent=original[index];});
    return failures;
  },brainPuzzleBank.flat().map(({id,prompt,options})=>({id,text:prompt,options})));
  assert.equal(problems.length,0,'Brain Ladder captain layout '+page.viewportSize().width+'px '+JSON.stringify(problems.slice(0,3)));
}

async function checkComparisons(page, phase) {
  const overflow = await page.evaluate(questions => {
    const heading = document.querySelector('.moreless-stage h1');
    const labels = [...document.querySelectorAll('.moreless-option strong')];
    const timer = document.querySelector('.phase-timer-bar');
    const original = [heading,...labels].map(node=>node.textContent);
    const failures = [];
    for (const {id,prompt,options} of questions) {
      heading.textContent = prompt;
      labels.forEach((node,i)=>{node.textContent = options[i];});
      const bottom = timer.getBoundingClientRect().bottom;
      if (bottom > innerHeight + 1) failures.push({id,bottom});
    }
    [heading,...labels].forEach((node,i)=>{node.textContent = original[i];});
    return failures;
  },comparisons.map(({id,prompt,options})=>({id,prompt,options:options.map(o=>o.label)})));
  assert.equal(overflow.length,0,'More or Less '+phase+' '+page.viewportSize().width+'px '+JSON.stringify(overflow.slice(0,3)));
}

// Check long grouped statistics in both possible answer orders. A narrow card
// also has to leave space for the result, the captain button and the correct tag.
async function checkComparisonReveals(page) {
  const failures = await page.evaluate(rows => {
    const heading = document.querySelector('.moreless-stage h1');
    const labels = [...document.querySelectorAll('.moreless-option strong')];
    const values = [...document.querySelectorAll('.moreless-value')];
    const action = document.querySelector('.moreless-actions button');
    const parts = [heading,...labels,...values];
    const before = parts.map(node=>node.textContent);
    const issues = [];
    for (const {id,prompt,options} of rows) {
      heading.textContent = prompt;
      for (const order of [options,options.slice().reverse()]) {
        order.forEach(({label,value},i)=>{
          labels[i].textContent = label;
          values[i].textContent = value;
        });
        const bottom = action.getBoundingClientRect().bottom;
        const clipped = values.some(node=>node.getBoundingClientRect().right > node.parentElement.getBoundingClientRect().right + 1);
        if (bottom > innerHeight+1 || clipped) issues.push({id,bottom,clipped});
      }
    }
    parts.forEach((node,i)=>{node.textContent = before[i];});
    return issues;
  },comparisons.filter(regularTopic).map(({id,prompt,options,unit})=>({
    id,prompt,options:options.map(o=>({label:o.label,value:comparisonValue(o.value,unit)})),
  })));
  assert.equal(failures.length,0,'Regular reveal '+page.viewportSize().width+'px '+JSON.stringify(failures.slice(0,3)));
}

async function check(mode) {
  const context = await browser.newContext({isMobile:true, hasTouch:true, reducedMotion:'reduce', viewport:{width:320,height:568}});
  const api = context.request;
  // Exercise thousands separators in a real live question by leaving one pair unseen.
  const seenQuestions = mode === 'moreless' ? comparisons.filter(q=>q.id!=='wdi-population-2024-aus-npl')
    .map(q=>questionHistoryId('moreless:'+q.id)) : [];
  const created = await api.post(site+'/api/rooms', {data:{mode,seenQuestions,seconds:0,...(mode==='brain' ? {phaseTimers:{answer:120}} : {}),format:'choice',category:'mixed',count:questionCounts(mode,'choice','mixed')[0],playStyle:'individual'}});
  assert.equal(created.status(),201);
  const {code,host} = await created.json();
  const path = site+'/api/rooms/'+code;
  const seats = [];
  for (const name of ['Alex','Sam','Morgan']) {
    const joined = await api.post(path+'/join',{data:{name}});
    assert.equal(joined.status(),201);
    seats.push((await joined.json()).key);
  }
  const start = await api.post(path+'/advance',{headers:{'x-game-key':host},data:{phase:'lobby',index:0,game:1}});
  assert.equal(start.status(),204);
  const key = seats[0];
  await keepTestSeatsOnline(site,code,[host,...seats.filter(other=>other!==key)].map(key=>({key})),streams.signal);
  await context.addInitScript(session=>{
    sessionStorage.setItem('quizmas-session',JSON.stringify(session));
    sessionStorage.setItem('jambaloop-welcomed',session.code);
  },{code,key,host:false});
  const page = await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(site,{waitUntil:'domcontentloaded'});
  const brain = mode === 'brain';
  const option = brain ? '.brain-answer' : '.moreless-option';
  const locked = brain ? '.brain-locked' : '.moreless-locked';
  const reveal = brain ? '.brain-verdict' : '.moreless-verdict';
  await page.locator('button'+option).first().waitFor({timeout:15000});
  await page.evaluate(()=>document.fonts.ready);
  for (const phase of ['pick','lock','result']) {
    if (phase === 'lock') {
      await page.locator('button'+option).nth(1).tap();
      await page.locator(locked).waitFor({timeout:10000});
      assert.match(await page.locator(locked).innerText(),/B$/);
      assert.equal(await page.locator('button'+option).count(),0);
      assert.equal(await page.locator('.is-correct').count(),0);
    }
    if (phase === 'result') {
      const next = await api.post(path+'/advance',{headers:{'x-game-key':host},data:{phase:brain?'brain-question':'moreless-vote',index:0,game:1}});
      assert.equal(next.status(),204);
      await page.locator(reveal).waitFor({timeout:10000});
      assert.equal(await page.locator(option+'.is-correct').count(),1);
      if (!brain) assert.match(await page.locator('.moreless-options').innerText(), /27,194,286 people/);
    }
    for (const [width,height] of [[320,568],[390,844],[568,320],[844,390]]) {
      await page.setViewportSize({width,height});
      await page.waitForFunction(w=>window.innerWidth===w,width);
      if (phase !== 'result' && width<height) {
        if (brain) assert.equal(await page.locator('.phase-timer-bar [data-action="clock"]').count(),1);
        // A resize can complete between two Playwright calls. Measure both visible
        // controls in the same frame, just like the exhaustive puzzle check below.
        const {clock,action} = await page.evaluate(() => {
          function box(selector) {
            const node = document.querySelector(selector);
            const rect = node?.getBoundingClientRect();
            return rect?.height && rect.width && getComputedStyle(node).visibility === 'visible'
              ? {x:rect.x,y:rect.y,width:rect.width,height:rect.height} : null;
          }
          return {clock:box('.phase-timer-bar'),action:box('[data-action="advance"]')};
        });
        assert.ok(clock && action && clock.y>=action.y+action.height-1 && clock.y+clock.height<=height+1,
          mode+' '+phase+' '+width+'px captain control and timer '+JSON.stringify({clock,action}));
        if (brain && phase==='pick') await checkBrainBank(page);
        if (!brain) await checkComparisons(page,phase);
      }
      if (!brain && phase==='result') await checkComparisonReveals(page);
      await page.screenshot({path:`browser-screenshots/quiz-fit-${mode}-${phase}-${width}.png`});
      const boxes = await page.locator(option+':visible').evaluateAll(nodes=>nodes.map(n=>{
        const {left,right,top,bottom,width,height}=n.getBoundingClientRect();
        return {left,right,top,bottom,width,height};
      }));
      if (phase !== 'result') {
        assert.equal(boxes.length,brain ? 4 : 2);
        for (const b of boxes) if (b.left<0 || b.right>width+1 || b.top<0 || b.bottom>height+1 || b.width<44 || b.height<44) errors.push([mode,phase,width,b]);
      }
      if (await page.evaluate(()=>document.scrollingElement.scrollWidth>innerWidth+1)) errors.push([mode,phase,width,'horizontal overflow']);
    }
  }
  await context.close();
}
try {
  for (const mode of ['moreless','brain']) await check(mode);
  assert.deepEqual(errors,[]);
  console.log('PASS More or Less and Brain Ladder phone choices, lock-in and reveal on four phone sizes.');
} finally {streams.abort(); await browser.close();}
