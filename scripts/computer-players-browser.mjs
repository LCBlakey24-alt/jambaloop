// Computer players, phases 1 and 2 (owner approval 13 December 2026): the TV host adds two bots with the Fire TV
// remote, one phone joins, they play a short Classic Quiz to the end and then a few turns of Bank; then (phase 2) a
// More or Less match, a Grid Gambit board with bot turns and a So Close round on the TV's live board. Checks the robot face
// and "Computer" label on the TV and the phone, the captain's control on a 320px phone, and that the add control
// is reachable by D-pad on a 1280x720 TV. Starts its own server (COMPUTER_PORT, default 31410) with bot think
// times shortened by COMPUTER_TIME_SCALE so the run is quick; the order of events is the real one.
// The record is docs/COMPUTER_PLAYERS_BUILD_2026-12-13.md.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { openMore, closeMore } from './settings-helpers.mjs';

// Below 32768: above that, Linux may already have given the port to somebody's outgoing connection.
const port = Number(process.env.COMPUTER_PORT || 31410);
const site = `http://127.0.0.1:${port}`;
const output = process.env.COMPUTER_SCREENSHOTS || 'browser-screenshots';
const tvAgent = 'Mozilla/5.0 (Linux; Android 9; AFTSSS Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 JambaloopTV/1.2';
await mkdir(output, { recursive: true });

const server = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url).pathname,
  env: { ...process.env, PORT: String(port), PUBLIC_URL: '', ROOM_SEAL_KEY: '', RENDER_EXTERNAL_URL: '', COMPUTER_TIME_SCALE: process.env.COMPUTER_TIME_SCALE || '0.25' },
  stdio: ['ignore', 'pipe', 'pipe'] });
let serverLog = '';
server.stdout.on('data', chunk => { serverLog += chunk; });
server.stderr.on('data', chunk => { serverLog += chunk; });
const stopServer = () => { if (server.exitCode === null) server.kill('SIGKILL'); };
process.on('exit', stopServer);
for (let attempt = 0; attempt < 60; attempt++) {
  try { if ((await fetch(site + '/api/instance')).ok) break; } catch { /* starting */ }
  await new Promise(resolve => setTimeout(resolve, 250));
}

async function api(path, key, body, status = body === undefined ? 200 : 204) {
  const response = await fetch(site + '/api/rooms' + path, { method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', ...(key ? { 'x-game-key': key } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, status, path + ': ' + (response.ok ? '' : await response.clone().text()));
  return response.status === 204 ? undefined : response.json();
}
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(check, what, timeout = 30_000) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > end) throw new Error('Timed out waiting for ' + what);
    await wait(150);
  }
}

const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const errors = [];
async function screen(code, key, kind) {
  const tv = kind === 'tv';
  const context = await browser.newContext({ viewport: tv ? { width: 1280, height: 720 } : { width: 320, height: 640 }, isMobile: !tv, hasTouch: !tv, reducedMotion: 'reduce', ...(tv ? { userAgent: tvAgent } : {}) });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(kind + ': ' + error.message));
  await page.goto(site, { waitUntil: 'domcontentloaded' });
  await page.evaluate(({ code, key, host }) => {
    sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host }));
    sessionStorage.setItem('jambaloop-welcomed', code);
  }, { code, key, host: tv });
  await page.goto(site + (tv ? '/?tv' : ''), { waitUntil: 'domcontentloaded' });
  return page;
}
const noSideScroll = async (page, what) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), what + ': the page does not scroll sideways');

