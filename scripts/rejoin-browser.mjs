// Dropping out and coming back (owner, 23 December 2026): the room code is on the TV in every scene of every open
// game, clear of everything else, at three TV sizes; a phone that enters the code is asked who it was and carries on;
// the phone it left is told; and a captain who goes is replaced within seconds. The choice and the join form fit one
// phone screen, at four sizes, without scrolling.
//   PART=code|phones|night runs one part (all by default); ONLY=classic,wheel,results limits the games
//   (or, with PART=phones, ONLY=carryOn,manyAway,newCaptain the phone checks).
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { connect, createServer } from 'node:net';
import { chromium } from 'playwright';
import { keepTestSeatsOnline } from './keep-test-seats.mjs';
import { queuedSettings } from '../public/night-settings.js';
import { openGameIds } from '../public/game-config.js';
import { choiceRowsForAudit } from '../questions.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const part = process.env.PART ?? 'all';
await mkdir('browser-screenshots', { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const errors = [];
const seats = new AbortController();
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function call(path, body, key) {
  const response = await fetch(site + '/api/rooms' + path, { method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json', ...(key && { 'x-game-key': key }) }, ...(body && { body: JSON.stringify(body) }) });
  const text = await response.text();
  const value = text ? JSON.parse(text) : null;
  if (!response.ok) throw Object.assign(new Error(path + ': ' + value.error), { status: response.status });
  return value;
}
async function makeRoom(settings, names) {
  const room = await call('', settings);
  const players = [];
  for (const name of names) players.push({ name, ...await call('/' + room.code + '/join', { name }) });
  const view = (key = room.host) => call('/' + room.code, undefined, key);
  const advance = async () => { const s = await view(); return call('/' + room.code + '/advance', { game: s.game, phase: s.phase, index: s.index, lobbyVersion: s.lobbyVersion }, room.host).catch(() => {}); };
  return { ...room, players, view, advance };
}
/** A phone's own way to the server, which can be lost without a word (the stream still looks open) and found again. */
async function signal() {
  const { hostname, port } = new URL(site), open = new Set();
  let lost = false;
  const server = createServer(phone => {
    if (lost) return phone.destroy();
    const away = connect(Number(port), hostname);
    for (const [from, to] of [[phone, away], [away, phone]]) {
      open.add(from);
      from.on('data', chunk => { if (!lost) to.write(chunk); });
      from.on('error', () => {});
      from.on('close', () => { open.delete(from); if (!lost) to.destroy(); });
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  signals.add(server);
  return { site: 'http://127.0.0.1:' + server.address().port, lose: () => { lost = true; },
    find: () => { for (const socket of open) socket.destroy(); lost = false; } };
}
const signals = new Set();
async function screen(room, key, { width, height, tv = false, path = '/', at = site }) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...(tv ? {} : { isMobile: true, hasTouch: true }) });
  await context.addInitScript(({ code, key, host }) => {
    if (code && !sessionStorage.getItem('test-seat-given')) {
      sessionStorage.setItem('test-seat-given', '1');
      sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host }));
    }
    if (host) localStorage.setItem('jambaloop-screen', 'tv');
    localStorage.setItem('jambaloop-onscreen-brief-v2', 'seen');
  }, { code: key && room.code, key, host: tv });
  const page = await context.newPage();
  page.on('pageerror', error => { if (!/roundRect/.test(error.message)) errors.push(error.message); });
  await page.goto(at + path, { waitUntil: 'domcontentloaded' });
  return page;
}
const until = async (check, message, timeout = 15000) => {
  for (const end = Date.now() + timeout; ;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > end) assert.fail(message);
    await wait(100);
  }
};
const shot = (page, name) => page.screenshot({ path: `browser-screenshots/rejoin-${name}.png` });

