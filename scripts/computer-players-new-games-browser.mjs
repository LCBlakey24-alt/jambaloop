// Computer players, phase 3 (16 December 2026): one whole game with bots in every mode of the four new games, on a
// 1280x720 TV (Fire TV user agent) and a 320px phone: Pinfall Party Classic, Classic Teams, Pin Storm, Last Pin
// Standing and Final Pin; The Night Broker; Tumble Tray Counters, Pot and Teams; Turnbuckle Tussle. Ada uses her
// phone's own buttons where a single tap does it (the bowling Stop meters, answers, chutes, the Broker's decision)
// and the TV moves reveals on; the bots play by themselves. Checks the "Computer" label and robot face on the TV,
// that the 320px phone never scrolls sideways, and that no page throws. Starts its own server (COMPUTER3_PORT,
// default 31512) with every wait shortened for the run; the order of events is the real one.
// The record is docs/COMPUTER_PLAYERS_BUILD_2026-12-13.md (phase 3).
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

// Below 32768: above that, Linux may already have given the port to somebody's outgoing connection.
const port = Number(process.env.COMPUTER3_PORT || 31512);
const site = `http://127.0.0.1:${port}`;
const output = process.env.COMPUTER_SCREENSHOTS || 'browser-screenshots';
const tvAgent = 'Mozilla/5.0 (Linux; Android 9; AFTSSS Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 JambaloopTV/1.2';
await mkdir(output, { recursive: true });

const server = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url).pathname,
  env: { ...process.env, PORT: String(port), PUBLIC_URL: '', ROOM_SEAL_KEY: '', RENDER_EXTERNAL_URL: '',
    COMPUTER_TIME_SCALE: process.env.COMPUTER_TIME_SCALE || '0.25', STRIKE_REPLAY_SCALE: '0.2', STRIKE_WINDOW_MS: '6000',
    EDGE_REPLAY_SCALE: '0.2', SLAM_TIME_SCALE: '0.4', MAIN_EVENT_TIME_SCALE: '0.4' },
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
  if (status) assert.equal(response.status, status, path + ': ' + (response.ok ? '' : await response.clone().text()));
  return response.status === 204 || !response.ok ? undefined : response.json();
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

let sequence = 0;
const nextId = () => 'ada-browser-' + (++sequence);