try {
  const { code, host } = await api('', undefined, { mode: 'classic', category: 'mixed', format: 'choice', count: 5, seconds: 20, autoReveal: true }, 201);
  const path = '/' + code;
  const ada = (await api(path + '/join', undefined, { name: 'Ada' }, 201)).key;
  const tv = await screen(code, host, 'tv');
  const phone = await screen(code, ada, 'phone');

  // One tap fills the solo lobby on TV, removes the shortcut on both screens, and focuses Start.
  const fill = tv.getByRole('button', { name: 'Fill with bots' });
  const phoneFill = phone.getByRole('button', { name: 'Fill with bots' });
  await phone.locator('[data-action="lobby-page"][data-page="players"]').click();
  await fill.waitFor();
  await phoneFill.waitFor();
  await noSideScroll(tv, 'TV lobby with Fill');
  await noSideScroll(phone, '320px captain lobby with Fill');
  await fill.focus();
  await tv.keyboard.press('Enter');
  await until(async () => (await api(path, host)).computers.players.length === 1, 'the Fill opponent');
  await fill.waitFor({ state: 'hidden' });
  await phoneFill.waitFor({ state: 'hidden' });
  await until(async () => await tv.evaluate(() => document.activeElement?.dataset?.action === 'advance'), 'focus to move to Start', 5000);
  // Taking one out again is behind More on the TV, and on the captain's Players page.
  await openMore(tv);
  await tv.locator('.more-players [data-action="computer-remove"]').click();
  await phoneFill.waitFor();
  await phoneFill.click();
  await until(async () => (await api(path, host)).computers.players.length === 1, 'the phone Fill opponent');
  await tv.locator('.more-players [data-action="computer-remove"]').click();
  await fill.waitFor();
  console.log('PASS: one-tap Fill works on the Fire TV-style screen and a 320px phone; it focuses Start on TV');

  // 1. The TV host reaches "+ Medium" with the remote's arrows alone and presses it twice.
  await tv.locator('[data-action="computer-add"][data-level="medium"]').waitFor({ timeout: 20_000 });
  const focused = () => tv.evaluate(() => { const element = document.activeElement; return element?.dataset?.action === 'computer-add' ? element.dataset.level : ''; });
  // On More, down from Back reaches the Players card and its add buttons.
  let reached = false;
  for (let press = 0; press < 8 && !reached; press++) {
    await tv.keyboard.press('ArrowDown');
    await tv.waitForTimeout(120);
    reached = await tv.evaluate(() => Boolean(document.activeElement?.closest('.computer-add')));
  }
  assert.ok(reached, 'an add-computer button is reachable with the D-pad');
  for (let press = 0; press < 4 && await focused() !== 'medium'; press++) { await tv.keyboard.press(await focused() === 'easy' ? 'ArrowRight' : 'ArrowLeft'); await tv.waitForTimeout(90); }
  assert.equal(await focused(), 'medium', 'the remote can move to + Medium');
  await tv.keyboard.press('Enter');
  await until(async () => (await api(path, host)).computers.players.length === 1, 'the first bot');
  await until(async () => await focused() === 'medium', 'focus to stay on + Medium after the lobby redraws', 5000);
  await tv.keyboard.press('Enter');
  await until(async () => (await api(path, host)).computers.players.length === 2, 'the second bot');
  await tv.locator('.more-players .computer-players-list .computer-tag').nth(1).waitFor();
  assert.equal(await tv.locator('.more-players [data-action="computer-remove"]').count(), 2, 'each bot has Remove on the TV');
  // The TV says in words that bots never earn stars.
  assert.match(await tv.locator('.more-players .computer-players').innerText(), /2 of \d+ · never earn Game Night stars/);
  await noSideScroll(tv, 'TV More page');
  await closeMore(tv);
  assert.equal(await tv.locator('.ready-faces img.player-avatar').count(), 3, 'the TV shows Ada and two computer players with mascots');
  assert.equal(await tv.locator('.ready-faces li small', { hasText: 'Computer' }).count(), 2, 'and labels them');
  await noSideScroll(tv, 'TV lobby');
  await tv.screenshot({ path: `${output}/computer-players-tv-lobby.png`, animations: 'disabled' });
  console.log('PASS: the TV host adds two computer players with the D-pad; robot faces and labels show');

  // 2. The captain's 320px phone: the control is there, every button is a full touch size, and nothing overflows.
  await phone.locator('.computer-players-list li').nth(1).waitFor({ timeout: 15_000 });
  const sizes = await phone.evaluate(() => [...document.querySelectorAll('.computer-players button')].map(button => {
    const box = button.getBoundingClientRect();
    return { text: button.textContent.trim(), ok: box.width >= 44 && box.height >= 44 && box.right <= innerWidth + 1 && box.left >= -1 };
  }));
  assert.ok(sizes.length >= 2 && sizes.every(entry => entry.ok), 'phone computer buttons fit at 320px: ' + JSON.stringify(sizes));
  assert.equal(await phone.locator('.computer-players-list img.player-avatar').count(), 2);
  await noSideScroll(phone, '320px captain lobby');
  await phone.locator('.computer-players').scrollIntoViewIfNeeded();
  await phone.screenshot({ path: `${output}/computer-players-phone-lobby-320.png`, animations: 'disabled' });
  console.log('PASS: the captain\'s 320px phone lists the bots with Remove and the add buttons');

  // 3. A short Classic Quiz to the end: the person answers on the phone, the bots answer by themselves.
  await tv.locator('[data-action="advance"]:visible').first().click();
  let finished;
  for (let step = 0; step < 600 && !finished; step++) {
    const state = await api(path, ada);
    if (state.phase === 'finished') finished = state;
    else if (state.phase === 'question' && state.selection === undefined) {
      const choice = phone.locator('[data-option]:visible, .answer-button:visible, .answers button:visible').first();
      if (await choice.count()) await choice.click().catch(() => {});
      else await api(path + '/answer', ada, { option: 0, index: state.index, game: state.game, questionVersion: state.questionVersion }, undefined).catch(() => {});
    } else if (state.phase === 'reveal' || state.phase === 'score-break') {
      await fetch(site + '/api/rooms' + path + '/advance', { method: 'POST', headers: { 'content-type': 'application/json', 'x-game-key': host }, body: JSON.stringify({ game: state.game, phase: state.phase, index: state.index }) });
    }
    await wait(200);
  }
  assert.ok(finished, 'the Classic Quiz reached its results');
  await tv.locator('[data-phase="finished"]').waitFor({ timeout: 15_000 });
  await tv.waitForTimeout(1500);
  const tvState = await api(path, host);
  assert.equal(tvState.players.filter(player => player.computer).length, 2, 'both bots are in the final standings');
  for (const award of tvState.awards) assert.deepEqual(award.names, ['Ada'], 'awards are for the person only');
  await phone.locator('[data-phase="finished"]').waitFor({ timeout: 15_000 });
  await phone.locator('.hand-top .computer-tag').first().waitFor({ timeout: 15_000 });
  // The person's own awards come up one at a time; each is closed before the standings can be opened.
  for (let n = 0; n < 6 && await phone.locator('#award-moment[open]').count(); n++) { await phone.locator('#award-moment [data-award-close]').click(); await phone.waitForTimeout(500); }
  await phone.locator('[data-action="phone-results"]').click();
  assert.ok(await phone.locator('.ranking .computer-tag').count() >= 2, 'the phone\'s standings label both bots');
  await tv.screenshot({ path: `${output}/computer-players-tv-classic-results.png`, animations: 'disabled' });
  await phone.screenshot({ path: `${output}/computer-players-phone-classic-results-320.png`, animations: 'disabled' });
  const recap = await api(path + '/recap', host);
  assert.deepEqual(recap.night.results.at(-1).outcome, { kind: 'unscored', practice: true }, 'one person with bots is practice');
  console.log('PASS: Classic Quiz finished with the bots labelled; practice, no bot awards');

  // 4. Bank, a few turns: the bots take their own turns; the TV and phone label them at the table.
  await api(path + '/rematch', host, { game: tvState.game, mode: 'bank', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual', bankTarget: 40, bankJokerCount: 1 });
  let lobby = await api(path, host);
  assert.equal(lobby.playerCount, 3, 'the bots come along to Bank');
  await api(path + '/advance', host, { game: lobby.game, phase: 'lobby', index: 0, lobbyVersion: lobby.lobbyVersion });
  const botIds = new Set(lobby.computers.players.map(bot => bot.id));
  const botTurns = new Set();
  let phoneLabel = false;
  for (let step = 0; step < 400 && (botTurns.size < 2 || !phoneLabel); step++) {
    const state = await api(path, ada);
    if (state.phase === 'finished') break;
    const bank = state.bank;
    // While a bot has the turn, the phone's turn line carries its label.
    if (!phoneLabel && botIds.has(bank.currentPlayerId) && await phone.locator('.bank-phone-cardline .computer-tag').isVisible()) {
      phoneLabel = true;
      await noSideScroll(phone, '320px Bank');
      await phone.screenshot({ path: `${output}/computer-players-phone-bank-320.png`, animations: 'disabled' });
    }
    if (bank.phase === 'turn-result') {
      if (botIds.has(bank.currentPlayerId)) botTurns.add(bank.turnId);
      await fetch(site + '/api/rooms' + path + '/advance', { method: 'POST', headers: { 'content-type': 'application/json', 'x-game-key': host }, body: JSON.stringify({ game: state.game, phase: state.phase, index: state.index }) });
    } else if (bank.currentPlayerId === state.player.id) {
      const action = bank.availableActions.includes('keep') ? { type: 'keep' } : bank.availableActions.includes('bank') && bank.run >= 2 ? { type: 'bank' }
        : { type: 'predict', direction: bank.currentCard.rank < 7 ? 'higher' : 'lower' };
      await fetch(site + '/api/rooms' + path + '/bank', { method: 'POST', headers: { 'content-type': 'application/json', 'x-game-key': ada },
        body: JSON.stringify({ game: state.game, gameId: bank.gameId, turnId: bank.turnId, revision: bank.revision, actionId: 'ada-' + bank.revision, ...action }) });
    }
    await wait(150);
  }
  assert.ok(botTurns.size >= 2, 'the bots took Bank turns by themselves');
  assert.ok(phoneLabel, 'the phone labels the bot whose turn it is');
  await tv.locator('.bank-standings .computer-tag').nth(1).waitFor({ timeout: 15_000 });
  await tv.screenshot({ path: `${output}/computer-players-tv-bank.png`, animations: 'disabled' });
  console.log('PASS: Bank with two bots: they take their turns and are labelled on the TV and phone');

  // 5. An unsupported game sets them aside with a clear note on the TV.
  await api(path + '/end-game', host, { game: (await api(path, host)).game, confirm: true });
  lobby = await api(path, host);
  await api(path + '/configure', host, { mode: 'bluff', category: 'mixed', format: 'choice', count: 3, seconds: 0, game: lobby.game, lobbyVersion: lobby.lobbyVersion });
  await openMore(tv);
  await tv.locator('.computer-players-note').waitFor({ timeout: 15_000 });
  assert.match(await tv.locator('.computer-players-note').innerText(), /sit out/);
  assert.equal(await tv.locator('[data-action="computer-add"]').count(), 0, 'no add control for Spot the Bluff');
  console.log('PASS: Spot the Bluff sets the bots aside, with a note and no add control');

  // ---- Phase 2 ----
  const advanceAs = (state, key = host) => fetch(site + '/api/rooms' + path + '/advance', { method: 'POST', headers: { 'content-type': 'application/json', 'x-game-key': key }, body: JSON.stringify({ game: state.game, phase: state.phase, index: state.index }) });
  const post = (route, key, body) => fetch(site + '/api/rooms' + path + route, { method: 'POST', headers: { 'content-type': 'application/json', 'x-game-key': key }, body: JSON.stringify(body) });
  const configure = async settings => {
    let current = await api(path, host);
    if (!['lobby', 'finished'].includes(current.phase)) { await api(path + '/end-game', host, { game: current.game, confirm: true }); current = await api(path, host); }
    if (current.phase === 'finished') await api(path + '/rematch', host, { ...settings, game: current.game });
    else await api(path + '/configure', host, { ...settings, game: current.game, lobbyVersion: current.lobbyVersion });
    const ready = await api(path, host);
    assert.equal(ready.playerCount, 3, settings.mode + ': the bots come back from the bench');
    await api(path + '/advance', host, { game: ready.game, phase: 'lobby', index: 0, lobbyVersion: ready.lobbyVersion });
  };

  // The Fire TV remote: arrow keys until the wanted button has focus, then OK (Enter). Returns false if unreachable.
  const remotePress = async (selector, keys = ['ArrowDown', 'ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowDown']) => {
    const focusedOn = () => tv.evaluate(css => Boolean(document.activeElement?.matches?.(css)), selector);
    for (const key of keys) {
      if (await focusedOn()) break;
      await tv.keyboard.press(key);
      await tv.waitForTimeout(120);
    }
    if (!await focusedOn()) return false;
    await tv.keyboard.press('Enter');
    return true;
  };
  let remoteMoves = 0;

  // 6. More or Less: Ada votes by tapping on her 320px phone; the bots vote by themselves.
  await configure({ mode: 'moreless', moreLessStyle: 'points', category: 'mixed', format: 'choice', count: 3, seconds: 0 });
  let shotVote = false, shotReveal = false;
  for (let step = 0; step < 300; step++) {
    const state = await api(path, ada);
    if (state.phase === 'finished') break;
    if (state.phase === 'moreless-vote' && !state.party.locked) {
      const option = phone.locator('[data-action="moreless-vote"]').first();
      await option.waitFor({ timeout: 10_000 });
      if (!shotVote) { await noSideScroll(phone, '320px More or Less vote'); await phone.screenshot({ path: `${output}/computer-players-phone-moreless-320.png`, animations: 'disabled' }); shotVote = true; }
      await option.click().catch(() => {});
    } else if (state.phase === 'moreless-reveal') {
      if (!shotReveal) {
        assert.equal(state.party.counts[0] + state.party.counts[1], 3, 'the two bots voted alongside Ada');
        await tv.locator('[data-phase="moreless-reveal"], .moreless-reveal, [data-action="advance"]').first().waitFor({ timeout: 10_000 }).catch(() => {});
        await tv.waitForTimeout(800);
        await noSideScroll(tv, 'TV More or Less reveal');
        await tv.screenshot({ path: `${output}/computer-players-tv-moreless-reveal.png`, animations: 'disabled' });
        shotReveal = true;
      }
      // The TV moves the reveal on with the remote.
      if (await remotePress('[data-action="advance"]')) { remoteMoves++; await until(async () => (await api(path, host)).phase !== 'moreless-reveal' || (await api(path, host)).index !== state.index, 'the remote to move on', 5000).catch(() => advanceAs(state)); }
      else await advanceAs(state);
    }
    await wait(200);
  }
  assert.equal((await api(path, host)).phase, 'finished', 'More or Less finished');
  assert.ok(shotVote && shotReveal);
  console.log('PASS: More or Less with two bots: Ada taps her vote at 320px, the bots vote, the match finishes');

  // 7. Grid Gambit: the TV says whose move it is, and that it is a computer player's; Ada takes her own turns on her phone.
  await configure({ mode: 'gridgambit', category: 'mixed', format: 'choice', count: 36, seconds: 0 });
  let botPick = false, botReveal = false, ownTurn = false;
  for (let step = 0; step < 600 && !(botPick && botReveal && ownTurn); step++) {
    const state = await api(path, ada);
    const party = state.party;
    const botTurn = botIds.has(party.active.id);
    if (state.phase === 'grid-pick' && botTurn && !botPick) {
      const intro = tv.locator('.gg-board-intro');
      await intro.waitFor({ timeout: 5000 }).catch(() => {});
      if (await intro.count() && await intro.locator('h1', { hasText: party.active.name + '’s move' }).isVisible()) {
        assert.ok(await tv.locator('.gg-board-intro .computer-tag').isVisible(), 'the TV labels the bot whose turn it is');
        await noSideScroll(tv, 'TV Grid Gambit bot turn');
        await tv.screenshot({ path: `${output}/computer-players-tv-grid-bot-turn.png`, animations: 'disabled' });
        botPick = true;
      }
    } else if (state.phase === 'grid-pick' && party.isActive) {
      const topic = phone.locator('[data-action="grid-topic"]:not([disabled])').first();
      await topic.waitFor({ timeout: 10_000 });
      if (!ownTurn) { await noSideScroll(phone, '320px Grid Gambit board'); await phone.screenshot({ path: `${output}/computer-players-phone-grid-320.png`, animations: 'disabled' }); ownTurn = true; }
      await topic.click();
      await phone.locator('[data-action="grid-pick"]:not([disabled])').first().click();
    } else if (state.phase === 'grid-question' && party.isActive) {
      await phone.locator('[data-action="grid-answer"]').first().click({ timeout: 10_000 }).catch(() => {});
    } else if (state.phase === 'grid-reveal') {
      if (botTurn && !botReveal) {
        await tv.locator('[data-gg-verdict]').waitFor({ timeout: 10_000 });
        await tv.waitForTimeout(600);
        await tv.screenshot({ path: `${output}/computer-players-tv-grid-bot-reveal.png`, animations: 'disabled' });
        botReveal = true;
      }
      if (await remotePress('[data-action="advance"]')) { remoteMoves++; await until(async () => { const now = await api(path, host); return now.phase !== 'grid-reveal' || now.party.turn !== party.turn; }, 'the remote to move on', 5000).catch(() => advanceAs(state)); }
      else await advanceAs(state);
    }
    await wait(200);
  }
  assert.ok(botPick && botReveal && ownTurn, 'a bot chose and answered a square, and Ada took her own turn');
  assert.ok(remoteMoves >= 2, 'the TV moved More or Less and Grid Gambit reveals on with the D-pad (' + remoteMoves + ')');
  console.log('PASS: Grid Gambit: bot turns are labelled on the TV and play themselves; Ada plays hers on the phone');

  // 8. So Close: bot guesses appear on the TV's live board with robot faces; Ada's phone never sees them.
  await configure({ mode: 'soclose', category: 'mixed', count: 5, seconds: 30, autoReveal: false });
  await until(async () => (await api(path, host)).phase === 'question', 'the So Close question');
  const board = await until(async () => { const state = await api(path, host); return (state.liveGuesses?.rows ?? []).filter(row => botIds.has(row.id) && row.locked).length === 2 && state; }, 'both bots to lock in a guess', 30_000);
  assert.equal((await api(path, ada)).liveGuesses, undefined, 'Ada\'s phone gets no live guesses');
  await tv.locator('[data-live-guesses] img.player-avatar').first().waitFor({ timeout: 10_000 });
  await noSideScroll(tv, 'TV So Close live board');
  await tv.screenshot({ path: `${output}/computer-players-tv-soclose-live.png`, animations: 'disabled' });
  assert.ok(board.liveGuesses.rows.every(row => Number.isSafeInteger(row.value)));
  console.log('PASS: So Close: the bots\' guesses show on the TV\'s live board, never on the phone');

  assert.deepEqual(errors, [], 'no page errors');
} catch (error) {
  console.error(serverLog.slice(-2000));
  throw error;
} finally {
  await browser.close();
  stopServer();
}