/** What is wrong with the code on this TV scene, if anything. Runs in the page. */
function codeFault(code) {
  const visible = node => node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && node.getClientRects().length;
  const sign = document.querySelector('#room-sign');
  const onFloor = visible(sign);
  const shown = onFloor ? sign : [...document.querySelectorAll('#app .room-code')].find(visible);
  if (!shown) return 'no room code on screen';
  if (!shown.textContent.includes(code)) return 'the wrong code: ' + shown.textContent;
  const text = shown.querySelector('b') ?? shown;
  const size = parseFloat(getComputedStyle(text).fontSize), least = 16 * innerHeight / 720;
  if (size < least - .01) return `the code is ${size}px, below ${least}px`;
  const box = shown.getBoundingClientRect();
  if (box.left < 0 || box.right > innerWidth || box.top < 0 || box.bottom > innerHeight + 1) return 'the code is off the screen';
  if (!onFloor) return '';
  sign.seenBefore = true;
  if (sign.closest('#app')) return 'the code is drawn with the scene, so it would flash';
  // Its words, not its box: nothing else may be written or pressed there.
  const range = document.createRange(); range.selectNodeContents(sign);
  const mine = range.getBoundingClientRect();
  const hits = other => other.width && other.height && other.left < mine.right - 1 && other.right > mine.left + 1 && other.top < mine.bottom - 1 && other.bottom > mine.top + 1;
  const news = document.querySelector('#captain-news');
  if (visible(news) && hits(news.getBoundingClientRect())) return 'the code is under the captain line';
  for (const button of document.querySelectorAll('#app .game :is(button, a, select, img, canvas.stage-canvas)'))
    if (visible(button) && hits(button.getBoundingClientRect())) return 'the code is over ' + (button.textContent.trim() || button.className || button.tagName);
  const walker = document.createTreeWalker(document.querySelector('#app .game'), NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.textContent.trim() || !visible(node.parentElement)) continue;
    const words = document.createRange(); words.selectNodeContents(node);
    if ([...words.getClientRects()].some(hits)) return 'the code is over the words ' + node.textContent.trim().slice(0, 60);
  }
  return '';
}
// The narrowest and the widest codes, with a new captain named at the same moment: still clear of everything.
async function awkwardCodes(tv, code, what) {
  const put = shown => tv.evaluate(([shown, news]) => {
    const sign = document.querySelector('#room-sign'), line = document.querySelector('#captain-news');
    if (sign.hidden) return false;
    sign.querySelector('b').textContent = shown;
    line.textContent = '★ Bartholomew the Third is the captain now';
    line.hidden = !news;
    dispatchEvent(new Event('resize'));
    return true;
  }, [shown, shown !== code]);
  for (const digits of ['111111', '000000']) {
    if (!await put(digits)) return;
    let fault;
    for (let i = 0; i < 6 && (fault = await tv.evaluate(codeFault, digits)); i++) await wait(250);
    if (fault) await shot(tv, 'fault-awkward');
    assert.equal(fault, '', `${what} with the code ${digits}`);
  }
  await put(code);
}
// A TV that reports a smaller screen is laid out at 1280 wide (device.js), so nothing narrower is a real one.
const sizes = [[1280, 720], [1366, 768], [1920, 1080]];
// The shortest game that shows every scene: a board of 16 and three potatoes with no clock.
// These two are played by driving and bowling, not by Next, so their check ends once play is on screen.
// Their results use the page every game shares, which checkResults covers.
const playedLive = { quizrace: 'race', strike: 'strike-aim' };
const quickest = { board: { boardLength: 16 }, potato: { potatoSeconds: 0, potatoRounds: 3 } };

