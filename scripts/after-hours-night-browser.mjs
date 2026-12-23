// After Hours for the night, from the game carousel (owner request, 28 November 2026): the captain (or TV)
// switches it on before picking a game. Party games with grown-up prompts then start in After Hours; quizzes,
// Bloodmoon and the rest play as normal. Other phones see that it is on but cannot switch it.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {chooseGame,startParty} from './settings-helpers.mjs';
const site=process.env.SITE||'http://127.0.0.1:32000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
const errors=[];
const watch=page=>page.on('pageerror',e=>errors.push(e.message));
try{
  const tv=await (await browser.newContext({viewport:{width:1280,height:720}})).newPage(); watch(tv);
  await tv.goto(site,{waitUntil:'domcontentloaded'});
  await tv.locator('[data-action="party"]').first().click();
  await tv.locator('[data-gather-tv]').waitFor({timeout:15000});
  const {code,key:host}=JSON.parse(await tv.evaluate(()=>sessionStorage.getItem('quizmas-session')));
  const api=await browser.newContext();
  const snap=async key=>(await api.request.get(site+'/api/rooms/'+code,{headers:{'x-game-key':key}})).json();
  const join=async name=>(await api.request.post(site+'/api/rooms/'+code+'/join',{data:{name}})).json();
  const players=[];for(const name of ['Ada','Bo','Cy','Di'])players.push(await join(name));
  await startParty(tv);
  await tv.locator('[data-picker-tv]').waitFor({timeout:15000});
  const open=async key=>{const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await ctx.addInitScript(({code,key})=>sessionStorage.setItem('quizmas-session',JSON.stringify({code,key,host:false})),{code,key});
    const p=await ctx.newPage();watch(p);await p.goto(site,{waitUntil:'domcontentloaded'});await p.locator('[data-picker-phone]').waitFor({timeout:15000});return p;};
  const captain=await open(players[0].key), guest=await open(players[1].key);
  const browse=async mode=>{const s=await snap(host);const r=await api.request.post(site+'/api/rooms/'+code+'/browse',{headers:{'x-game-key':players[0].key},data:{mode,game:s.game}});assert.equal(r.status(),204);
    for(const page of [tv,captain])await page.waitForFunction(m=>document.querySelector('.carousel-card[aria-current],.picker-tile[aria-current="true"]')?.dataset.mode===m,mode,{timeout:5000});};

  // The switch: on the TV and the captain's phone, off to start; not on other phones.
  const captainSwitch=captain.locator('[data-action="after-hours-night"]');
  assert.equal(await captainSwitch.getAttribute('aria-pressed'),'false','off unless someone switches it on');
  assert.equal(await tv.locator('[data-action="after-hours-night"]').count(),1,'the TV has the switch');
  assert.equal(await guest.locator('[data-action="after-hours-night"]').count(),0,'other phones cannot switch it');
  for(const page of [captain,tv]){const b=await page.locator('[data-action="after-hours-night"]').boundingBox();const v=page.viewportSize();
    await page.locator('[data-action="after-hours-night"]').scrollIntoViewIfNeeded();
    const fits=await page.locator('[data-action="after-hours-night"]').evaluate(el=>{const r=el.getBoundingClientRect();return r.height>=44&&r.left>=0&&r.right<=innerWidth&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));});
    assert.ok(b&&fits,"the switch is a full-size, uncovered button");}
  // The captain switches it on: everyone sees it.
  await captainSwitch.tap();
  const declaration=captain.locator('.safety-confirmation');
  await declaration.waitFor();
  assert.equal((await snap(host)).afterHoursNight,undefined,'opening confirmation does not enable adult content');
  await declaration.locator('[data-safety-cancel]').click();
  assert.equal((await snap(host)).afterHoursNight,undefined,'cancelling keeps family prompts');
  await captainSwitch.tap();
  await declaration.locator('input[type=checkbox]').check();
  await declaration.locator('button[type=submit]').click();
  await captain.locator('[data-action="after-hours-night"][aria-pressed="true"]').waitFor({timeout:5000});
  await tv.locator('[data-action="after-hours-night"][aria-pressed="true"]').waitFor({timeout:5000});
  await guest.locator('.picker-night-on').waitFor({timeout:5000});
  assert.equal((await snap(host)).afterHoursNight,true);
  console.log('PASS: the captain switches After Hours on for the night; the TV and other phones show it');

  // A party game with grown-up prompts says so, and starts in After Hours.
  await browse('punchline');
  assert.match(await tv.locator('.picker-centre').innerText(),/Plays with After Hours 18\+ prompts/);
  assert.match(await captain.locator('.picker-centre').innerText(),/Plays with After Hours 18\+ prompts/);
  await tv.screenshot({path:'browser-screenshots/after-hours-night-tv.png'});
  await captain.screenshot({path:'browser-screenshots/after-hours-night-captain.png'});
  await chooseGame(captain,async form=>assert.equal(await form.locator('[name="afterDark"]').isChecked(),true,'the settings page shows After Hours on'));
  await tv.locator('.lobby-after-dark').first().waitFor({timeout:10000});
  assert.equal((await snap(host)).afterDark,true,'Punchline Party starts in After Hours');
  console.log('PASS: a party game with grown-up prompts starts in After Hours');

  // Back to the carousel: a quiz and Bloodmoon play as normal.
  for(const mode of ['classic','bloodmoon']){
    await captain.locator('[data-action="picker-open"]').tap();
    await tv.locator('[data-picker-tv]').waitFor({timeout:5000});
    await browse(mode);
    // The phone says so; the TV only speaks up when a game does have grown-up prompts.
    assert.match(await captain.locator('.picker-centre').innerText(),/No After Hours version · plays as normal/,mode);
    assert.doesNotMatch(await tv.locator('.picker-centre').innerText(),/After Hours/,mode);
    await chooseGame(captain);
    await tv.waitForFunction(m=>!document.querySelector('[data-picker-tv]')&&document.querySelector('.game')?.dataset.mode===m,mode,{timeout:10000});
    const s=await snap(host);
    assert.equal(s.afterDark,undefined,`${mode} is never After Hours`);
    assert.equal(await tv.locator('.lobby-after-dark').count(),0,`${mode} lobby has no 18+ label`);
  }
  console.log('PASS: quizzes and Bloodmoon play as normal with After Hours on');

  // Switching it off: the next party game uses the family prompts.
  await captain.locator('[data-action="picker-open"]').tap();
  await tv.locator('[data-picker-tv]').waitFor({timeout:5000});
  await captain.locator('[data-action="after-hours-night"]').tap();
  await tv.locator('[data-action="after-hours-night"][aria-pressed="false"]').waitFor({timeout:5000});
  await browse('samepage');
  assert.doesNotMatch(await tv.locator('.picker-centre').innerText(),/After Hours/);
  await chooseGame(captain);
  await tv.waitForFunction(()=>!document.querySelector('[data-picker-tv]'),null,{timeout:10000});
  assert.equal((await snap(host)).afterDark,undefined,'family prompts once it is switched off');
  assert.deepEqual(errors,[],'no page errors');
  console.log('PASS: switching it off returns to the family prompts');
}finally{await browser.close();}
