// Start an isolated server so three complete countdowns can be tested without waiting three minutes.
// The clock offset exists only in this child process. The app still enforces its normal deadlines.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { questionHistoryId } from '../public/question-history.js';
import { chromium } from 'playwright';
import { putAwayAwards } from './settings-helpers.mjs';

const clock = `const now = Date.now.bind(Date); let offset = 0;
Date.now = () => now() + offset;
process.on('message', ms => { offset += ms; process.send('advanced'); });`;
const child = spawn(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(clock), 'server.js'], {
  env: { ...process.env, PORT: '0', PUBLIC_URL: '' },
  stdio: ['ignore','pipe','inherit','ipc'],
});
let browser;
try {
  const [message] = await once(child.stdout, 'data');
  const base = String(message).match(/http:\/\/localhost:\d+/)[0];
  const api = async (path, key, data, status = 200) => {
    const response = await fetch(base + '/api/rooms' + path, {
      method: data === undefined ? 'GET' : 'POST',
      headers: { 'content-type': 'application/json', ...(key ? {'x-game-key':key} : {}) },
      body: JSON.stringify(data),
    });
    if (response.status !== status) {
      const error = await response.json();
      assert.fail(path + ': ' + response.status + ' ' + error.error);
    }
    return status === 204 ? undefined : response.json();
  };
  const settings = { mode:'potato', category:'mixed', count:5, seconds:0, potatoRounds:3, potatoSeconds:60 };
  const {code, host} = await api('', undefined, settings, 201);
  const keys = [];
  for (const name of ['Alex','Bea','Cal']) keys.push((await api('/'+code+'/join', undefined, {name}, 201)).key);
  const state = key => api('/'+code, key);
  browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome', args:['--no-sandbox','--disable-dev-shm-usage']});
  const faults = [];
  async function screen(key, host, width, height) {
    const page = await browser.newPage({viewport:{width,height}, reducedMotion:'reduce', isMobile:!host, hasTouch:!host});
    await page.addInitScript(session => sessionStorage.setItem('quizmas-session',JSON.stringify(session)), {code,key,host});
    page.on('pageerror', err => faults.push(err.message));
    await page.goto(base, {waitUntil:'domcontentloaded'});
    return page;
  }
  const tv = await screen(host, true, 1280, 720);
  const phone = await screen(keys[0], false, 390, 844);
  await mkdir('browser-screenshots',{recursive:true});
  const start = {game:1,index:0,phase:'lobby'};
  await Promise.all(keys.map(state));
  await api('/'+code+'/advance', host, start, 204);
  const starters = new Set();
  for (let heat=0; heat<3; heat++) {
    await tv.locator('.potato-ring').waitFor();
    const turn = await state(host);
    assert.equal(turn.ends-turn.opened, 60000);
    assert.equal(turn.index, heat);
    assert.equal(turn.party.question, undefined);
    starters.add(turn.party.holder.id);
    const everyone = await Promise.all(keys.map(state));
    assert.equal(everyone.filter(s=>s.party.question).length, 1);
    const question = everyone.find(s=>s.party.question).party.question;
    const historyId = questionHistoryId(question.prompt);
    const hasSeen = id => JSON.parse(localStorage.getItem('jambaloop-question-history-v1') || '[]').includes(id);
    if (everyone[0].party.holding) {
      await phone.waitForFunction(hasSeen, historyId);
      await phone.setViewportSize({width:320,height:568});
      const controls = phone.locator('.potato-question :is(.potato-choice,[data-action="potato-skip"])');
      await controls.first().waitFor();
      const fit = await controls.evaluateAll(buttons => ({
        targets:buttons.map(b => b.getBoundingClientRect().height),
        last:buttons.at(-1).getBoundingClientRect().bottom,
        // Very long questions can use the normal reader's scroll area.
        short:document.querySelector('.potato-question h2').getBoundingClientRect().height < 72
          && buttons.slice(0,4).every(b => b.getBoundingClientRect().height <= 54)
      }));
      assert.equal(fit.targets.length,5);
      assert.ok(fit.targets.every(height => height >= 44),'All four answers and Skip have a 44px touch target');
      if (fit.short) assert.ok(fit.last <= 568,'Ordinary questions keep Skip within the short phone');
      await phone.setViewportSize({width:390,height:844});
    } else assert.equal(await phone.evaluate(hasSeen,historyId),false);
    assert.equal(await tv.evaluate(hasSeen,historyId), false);
    // Skip no questions and let each starter take the catch, producing a three-way tie.
    const ticking = once(child,'message');
    child.send(61000);
    await ticking;
    const end = await state(host);
    assert.equal(end.phase, heat<2 ? 'potato-break' : 'finished');
    // The match so far, and after the last potato the final standings: past the podium countdown on the TV, and the
    // phones' own one-screen results.
    if (heat === 2) await tv.locator('[data-action="ceremony-skip"]').click({timeout:5000}).catch(()=>{});
    await tv.locator('.potato-match-result').waitFor();
    await phone.locator(heat === 2 ? '.phone-results' : '.potato-match-result').waitFor();
    assert.equal((await state(keys[0])).party.question, undefined);
    assert.equal((await state(host)).party.seats.reduce((n,s)=>n+s.catches,0), heat+1);
    if (heat < 2) {
      // The part-time third seat can reconnect during the break.
      await Promise.all(keys.map(state));
      const payload = {game:turn.game, index:heat, phase:end.phase};
      await api('/'+code+'/advance', keys[2], payload, 403);
      if (!heat) {
        await phone.reload({waitUntil:'domcontentloaded'});
        await phone.getByRole('button',{name:'Start next potato'}).waitFor();
        await tv.screenshot({path:'browser-screenshots/potato-match-heat-tv-1280x720.png'});
        await phone.screenshot({path:'browser-screenshots/potato-match-break-phone-390x844.png'});
      }
      await Promise.all(keys.map(state));
      await (heat ? tv : phone).getByRole('button',{name:'Start next potato'}).click();
      if (!heat) await tv.setViewportSize({width:1920,height:1080});
    }
  }
  assert.equal(starters.size, 3);
  await tv.getByRole('heading',{name:'Shared victory!'}).waitFor();
  await putAwayAwards(phone);
  await phone.locator('.phone-results > h1',{hasText:'You won!'}).waitFor();
  assert.match(await phone.locator('.phone-results').innerText(),/#1/);
  for (const s of await Promise.all(keys.map(state))) {
    assert.equal(s.rank,1);
    assert.equal(s.night.standings.find(row=>row.id===s.player.id).stars,3);
  }
  for (const [p, results] of [[tv,'.potato-match-result'],[phone,'.phone-results']]) {
    const fits = await p.locator(results+' button:visible').evaluateAll(buttons=>buttons.length>=3&&buttons.every(el=>{
      const box = el.getBoundingClientRect();
      return box.y >= 0 && box.bottom <= window.innerHeight+2 && document.documentElement.scrollWidth <= innerWidth+2;
    }));
    assert.ok(fits, 'Results controls fit the screen');
  }
  await tv.screenshot({path:'browser-screenshots/potato-match-final-tv-1920x1080.png'});
  await api('/'+code+'/rematch',host,{game:1,sameGame:true},204);
  const lobby = await state(keys[0]);
  assert.equal(lobby.game,2);
  assert.equal(lobby.phase,'lobby');
  assert.equal(lobby.total,3);
  assert.equal(lobby.potatoSeconds,60);
  assert.equal(lobby.playerCount,3);
  // Edit the next match through the actual lobby form as a returning host.
  await tv.locator('[data-action="configure"]').first().click();
  const form = tv.locator('#configure-form');
  assert.equal(await form.locator('[name="potatoRounds"]').inputValue(),'3');
  assert.equal(await form.locator('[name="potatoSeconds"]').inputValue(),'60');
  assert.equal(await form.getByLabel('Potato timer').inputValue(),'on');
  await form.locator('[name="potatoRounds"]').selectOption('5');
  await form.locator('[name="potatoSeconds"]').selectOption('180');
  const applied = tv.waitForResponse(r => r.url().endsWith('/configure') && r.request().method()==='POST');
  await form.locator('[type="submit"]').click();
  assert.ok((await applied).ok());
  const updated = await state(keys[0]);
  assert.equal(updated.total,5);
  assert.equal(updated.potatoSeconds,180);
  assert.deepEqual(faults,[]);
  console.log('PASS: three-potato countdowns, private phones, captain rejoin, tied stars, retained settings and players on rematch; 720p/1080p TV and 390px controls');
} finally {
  await browser?.close();
  child.kill();
}
