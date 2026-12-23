// The voices are off since 23 December 2026 (owner: no voice-overs). Until they come back this check proves that none is
// offered, fetched or waited for (voices-off.mjs); everything below runs again once voicesOn in public/voices.js is true.
// Subtitles are off by default with an accessibility toggle (22 December 2026): the hosts speak without words on
// the TV, one press shows them at once, and the choice is kept for every later line, film and visit on that screen.
import {whileVoicesAreOff} from './voices-off.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';
import {soundOn} from './sound-on.mjs';
import {chooseGame} from './settings-helpers.mjs';
await whileVoicesAreOff('subtitles');

const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
await mkdir('browser-screenshots',{recursive:true});
const errors=[];
const streams=new AbortController();
const watch=page=>page.on('pageerror',e=>errors.push(e.message));
try{
  const context=await browser.newContext({viewport:{width:1280,height:720}});
  // Keep hold of the hosts' real recordings: they are never in the document.
  await context.addInitScript(()=>{
    window.takes=[];
    const play=HTMLAudioElement.prototype.play;
    HTMLAudioElement.prototype.play=function(){if(this.src.includes('/audio/duo/')&&!window.takes.includes(this))window.takes.push(this);return play.call(this);};
  });
  const tv=await context.newPage();watch(tv);
  const heard=()=>tv.waitForFunction(()=>window.takes.some(take=>!take.paused&&take.currentTime>.4),null,{timeout:15000});
  const caption=tv.locator('.duo-caption');
  await tv.goto(site,{waitUntil:'domcontentloaded'});
  await tv.locator('[data-action="party"]').first().click();
  await tv.locator('[data-gather-tv]').waitFor({timeout:15000});
  const {code,key:host}=JSON.parse(await tv.evaluate(()=>sessionStorage.getItem('quizmas-session')));
  const api=await browser.newContext();
  const snap=async()=>(await api.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':host}})).json();
  const post=async(path,data)=>{const r=await api.request.post(site+'/api/rooms/'+code+path,{headers:{'x-game-key':host},data});assert.equal(r.status(),204,path+': '+await r.text());};
  const players=[];for(const name of ['Ada','Bo','Cy'])players.push(await (await api.request.post(site+'/api/rooms/'+code+'/join',{data:{name}})).json());
  await keepTestSeatsOnline(site,code,players,streams.signal);
  await tv.locator('[data-action="party-skip"]').click();
  await tv.locator('[data-picker-tv]').waitFor({timeout:15000});
  await post('/browse',{mode:'bluff',game:(await snap()).game});
  await tv.locator('[data-picker-tv] .carousel-card[aria-current="true"][data-mode="bluff"]').waitFor({timeout:5000});
  await chooseGame(tv);
  await tv.locator('.host-screen[data-mode="bluff"][data-phase="lobby"]').waitFor({timeout:5000});

  // 1. The recorded introduction is really playing, and no words are on screen.
  await heard();
  assert.equal(await caption.count(),0,'subtitles are off by default');
  const toggle=tv.locator('.game-controls [data-action="subtitles"]');
  assert.equal(await toggle.getAttribute('aria-pressed'),'false');
  assert.equal((await toggle.innerText()).trim(),'Subtitles off');
  await toggle.click();
  await caption.waitFor({timeout:1000});
  assert.match(await caption.innerText(),/\w{3}/);
  assert.equal((await toggle.innerText()).trim(),'Subtitles on');
  assert.ok(await toggle.evaluate(button=>button===document.activeElement),'the remote stays on the button');
  await tv.screenshot({path:'browser-screenshots/subtitles-on.png'});
  await toggle.click();
  assert.equal(await caption.count(),0,'off again at once');
  await toggle.click();
  console.log('PASS: a recorded host line plays without words until Subtitles is pressed');

  // 2. The lobby toolbar has room for it: one row, clear of the title, with Sound on (its fullest).
  await soundOn(tv);
  await tv.locator('[data-action="read-aloud"]').waitFor();
  for(const [width,height] of [[1024,600],[1280,720],[1920,1080]]){
    await tv.setViewportSize({width,height});
    await tv.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    const bar=await tv.evaluate(()=>({title:document.querySelector('.screen-mode-title').parentElement.getBoundingClientRect().right,
      buttons:[...document.querySelectorAll('.game-controls button')].map(b=>b.getBoundingClientRect()).filter(r=>r.width).map(r=>({left:r.left,right:r.right,mid:(r.top+r.bottom)/2}))}));
    assert.ok(bar.buttons.every(b=>Math.abs(b.mid-bar.buttons[0].mid)<4&&b.left>=bar.title-1&&b.right<=width),width+': '+JSON.stringify(bar));
  }
  await tv.setViewportSize({width:1280,height:720});
  console.log('PASS: the lobby toolbar stays on one row at 1024, 1280 and 1920');

  // 3. During play it is under Room tools, showing the same choice.
  const s=await snap();
  await post('/advance',{game:s.game,phase:s.phase,index:s.index,lobbyVersion:s.lobbyVersion});
  await tv.locator('.host-screen[data-mode="bluff"]:not([data-phase="lobby"])').waitFor({timeout:5000});
  assert.equal(await tv.locator('.game-controls [data-action="subtitles"]').count(),0,'the in-game bar stays short');
  await tv.mouse.move(400,300);await tv.mouse.move(640,20);
  await tv.locator('[data-action="room-tools"]').click();
  const tool=tv.locator('.room-tools [data-action="subtitles"]');
  await tool.waitFor({timeout:5000});
  assert.equal(await tool.getAttribute('aria-pressed'),'true');
  const box=await tool.boundingBox();
  assert.ok(box.y>=0&&box.y+box.height<=720&&box.height>=44,'reachable: '+JSON.stringify(box));
  await tv.screenshot({path:'browser-screenshots/subtitles-room-tools.png'});
  console.log('PASS: Room tools has the same toggle during play');

  // 4. The choice is kept: a new visit on this screen starts films with their words, and the help toggle turns both off.
  const home=await context.newPage();watch(home);
  await home.goto(site,{waitUntil:'domcontentloaded'});
  await home.locator('.brand-intro').waitFor({state:'detached',timeout:15000});
  await home.locator('.header [data-action="help"]').click();
  const help=home.locator('#dialog [data-action="subtitles"]');
  await help.waitFor();
  assert.equal(await help.getAttribute('aria-pressed'),'true');
  const track=()=>home.locator('.site-guide video').evaluate(video=>video.textTracks[0].mode);
  assert.equal(await track(),'showing','the film starts with its words');
  await help.click();
  assert.equal(await track(),'disabled','and follows the toggle');
  assert.equal(await home.evaluate(()=>localStorage.getItem('jambaloop-subtitles')),'0');
  await home.screenshot({path:'browser-screenshots/subtitles-help.png'});
  console.log('PASS: the choice is remembered, and films follow it');

  // 5. Phones stay silent, so they have no subtitles button.
  const phoneContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await phoneContext.addInitScript(({code,key})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false})),{code,key:players[0].key});
  const phone=await phoneContext.newPage();watch(phone);
  await phone.goto(site,{waitUntil:'domcontentloaded'});
  await phone.locator('.game.player-only').waitFor({timeout:15000});
  assert.equal(await phone.locator('.game [data-action="subtitles"]').count(),0);
  assert.deepEqual(errors,[],'Browser errors: '+errors.join('; '));
  console.log('PASS: phones are unchanged and there are no browser errors');
}finally{
  streams.abort();
  await browser.close();
}