async function checkScenes(mode) {
  const names = ['Maya', 'Theo', 'Priya', 'Sam'];
  const room = await makeRoom({ ...queuedSettings(mode, 'club'), ...quickest[mode] }, names);
  await keepTestSeatsOnline(site, room.code, room.players, seats.signal);
  const tv = await screen(room, room.host, { width: 1280, height: 720, tv: true });
  await tv.waitForSelector('.game');
  const seen = new Set();
  const look = async name => {
    seen.add(name);
    for (const [width, height] of sizes) {
      await tv.setViewportSize({ width, height });
      let fault;
      // The scene may still be arriving: what counts is where everything settles.
      for (let i = 0; i < 14 && (fault = await tv.evaluate(codeFault, room.code)); i++) await wait(250);
      if (fault) await shot(tv, `fault-${mode}-${name}-${width}`);
      assert.equal(fault, '', `${mode} ${name} at ${width}x${height}`);
      await awkwardCodes(tv, room.code, `${mode} ${name} at ${width}x${height}`);
    }
  };
  await look('lobby');
  await room.advance();
  for (let step = 0; step < 260; step++) {
    const s = await room.view();
    if (!seen.has(s.phase)) await look(s.phase);
    if (s.phase === 'finished' || s.phase === playedLive[mode]) break;
    if (['question', 'edge-question', 'brain-question', 'moreless-question'].includes(s.phase)) {
      for (const [n, player] of room.players.entries()) {
        const own = await room.view(player.key);
        const type = own.question?.type;
        await call('/' + room.code + '/answer', { game: own.game, index: own.index, questionVersion: own.questionVersion,
          option: type === 'estimate' ? 40 + n * 9 : type === 'order' ? [0, 1, 2, 3] : n % 2 }, player.key).catch(() => {});
      }
      const after = await room.view();
      if (after.phase === s.phase && !seen.has(s.phase + '-answered')) await look(s.phase + '-answered');
    }
    // Grid Gambit moves on when whoever's turn it is picks a tile, and answers it.
    if (['grid-pick', 'grid-question'].includes(s.phase)) {
      const party = s.party, turn = room.players.find(player => player.name === party.active.name);
      const tile = party.selected?.id ?? party.board.flatMap(column => column.tiles).find(tile => !tile.used)?.id;
      await call('/' + room.code + '/party', { game: s.game, index: s.index, turn: party.turn, tile, ...(s.phase === 'grid-pick' ? { action: 'pick' } : { action: 'answer', option: step % 4 }) }, turn.key);
    } else if (s.phase === 'ready') {
      // Board Race: the junction asks for a lane first.
      if (mode === 'board') await call('/' + room.code + '/board-path', { game: s.game, index: s.index, path: 'power' }, room.host).catch(() => {});
      const spinner = s.wheelTurn?.spinners?.[0]?.name;
      await call('/' + room.code + '/roll', { game: s.game, index: s.index }, spinner ? room.players[names.indexOf(spinner)].key : room.host).catch(() => {});
      if ((await room.view()).phase === 'rolling') await until(async () => (await room.view()).phase !== 'rolling', mode + ' never finished rolling', 30000);
    } else await room.advance();
    await wait(60);
  }
  assert.ok(playedLive[mode] ? seen.has(playedLive[mode]) : seen.size >= 3 && seen.has('finished'), mode + ' showed only ' + [...seen].join());
  // One element throughout: drawing a scene never replaces it.
  if (await tv.locator('#room-sign').isVisible()) assert.equal(await tv.evaluate(() => document.querySelector('#room-sign').seenBefore), true);
  await tv.context().close();
  return `${mode}: ${[...seen].join(', ')}`;
}

/** The last page, with its buttons on both sides of the floor. */
async function checkResults(queue) {
  const room = await makeRoom({ mode: 'classic', category: 'mixed', count: 5, seconds: 0, format: 'choice', scoreInterval: 1 }, ['Maya', 'Theo', 'Priya']);
  await keepTestSeatsOnline(site, room.code, room.players, seats.signal);
  const tv = await screen(room, room.host, { width: 1280, height: 720, tv: true });
  await room.advance();
  const phases = new Set();
  for (let i = 0; i < 40; i++) {
    const s = await room.view();
    if (s.phase === 'finished') break;
    if (s.phase === 'question') for (const [n, player] of room.players.entries()) await call('/' + room.code + '/answer', { game: s.game, index: s.index, option: n }, player.key).catch(() => {});
    if (!phases.has(s.phase)) { phases.add(s.phase); await tv.locator(`.game[data-phase="${s.phase}"]`).waitFor(); await until(async () => !await tv.evaluate(codeFault, room.code), s.phase); }
    await room.advance();
    await wait(40);
  }
  const s = await room.view();
  if (queue) await call('/' + room.code + '/playlist', { game: s.game, version: s.night.version, queue: ['dice', 'knockout'] }, room.host);
  const check = async name => { for (const [width, height] of sizes) {
    await tv.setViewportSize({ width, height });
    let fault;
    for (let i = 0; i < 16 && (fault = await tv.evaluate(codeFault, room.code)); i++) await wait(250);
    if (fault) await shot(tv, `fault-${name}-${width}`);
    assert.equal(fault, '', `${name} at ${width}x${height}`);
    await shot(tv, `${name}-${width}`);
    await awkwardCodes(tv, room.code, `${name} at ${width}x${height}`);
  } };
  await tv.locator('.game[data-phase="finished"]').waitFor();
  await check('ceremony' + (queue ? '-queue' : ''));
  await call('/' + room.code + '/ceremony', { game: s.game }, room.host).catch(() => {});
  await wait(700);
  await check('results' + (queue ? '-queue' : ''));
  await tv.context().close();
  return 'results' + (queue ? ' with a playlist' : '');
}

