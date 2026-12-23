// One real room, a regular phone, the TV and a poster saved entirely in the browser.
// SITE=http://127.0.0.1:32000 CHROME_BIN=/path/to/chrome node scripts/game-night-poster-browser.mjs
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { keepTestSeatsOnline } from './keep-test-seats.mjs';
import { openAllResults } from './settings-helpers.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const streams = new AbortController();
const errors = [];
await mkdir('browser-screenshots', {recursive:true});
try {
  const tv = await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  const phone = await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
  const call = async (path, key, data) => {
    const response = await tv.request.fetch(site + '/api/rooms' + path, {
      method:data ? 'POST' : 'GET', headers:key ? {'x-game-key':key} : {}, data,
    });
    assert.ok(response.ok(), 'unexpected response ' + response.status());
    return response.status() === 204 ? undefined : response.json();
  };
  const {code,host} = await call('', null, {mode:'classic', category:'mixed', format:'choice', count:1,
    seconds:0, playStyle:'individual',autoReveal:false,customQuiz:{title:'Private test quiz',
      questions:[{type:'boolean',prompt:'PRIVATE_POSTER_CHECK',correct:0}]}});
  const path = '/' + code;
  const seats = [];
  for (const name of ['Ada', 'Bo', 'Ellie']) seats.push(await call(path + '/join', null, {name}));
  await keepTestSeatsOnline(site, code, [seats[0],seats[2]], streams.signal);
  const open = async (context, key) => {
    await context.addInitScript(data => sessionStorage.setItem('quizmas-session',JSON.stringify(data)),{code,key,host:key===host});
    const page = await context.newPage();
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(site,{waitUntil:'domcontentloaded'});
    await page.locator('section.game').waitFor();
    return page;
  };
  const pages = [await open(tv,host), await open(phone,seats[1].key)];
  let state = await call(path,host);
  const advance = () => call(path+'/advance',host,{game:state.game,index:state.index,phase:state.phase,lobbyVersion:state.lobbyVersion});
  for (let i=0;i<15 && state.phase!=='finished';i++) {
    if (state.phase==='question') {
      await Promise.all(seats.map(({key}, index) => call(path+'/answer',key,{game:state.game,index:state.index,option:index ? 1 : 0})));
      state = await call(path,host);
      if (state.phase==='finished') break;
    }
    await advance();
    state = await call(path,host);
  }
  assert.equal(state.phase,'finished');
  for (const [index,page] of pages.entries()) {
    const tvPage = index===0;
    // A phone's results are one screen: the recap is under "All results", after any award of its own.
    if (!tvPage) await openAllResults(page);
    await page.locator((tvPage ? '' : '#dialog ') + '[data-action=night-recap]').first().click();
    const turn = await page.locator('.night-honours .night-cup').evaluate(async cup => {
      const style = getComputedStyle(cup,'::before');
      const img = new Image();
      img.src = style.backgroundImage.match(/url\("([^"]+)"\)/)[1];
      await img.decode();
      return {frames:img.naturalWidth/img.naturalHeight, width:cup.clientWidth, strip:parseFloat(style.width), motion:style.animationName};
    });
    assert.equal(turn.frames,16);
    assert.ok(turn.width >= 40 && turn.strip === 16 * turn.width, 'one whole frame fits at TV and phone widths');
    assert.equal(turn.motion,tvPage ? 'none' : 'champion-turn');
    assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('/champion.webp'))),false);
    // A missing high-resolution still must not cost the phone its downloadable poster.
    if(!tvPage) await page.route('**/branding/champion.webp*',route=>route.abort());
    await page.locator('.night-duel summary').click();
    const score = page.locator('.night-duel [role=status]');
    assert.equal(await score.textContent(),'Ada 1 · Bo 0 · 0 ties');
    await page.locator('.night-duel select').first().selectOption({label:'Ellie'});
    assert.equal(await score.textContent(),'Ellie 0 · Bo 0 · 1 tie');
    assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(entry=>entry.name.includes('game-night-poster.js'))),false);
    const summary = page.locator('.night-export summary');
    await summary.focus();
    await page.keyboard.press('Enter');
    await page.locator('#night-poster img').waitFor();
    assert.equal(await page.locator('#dialog-content').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    const {naturalWidth,naturalHeight,alt} = await page.locator('#night-poster img').evaluate(img=>({
      naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight,alt:img.alt,
    }));
    assert.deepEqual([naturalWidth,naturalHeight],[1080,1350]);
    assert.match(alt,/Ada/);
    assert.doesNotMatch(alt,/PRIVATE_POSTER_CHECK|Private test quiz/);
    if(tvPage) assert.equal(await page.locator('#night-poster').evaluate(el=>getComputedStyle(el).animationName),'none');
    const saving = page.waitForEvent('download');
    await page.locator('#night-poster a').click();
    const download = await saving;
    assert.equal(download.suggestedFilename(),'Jambaloop-game-night.png');
    const bytes = await readFile(await download.path());
    assert.equal(bytes.subarray(1,4).toString(),'PNG');
    await download.saveAs('browser-screenshots/' + (tvPage?'night-poster.png':'night-poster-fallback.png'));
    await page.locator('#dialog-content').screenshot({path:'browser-screenshots/night-poster-' + (tvPage?'tv':'phone') + '.png'});
    await page.keyboard.press('Escape');
    await page.locator('#dialog').waitFor({state:'hidden'});
  }
  assert.deepEqual((await call(path,host)).night.standings,state.night.standings,'no extra awards');
  assert.deepEqual(errors,[]);
  console.log('PASS: real TV and 320px phone, comparisons, tied finishes and local PNG downloads');
} finally {
  streams.abort();
  await browser.close();
}
