// The voices are off since 23 December 2026 (owner: no voice-overs). Until they come back this check proves that none is
// offered, fetched or waited for (voices-off.mjs); everything below runs again once voicesOn in public/voices.js is true.
// The Jambaloop welcome: Max and Poppy's animated opener on the TV.
// 1. New players: it plays; the captain can skip from their phone (a quip, then off).
// 2. It plays once per room, can be replayed, and steps aside when the captain browses.
// 3. Everyone returning: the hosts ask, and the captain chooses on their phone.
import {whileVoicesAreOff} from './voices-off.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
await whileVoicesAreOff('welcome-show');

const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
const watch=p=>{p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push(m.text());});};
const api=await browser.newContext();
const hostRoom=async()=>{const context=await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  // The hosts' words are only on screen with subtitles on; this script reads them there.
  await context.addInitScript(()=>localStorage.setItem('jambaloop-subtitles','1'));
  const tv=await context.newPage();watch(tv);
  await tv.goto(site,{waitUntil:'domcontentloaded'});await tv.locator('[data-action="party"]').first().click();await tv.locator('[data-gather-tv]').waitFor({timeout:15000});
  return {tv,code:JSON.parse(await tv.evaluate(()=>sessionStorage.getItem('quizmas-session'))).code};};
const phoneFor=async(code,key)=>{const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await ctx.addInitScript(({code,key})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false})),{code,key});
  const p=await ctx.newPage();watch(p);await p.goto(site,{waitUntil:'domcontentloaded'});await p.locator('[data-picker-phone], [data-gather-phone]').first().waitFor({timeout:15000});return p;};