const phoneSizes = [[390, 664], [360, 600], [320, 480], [667, 331]];
const noScroll = (page, what) => page.evaluate(() => {
  const box = document.querySelector('#dialog-content');
  return { content: box.scrollHeight - box.clientHeight, page: document.documentElement.scrollHeight - innerHeight, home: document.querySelector('#app').scrollHeight - document.querySelector('#app').clientHeight, dialog: document.querySelector('#dialog').getBoundingClientRect().bottom - innerHeight };
}).then(over => { for (const [where, by] of Object.entries(over)) assert.ok(by <= 1, `${what}: ${where} is ${by}px too tall`); });

async function enterCode(page, code) {
  // The opening logo covers the page for its first moments.
  await page.locator('.brand-intro').waitFor({ state: 'detached' });
  await page.locator('#home-room-code').fill(code);
}
const pickName = (page, name) => page.locator('.rejoin-seat', { hasText: name }).click();

async function carryOn() {
  const room = await makeRoom({ mode: 'classic', category: 'mixed', count: 5, seconds: 0, format: 'choice', phoneView: 'full' }, ['Alex', 'Sam', 'Robin']);
  const [alex, sam, robin] = room.players;
  await keepTestSeatsOnline(site, room.code, [robin], seats.signal);
  const line = await signal();
  const first = await screen(room, alex.key, { width: 390, height: 844, at: line.site });
  await first.locator('.game').waitFor();
  await room.advance();
  await first.locator('.game[data-phase="question"]').waitFor();
  const s = await room.view();
  await call('/' + room.code + '/answer', { game: s.game, index: 0, option: 1 }, alex.key);
  // A reload goes straight back in, with no question asked.
  await first.reload();
  await first.locator('.game[data-phase="question"]').waitFor();
  assert.equal(await first.locator('.rejoin').count(), 0);
  // Its battery goes, with nothing to tell the server: another phone types the code.
  line.lose();
  await until(async () => (await call('/' + room.code + '/away')).seats.length === 2, 'Alex and Sam to be away', 20000);
  const second = await screen(room, undefined, { width: 390, height: 844 });
  await second.locator('#home-room-code').waitFor();
  await enterCode(second, room.code);
  await second.locator('.rejoin').waitFor();
  assert.equal(await second.locator('#dialog-title').textContent(), 'Were you already playing?');
  assert.deepEqual(await second.locator('.rejoin-seat strong').allTextContents(), ['Alex', 'Sam'], 'Robin is here');
  assert.equal(await second.locator('.rejoin-seat img').count(), 2);
  await noScroll(second, 'two names at 390');
  await shot(second, 'choice-two');
  await pickName(second, 'Alex');
  await second.locator('.game[data-phase="question"]').waitFor();
  const seat = await second.evaluate(() => JSON.parse(sessionStorage.getItem('quizmas-session')));
  assert.notEqual(seat.key, alex.key);
  assert.equal((await room.view(seat.key)).selection, 1, 'the answer already given is still there');
  assert.equal((await room.view()).playerCount, 3);
  // That phone now remembers the seat: reload, or scan the code again, and it is straight in.
  await second.reload();
  await second.locator('.game[data-phase="question"]').waitFor();
  await second.evaluate(() => sessionStorage.removeItem('quizmas-session'));
  await second.goto(site + '/?join=' + room.code);
  await second.locator('.game[data-phase="question"]').waitFor();
  assert.equal(await second.locator('.rejoin').count(), 0);
  // The first phone wakes up. It is told where its seat went and offered whoever else is away.
  line.find();
  await first.locator('.rejoin[data-reason="moved"]').waitFor({ timeout: 20000 });
  assert.equal(await first.locator('#dialog-title').textContent(), 'You carried on from another phone');
  assert.deepEqual(await first.locator('.rejoin-seat strong').allTextContents(), ['Sam']);
  await noScroll(first, 'moved at 390');
  await shot(first, 'moved-390');
  await pickName(first, 'Sam');
  await first.locator('.game[data-phase="question"]').waitFor();
  assert.equal((await room.view()).playerCount, 3);
  assert.equal((await call('/' + room.code + '/away')).seats.length, 0);
  // With nobody away there is no question to answer: the join form stays as it was.
  const third = await screen(room, undefined, { width: 320, height: 568 });
  await third.locator('#home-room-code').waitFor();
  await enterCode(third, room.code);
  await wait(1200);
  assert.equal(await third.locator('.rejoin').count(), 0);
  for (const page of [first, second, third]) await page.context().close();
  return 'carrying on, the phone left behind, and a remembered seat';
}

