// Live choice, private lock and personal result on short portrait and landscape phones.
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

async function check(mode) {
  const context = await browser.newContext({isMobile:true, hasTouch:true, reducedMotion:'reduce', viewport:{width:320,height:568}});
  const api = context.request;
  const created = await api.post(site+'/api/rooms', {data:{mode,seconds:0,format:'choice',category:'mixed',count:questionCounts(mode,'choice','mixed')[0],playStyle:'individual'}});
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
    }
    for (const [width,height] of [[320,568],[390,844],[568,320],[844,390]]) {
      await page.setViewportSize({width,height});
      await page.waitForFunction(w=>window.innerWidth===w,width);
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