const scene=(tv,name)=>tv.waitForFunction(s=>document.querySelector('.welcome-stage')?.dataset.scene===s,name,{timeout:20000});
try{
  // 1. New players: the welcome plays; the captain skips it from their phone.
  const {tv,code}=await hostRoom();
  assert.equal(await tv.locator('.welcome-show').count(),0,'waits for players');
  const ada=await (await api.request.post(site+'/api/rooms/'+code+'/join',{data:{name:'Ada'}})).json();
  // The waiting room: nothing plays until someone presses Start the party.
  await tv.locator('[data-gather-tv] .gather-players li').first().waitFor({timeout:8000});
  await tv.waitForTimeout(1500);
  assert.equal(await tv.locator('.welcome-show').count(),0,'waits for Start the party');
  assert.equal(await tv.locator('[data-picker-tv]').count(),0,'no carousel in the waiting room');
  const captain=await phoneFor(code,ada.key);
  assert.equal(await captain.locator('[data-picker-phone]').count(),0,'phones wait too');
  await tv.screenshot({path:'browser-screenshots/party-gather-tv.png'});
  await captain.screenshot({path:'browser-screenshots/party-gather-phone.png'});
  await captain.locator('[data-action="party-start"]').click();
  await tv.locator('.welcome-show').waitFor({timeout:8000});
  await scene(tv,'hello');
  const logo = tv.locator('.welcome-logo img');
  assert.equal(await logo.evaluate(async image => {
    await image.decode();
    return new URL(image.currentSrc).pathname === '/branding/jambaloop-logo-white.webp'
      && image.naturalWidth > 0 && image.naturalWidth / image.naturalHeight > 4.5;
  }), true, 'the motion-safe welcome uses the official full wordmark');
  await scene(tv,'devices');
  await captain.locator('[data-picker-phone]').waitFor({timeout:8000});
  console.log('PASS: the captain starts the party from their phone and the welcome plays');
  await captain.locator('.picker-welcome [data-action="welcome-skip"]').click();
  await scene(tv,'skip');
  assert.ok((await tv.locator('.duo-caption').innerText()).length>5,'the hosts react with a quip');
  await tv.locator('.welcome-show').waitFor({state:'detached',timeout:20000});
  assert.equal(await captain.evaluate(()=>localStorage.getItem('jambaloop-returning')),'1','this phone now counts as returning');
  console.log('PASS: the captain skips from their phone; the hosts sign off with a quip');

  // 2. Once per room, replayable, and the captain browsing ends it.
  await tv.reload(); await tv.locator('[data-picker-tv]').waitFor({timeout:15000}); await tv.waitForTimeout(1500);
  assert.equal(await tv.locator('.welcome-show').count(),0,'plays once per room');
  await tv.locator('[data-action="welcome-play"]').click(); await scene(tv,'hello');
  const s=await (await api.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':ada.key}})).json();
  await api.request.post(site+'/api/rooms/'+code+'/browse',{headers:{'x-game-key':ada.key},data:{mode:'wheel',game:s.game}});
  await tv.locator('.welcome-show').waitFor({state:'detached',timeout:8000});
  console.log('PASS: replayable, and it steps aside when the captain browses');

  // 3. Everyone has played before: the hosts ask; the captain chooses.
  const room2=await hostRoom();
  const cy=await (await api.request.post(site+'/api/rooms/'+room2.code+'/join',{data:{name:'Cy',returning:true}})).json();
  await room2.tv.locator('[data-action="party-start"]:not([disabled])').click();
  await scene(room2.tv,'back');
  assert.equal(await room2.tv.locator('[data-welcome="tour"]').count(),1,'the TV offers the choice too');
  const cap2=await phoneFor(room2.code,cy.key);
  await cap2.locator('.picker-welcome [data-action="welcome-skip"]').waitFor();
  assert.match(await cap2.locator('.picker-welcome').innerText(),/played before/);
  await room2.tv.screenshot({path:'browser-screenshots/welcome-back-tv.png'});
  await cap2.screenshot({path:'browser-screenshots/welcome-back-phone.png'});
  await cap2.locator('.picker-welcome [data-action="welcome-skip"]').click();
  await scene(room2.tv,'skip');
  await room2.tv.locator('.welcome-show').waitFor({state:'detached',timeout:20000});
  console.log('PASS: a returning room is asked, and "Skip, let\'s play" hands straight over');
  // The same group can replay the full film; reduced motion was only for the
  // scene-based fallbacks exercised above. A TV may first require Select.
  await tv.emulateMedia({reducedMotion:'no-preference'});
  await tv.evaluate(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      if (this.matches('.guide-cinema[data-mode="welcome"] video')) {
        HTMLMediaElement.prototype.play = play;
        return Promise.reject(new DOMException('Select to play', 'NotAllowedError'));
      }
      return play.apply(this, args);
    };
  });
  const cinema = tv.locator('.guide-cinema[data-mode="welcome"]');
  const film = cinema.locator('video');
  const join = cinema.locator('.film-room-join');
  await tv.locator('[data-action="welcome-play"]').click();
  const select = cinema.getByRole('button', {name:'Play film', exact:true});
  await select.waitFor();
  assert.equal(await select.evaluate(button => button === document.activeElement), true);
  await tv.keyboard.press('Enter');
  await tv.waitForFunction(() => document.querySelector('.guide-cinema video')?.currentTime > 0);
  assert.equal(await captain.locator('[data-film="welcome"]').count(), 0);
  await film.evaluate(video => video.pause());
  const hostKey = await tv.evaluate(() => JSON.parse(sessionStorage.getItem('quizmas-session')).key);
  const lobby = await (await api.request.get(site + '/api/rooms/' + code, {headers:{'x-game-key':hostKey}})).json();
  assert.equal(await join.locator('image').getAttribute('href'), lobby.qr, 'the joining image belongs to this room');
  assert.equal(await join.locator('text').textContent(), code);

  async function seek(seconds, visible) {
    await film.evaluate((video, time) => { video.currentTime = time; }, seconds);
    await tv.waitForFunction(show => {
      const frame = document.querySelector('.film-room-join');
      return !document.querySelector('.guide-cinema video').seeking &&
        frame?.getAttribute('aria-hidden') === String(!show);
    }, visible);
  }
  await seek(16.25, false);
  await seek(16.31, true);
  // Both pillarbox and letterbox layouts preserve the QR's position in the
  // 1280×720 artwork instead of measuring from the containing dialog's edge.
  for (const viewport of [{width:1280,height:720},{width:1024,height:768}]) {
    await tv.setViewportSize(viewport);
    const aligned = await join.evaluate(frame => {
      const image = frame.querySelector('image').getBoundingClientRect();
      const screen = frame.parentElement.getBoundingClientRect();
      const scale = Math.min(screen.width/1280, screen.height/720);
      const left = screen.left + (screen.width-1280*scale)/2 + 842*scale;
      const top = screen.top + (screen.height-720*scale)/2 + 224*scale;
      return Math.abs(image.left-left)<1 && Math.abs(image.top-top)<1 && Math.abs(image.width-244*scale)<1;
    });
    assert.equal(aligned, true, 'QR stays in the illustrated frame');
  }
  await seek(22.9, false);
  await captain.locator('.picker-welcome [data-action="welcome-skip"]').click();
  await scene(tv, 'skip');
  await cinema.waitFor({state:'detached'});
  await tv.locator('.welcome-show').waitFor({state:'detached'});
  console.log('PASS: film plays on remote Select, overlays the actual invitation only in the join shot, and obeys captain Skip');

  await tv.locator('[data-action="welcome-play"]').click();
  await tv.waitForFunction(() => document.querySelector('.guide-cinema video')?.currentTime > 0);
  await film.evaluate(video => { video.currentTime = video.duration - .3; });
  await cinema.waitFor({state:'detached'});
  assert.ok(!(await (await api.request.get(site + '/api/rooms/' + code, {headers:{'x-game-key':hostKey}})).json()).welcome);
  await tv.locator('[data-action="welcome-play"]').click();
  await cinema.waitFor();
  await api.request.post(site + '/api/rooms/' + code + '/browse', {headers:{'x-game-key':ada.key},data:{mode:'board',game:s.game}});
  await cinema.waitFor({state:'detached'});
  await tv.route('**/videos/welcome.mp4*', route => route.fulfill({status:404,body:''}));
  await tv.locator('[data-action="welcome-play"]').click();
  await scene(tv,'hello');
  assert.equal(await cinema.count(), 0, 'failed media releases the movie before the original illustrated introduction plays');
  await captain.locator('.picker-welcome [data-action="welcome-skip"]').click();
  await scene(tv, 'skip');
  await tv.locator('.welcome-show').waitFor({state:'detached'});
  console.log('PASS: ending, browsing and failed media all release the party while the phones stay connected');
  assert.deepEqual(errors,[],'no console errors');
}finally{await browser.close();}