async function manyAway() {
  const names = ['Maya', 'Theo', 'Bartholomew the Third', 'Sam', 'Grace', 'Oscar', 'Zed', 'Ines'];
  const room = await makeRoom({ mode: 'classic', category: 'mixed', count: 5, seconds: 0, format: 'choice' }, names);
  await wait(6500);
  // Scanned with the camera app: the code comes in the address. All eight are on the first page, at every size.
  let phone;
  for (const [width, height] of phoneSizes) {
    await phone?.context().close();
    phone = await screen(room, undefined, { width, height, path: '/?join=' + room.code });
    await phone.locator('.rejoin').waitFor();
    assert.deepEqual(await phone.locator('.rejoin-seat strong').allTextContents(), names);
    assert.equal(await phone.locator('[data-action="rejoin-more"]').count(), 0);
    await noScroll(phone, `eight names at ${width}x${height}`);
    for (const { name, box: [w, h], cut } of await phone.locator('.rejoin button').evaluateAll(list => list.map(button => { const { width, height } = button.getBoundingClientRect(), words = button.querySelector('strong') ?? button; return { name: button.textContent.trim(), box: [width, height], cut: words.scrollHeight - words.clientHeight > 1 }; }))) {
      assert.ok(w >= 44 && h >= 44, `a thumb-sized button for ${name}, not ${w}x${h}`);
      assert.equal(cut, false, `${name} is cut short at ${width}x${height}`);
    }
    await shot(phone, 'choice-' + width);
    // New after all: the join form fits as well.
    await phone.locator('[data-action="rejoin-new"]').click();
    await phone.locator('#join-form').waitFor();
    await noScroll(phone, `the join form at ${width}x${height}`);
  }
  // It has the code in it already, and does not ask again.
  assert.equal(await phone.locator('#join-room-code').inputValue(), room.code);
  await wait(800);
  assert.equal(await phone.locator('.rejoin').count(), 0);
  // Typing the name of somebody away offers that seat rather than "taken".
  await phone.locator('#join-player-name').fill('grace');
  await phone.locator('#join-form button[type="submit"]').click();
  await phone.locator('.rejoin[data-reason="name"]').waitFor();
  assert.equal(await phone.locator('#dialog-title').textContent(), 'Is this you, Grace?');
  await noScroll(phone, 'the same name at 320');
  await shot(phone, 'name-320');
  // Somebody else took it a moment before: said plainly, with whoever is left.
  const grace = (await call('/' + room.code + '/away')).seats.find(seat => seat.name === 'Grace');
  await call('/' + room.code + '/rejoin', { player: grace.id });
  await pickName(phone, 'Grace');
  await until(async () => (await phone.locator('.rejoin .error').textContent()) === 'Grace is already back in the game.', 'the refusal');
  assert.ok(!(await phone.locator('.rejoin-seat strong').allTextContents()).includes('Grace'));
  await noScroll(phone, 'a refusal at 320');
  await phone.locator('[data-action="rejoin-new"]').click();
  await phone.locator('#join-player-name').fill('Nova');
  await phone.locator('#join-form button[type="submit"]').click();
  await phone.locator('.game').waitFor();
  assert.equal((await room.view()).playerCount, 9);
  await phone.context().close();
  return 'eight away, a name in use, a seat just taken, and a new player';
}

