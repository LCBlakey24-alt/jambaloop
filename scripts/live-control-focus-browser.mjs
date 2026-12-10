import assert from 'node:assert/strict';
import {after, test} from 'node:test';
import {chromium} from 'playwright';

const site=process.env.SITE || 'http://127.0.0.1:32000';
const browser=await chromium.launch({
  executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage'],
});
after(()=>browser.close());

async function roomView(t, mode, hostView, settings = {}) {
  const context=await browser.newContext({viewport:hostView ? {width:1280,height:720} : {width:390,height:844},reducedMotion:'reduce'});
  const connections = new AbortController();
  t.after(async () => {
    connections.abort();
    await context.close();
  });
  async function post(path,key,data) {
    const reply=await context.request.post(site+'/api/rooms'+path,{headers:key ? {'x-game-key':key} : {},data});
    assert.ok(reply.ok(), 'Room request failed with '+reply.status());
    return reply.status()===204 ? undefined : reply.json();
  }
  const {code,host}=await post('',null,{mode,count:3,seconds:0,category:'mixed',format:'choice',playStyle:'individual',rareScoring:'room',...settings});
  const path='/'+code;
  const players=[];
  for(const name of ['Lee','Cam','Ash']){
    const {key}=await post(path+'/join',null,{name});
    players.push(key);
    const presence=await fetch(site+'/api/rooms'+path+'/live',{headers:{'x-game-key':key},signal:connections.signal});
    assert.ok(presence.ok);
  }
  await context.addInitScript(session=>sessionStorage.setItem('quizmas-session',JSON.stringify(session)),
    {code,key:hostView ? host : players[0],host:hostView});
  const page=await context.newPage();
  await page.goto(site,{waitUntil:'domcontentloaded'});
  await page.locator('.game[data-phase="lobby"]').waitFor();
  await post(path+'/advance',host,{phase:'lobby',game:1,index:0});
  return {page, players, host, party: (key, data) => post(path+'/party', key, {game:1, index:0, ...data})};
}

test('a second ballot leaves keyboard focus on the same unlocked choice', async t => {
  const {page, players, party} = await roomView(t, 'topanswers', false);
  const pick=page.locator('[data-action="top-poll"][data-option="2"]');
  await pick.focus();
  const old=await pick.elementHandle();
  await party(players[1],{action:'poll',option:1});
  await page.waitForFunction(button=>!button.isConnected,old);
  assert.equal(await pick.evaluate(button=>button===document.activeElement),true);
  await page.keyboard.press('Enter');
  await page.locator('.top-progress-locked').waitFor();
  await party(players[2],{action:'poll',option:0});
  await page.locator('[data-action="top-guess"][data-option="2"]').waitFor();
  assert.notEqual(await page.evaluate(()=>document.activeElement?.dataset.action),'top-guess','a new phase needs a fresh choice');
});

test('More or Less keeps an unlocked answer focused when another phone votes', async t => {
  const {page, players, party} = await roomView(t, 'moreless', false);
  const pick=page.locator('[data-action="moreless-vote"][data-option="1"]');
  await pick.focus();
  const old=await pick.elementHandle();
  await party(players[1],{action:'vote',option:0});
  await page.waitForFunction(button=>!button.isConnected,old);
  assert.equal(await pick.evaluate(button=>button===document.activeElement),true);
  await page.keyboard.press('Enter');
  await page.getByText('Answer locked. Watch the TV.',{exact:true}).waitFor();
  await party(players[2],{action:'vote',option:1});
  await page.locator('.game[data-phase="moreless-reveal"]').waitFor();
  assert.notEqual(await page.evaluate(()=>document.activeElement?.dataset.action),'moreless-vote',
    'the completed ballot must not leave a stale choice focused');
});

for (const action of ['advance','clock','tv-focus']) {
  test('TV '+action+' stays focused during a live answer update', async t => {
    const {page, players, party} = await roomView(t, 'topanswers', true, {phaseTimers:{poll:60}});
    const control=page.locator('button[data-action="'+action+'"]:visible');
    await control.focus();
    const old=await control.elementHandle();
    await party(players[1],{action:'poll',option:1});
    await page.waitForFunction(button=>!button.isConnected,old);
    assert.equal(await control.evaluate(button=>button===document.activeElement),true);
    await page.keyboard.press('Enter');
    if (action === 'advance') {
      await page.locator('.game[data-phase="top-guess"]').waitFor();
      assert.notEqual(await page.evaluate(()=>document.activeElement?.dataset.action),'advance',
        'a new phase must not automatically focus its different advance action');
    } else if (action === 'clock') {
      await page.locator('.game[data-paused="true"]').waitFor();
    } else {
      await page.locator('.game.tv-focus').waitFor();
    }
  });
}

test('an unfinished host match survives another review and yields to a newer decision on its own row', async t => {
  const {page, players, host, party} = await roomView(t, 'rare', true);
  for(const [i,text] of ['unknown sample alpha','unknown sample beta','unknown sample gamma'].entries()){
    await party(players[i],{action:'write',text});
  }
  const rows=page.locator('.rare-review-row');
  await rows.nth(2).waitFor();
  const first=rows.nth(0).locator('select[data-review-select]');
  const firstToken=await first.getAttribute('data-review-select');
  const otherToken=await rows.nth(1).locator('select').getAttribute('data-review-select');
  const match=await first.locator('option').nth(1).getAttribute('value');
  await first.selectOption(match);
  await first.focus();
  await party(host,{action:'review',token:otherToken,decision:'reject'});
  await rows.nth(1).locator('[data-action="rare-review-reject"][aria-pressed="true"]').waitFor();
  assert.equal(await first.inputValue(),match);
  assert.equal(await first.evaluate(select=>select===document.activeElement),true);
  await rows.nth(0).locator('[data-action="rare-review-approve"]').click();
  await rows.nth(0).locator('[data-action="rare-review-approve"][aria-pressed="true"]').waitFor();
  assert.equal(await first.inputValue(),match);
  const different=await first.locator('option').nth(2).getAttribute('value');
  await first.selectOption(different);
  await party(host,{action:'review',token:firstToken,decision:'reject'});
  await rows.nth(0).locator('[data-action="rare-review-reject"][aria-pressed="true"]').waitFor();
  assert.equal(await first.inputValue(),'');
});