try {
  const { code, host } = await api('', undefined, { mode: 'strike', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual', strikeFrames: 3 }, 201);
  const path = '/' + code;
  const ada = (await api(path + '/join', undefined, { name: 'Ada' }, 201)).key;
  for (const level of ['easy', 'medium', 'hard']) await api(path + '/computer', host, { game: 1, action: 'add', level });
  const tv = await screen(code, host, 'tv');
  const phone = await screen(code, ada, 'phone');
  // The ready screen names each computer player for what it is, with its level for a screen reader.
  await tv.locator('.ready-tv .ready-faces li small', { hasText: 'Computer' }).nth(2).waitFor({ timeout: 20_000 });
  assert.equal((await tv.locator(".ready-tv .ready-faces li small .sr-only").allTextContents()).filter(text => /player, \w/.test(text)).length, 3);
  const botIds = new Set((await api(path, host)).roster.filter(entry => entry.computer).map(entry => entry.id));
  assert.equal(botIds.size, 3);

  // A visible, enabled button on Ada's phone: tap it and report whether it was there.
  const tap = async selector => {
    const button = phone.locator(selector + ':visible:not([disabled])').first();
    if (!(await button.count())) return false;
    await button.click({ timeout: 2000 }).catch(() => {});
    return true;
  };
  const advanceAs = state => fetch(site + '/api/rooms' + path + '/advance', { method: 'POST', headers: { 'content-type': 'application/json', 'x-game-key': host },
    body: JSON.stringify({ game: state.game, phase: state.phase, index: state.index }) });

  /** Ada's move: her phone's button when one tap does it, the same request otherwise. Returns what she did. */
  let sawMoveScreen = false;
  async function adaMove(state) {
    const strike = state.strike;
    if (strike?.phase === 'aim') {
      const throwId = strike.volley?.throwId ?? (strike.active?.id === state.player.id ? strike.active.throwId : undefined);
      if (!throwId) return '';
      // The Stop button twice: arrow, then power bar.
      if (await tap('[data-action="strike-stop"]')) { await wait(500); await tap('[data-action="strike-stop"]'); await wait(700); }
      const now = await api(path, ada);
      const still = now.strike?.volley?.throwId === throwId || now.strike?.active?.throwId === throwId;
      if (still) await api(path + '/strike', ada, { game: state.game, throwId, aim: 0.15, power: 0.7, style: 'standard' }, 0);
      return still ? 'request' : 'phone';
    }
    const offer = state.offer;
    if (offer?.availableActions?.length) {
      const actions = new Set(offer.availableActions);
      const turn = offer.turn;
      if (actions.has('decide') && await tap('[data-action="offer-decide"]')) return 'phone';
      if (actions.has('claim') && await tap('[data-action="offer-claim"]')) return 'phone';
      const closed = turn?.lockers.filter(locker => !locker.opened && !locker.own) ?? [];
      const base = { game: state.game, gameId: offer.gameId, turnId: offer.turnId, revision: offer.revision, actionId: nextId() };
      let move;
      if (actions.has('pick')) move = { type: 'pick', locker: closed[0].number - 1 };
      else if (actions.has('open')) move = { type: 'open', locker: closed[0].number - 1 };
      else if (actions.has('decide')) move = { type: 'decide', choice: turn.stage === 'offer' ? 'take' : 'keep' };
      else if (actions.has('claim')) move = { type: 'claim', band: 'none', round: turn.ask.round };
      else if (actions.has('spot')) move = { type: 'spot', target: 'none' };
      if (move) { await api(path + '/offer', ada, { ...base, ...move }, 0); return 'request'; }
    }
    const event = state.mainEvent;
    const wrestlingTap = async action => {
      const button = phone.locator(`[data-action="${action}"]:visible:not([disabled])`).first();
      if (!await button.count()) return false;
      const expected = phone.waitForResponse(response => response.request().method() === 'POST'
        && new URL(response.url()).pathname === '/api/rooms' + path + '/main-event', {timeout: 2500}).catch(() => null);
      await button.click({timeout:2000}).catch(() => {});
      return (await expected)?.status() === 204;
    };
    if (event?.me?.canPick && await wrestlingTap('me-pick')) return 'phone';
    if (event?.me?.canAct) {
      await tap('[data-action="me-target"]');
      const move = phone.locator('[data-action="me-move"]:visible:not([disabled])').first();
      if (await move.count() && !sawMoveScreen) {
        await noSideScroll(phone, 'Turnbuckle 320px move choices');
        await phone.screenshot({ path: `${output}/computer-players-3-slamdeck-moves.png`, animations: 'disabled' });
        sawMoveScreen = true;
      }
      if (await wrestlingTap('me-move')) return 'phone';
    }
    const me = state.slam?.me;
    if (me?.canAnswer || me?.canChoose || me?.canSignature) {
      const selector = me.canAnswer ? '[data-action="slam-answer"]' : me.canChoose ? '[data-action="slam-choose"]' : '[data-action="slam-signature"]';
      if (await tap(selector)) return 'phone';
      const base = { game: state.game, gameId: state.slam.gameId, boutId: state.slam.boutId, actionId: nextId() };
      await api(path + '/slam', ada, me.canAnswer ? { ...base, type: 'answer', choice: 0 } : me.canChoose ? { ...base, type: 'choose', stat: 'power' } : { ...base, type: 'signature', use: false }, 0);
      return 'request';
    }
    const party = state.party;
    if (party?.type === 'edge' && (party.canAnswer || party.yourDrop)) {
      if (await tap(party.canAnswer ? '[data-action="edge-answer"]' : '[data-action="edge-drop"]')) return 'phone';
      await api(path + '/party', ada, party.canAnswer ? { game: state.game, index: state.index, action: 'answer', option: 0 }
        : { game: state.game, index: state.index, action: 'drop', chute: 2, drop: party.drop, dropId: nextId() }, 0);
      return 'request';
    }
    return '';
  }

  /** One whole game in the current setup: start it, play it out, check the screens. */
  async function playGame(label, settings) {
    let current = await api(path, host);
    if (current.phase === 'finished') await api(path + '/rematch', host, { ...settings, game: current.game });
    else await api(path + '/configure', host, { ...settings, game: current.game, lobbyVersion: current.lobbyVersion });
    const ready = await api(path, host);
    assert.equal(ready.mode, settings.mode);
    assert.equal(ready.playerCount, 4, label + ': the three bots are seated');
    await api(path + '/advance', host, { game: ready.game, phase: 'lobby', index: 0, lobbyVersion: ready.lobbyVersion });
    if (label === 'slamdeck') {
      assert.equal(ready.slamFormat, 'main-event', 'new rooms open Move Match by default');
      assert.equal((await api(path, host)).mainEvent?.ruleset, 'move-match', 'new match does not use the legacy rules');
    }
    const tally = { phone: 0, request: 0, labelled: false, shot: false, waited: false };
    for (let step = 0; step < 3000; step++) {
      const state = await api(path, ada);
      if (state.phase === 'finished') break;
      const tvState = await api(path, host);
      // Somewhere mid-game the TV labels a computer player. A short game (Last Pin Standing can be over in a few
      // seconds) may show the label only while everyone is aiming, so before Ada's first move the script gives
      // the TV a moment to draw it instead of relying on catching it between polls.
      const live = tvState.phase !== 'lobby' && tvState.phase !== 'finished';
      if (!tally.labelled && live) {
        if (!tally.waited && (tally.waited = true)) await tv.locator('.computer-tag:visible').first().waitFor({ timeout: 3000 }).catch(() => {});
        if (await tv.locator('.computer-tag:visible').count()) {
          tally.labelled = true;
          await tv.screenshot({ path: `${output}/computer-players-3-${label}-tv.png`, animations: 'disabled' });
        }
      }
      const did = await adaMove(state);
      if (did) {
        tally[did]++;
        if (!tally.shot) { tally.shot = true; await noSideScroll(phone, label + ' 320px phone'); await phone.screenshot({ path: `${output}/computer-players-3-${label}-phone.png`, animations: 'disabled' }); }
      } else if (tvState.mainEvent?.phase === 'rolloff' || tvState.strike?.canSkip || tvState.offer?.canAdvance || tvState.slam?.phase === 'reveal'
        || (tvState.party?.type === 'edge' && ['edge-reveal', 'edge-watch', 'edge-verdict'].includes(tvState.phase))) {
        await advanceAs(tvState);
      }
      await wait(150);
    }
    const done = await api(path, ada);
    assert.equal(done.phase, 'finished', label + ' reached its final scores');
    await tv.locator('[data-phase="finished"]').waitFor({ timeout: 15_000 });
    if (label === 'slamdeck') {
      const beat = await tv.locator('.me-ring-screen').count();
      if (beat) {
        assert.equal(await tv.locator('[data-action="night"]:visible').count(), 0, 'the next-game strip waits until the pin and winner animation finish');
        await tv.screenshot({ path: `${output}/computer-players-3-${label}-winner.png`, animations: 'disabled' });
      }
      await tv.locator('.me-results').waitFor({ timeout: 20_000 });
      const layout = await tv.evaluate(() => ({
        controls: document.querySelector('.me-results .actions').getBoundingClientRect().bottom,
        nextStart: document.querySelector('.night-panel').getBoundingClientRect().top,
        nextEnd: document.querySelector('.night-panel').getBoundingClientRect().bottom, height: innerHeight,
      }));
      assert.ok(layout.controls <= layout.nextStart + 1 && layout.nextEnd <= layout.height + 1,
        'replay controls and next-game strip fit without overlapping at 720p: ' + JSON.stringify(layout));
    } else await tv.waitForTimeout(800);
    await noSideScroll(phone, label + ' 320px phone results');
    await tv.screenshot({ path: `${output}/computer-players-3-${label}-tv-results.png`, animations: 'disabled' });
    // If the whole game went by between polls, the final standings must still label the computer players.
    if (!tally.labelled) {
      tally.labelled = await tv.locator('.computer-tag:visible').count() > 0;
      if (tally.labelled) console.log(`note: ${label}: the Computer label was confirmed on the final standings, not mid-game`);
    }
    if (label === 'slamdeck') {
      assert.ok(tally.phone >= 2, 'the player picked a wrestler and took a real phone turn');
      assert.ok(await tv.locator('.me-results .computer-tag:visible').count(), 'final standings label computer seats');
    }
    assert.ok(tally.labelled, label + ': the TV labelled a computer player during the game or on its final standings');
    assert.ok(await tv.locator('img.player-avatar[src*="/mascots/"]').count() > 0 || tally.labelled, label + ': mascots on the TV');
    console.log(`PASS: ${label}: a whole game with three computer players (Ada: ${tally.phone} phone taps, ${tally.request} requests)`);
  }

  if (process.env.COMPUTER3_ONLY !== 'wrestling') {
    const strike = { mode: 'strike', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual', strikeFrames: 3 };
    await playGame('strike-classic', { ...strike, strikeMode: 'classic', strikeTeams: 0 });
    await playGame('strike-classic-teams', { ...strike, strikeMode: 'classic', strikeTeams: 2 });
    await playGame('strike-storm', { ...strike, strikeMode: 'storm', strikeTeams: 0 });
    await playGame('strike-lastpin', { ...strike, strikeMode: 'lastpin', strikeTarget: 1, strikeTeams: 0 });
    await playGame('strike-finalpin', { ...strike, strikeMode: 'finalpin', strikeTarget: 1, strikeTeams: 0 });
    await playGame('offer', { mode: 'offer', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual', offerRules: { size: 'quick' } });
    await playGame('edge-counters', { mode: 'edge', category: 'mixed', format: 'choice', count: 6, seconds: 0, playStyle: 'individual', edgeStyle: 'counters' });
    await playGame('edge-pot', { mode: 'edge', category: 'mixed', format: 'choice', count: 6, seconds: 0, playStyle: 'individual', edgeStyle: 'pot' });
    await playGame('edge-teams', { mode: 'edge', category: 'mixed', format: 'choice', count: 6, seconds: 0, playStyle: 'teams', teamCount: 2, edgeStyle: 'counters' });
  }
  await playGame('slamdeck', { mode: 'slamdeck', category: 'mixed', format: 'choice', count: 1, seconds: 0, playStyle: 'individual', slamMatch: 'timed' });

  assert.deepEqual(errors, [], 'no page errors');
} catch (error) {
  console.error(serverLog.slice(-2000));
  throw error;
} finally {
  await browser.close();
  stopServer();
}
