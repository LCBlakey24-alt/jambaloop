// Mascots in place of photos (owner direction, 22 December 2026): the join form always shows a row of mascots with
// one ready, taken ones are marked, a tap or the arrow keys change it, the phone remembers it, everything fits a
// 320px phone with Join in view, the page of all sixty fits every phone, and the TV shows whole mascots, one each, for a
// massive group. Then their moods: ready, waiting, playing and revealed.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const errors = [];
const watch = (page, name) => page.on('pageerror', error => errors.push(name + ': ' + error.message));
async function post(path, body) {
  const response = await fetch(site + '/api/rooms' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  assert.equal(response.status, 201, await response.clone().text());
  return response.json();
}
try {
  await mkdir('browser-screenshots', { recursive: true });
  const { code, host } = await post('', { mode: 'classic', category: 'mixed', count: 5, seconds: 30, format: 'choice' });
  for (const mascot of ['fox', 'lion', 'robot']) assert.equal((await post('/' + code + '/join', { name: 'Has ' + mascot, mascot })).mascot, mascot);

  for (const [width, height] of [[320, 568], [390, 844]]) {
    const page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })).newPage();
    watch(page, width + 'px join');
    await page.goto(site + '/?join=' + code);
    await page.locator('#join-form').waitFor();
    await page.waitForFunction(() => document.querySelectorAll('#join-form .mascot-choice input:disabled').length === 3);
    const form = page.locator('#join-form');
    assert.equal(await form.locator('input[type="file"]').count(), 0, 'no photo can be added');
    assert.equal(await form.locator('input[name="mascot"]').count(), 60);
    assert.equal(await form.locator('input[name="mascot"]:checked:enabled').count(), 1, 'a free mascot is ready');
    assert.equal(await form.locator('input[value="fox"]').getAttribute('aria-label'), 'Fig the Fox, taken');
    const fit = await page.evaluate(() => {
      const join = document.querySelector('.join-room-submit').getBoundingClientRect(), row = document.querySelector('.mascot-row').getBoundingClientRect();
      return { join: join.bottom, row: row.bottom, joinTop: join.top, side: document.documentElement.scrollWidth - innerWidth, height: innerHeight };
    });
    assert.ok(fit.join <= fit.height && fit.row <= fit.joinTop + 1 && fit.side <= 0, 'Join stays on the screen: ' + JSON.stringify(fit));
    await page.screenshot({ path: `browser-screenshots/mascots-join-${width}.png` });
    if (width !== 390) continue;
    // One tap, then the arrow keys, which step over the taken ones.
    await form.locator('.mascot-choice:has(input[value="raccoon"])').tap();
    assert.equal(await form.locator('[data-mascot-name]').innerText(), 'Bandit the Raccoon');
    await form.locator('input[value="bear"]').check();
    await form.locator('input[value="bear"]').focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await form.locator('input[name="mascot"]:checked').getAttribute('value'), 'tiger', 'past the lion, which is taken');
    // All of them: a group at a time, taken ones cannot be picked, one tap picks and goes back.
    await form.locator('[data-mascot-wall]').tap();
    const wall = page.locator('dialog.mascot-wall');
    await wall.locator('[value="pick:tiger"][aria-pressed="true"]').waitFor();
    assert.equal(await wall.locator('[value="pick:lion"]').isDisabled(), true);
    await wall.locator('[value="group:tasty"]').tap();
    await page.screenshot({ path: 'browser-screenshots/mascots-all-390.png' });
    await wall.locator('[value="pick:teapot"]').tap();
    await wall.waitFor({ state: 'detached' });
    assert.equal(await form.locator('[data-mascot-name]').innerText(), 'Brew the Teapot');
    await form.locator('input[name="name"]').fill('Ada');
    await page.locator('.join-room-submit').tap();
    // The three pretend players have no phone, so on a slow machine they count as away and the page asks "Were you
    // already playing?" first. Either way Ada must end up in the room as the teapot, without typing anything again.
    const seat = page.locator('.hand-lobby .hand-you'), newHere = page.getByRole('button', { name: 'I’m new here' });
    await seat.or(newHere).first().waitFor({ timeout: 15000 });
    if (await newHere.isVisible()) await newHere.tap();
    await seat.waitFor({ timeout: 15000 });
    assert.match(await page.locator('.game.player-only img.player-avatar').first().getAttribute('src'), /\/mascots\/teapot\.svg/);
    // Another room: this phone's last mascot is ready again.
    const next = await post('', { mode: 'classic', category: 'mixed', count: 5, seconds: 30, format: 'choice' });
    await page.evaluate(() => sessionStorage.removeItem('quizmas-session'));
    await page.goto(site + '/?join=' + next.code);
    await page.locator('#join-form').waitFor();
    assert.equal(await page.locator('#join-form input[name="mascot"]:checked').getAttribute('value'), 'teapot', 'remembered');
  }
  console.log('PASS: the join form offers 60 mascots, marks taken ones, works by tap, keys and the page of all of them, remembers the pick and fits 320px');

  // Upright, sideways and with the browser's bar showing: nothing covers anything, nothing is off the page. An empty
  // room, because one with people away asks who you are first.
  const quiet = await post('', { mode: 'classic', category: 'mixed', count: 5, seconds: 30, format: 'choice' });
  for (const [width, height] of [[320, 568], [360, 512], [740, 280], [568, 320], [844, 390]]) {
    const page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })).newPage();
    watch(page, `${width}x${height}`);
    await page.goto(site + '/?join=' + quiet.code);
    await page.locator('#join-form').waitFor();
    const measure = selectors => page.evaluate(wanted => {
      const boxes = wanted.flatMap(selector => [...document.querySelectorAll(selector)].map(node => [selector + ' ' + (node.value ?? ''), node.getBoundingClientRect()])), wrong = [];
      for (const [name, box] of boxes) if (!box.width || box.top < 0 || box.left < 0 || box.bottom > innerHeight || box.right > innerWidth) wrong.push(name + ' is off the page');
      boxes.forEach(([name, a], i) => { for (const [other, b] of boxes.slice(i + 1)) if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) wrong.push(name + ' is over ' + other); });
      return wrong;
    }, selectors);
    assert.deepEqual(await measure(['#join-room-code', '#join-player-name', '#join-form .mascot-row', '#join-form .mascot-all', '.join-room-submit']), [], `the join form at ${width}x${height}`);
    await page.locator('#join-form [data-mascot-wall]').tap();
    await page.locator('dialog.mascot-wall .mascot-faces button').nth(11).waitFor();
    await page.waitForFunction(() => document.querySelector('.mascot-wall').getAnimations().every(({ playState }) => playState === 'finished'), undefined, { timeout: 5000 }); // it has slid in
    assert.deepEqual(await measure(['.mascot-wall button']), [], `all the mascots at ${width}x${height}`);
    await page.context().close();
  }
  console.log('PASS: the join form and the page of all sixty fit five phone shapes, upright and sideways');

  const seated = 5;
  for (const [people, different] of [[24, 24], [120, 120]]) {
    const from = people === 24 ? seated : 25;
    for (let i = from; i <= people; i += 20) await Promise.all(Array.from({ length: Math.min(20, people - i + 1) }, (_, k) => post('/' + code + '/join', { name: 'Player ' + (i + k) })));
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await context.addInitScript(session => sessionStorage.setItem('quizmas-session', JSON.stringify(session)), { code, key: host, host: true });
    const tv = await context.newPage();
    watch(tv, 'tv');
    await tv.goto(site + '/?tv');
    await tv.waitForFunction(count => { const all = [...document.querySelectorAll('.ready-faces img.player-avatar')]; return all.length === count && all.every(image => image.naturalWidth); }, people);
    const faces = await tv.locator('.ready-faces img.player-avatar').evaluateAll(images => images.map(image => { const box = image.getBoundingClientRect(); return { src: image.getAttribute('src').split(/[?#]/)[0] + '#' + (image.dataset.colour ?? 1), fit: getComputedStyle(image).objectFit, back: getComputedStyle(image).backgroundColor, x: box.x, y: box.y, width: box.width, right: box.right, bottom: box.bottom }; }));
    assert.equal(new Set(faces.map(face => face.src)).size, different, `${people} players all look different`);
    assert.equal(new Set(faces.map(face => face.back)).size, people > 60 ? 2 : 1, 'a repeat stands in front of another colour');
    assert.ok(faces.every(face => face.fit === 'contain'), 'whole mascots, never cropped or stretched');
    assert.ok(faces.every((face, i) => face.width >= 28 && face.right <= 1280 && face.bottom <= 720 && !faces.slice(i + 1).some(other => face.x < other.right - 1 && other.x < face.right - 1 && face.y < other.bottom - 1 && other.y < face.bottom - 1)), 'and nobody is behind anybody else');
    await tv.screenshot({ path: `browser-screenshots/mascots-tv-${people}.png` });
    await context.close();
  }
  // Moods (owner, 24 December 2026): a smile once you are ready, a few faces moving while people wait, nothing at all
  // during a question, and a smile or a sad face on each phone once the server has revealed who was right.
  const show = await post('', { mode: 'classic', category: 'mixed', count: 5, seconds: 0, format: 'choice', instantReveal: false });
  const seats = []; for (const name of ['Ada', 'Bo', 'Cy', 'Di', 'Eve', 'Flo']) seats.push((await post('/' + show.code + '/join', { name })).key);
  const screen = async (key, isHost, options) => { const page = await (await browser.newContext(options)).newPage(); watch(page, 'moods');
    await page.addInitScript(session => sessionStorage.setItem('quizmas-session', JSON.stringify(session)), { code: show.code, key, host: isHost });
    await page.goto(site + (isHost ? '/?tv' : '/')); await page.locator('#app img.player-avatar').first().waitFor(); return page; };
  const big = { viewport: { width: 1280, height: 720 } }, small = { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true };
  const [tv, still, ...phones] = await Promise.all([screen(show.host, true, big), screen(show.host, true, { ...big, reducedMotion: 'reduce' }), ...seats.map(key => screen(key, false, small))]);
  const look = key => fetch(site + '/api/rooms/' + show.code, { headers: { 'x-game-key': key } }).then(response => response.json());
  // How often a face on the page changes, and the most that are part-way through something at once.
  const life = page => page.evaluate(() => new Promise(done => { let changes = 0, most = 0; const images = [...document.querySelectorAll('.ready-faces img.player-avatar')];
    new MutationObserver(records => { changes += records.length; }).observe(document.querySelector('.ready-faces'), { subtree: true, attributes: true, attributeFilter: ['src'] });
    const every = setInterval(() => { const moving = images.filter(image => /#(blink|left|right)$/.test(image.src) || image.getAnimations().length); changes += moving.length; most = Math.max(most, moving.length); }, 60);
    setTimeout(() => { clearInterval(every); done({ changes, most }); }, 7000); }));
  const [lively, calm] = await Promise.all([life(tv), life(still)]);
  assert.ok(lively.changes > 0 && lively.most <= 4, `a few faces move while people wait (${JSON.stringify(lively)})`);
  assert.deepEqual(calm, { changes: 0, most: 0 }, 'and none do on a screen that asks for less motion');
  await phones[1].locator('[data-action="ready-toggle"]').tap();
  await phones[1].locator('.hand-you img[data-mood="happy"]').waitFor();
  await tv.locator('.ready-faces li[data-ready="true"] img[data-mood="happy"]').first().waitFor();
  assert.equal(await tv.locator('.ready-faces li[data-ready="false"] img[data-mood]').count(), 0, 'only those who are ready smile');
  const press = async () => { const s = await look(show.host); await fetch(site + '/api/rooms/' + show.code + '/advance', { method: 'POST', headers: { 'content-type': 'application/json', 'x-game-key': show.host },
      body: JSON.stringify({ game: s.game, phase: s.phase, index: s.index, lobbyVersion: s.lobbyVersion }) }); };
  const moods = () => Promise.all([tv, ...phones].map(page => page.locator('#app img[data-mood]').count()));
  await press();
  await Promise.all(phones.map(page => page.locator('.answers button.answer:not([disabled])').first().waitFor({ timeout: 20000 })));
  await tv.locator('.ready-faces').waitFor({ state: 'detached' });
  assert.deepEqual(new Set(await moods()), new Set([0]), 'no face gives anything away while a question is open');
  await Promise.all(phones.slice(0, 5).map((page, i) => page.locator('.answers button.answer').nth(i % 4).tap()));
  await Promise.all(phones.slice(0, 5).map(page => page.locator('[data-feedback="locked"]').waitFor()));
  assert.deepEqual(new Set(await moods()), new Set([0]), 'nor once answers are in');
  await press();
  await Promise.all(phones.map(async (page, i) => { const face = page.locator('.player-answer-feedback .has-face img'); await face.waitFor({ state: 'attached' });
    const right = (await look(seats[i])).answerCorrect === true; assert.equal(await face.getAttribute('data-mood'), right ? 'happy' : 'sad', `phone ${i + 1} looks as it did`); assert.match(await face.getAttribute('src'), right ? /#happy$/ : /#sad$/); }));
  await phones[0].waitForTimeout(3000);
  await phones[0].screenshot({ path: 'browser-screenshots/mascots-mood-phone.png' });
  console.log('PASS: mascots smile when ready, a few move while people wait, none give anything away, and each phone smiles or looks sad with its result');

  assert.deepEqual(errors, [], 'no page errors');
  console.log('PASS: a TV lobby of 24, then of 120, shows that many different whole mascots with none covered');
} finally { await browser.close(); }