/** Join is tapped before the room has said who is away (a slow network): the question comes up after the tap, once, and
 * "I'm new here" carries on with that tap. The name and mascot are not asked for again, by the pop-up or the phone's home. */
async function joinTappedFirst() {
  const room = await makeRoom({ mode: 'classic', category: 'mixed', count: 5, seconds: 0, format: 'choice' }, ['Maya', 'Theo']);
  await wait(6500);
  let players = 2;
  for (const [name, mascot, path] of [['Nova', 'teapot', '/?join=' + room.code], ['Remy', 'tiger', '/']]) {
    const phone = await screen(room, undefined, { width: 390, height: 664, path: '/privacy.html' });
    let answer, asked = 0;
    const held = new Promise(resolve => { answer = resolve; });
    await phone.route('**/away', async route => { asked++; await held; await route.continue(); });
    await phone.goto(site + path);
    const form = phone.locator(path === '/' ? '#home-join-form' : '#join-form');
    await form.waitFor();
    await phone.locator('.brand-intro-skip').waitFor({ state: 'detached' });
    if (path === '/') await form.locator('input[name="code"]').fill(room.code);
    await form.locator('input[name="name"]').fill(name);
    await form.locator(`.mascot-choice:has(input[value="${mascot}"])`).tap();
    assert.equal(await form.locator('input[name="mascot"]:checked').getAttribute('value'), mascot);
    await form.locator('button[type="submit"]').click();
    await wait(400);
    assert.equal((await room.view()).playerCount, players, 'nobody joins until they have been asked');
    answer();
    await phone.locator('.rejoin[data-reason="away"] [data-action="rejoin-new"]').click();
    await phone.locator('.game').waitFor();
    assert.equal(asked, 1, 'the room is asked once');
    const view = await room.view();
    assert.equal(view.playerCount, ++players);
    assert.match(view.players.find(player => player.name === name).avatar, new RegExp(mascot), name + ' keeps the mascot they picked');
    await phone.context().close();
  }
  return 'Join tapped before the room answered: asked once, then straight in';
}

