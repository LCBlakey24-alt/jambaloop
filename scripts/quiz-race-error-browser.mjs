// A stale Symbol Dash phone tap must keep the server error visible after UI refresh.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
await mkdir('browser-screenshots', { recursive: true });
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const created = await ctx.request.post(site + '/api/rooms', {
    data: { mode: 'quizrace', category: 'mixed', format: 'choice', count: 5, seconds: 0, raceDifficulty: 'easy', raceQuestionSeconds: 0 },
  });
  assert.equal(created.status(), 201);
  const {code, host} = await created.json();
  const keys = [];
  for(const name of ['Alex', 'Bailey']) {
    const joined = await ctx.request.post(site + '/api/rooms/' + code + '/join', {data:{name}});
    assert.equal(joined.status(), 201);
    keys.push((await joined.json()).key);
  }
  await ctx.addInitScript(room => {
    sessionStorage.setItem('quizmas-session', JSON.stringify(room));
  }, { code, key: keys[0], host: false });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.goto(site, {waitUntil:'domcontentloaded',timeout:30000});
  await page.locator('.game.player-only').waitFor({timeout:15000});
  const started = await ctx.request.post(site + '/api/rooms/' + code + '/advance', {
    headers: {'x-game-key': host}, data: {game:1,phase:'lobby',index:0},
  });
  assert.equal(started.status(), 204, await started.text());
  await page.locator('[data-action="race-answer"]').first().waitFor({timeout:15000});
  // Measure once every stylesheet and font is in, and the phone has fitted the page to its screen.
  await page.waitForFunction(() => document.fonts.status === 'loaded'
    && [...document.querySelectorAll('link[rel="stylesheet"]')].every(link => link.sheet));
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const pads = await page.locator('.race-symbol-grid .race-answer').evaluateAll(buttons => buttons.map(button => {
    const { x, y, width, height } = button.getBoundingClientRect();
    return { x, y, width, height };
  }));
  assert.equal(pads.length, 6);
  assert.ok(pads[0].y === pads[1].y && pads[1].y === pads[2].y, 'The first three thumb targets share a row on a portrait phone');
  assert.equal(pads[3].y, pads[5].y);
  assert.ok(pads[3].y > pads[0].y && pads[1].x > pads[0].x);
  assert.ok(pads.every(pad => pad.width >= 44 && pad.height >= 44));
  // A delayed activation from an old, still-attached question must never
  // consume a response against the newer question in the shared game state.
  const ignoredOldCard = await page.locator('.race-question[data-question-id]').evaluate(question => {
    const stale = question.cloneNode(true);
    stale.dataset.questionId = '0';
    question.after(stale);
    stale.querySelector('[data-action="race-answer"]').click();
    stale.remove();
    return !question.querySelector('[data-action="race-answer"]').disabled;
  });
  assert.ok(ignoredOldCard, 'An old card cannot submit or disable the current question');
  const ignoredOtherRace = await page.locator('.race-phone[data-race-round]').evaluate(phone => {
    const stale = phone.cloneNode(true);
    stale.dataset.raceRound = String(Number(phone.dataset.raceRound) + 1);
    phone.after(stale);
    stale.querySelector('[data-action="race-answer"]').click();
    stale.remove();
    return !phone.querySelector('[data-action="race-answer"]').disabled;
  });
  assert.ok(ignoredOtherRace, 'A matching question number from another race cannot submit');
  let intercepted = false;
  const endpoint = '**/api/rooms/' + code + '/race-answer';
  await page.route(endpoint, async route => {
    intercepted = true;
    const body = JSON.parse(route.request().postData());
    assert.equal(body.raceRound, 0, 'The phone binds its answer to the displayed race');
    await route.continue({postData:JSON.stringify({...body, questionId:99999})});
  });
  await page.locator('[data-action="race-answer"]').first().click();
  await page.waitForFunction(() =>
    document.querySelector('#game-error')?.textContent?.includes('no longer active'),
    {timeout:10000});
  assert.equal(intercepted,true,'Submitted a deliberately stale question identifier');
  assert.match(await page.locator('#game-error').innerText(),/no longer active/);
  assert.equal(await page.locator('[data-action="race-answer"]').first().isEnabled(),true,
    'Player can try the current question after the error');
  await page.screenshot({path:'browser-screenshots/quizrace-stale-answer-390x844.png',fullPage:false});

  await page.unroute(endpoint);
  await page.locator('[data-action="race-answer"]').first().click();
  // The first symbol is right or wrong by chance: either way the race counts it once.
  await page.waitForFunction(id => Number(document.querySelector('.race-question')?.dataset.questionId) > id, 1, {timeout:10000});
  const counted = await (await ctx.request.get(site + '/api/rooms/' + code, {headers:{'x-game-key':keys[0]}})).json();
  assert.equal(counted.race.own.correct + counted.race.own.wrong, 1);
  assert.equal((await page.locator('#game-error').innerText()).trim(),'',
    'Previous error should clear after a valid answer');

  // A slow answer response may arrive after the server has issued the next
  // question. That next card must be playable, and its own pending job must
  // survive completion of the earlier request.
  await page.locator('.race-question [data-action="race-answer"]').first().waitFor();
  let releaseOld,releaseNew,recordOld,recordNew;
  const oldBlocked=new Promise(resolve=>{releaseOld=resolve;});
  const newBlocked=new Promise(resolve=>{releaseNew=resolve;});
  const oldCaptured=new Promise(resolve=>{recordOld=resolve;});
  const newCaptured=new Promise(resolve=>{recordNew=resolve;});
  let firstRequest=true;
  await page.route(endpoint,async route=>{
    const body=route.request().postDataJSON();
    if(firstRequest){
      firstRequest=false;
      const response=await route.fetch();
      recordOld({body,status:response.status()});
      await oldBlocked;
      await route.fulfill({response});
    }else{
      recordNew(body);
      await newBlocked;
      await route.continue();
    }
  });
  const delivered=id=>page.waitForResponse(response=>response.request().method()==='POST'
    &&response.url().endsWith('/race-answer')&&response.request().postDataJSON().questionId===id);
  try{
    await page.locator('.race-question [data-action="race-answer"]').first().click();
    const old=await oldCaptured;
    assert.equal(old.status,204);
    await page.waitForFunction(id=>Number(document.querySelector('[data-question-id]')?.dataset.questionId)>id,old.body.questionId,{timeout:2500});
    const nextButton=page.locator('.race-question [data-action="race-answer"]').first();
    assert.equal(await nextButton.isEnabled(),true,'The new question is playable while the old response is held');
    await nextButton.click();
    const newer=await Promise.race([newCaptured,page.waitForTimeout(2500).then(()=>{throw new Error('The new race question was blocked by the old pending answer');})]);
    assert.ok(newer.questionId>old.body.questionId);
    const olderResponse=delivered(old.body.questionId);
    releaseOld();
    assert.equal((await olderResponse).status(),204);
    await page.waitForTimeout(100);
    assert.equal(await nextButton.isEnabled(),false,'The older completion cannot unlock the newer pending question');
    const newResponse=delivered(newer.questionId);
    releaseNew();
    assert.equal((await newResponse).status(),204);
  }finally{
    releaseOld();releaseNew();
    await page.unroute(endpoint);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: stale race actions are isolated, valid answers succeed, and pending responses cannot block or unlock newer questions');
  await ctx.close();
} finally {
  await browser.close();
}
