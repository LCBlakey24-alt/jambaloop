// The spinner's pocket wheel, the other phone and the television share the same physical draw.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {partySettings} from '../public/game-night.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage']});

async function roomRequest(path, key, data) {
  const reply = await fetch(site+'/api/rooms'+path, {method:data ? 'POST' : 'GET',
    headers:{'content-type':'application/json', ...(key && {'x-game-key':key})},
    body:data ? JSON.stringify(data) : undefined});
  assert.ok(reply.ok, 'Room request returned '+reply.status);
  return reply.status === 204 ? null : reply.json();
}

async function joinScreen(code, key, host) {
  const viewport = host ? {width:1280,height:720} : {width:390,height:844};
  const context = await browser.newContext({viewport,hasTouch:!host,isMobile:!host,reducedMotion:'reduce'});
  await context.addInitScript(session=>sessionStorage.setItem('quizmas-session',JSON.stringify(session)),{code,key,host});
  const page = await context.newPage();
  await page.goto(site,{waitUntil:'domcontentloaded'});
  await page.locator('.game[data-phase="lobby"]').waitFor();
  return page;
}

try {
  const {code,host} = await roomRequest('',null,{...partySettings('wheel'),includeChristmas:true});
  const path = '/'+code;
  const captain = await roomRequest(path+'/join',null,{name:'Ada'});
  const guest = await roomRequest(path+'/join',null,{name:'Jo'});
  const [tv,phone,waiting] = await Promise.all([joinScreen(code,host,true),
    joinScreen(code,captain.key,false),joinScreen(code,guest.key,false)]);
  const lobby = await roomRequest(path,host);
  await roomRequest(path+'/advance',host,{game:lobby.game,index:lobby.index,phase:lobby.phase,lobbyVersion:lobby.lobbyVersion});
  await Promise.all([tv,phone,waiting].map(page=>page.locator('.wheel-frame').waitFor()));
  assert.ok(await tv.locator('.wheel-label').count() > 6, 'the public wheel names the topics');
  // The server deals the first spin to either player: their phone gets the wheel to flick, the other one watches.
  const captainSpins = (await roomRequest(path,captain.key)).wheelTurn.mine === 'now';
  const [spinner,watcher] = captainSpins ? [phone,waiting] : [waiting,phone];
  assert.ok(await spinner.locator('.wheel-frame[data-flick] .wheel-label').count() > 6,'the spinner sees the topics on their own wheel');
  assert.equal(await watcher.locator('.wheel-label').count(),0,'the other handset omits the miniature lettering');
  assert.equal(await watcher.locator('[data-action="roll"]').count(),0);
  const spin = spinner.locator('[data-action="roll"]');
  for (const viewport of [{width:320,height:568},{width:390,height:844},{width:568,height:320}]) {
    await spinner.setViewportSize(viewport);
    await spinner.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    const hit = await spin.evaluate(button=>{
      const box=button.getBoundingClientRect();
      return box.width>=44 && box.height>=44 && box.top>=0 && box.bottom<=innerHeight+1 &&
        document.scrollingElement.scrollHeight<=innerHeight+1 &&
        button.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));
    });
    assert.ok(hit, 'the spinner can press Spin without scrolling at '+viewport.width+'×'+viewport.height);
  }
  // Each screen turns its own wheel; once it has landed they all stand at the same angle with the topic named.
  const landed = [tv, phone, waiting].map(page=>page.waitForFunction(()=>{
    const panel = document.querySelector('.wheel-turn[data-landed]');
    if (!panel) return false;
    const {a,b} = new DOMMatrix(getComputedStyle(panel.querySelector('.wheel-disk')).transform);
    return {angle:Math.round(Math.atan2(b,a)*1800/Math.PI)/10, topic:panel.querySelector('.wheel-result h1').textContent};
  },null,{timeout:20000}).then(result=>result.jsonValue()));
  await spin.tap();
  const stops = await Promise.all(landed);
  assert.equal(new Set(stops.map(stop=>JSON.stringify(stop))).size,1,'every screen lands on the server-selected segment: '+JSON.stringify(stops));
  await phone.locator('.game[data-phase="question"]').waitFor();
  console.log('The TV, spinner and waiting phone share the seasonal spin. Phone controls fit at all three sizes.');
} finally {
  await browser.close();
}