const answerOn = (page, n) => page.locator('.answers [data-action="answer"], .answers .answer').nth(n).click();
/** The evening the owner described: a TV and three phones, one of them dropping out and coming back, then the captain. */
async function classicNight() {
  const names = ['Alex', 'Sam', 'Robin'];
  const room = await makeRoom({ mode: 'classic', category: 'mixed', count: 15, seconds: 0, format: 'choice', scoreInterval: 1 }, names);
  const tv = await screen(room, room.host, { width: 1280, height: 720, tv: true });
  await tv.locator('.game').waitFor();
  const phones = [];
  // The smallest phone and one held sideways are here too.
  for (const [n, player] of room.players.entries()) { const page = await screen(room, player.key, n === 2 ? { width: 667, height: 331 } : { width: 390, height: 664 }); await page.locator('.game').waitFor(); phones.push(page); }
  let [alex, sam, robin] = phones;
  const next = page => page.locator('[data-action="advance"]:enabled').first().click();
  const tvAt = phase => tv.locator(`.game[data-phase="${phase}"]`).waitFor();
  const codeThere = async what => { let fault; for (let i = 0; i < 14 && (fault = await tv.evaluate(codeFault, room.code)); i++) await wait(250); assert.equal(fault, '', what); };
  // What Sam's own phone is told about Sam, asked with the key that phone holds.
  const samNow = async () => (await room.view(await sam.evaluate(() => JSON.parse(sessionStorage.getItem('quizmas-session')).key))).player;
  const rightAnswers = new Map(choiceRowsForAudit().map(({ row }) => [row[0], row[1]]));
  await next(alex);
  // Play until Sam has a score to lose: Sam looks the answer up, and the others press a different button each time.
  for (let round = 0; ; round++) {
    await tvAt('question');
    await codeThere('the code during a question');
    if (round && (await samNow()).score > 0) break;
    assert.ok(round < 12, 'Sam never scored');
    const { prompt, options } = (await room.view()).question, right = options.indexOf(rightAnswers.get(prompt));
    for (const [n, page] of phones.entries()) { await page.locator('.game[data-phase="question"]').waitFor(); await answerOn(page, n === 1 && right >= 0 ? right : (n + round) % 4); }
    await until(async () => (await room.view()).answered === 3, 'three answers');
    await next(alex);
    await tvAt('reveal');
    await codeThere('the code at the answer');
    if (!round) await shot(tv, 'night-reveal');
    if (right >= 0) assert.ok((await samNow()).score > 0, 'the right answer scores');
    await next(alex);
  }
  await shot(tv, 'night-question');
  const before = await samNow();
  // Sam's phone goes in the middle of the question. Another one types the code from the TV.
  await sam.context().close();
  await until(async () => (await call('/' + room.code + '/away')).seats.some(seat => seat.name === 'Sam'), 'Sam to be away');
  sam = await screen(room, undefined, { width: 320, height: 480 });
  await sam.locator('#home-room-code').waitFor();
  await enterCode(sam, (await tv.locator('#room-sign b').textContent()).trim());
  await sam.locator('.rejoin').waitFor();
  assert.deepEqual(await sam.locator('.rejoin-seat strong').allTextContents(), ['Sam']);
  await noScroll(sam, 'one name at 320x480');
  await shot(sam, 'night-choice');
  await pickName(sam, 'Sam');
  await sam.locator('.game[data-phase="question"]').waitFor();
  const after = await samNow();
  assert.deepEqual([after.id, after.name, after.avatar, after.score], [before.id, before.name, before.avatar, before.score]);
  assert.equal((await room.view()).playerCount, 3, 'no second profile');
  await answerOn(sam, 0);
  await until(async () => (await room.view()).answered === 1, 'Sam’s answer from the new phone');
  // The captain's phone goes too. Somebody who is here takes over, and everybody is told who.
  await alex.context().close();
  const left = Date.now();
  await tv.locator('#captain-news').waitFor({ timeout: 25000 });
  const took = Date.now() - left;
  assert.ok(took > 8000 && took < 17000, 'the captain changed after ' + took + ' ms');
  const captain = (await room.view()).captainName;
  assert.ok(['Sam', 'Robin'].includes(captain));
  const [now, other] = captain === 'Sam' ? [sam, robin] : [robin, sam];
  assert.equal(await tv.locator('#captain-news').textContent(), `★ ${captain} is the captain now`);
  await other.locator('#captain-news').waitFor({ timeout: 3000 });
  assert.equal(await other.locator('#captain-news').textContent(), `★ ${captain} is the captain now`);
  await now.locator('.captain-notice').waitFor({ timeout: 3000 });
  await shot(tv, 'night-captain-tv'); await shot(now, 'night-captain-phone'); await shot(other, 'night-captain-other');
  for (const page of [now, other]) {
    const over = await page.evaluate(() => { const page = document.querySelector('#app > .one-screen'); return page.scrollHeight - page.clientHeight; });
    assert.ok(over <= 1, 'the page still fits after the change, not ' + over + 'px over');
  }
  // The line is over the game's name: never over a button.
  assert.deepEqual(await other.evaluate(() => { const line = document.querySelector('#captain-news').getBoundingClientRect();
    return [...document.querySelectorAll('#app button')].filter(button => { const box = button.getBoundingClientRect(); return box.width && box.left < line.right && box.right > line.left && box.top < line.bottom && box.bottom > line.top; }).map(button => button.textContent.trim()); }), []);
  await now.locator('[data-action="captain-notice-ok"]').click();
  await answerOn(robin, 1);
  await until(async () => (await room.view()).answered === 2, 'Robin’s answer');
  await next(now);
  await tvAt('reveal');
  const at = (await room.view()).index;
  await now.locator('.game[data-phase="reveal"]').waitFor();
  await next(now);
  await until(async () => (await room.view()).index === at + 1, 'the new captain’s Next to move the game on');
  // The old captain is back on another phone: the same seat, but an ordinary player now.
  alex = await screen(room, undefined, { width: 390, height: 664 });
  await alex.locator('#home-room-code').waitFor();
  await enterCode(alex, room.code);
  await pickName(alex, 'Alex');
  await alex.locator('.game[data-phase="question"]').waitFor();
  assert.equal((await room.view()).captainName, captain);
  assert.equal(await alex.locator('[data-action="advance"]').count(), 0);
  // On to the end: the code is still there on the results.
  for (let i = 0; i < 60 && (await room.view()).phase !== 'finished'; i++) await room.advance();
  await tvAt('finished');
  await codeThere('the code at the ceremony');
  await call('/' + room.code + '/ceremony', { game: (await room.view()).game }, room.host).catch(() => {});
  await wait(1500);
  await codeThere('the code on the results');
  await shot(tv, 'night-results');
  for (const page of [tv, alex, sam, robin]) await page.context().close();
  return `a Classic night: back in as Sam with ${before.score} points, and ${captain} captain after ${Math.round(took / 1000)} seconds`;
}

