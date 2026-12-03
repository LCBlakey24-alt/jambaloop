// The captain's pocket wheel and the television share the same physical draw.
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
  assert.equal(await phone.locator('.wheel-label').count(),0,'the handset omits the miniature lettering');
  assert.equal(await waiting.locator('[data-action="roll"]').count(),0);
  const spin = phone.locator('[data-action="roll"]');
  for (const viewport of [{width:320,height:568},{width:390,height:844},{width:568,height:320}]) {
    await phone.setViewportSize(viewport);
    await phone.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    const hit = await spin.evaluate(button=>{
      const box=button.getBoundingClientRect();
      return box.width>=44 && box.height>=44 && box.top>=0 && box.bottom<=innerHeight+1 &&
        document.scrollingElement.scrollHeight<=innerHeight+1 &&
        button.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));
    });
    assert.ok(hit, 'the captain can spin without scrolling at '+viewport.width+'×'+viewport.height);
  }
  // Capture the landed angles during the real two-second spin, even on a busy runner.
  const angles = [tv, phone, waiting].map(page=>page.waitForFunction(()=>{
    const disk = document.querySelector('.wheel-disk.spinning');
    return disk && disk.style.getPropertyValue('--wheel-turn');
  }).then(result=>result.jsonValue()));
  await spin.tap();
  assert.equal(new Set(await Promise.all(angles)).size,1,'every screen lands on the server-selected segment');
  await phone.locator('.game[data-phase="question"]').waitFor();
  console.log('The TV, captain and waiting phone share the seasonal spin. Phone controls fit at all three sizes.');
} finally {
  await browser.close();
}
