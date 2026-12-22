// Restore the specific seat under test regardless of the randomly drawn turn order.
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

// Twelve players make Night Broker teams, whose longer first line once pushed the lockers off a phone held sideways.
async function check(mode, names = ['Alex','Sam','Morgan']) {
  const context = await browser.newContext({isMobile:true, hasTouch:true, reducedMotion:'reduce', viewport:{width:320,height:568}});
  const api = context.request;
  const created = await api.post(site+'/api/rooms', {data:{mode,seconds:0,format:'choice',category:'mixed',count:questionCounts(mode,'choice','mixed')[0],playStyle:'individual'}});
  assert.equal(created.status(),201);
  const {code,host} = await created.json();
  const path = site+'/api/rooms/'+code;
  const seats = [];
  for (const name of names) {
    const joined = await api.post(path+'/join',{data:{name}});
    assert.equal(joined.status(),201);
    seats.push((await joined.json()).key);
  }
  const start = await api.post(path+'/advance',{headers:{'x-game-key':host},data:{phase:'lobby',index:0,game:1}});
  assert.equal(start.status(),204);
  const broker = mode === 'offer';
  const seatWith = async action => {
    for (const seat of seats) {
      const state = await (await api.get(path,{headers:{'x-game-key':seat}})).json();
      if (broker ? state.offer.availableActions.includes(action) : state.strike.active.id !== state.player.id) return seat;
    }
  };
  const key = await seatWith('pick');
  assert.ok(key,'requested seat available');
  await keepTestSeatsOnline(site,code,[host,...seats.filter(other=>other!==key)].map(key=>({key})),streams.signal);
  await context.addInitScript(session=>{
    // A team passes its lockers round, so the test may take up another seat part way through.
    const seat = sessionStorage.getItem('fit-seat');
    sessionStorage.setItem('quizmas-session',JSON.stringify(seat ? {...session,key:seat} : session));
    sessionStorage.setItem('jambaloop-welcomed',session.code);
  },{code,key,host:false});
  const page = await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(site,{waitUntil:'domcontentloaded'});
  const selector = broker ? '.offer-lockers-choose button' : '.strike-recent li';
  await page.locator(selector).first().waitFor({timeout:12000});
  assert.equal(await page.locator(selector).count(),broker ? 20 : 5);
  await page.evaluate(()=>document.fonts.ready);
  for (const phase of broker ? ['pick','open','ticket'] : ['waiting']) {
    if (phase === 'open') {
      await page.locator(selector).last().tap();
      if (names.length > 10) {
        await page.locator(selector).first().waitFor({state:'detached'});
        await page.evaluate(seat=>sessionStorage.setItem('fit-seat',seat),await seatWith('open'));
        await page.reload({waitUntil:'domcontentloaded'});
      }
      await page.locator('[data-offer-own]').waitFor();
    }
    if (phase === 'ticket' && names.length > 10) continue;
    if (phase === 'ticket') {
      await page.locator('[data-action="offer-open"]:enabled').first().tap();
      await page.locator('.offer-locker-ticket').first().waitFor();
    }
    for (const [width,height] of [[320,568],[390,844],[568,320],[844,390]]) {
      await page.setViewportSize({width,height});
      await page.waitForFunction(w=>window.innerWidth===w,width);
      await page.screenshot({path:`browser-screenshots/fit-${mode}-${names.length}-${phase}-${width}.png`});
      const metrics = await page.locator(selector).evaluateAll(nodes=>{
        const boxes=nodes.map(n=>n.getBoundingClientRect());
        return [Math.min(...boxes.map(b=>b.width)),Math.min(...boxes.map(b=>b.height)),
          Math.max(...boxes.map(b=>b.bottom)),document.scrollingElement.scrollWidth];
      });
      const [w,h,bottom,scrollWidth] = metrics;
      if (scrollWidth>width+1 || bottom>height+1 || (broker && (w<44 || h<44))) errors.push([mode,names.length,phase,width,metrics]);
    }
  }
  await context.close();
}
try {
  for (const mode of ['strike','offer']) await check(mode);
  await check('offer', Array.from({length:12}, (_, i) => `Player ${i+1}`));
  assert.deepEqual(errors,[]);
  console.log('PASS Pinfall score strip and all 20 Night Broker controls on four portrait/landscape phone sizes.');
} finally {streams.abort(); await browser.close();}