async function newCaptain() {
  const room = await makeRoom({ mode: 'classic', category: 'mixed', count: 10, seconds: 30, format: 'choice', picker: true }, ['Alex', 'Sam', 'Robin']);
  const [alex, sam, robin] = room.players;
  const tv = await screen(room, room.host, { width: 1280, height: 720, tv: true });
  const line = await signal();
  const one = await screen(room, alex.key, { width: 390, height: 844, at: line.site });
  await one.locator('.game').waitFor();
  const two = await screen(room, sam.key, { width: 390, height: 844 });
  await two.locator('.game').waitFor();
  await keepTestSeatsOnline(site, room.code, [robin], seats.signal);
  await call('/' + room.code + '/browse', { open: true, skipIntro: true, game: 1 }, room.host);
  // The captain has a game's settings open, and their phone goes.
  await one.locator('.picker-tile[aria-current="true"]').waitFor();
  await one.locator('[data-action="picker-play"]').click();
  await one.locator('.settings-page[open]').waitFor();
  const left = Date.now();
  line.lose();
  await two.locator('.captain-notice').waitFor({ timeout: 25000 });
  const took = Date.now() - left;
  assert.ok(took > 8000 && took < 17000, 'the captain changed after ' + took + ' ms');
  assert.match(await two.locator('.captain-notice').innerText(), /You are the captain now\. The last captain’s phone has gone\./);
  await tv.locator('#captain-news').waitFor({ timeout: 3000 });
  assert.equal(await tv.locator('#captain-news').textContent(), '★ Sam is the captain now');
  await shot(tv, 'captain-tv');
  await shot(two, 'captain-phone');
  // The new captain can open the settings; the old one's page closes with a line when they are back.
  await two.locator('[data-action="captain-notice-ok"]').click();
  await two.locator('[data-action="picker-play"]').click();
  await two.locator('.settings-page[open]').waitFor();
  line.find();
  await until(async () => !await one.locator('.settings-page[open]').count(), 'the old captain’s page to close', 20000);
  assert.match(await one.locator('.settings-closed-note').textContent(), /Sam is the captain now/);
  assert.equal((await room.view(alex.key)).isCaptain, false);
  assert.equal((await room.view()).settingUp?.by, 'captain', 'the new captain’s page is still open');
  // The TV's line goes by itself.
  await until(async () => !await tv.locator('#captain-news').isVisible(), 'the TV’s line to go', 12000);
  for (const page of [tv, one, two]) await page.context().close();
  return 'a new captain in ' + Math.round(took / 1000) + ' seconds';
}

try {
  const jobs = [];
  if (['all', 'night'].includes(part)) jobs.push(classicNight);
  if (['all', 'code'].includes(part)) {
    const modes = (process.env.ONLY ?? openGameIds.join()).split(',').filter(mode => mode && mode !== 'results');
    jobs.push(...modes.map(mode => () => checkScenes(mode)));
    if (!process.env.ONLY || process.env.ONLY.split(',').includes('results')) jobs.push(() => checkResults(false), () => checkResults(true));
  }
  if (['all', 'phones'].includes(part)) jobs.push(...[carryOn, manyAway, joinTappedFirst, newCaptain].filter(job => !process.env.ONLY || process.env.ONLY.split(',').includes(job.name)));
  const failed = [];
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) { try { console.log(await jobs.shift()()); } catch (error) { failed.push(error); console.error(error.message); } } }));
  if (failed.length) throw failed[0];
  assert.deepEqual(errors, []);
  console.log('Rejoin browser checks passed.');
} finally {
  seats.abort();
  await browser.close();
  for (const server of signals) server.close();
}
