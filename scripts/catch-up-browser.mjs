// Catch Up end to end: four players in two sides, a TV and two phones.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
await mkdir('browser-screenshots', { recursive: true });
const errors = [];
try {
  const api = await browser.newContext();
  const created = await api.request.post(site + '/api/rooms', { data: { mode: 'catchup', category: 'mixed', count: 1, seconds: 0, playStyle: 'individual' } });
  assert.equal(created.status(), 201, await created.text());
  const { code, host } = await created.json();
  const maker = await api.newPage();
  const selfie = await maker.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#6078ab';
    ctx.fillRect(0, 0, 32, 32);
    return canvas.toDataURL('image/jpeg');
  });
  await maker.close();
  const players = [];
  for (const name of ['Maya', 'Oliver', 'Priya', 'Sam']) {
    const joined = await api.request.post(`${site}/api/rooms/${code}/join`, {data:{name, avatar:name === 'Maya' ? selfie : undefined}});
    players.push({name, ...await joined.json()});
  }
  const snap = async key => (await api.request.get(`${site}/api/rooms/${code}`, { headers: { 'x-game-key': key } })).json();
  const advance = async () => { const s = await snap(host); const r = await api.request.post(`${site}/api/rooms/${code}/advance`, { headers: { 'x-game-key': host }, data: { game: s.game, phase: s.phase, index: s.index, lobbyVersion: s.lobbyVersion } }); assert.ok(r.ok(), await r.text()); };
  const open = async (key, isHost, options, roomCode = code) => {
    const context = await browser.newContext(options);
    await context.addInitScript(({ code, key, isHost }) => sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: isHost })), { code: roomCode, key, isHost });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(site, { waitUntil: 'domcontentloaded' });
    return page;
  };
  const tv = await open(host, true, { viewport: { width: 1280, height: 720 } });
  await tv.locator('.game.host-screen').waitFor({ timeout: 15000 });
  await advance();
  await tv.locator('.catch-game[data-catch="ready"]').waitFor({ timeout: 15000 });
  const photo = tv.locator('.catch-crew img.player-avatar');
  await photo.waitFor();
  assert.equal(await photo.evaluate(el => getComputedStyle(el).objectFit), 'cover');
  assert.equal(await tv.locator('.catch-crew .avatar-initial').count(), 3);
  for (const player of players) player.side = (await snap(player.key)).party.side;
  const first = (await snap(host)).party.turn;
  const runner = players.find(player => player.side === first), chaser = players.find(player => player.side !== first);
  const runPhone = await open(runner.key, false, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const chasePhone = await open(chaser.key, false, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await tv.screenshot({ path: 'browser-screenshots/catch-up-ready-tv.png' });

  // The run: the question is on the TV with no answer marked; only the running side has buttons.
  await advance();
  await tv.locator('.catch-game[data-catch="leg"] .catch-question').waitFor({ timeout: 15000 });
  await runPhone.locator('.catch-button').first().waitFor({ timeout: 15000 });
  assert.equal(await runPhone.locator('.catch-button').count(), 4);
  assert.equal(await chasePhone.locator('.catch-button').count(), 0, 'the other side has nothing to tap');
  assert.equal(await tv.locator('.catch-options li').count(), 4);
  assert.equal(await tv.locator('.catch-options [data-correct], .catch-options .correct').count(), 0, 'the TV never marks the answer');
  assert.equal((await snap(host)).party.question.correct, undefined);
  const firstHistoryId = (await snap(host)).party.question.historyId;
  assert.match(firstHistoryId, /^q1-[0-9a-f]{8}$/);
  for (const page of [tv, runPhone, chasePhone]) {
    await page.waitForFunction(id => JSON.parse(localStorage.getItem('jambaloop-question-history-v1') || '[]').at(-1) === id, firstHistoryId);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('jambaloop-question-history-v1') || '[]'));
    assert.ok(saved.every(id => /^q1-[0-9a-f]{8}$/.test(id)), 'Catch Up saves only opaque history IDs');
  }
  // Measured once the screen's entry animation has settled (it scales the panel in).
  await runPhone.waitForFunction(() => document.querySelector('.catch-button')?.getBoundingClientRect().height >= 56, null, { timeout: 4000 })
    .catch(() => assert.fail('thumb-sized buttons'));
  assert.ok(await runPhone.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll');
  // A two-line question formerly pushed part of the TV's clock control below 720p.
  await tv.locator('.catch-question').evaluate(heading => {
    heading.textContent = 'Which actress played Maria in the 1965 film The Sound of Music?';
  });
  const tvAction = await tv.locator('.catch-actions button').boundingBox();
  assert.ok(tvAction.y + tvAction.height <= 720, 'the whole clock control fits below a wrapped question');
  // Tap answers until the count moves or the side is frozen; either way the question changes.
  const before = (await snap(host)).party.step;
  await runPhone.locator('.catch-button').first().click();
  await tv.waitForFunction(step => true, before);
  await tv.locator('.catch-last[data-correct]').waitFor({ timeout: 8000 });
  assert.ok((await snap(host)).party.step > before, 'a fresh question follows every answer');
  const secondHistoryId = (await snap(host)).party.question.historyId;
  assert.notEqual(secondHistoryId, firstHistoryId);
  for (const page of [tv, runPhone, chasePhone]) {
    await page.waitForFunction(ids => {
      const saved = JSON.parse(localStorage.getItem('jambaloop-question-history-v1') || '[]');
      return saved.at(-2) === ids[0] && saved.at(-1) === ids[1];
    }, [firstHistoryId, secondHistoryId]);
  }
  await runPhone.reload({waitUntil:'domcontentloaded'});
  await runPhone.locator('.catch-button').first().waitFor();
  assert.deepEqual(await runPhone.evaluate(() => JSON.parse(localStorage.getItem('jambaloop-question-history-v1') || '[]').slice(-2)), [firstHistoryId, secondHistoryId], 'Refresh preserves encounter order without duplicating the current question');
  console.log('PASS: Catch Up records only encountered opaque IDs on TV and both sides’ phones; refresh preserves replay history');
  await tv.screenshot({ path: 'browser-screenshots/catch-up-run-tv.png' });
  await runPhone.screenshot({ path: 'browser-screenshots/catch-up-run-phone.png' });
  await advance();
  await tv.locator('.catch-game[data-catch="ready"]').waitFor({ timeout: 15000 });
  const target = (await snap(host)).party.target;
  assert.match(await tv.locator('.catch-head h1').innerText(), new RegExp('beat ' + target, 'i'));

  // The chase: the sides have swapped who may answer; the target shows on the track.
  await advance();
  await chasePhone.locator('.catch-button').first().waitFor({ timeout: 15000 });
  assert.equal(await runPhone.locator('.catch-button').count(), 0);
  assert.equal(await tv.locator('.catch-target').count(), 1);
  await tv.screenshot({ path: 'browser-screenshots/catch-up-chase-tv.png' });
  await advance();
  await tv.locator('.catch-game[data-catch="result"] .catch-finish').waitFor({ timeout: 15000 });
  await tv.screenshot({ path: 'browser-screenshots/catch-up-result-tv.png' });
  // Round two and the end.
  for (const phase of ['ready', 'leg', 'ready', 'leg', 'result']) { await advance(); await tv.locator(`.catch-game[data-catch="${phase}"]`).waitFor({ timeout: 15000 }); }
  await advance();
  await tv.locator('.game[data-phase="finished"] .catch-game').waitFor({ timeout: 15000 });
  // A full roster used to fill a small captain's screen and hide Start the clock.
  for (const page of [tv, runPhone, chasePhone]) await page.context().close();
  const fullResponse = await api.request.post(site + '/api/rooms', {data:{mode:'catchup', category:'mixed', count:1, seconds:0}});
  assert.equal(fullResponse.status(), 201, await fullResponse.text());
  const full = await fullResponse.json();
  const roomUrl = site + '/api/rooms/' + full.code;
  let captainKey;
  for (let i = 1; i <= 30; i++) {
    const joined = await api.request.post(roomUrl + '/join', {data:{name:'Contestant ' + i}});
    assert.equal(joined.status(), 201);
    if (i === 1) captainKey = (await joined.json()).key;
  }
  const headers = {'x-game-key':full.host};
  const lobby = await (await api.request.get(roomUrl, {headers})).json();
  assert.ok((await api.request.post(roomUrl + '/advance', {headers, data:{
    game:lobby.game, phase:lobby.phase, index:lobby.index, lobbyVersion:lobby.lobbyVersion
  }})).ok());
  const compact = await open(captainKey, false, {viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'}, full.code);
  const sheets = compact.locator('.catch-lineup');
  await sheets.first().waitFor();
  assert.equal(await sheets.count(), 2);
  assert.equal(await compact.locator('.catch-lineup[open]').count(), 0);
  assert.deepEqual(await sheets.locator('ul').evaluateAll(lists => lists.map(list => list.children.length)), [15,15]);
  const start = await compact.getByRole('button', {name:'Start the clock'}).boundingBox();
  assert.ok(start.y >= 0 && start.y + start.height <= 568, 'captain can start from the first screen');
  await sheets.first().locator('summary').click();
  assert.ok(await sheets.first().locator('li').first().isVisible(), 'the complete team sheet is available on demand');
  await sheets.first().locator('summary').click();
  console.log('PASS: full 30-player team sheets keep the captain’s clock control on a 320px phone');
  assert.deepEqual(errors, [], 'no page errors');
  console.log('PASS: run, chase, swap and full time on a TV and two phones');
} finally { await browser.close(); }
