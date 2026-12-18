// Live guesses: phones share where their wheel is; the TV shows each number
// turning. Other phones never receive anyone else's guess.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { keepTestSeatsOnline } from './keep-test-seats.mjs';
import { until } from '../test/fair-absent-helpers.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
await mkdir('browser-screenshots', { recursive: true });
try {
  const api = await browser.newContext();
  const { code, host } = await (await api.request.post(site + '/api/rooms', { data: { mode: 'soclose', format: 'estimate', category: 'mixed', count: 5, seconds: 0, playStyle: 'individual' } })).json();
  const keys = [];
  for (const name of ['Maya', 'Oliver', 'Priya']) keys.push((await (await api.request.post(`${site}/api/rooms/${code}/join`, { data: { name } })).json()).key);
  const snap = async (key, room = code) => (await api.request.get(`${site}/api/rooms/${room}`, { headers: { 'x-game-key': key } })).json();
  const errors = [];
  const open = async (key, isHost, options, room = code) => {
    const context = await browser.newContext(options);
    await context.addInitScript(({ code, key, isHost }) => sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: isHost })), { code: room, key, isHost });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(site, { waitUntil: 'domcontentloaded' });
    return page;
  };
  const tv = await open(host, true, { viewport: { width: 1280, height: 720 } });
  const phone = await open(keys[0], false, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await tv.locator('.game.host-screen').waitFor({ timeout: 15000 });
  const lobby = await snap(host);
  await api.request.post(`${site}/api/rooms/${code}/advance`, { headers: { 'x-game-key': host }, data: { game: lobby.game, phase: lobby.phase, index: lobby.index, lobbyVersion: lobby.lobbyVersion } });
  await phone.locator('[data-ruler]').waitFor({ timeout: 15000 });
  await tv.locator('[data-live-guesses]').waitFor({ state: 'attached', timeout: 15000 });
  assert.equal(await tv.locator('.live-guess').count(), 0, 'nothing on the board before anyone moves');

  // Maya drags her wheel; Oliver's phone shares a position through the API.
  const box = await phone.locator('[data-ruler]').boundingBox();
  await phone.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await phone.mouse.down();
  await phone.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 34 * 4 + 10, { steps: 14 });
  await phone.mouse.up();
  // A flick coasts on for a moment before the wheel settles.
  await phone.waitForTimeout(1800);
  const question = await snap(keys[1]);
  assert.equal((await api.request.post(`${site}/api/rooms/${code}/draft`, { headers: { 'x-game-key': keys[1] }, data: { game: question.game, index: question.index, value: 250 } })).status(), 204);
  await tv.waitForFunction(() => document.querySelectorAll('.live-guess[data-live]').length === 2, null, { timeout: 8000 });
  await tv.waitForFunction(() => [...document.querySelectorAll('.live-guess b')].some(b => b.textContent.replace(/\D/g, '') === '250'), null, { timeout: 8000 });
  const maya = Number((await phone.locator('[data-number]').inputValue()));
  assert.ok(maya >= 3, 'the drag moved the wheel: ' + maya);
  await tv.waitForFunction(value => [...document.querySelectorAll('.live-guess b')].some(b => b.textContent.replace(/\D/g, '') === String(value)), maya, { timeout: 8000 });
  await tv.screenshot({ path: 'browser-screenshots/live-guesses-tv.png' });
  // Only the TV gets the board.
  for (const key of keys) assert.equal((await snap(key)).liveGuesses, undefined, 'a phone never receives other guesses');
  const hostState = await snap(host);
  assert.deepEqual(hostState.liveGuesses.rows.map(row => row.name), ['Maya', 'Oliver']);
  assert.ok(hostState.liveGuesses.rows.every(row => Object.keys(row).every(field => ['id', 'name', 'avatar', 'value', 'locked'].includes(field))));
  assert.equal(await phone.locator('.live-guess').count(), 0, 'no board on a phone');

  // Locking in turns the tile green and stops further sharing.
  await phone.locator('[data-action="submit-special"]').click();
  await tv.locator('.live-guess[data-locked]').waitFor({ timeout: 8000 });
  assert.equal((await api.request.post(`${site}/api/rooms/${code}/draft`, { headers: { 'x-game-key': keys[0] }, data: { game: question.game, index: question.index, value: 999 } })).status(), 204);
  assert.equal((await snap(host)).liveGuesses.rows.find(row => row.name === 'Maya').value, maya, 'a locked guess cannot be moved');
  assert.deepEqual(errors, []);
  console.log('PASS: wheels turn live on the TV, lock in green, and stay off other phones');
  await phone.context().close();
  await tv.context().close();

  // A custom Classic estimate uses a different editor. Exercise an actual
  // minus-less phone keyboard with a second connected seat to keep play open.
  const temperature = { type:'estimate', prompt:'What was the temperature at dawn?', unit:'°C', correct:-10, min:-30, max:30 };
  const made = await api.request.post(site + '/api/rooms', { data: {
    mode:'classic', format:'choice', category:'mixed', count:5, seconds:0, phoneView:'full', playStyle:'individual',
    customQuiz:{title:'Weather', questions:[temperature]},
  } });
  assert.equal(made.status(), 201);
  const signed = await made.json();
  const url = site + '/api/rooms/' + signed.code;
  const post = async (path, key, data) => {
    const response = await api.request.post(url + path, { headers:key ? {'x-game-key':key} : {}, data });
    assert.equal(response.status(), path === '/join' ? 201 : 204, path);
    if (path === '/join') return (await response.json()).key;
  };
  const owner = await post('/join', null, {name:'Ada'});
  const other = await post('/join', null, {name:'Bo'});
  const state = key => snap(key, signed.code);
  const advance = at => post('/advance', signed.host, {game:at.game, phase:at.phase, index:at.index, lobbyVersion:at.lobbyVersion});
  const stream = new AbortController();
  try {
    await keepTestSeatsOnline(site, signed.code, [{key:other}], stream.signal);
    const small = await open(owner, false, { viewport:{width:320,height:568}, isMobile:true, hasTouch:true, reducedMotion:'reduce' }, signed.code);
    await small.locator('.game[data-phase="lobby"]').waitFor();
    await advance(await state(signed.host));
    const editor = small.locator('[data-editor="estimate"]');
    await editor.waitFor();
    const number = editor.locator('[data-number]');
    assert.equal(await number.inputValue(), '0');
    // Check actual hit targets before Playwright can scroll them into view.
    await small.waitForFunction(() => ['[data-number-sign]', '[data-ruler]', '[data-action="submit-special"]'].every(selector => {
      const el = document.querySelector('[data-editor="estimate"] ' + selector);
      if (!el) return false;
      const b = el.getBoundingClientRect();
      return scrollY === 0 && b.height >= 44 && b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth &&
        el.contains(document.elementFromPoint(b.left + b.width / 2, b.bottom - 4));
    }));
    await editor.locator('[data-step="-1"]').tap();
    assert.equal(await number.inputValue(), '-1', 'step through zero');
    await number.fill('10');
    await editor.locator('[data-number-sign]').tap();
    assert.equal(await number.inputValue(), '-10');
    assert.match(await editor.locator('.ruler-number.current').innerText(), /^-10 °C$/);
    await until(async () => (await state(signed.host)).liveGuesses.rows.some(row => row.value === -10 && !row.locked), 'signed TV draft');
    await small.screenshot({path:'browser-screenshots/classic-signed-320x568.png'});
    const checkPrivacy = async () => {
      for (const key of [signed.host, owner, other]) {
        const at = await state(key);
        assert.equal(at.phase, 'question');
        for (const field of ['min','max','correct']) assert.equal(at.question[field], undefined);
        if (key !== signed.host) assert.equal(at.liveGuesses, undefined);
        if (key === other) assert.equal(at.selection, undefined);
      }
    };
    await checkPrivacy();
    await editor.locator('[data-action="submit-special"]').tap();
    await until(async () => (await state(owner)).selection === -10, 'signed lock from the phone');
    await small.reload({waitUntil:'domcontentloaded'});
    await small.locator('.special-result').filter({hasText:'-10'}).waitFor();
    assert.equal(await editor.count(), 0);
    await checkPrivacy();
    const locked = await state(signed.host);
    assert.ok(locked.liveGuesses.rows.some(row => row.value === -10 && row.locked));
    await post('/answer', other, {game:locked.game, index:locked.index, questionVersion:locked.questionVersion, option:5});
    await advance(locked);
    const result = await state(owner);
    assert.equal(result.phase, 'reveal');
    assert.equal(result.question.correct, -10);
    assert.equal(result.answerCorrect, true);
    assert.equal((await state(other)).answerCorrect, false);
    assert.deepEqual(errors, []);
    console.log('PASS: signed Classic guess fits 320×568, shares only to the TV, locks, reloads and scores');
  } finally { stream.abort(); }
} finally { await browser.close(); }
