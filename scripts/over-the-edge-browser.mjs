// Tumble Tray end to end: three players play a six-question game to the final scores on a 1280×720 TV,
// one phone at 320px portrait and one in landscape (the third answers through the API). It checks the answer key
// and the tray seed stay off every screen until the reveal, that only the dropper gets chute buttons, that the TV's
// tray replays a drop and lands on the stored result, the TV remote (D-pad) moves the show on, and a reduced-motion
// TV draws the flat tray with the result shown at once. Then an idle dropper is dropped for when the visible drop
// timer runs out, and nine players in three teams play a whole game (team tallies, team badges, rotating droppers).
// Last, Pot mode (15 December 2026): the TV switches the room to Pot in the settings form, then three players take
// turns to drop three counters each and answer for the pot on a Fire TV (D-pad), a 320px phone, a landscape phone
// and a reduced-motion 320px phone: a banked pot, a missed pot whose counters go back on the tray, and a pot timer
// that runs out; play-along guesses stay private; no answer key or seed before the verdict.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {makeQuestions, choiceRowsForAudit} from '../questions.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
await mkdir('browser-screenshots', {recursive: true});
const shot = (page, name) => page.screenshot({path: `browser-screenshots/over-the-edge-${name}.png`});
const errors = [];
try {
  const api = await browser.newContext();
  const created = await api.request.post(site + '/api/rooms', {data: {mode: 'edge', category: 'mixed', count: 6, seconds: 0, playStyle: 'individual'}});
  assert.equal(created.status(), 201, await created.text());
  const {code, host} = await created.json();
  const players = [];
  for (const name of ['Maya', 'Oliver', 'Priya']) {
    const joined = await api.request.post(`${site}/api/rooms/${code}/join`, {data: {name}});
    assert.equal(joined.status(), 201, await joined.text());
    players.push({name, ...await joined.json()});
  }
  const [maya, oliver, priya] = players;
  const snap = async key => (await api.request.get(`${site}/api/rooms/${code}`, {headers: {'x-game-key': key}})).json();
  for (const player of players) player.id = (await snap(player.key)).player.id;
  assert.ok(players.every(player => player.id), 'each player has an id');
  const raw = async key => (await api.request.get(`${site}/api/rooms/${code}`, {headers: {'x-game-key': key}})).text();
  const advance = async () => {
    const s = await snap(host);
    const r = await api.request.post(`${site}/api/rooms/${code}/advance`, {headers: {'x-game-key': host}, data: {game: s.game, phase: s.phase, index: s.index, lobbyVersion: s.lobbyVersion}});
    assert.ok(r.ok(), await r.text());
  };
  const party = async (key, data) => {
    const s = await snap(key);
    return api.request.post(`${site}/api/rooms/${code}/party`, {headers: {'x-game-key': key}, data: {game: s.game, index: s.index, ...data}});
  };
  const open = async (key, isHost, options) => {
    const context = await browser.newContext(options);
    await context.addInitScript(({code, key, isHost}) => sessionStorage.setItem('quizmas-session', JSON.stringify({code, key, host: isHost})), {code, key, isHost});
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(site, {waitUntil: 'domcontentloaded'});
    return page;
  };
  // The TV is a TV stick's browser (no touchscreen, a remote's arrow keys): it lays the page out at 1280×720.
  const fireAgent = 'Mozilla/5.0 (Linux; Android 9; AFTKA Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 Chrome/120.0.6099.230 Safari/537.36';
  const tv = await open(host, true, {viewport: {width: 960, height: 540}, deviceScaleFactor: 4 / 3, isMobile: true, hasTouch: false, userAgent: fireAgent});
  const portrait = await open(maya.key, false, {viewport: {width: 320, height: 568}, isMobile: true, hasTouch: true});
  const landscape = await open(oliver.key, false, {viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true});
  await tv.locator('.game.host-screen').waitFor({timeout: 15000});
  await tv.waitForFunction(() => innerWidth >= 1200, null, {timeout: 5000});
  assert.deepEqual(await tv.evaluate(() => [innerWidth, innerHeight >= 700]), [1280, true], 'the TV lays out at 1280×720');
  await advance();
  const phase = page => page.evaluate(() => document.querySelector('.edge-game')?.dataset.edge);
  const waitPhase = (page, name) => page.locator(`.edge-game[data-edge="${name}"]`).waitFor({timeout: 20000});
  await waitPhase(tv, 'question');
  const noSideways = async (page, label) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), label + ': no sideways scroll');

  let round = 0, watchedOne = false, dpadDone = false, drops = 0;
  while (true) {
    const state = await snap(host);
    if (state.phase === 'finished') break;
    if (state.phase === 'edge-question') {
      // The key is off the TV and every phone until the reveal; the tray's seed never leaves the server.
      for (const key of [host, maya.key, priya.key]) {
        const body = await raw(key);
        assert.ok(!/"correct"/.test(body), 'no answer key while the question is open');
        assert.ok(!/"[^"]*seed[^"]*"\s*:/i.test(body), 'the tray seed never leaves the server'); // a field, not an answer such as "Seeds"
      }
      await portrait.locator('.edge-answer').first().waitFor({timeout: 15000});
      await landscape.locator('.edge-answer').first().waitFor({timeout: 15000});
      if (round === 0) {
        assert.equal(await portrait.locator('.edge-answer').count(), 4);
        const height = await portrait.locator('.edge-answer').first().evaluate(el => el.getBoundingClientRect().height);
        assert.ok(height >= 56, 'thumb-sized answers at 320px: ' + height);
        await noSideways(portrait, '320px question');
        await noSideways(landscape, 'landscape question');
        await shot(tv, 'question-tv');
        await shot(portrait, 'question-phone-320');
        await shot(landscape, 'question-phone-landscape');
        assert.ok(await tv.locator('.edge-stage canvas').count() >= 1, 'the TV draws the tray under the question');
      }
      await portrait.locator('.edge-answer').nth(round % 4).click();
      await portrait.locator('.edge-locked').waitFor({timeout: 10000});
      await landscape.locator('.edge-answer').nth((round + 1) % 4).click();
      const answer = (await snap(priya.key)).party;
      assert.ok((await party(priya.key, {action: 'answer', option: (round + 2) % 4})).ok());
      assert.equal(answer.correct, undefined);
      await waitPhase(tv, 'reveal');
      continue;
    }
    if (state.phase === 'edge-reveal') {
      assert.equal(typeof state.party.correct, 'number', 'the reveal carries the answer');
      await tv.locator('.edge-options li[data-correct="true"]').waitFor({timeout: 10000});
      await portrait.locator('.edge-verdict').waitFor({timeout: 10000});
      if (round === 0) { await shot(tv, 'reveal-tv'); await shot(portrait, 'reveal-phone-320'); }
      if (!dpadDone) {
        // The TV remote: arrow keys reach the main button and OK presses it.
        await tv.locator('.edge-actions [data-action="advance"]').waitFor();
        let onButton = false;
        for (let press = 0; press < 12 && !onButton; press++) {
          await tv.keyboard.press(press < 6 ? 'ArrowDown' : 'Tab');
          onButton = await tv.evaluate(() => document.activeElement?.dataset.action === 'advance');
        }
        assert.ok(onButton, 'the D-pad reaches the main button');
        const ring = await tv.evaluate(() => getComputedStyle(document.activeElement).outlineWidth);
        assert.notEqual(ring, '0px', 'with a visible focus ring');
        await tv.keyboard.press('Enter');
        dpadDone = true;
        console.log('PASS: the TV remote reaches and presses the main button');
      } else await advance();
      round++;
      await tv.waitForFunction(() => document.querySelector('.edge-game')?.dataset.edge !== 'reveal', null, {timeout: 10000});
      continue;
    }
    if (state.phase === 'edge-drop') {
      const dropper = players.find(player => player.id === state.party.dropper.id);
      const phone = dropper === maya ? portrait : dropper === oliver ? landscape : undefined;
      const other = dropper === maya ? landscape : portrait;
      await waitPhase(tv, 'drop');
      assert.equal(await other.locator('.edge-chute').count(), 0, 'only the dropper has chute buttons');
      const dropperState = await snap(dropper.key);
      assert.equal(dropperState.party.tray, undefined, 'phones never get the tray’s full state');
      assert.equal(dropperState.party.yourDrop, true);
      // A drop sent for someone else is refused.
      const stranger = players.find(player => player !== dropper);
      assert.equal((await party(stranger.key, {action: 'drop', chute: 1, drop: state.party.drop, dropId: 'stranger-' + drops})).status(), 403);
      if (phone) {
        await phone.locator('.edge-chute').first().waitFor({timeout: 10000});
        assert.equal(await phone.locator('.edge-chute').count(), 4);
        const box = await phone.locator('.edge-chute').first().boundingBox();
        assert.ok(box.height >= 72, 'chute buttons are at least 72px: ' + box.height);
        await noSideways(phone, 'chute choice');
        if (!watchedOne) await shot(phone, phone === portrait ? 'drop-phone-320' : 'drop-phone-landscape');
        if (!watchedOne) await shot(tv, 'drop-tv');
        await phone.locator(`.edge-chute[data-chute="${(drops % 4) + 1}"]`).click();
      } else {
        assert.ok((await party(dropper.key, {action: 'drop', chute: (drops % 4) + 1, drop: state.party.drop, dropId: 'priya-drop-' + drops})).ok());
      }
      drops++;
      await waitPhase(tv, 'watch');
      if (!watchedOne) {
        // Watch one replay right through: the TV pushes, then lands on the server's stored tray with the tally.
        const watch = (await snap(host)).party.replay;
        assert.ok(watch.before && watch.landing, 'the TV gets the tray before the drop and the landing point');
        assert.equal((await snap(maya.key)).party.replay?.before, undefined, 'phones never get the replay tray');
        await tv.waitForTimeout(Math.min(1500, watch.lead + 400));
        await shot(tv, 'replay-tv');
        // A slow CI machine can draw the replay slower than real time, so allow generous slack beyond its length.
        await tv.locator('[data-edge-tally]:not([hidden])').waitFor({timeout: watch.lead + watch.run + 15000});
        await shot(tv, 'replay-result-tv');
        await portrait.locator('.edge-phone-result, .edge-verdict, .edge-chute').first().waitFor({timeout: 5000}).catch(() => {});
        await shot(portrait, 'watch-phone-320');
        console.log('PASS: the TV replays a drop with the ' + await tv.locator('.edge-stage').getAttribute('data-edge-renderer') + ' tray and shows its tally');
        watchedOne = true;
      }
      // Skip the rest of the replay (or let it finish on its own).
      const now = await snap(host);
      if (now.phase === 'edge-watch') await advance();
      await tv.waitForFunction(() => document.querySelector('.edge-game')?.dataset.edge !== 'watch', null, {timeout: 15000});
      continue;
    }
    if (state.phase === 'edge-watch') { await advance(); continue; }
    throw new Error('Unexpected phase ' + state.phase);
  }
  await tv.locator('.edge-finished').waitFor({timeout: 15000});
  await portrait.locator('.edge-finished').waitFor({timeout: 15000});
  const final = await snap(host);
  assert.equal(final.party.rounds, 6);
  assert.ok(final.party.winners.length >= 1, 'the game names a winner');
  const total = final.party.scores.reduce((sum, row) => sum + row.points, 0);
  assert.ok(final.party.scores.every(row => Number.isInteger(row.points) && row.points >= 0));
  await shot(tv, 'finished-tv');
  await shot(portrait, 'finished-phone-320');
  await shot(landscape, 'finished-phone-landscape');
  console.log(`PASS: three players played six questions to the end (${drops} drops, ${total} points between them)`);

  // A reduced-motion TV: the flat tray, and the result straight away.
  const quietCreated = await api.request.post(site + '/api/rooms', {data: {mode: 'edge', category: 'mixed', count: 6, seconds: 0, playStyle: 'individual'}});
  const quiet = await quietCreated.json();
  // Four players who each pick a different option: exactly one of them is right, so someone always drops.
  const quietPlayers = [];
  for (const name of ['Sam', 'Ada', 'Ben', 'Cat']) quietPlayers.push(await (await api.request.post(`${site}/api/rooms/${quiet.code}/join`, {data: {name}})).json());
  const quietSnap = async key => (await api.request.get(`${site}/api/rooms/${quiet.code}`, {headers: {'x-game-key': key}})).json();
  const quietPost = async (key, path, data) => {
    const s = await quietSnap(key);
    const r = await api.request.post(`${site}/api/rooms/${quiet.code}/${path}`, {headers: {'x-game-key': key}, data: {game: s.game, phase: s.phase, index: s.index, lobbyVersion: s.lobbyVersion, ...data}});
    assert.ok(r.ok(), await r.text());
  };
  const calmContext = await browser.newContext({viewport: {width: 1280, height: 720}, reducedMotion: 'reduce'});
  await calmContext.addInitScript(({code, key}) => sessionStorage.setItem('quizmas-session', JSON.stringify({code, key, host: true})), {code: quiet.code, key: quiet.host});
  const calm = await calmContext.newPage();
  calm.on('pageerror', error => errors.push(error.message));
  await calm.goto(site, {waitUntil: 'domcontentloaded'});
  await calm.locator('.game.host-screen').waitFor({timeout: 15000});
  await quietPost(quiet.host, 'advance');
  for (const [option, player] of quietPlayers.entries()) await quietPost(player.key, 'party', {action: 'answer', option});
  await quietPost(quiet.host, 'advance');
  const dropping = (await quietSnap(quiet.host)).party.dropper.id;
  let quietPlayer;
  for (const player of quietPlayers) if ((await quietSnap(player.key)).player.id === dropping) quietPlayer = player;
  await calm.locator('.edge-game[data-edge="drop"] .edge-stage[data-edge-renderer="flat"]').waitFor({timeout: 10000});
  const drop = (await quietSnap(quiet.host)).party.drop;
  await quietPost(quietPlayer.key, 'party', {action: 'drop', chute: 2, drop, dropId: 'calm-drop-1'});
  await calm.locator('.edge-game[data-edge="watch"] [data-edge-tally]:not([hidden])').waitFor({timeout: 3000});
  assert.equal(await calm.locator('.edge-stage').getAttribute('data-edge-renderer'), 'flat');
  await shot(calm, 'reduced-motion-tv');
  console.log('PASS: a reduced-motion TV draws the flat tray and shows the drop’s result at once');

  // The drop timer: a dropper who stays idle is dropped for when the visible countdown runs out (15 s here, the
  // shortest setting; the default is 20). Both the TV and the dropper's 320px phone show the countdown.
  const fire = {viewport: {width: 960, height: 540}, deviceScaleFactor: 4 / 3, isMobile: true, hasTouch: false, userAgent: fireAgent};
  const room = async (settings, names) => {
    const made = await api.request.post(site + '/api/rooms', {data: {mode: 'edge', category: 'mixed', count: 6, seconds: 0, ...settings}});
    assert.equal(made.status(), 201, await made.text());
    const info = await made.json();
    const seats = [];
    for (const name of names) {
      const joined = await (await api.request.post(`${site}/api/rooms/${info.code}/join`, {data: {name}})).json();
      seats.push({name, ...joined});
    }
    const get = async key => (await api.request.get(`${site}/api/rooms/${info.code}`, {headers: {'x-game-key': key}})).json();
    for (const seat of seats) seat.id = (await get(seat.key)).player.id;
    const post = async (key, path, data) => {
      const s = await get(key);
      return api.request.post(`${site}/api/rooms/${info.code}/${path}`, {headers: {'x-game-key': key}, data: {game: s.game, phase: s.phase, index: s.index, lobbyVersion: s.lobbyVersion, ...data}});
    };
    const page = async (key, isHost, options) => {
      const context = await browser.newContext(options);
      await context.addInitScript(({code, key, isHost}) => sessionStorage.setItem('quizmas-session', JSON.stringify({code, key, host: isHost})), {code: info.code, key, isHost});
      const view = await context.newPage();
      view.on('pageerror', error => errors.push(error.message));
      await view.goto(site, {waitUntil: 'domcontentloaded'});
      return view;
    };
    return {...info, seats, get, post, page};
  };
  const timed = await room({phaseTimers: {drop: 15}}, ['Ivy', 'Jon', 'Kit', 'Lou']);
  const timedTv = await timed.page(timed.host, true, fire);
  await timedTv.locator('.game.host-screen').waitFor({timeout: 15000});
  assert.ok((await timed.post(timed.host, 'advance')).ok());
  for (const [option, seat] of timed.seats.entries()) assert.ok((await timed.post(seat.key, 'party', {action: 'answer', option})).ok());
  assert.ok((await timed.post(timed.host, 'advance')).ok());
  const timedState = await timed.get(timed.host);
  assert.equal(timedState.phase, 'edge-drop');
  assert.equal(timedState.party.dropClock.seconds, 15);
  const idle = timed.seats.find(seat => seat.id === timedState.party.dropper.id);
  const idlePhone = await timed.page(idle.key, false, {viewport: {width: 320, height: 568}, isMobile: true, hasTouch: true});
  await idlePhone.locator('.edge-chute').first().waitFor({timeout: 10000});
  await idlePhone.locator('.edge-clock .timer').waitFor({timeout: 5000});
  await timedTv.locator('.edge-banner .edge-clock .timer').waitFor({timeout: 5000});
  await idlePhone.waitForFunction(() => /^\d+s$/.test(document.querySelector('.edge-clock .timer')?.textContent ?? ''), null, {timeout: 5000});
  const phoneClock = await idlePhone.locator('.edge-clock').innerText();
  assert.match(phoneClock, /If time runs out, your counter drops down chute 2/);
  assert.match(await timedTv.locator('.edge-banner').innerText(), /\d+s[\s\S]*chute 2/);
  await noSideways(idlePhone, 'drop timer at 320px');
  const chuteBox = await idlePhone.locator('.edge-chute').first().boundingBox();
  assert.ok(chuteBox.height >= 72 && chuteBox.y + chuteBox.height <= 568 + 400, 'chutes stay thumb-sized under the countdown');
  await shot(idlePhone, 'timer-phone-320');
  await shot(timedTv, 'timer-tv');
  // Nobody taps: the server drops for them by itself.
  await timedTv.locator('.edge-game[data-edge="watch"]').waitFor({timeout: 20000});
  assert.match(await timedTv.locator('.edge-banner').innerText(), /ran out of time: chute 2/);
  const autoReplay = (await timed.get(timed.host)).party.replay;
  assert.equal(autoReplay.auto, true);
  assert.equal(autoReplay.chute, 2);
  await idlePhone.locator('.edge-phone-result').waitFor({timeout: 10000});
  assert.match(await idlePhone.locator('.edge-phone-result').innerText(), /Time ran out, so it dropped down chute 2/);
  await shot(timedTv, 'timer-auto-tv');
  await shot(idlePhone, 'timer-auto-phone-320');
  console.log('PASS: an idle dropper is dropped for when the visible 15-second countdown runs out (TV and 320px phone)');

  // Teams: nine players in three teams play a whole six-question game on a Fire TV (D-pad), a 320px phone and a
  // landscape phone; the rest answer through the API.
  const names = ['Ana', 'Ben', 'Cy', 'Dee', 'Eli', 'Fay', 'Gus', 'Hal', 'Ida'];
  const squad = await room({playStyle: 'teams', teamCount: 3}, names);
  const teamTv = await squad.page(squad.host, true, fire);
  await teamTv.locator('.game.host-screen').waitFor({timeout: 15000});
  await teamTv.waitForFunction(() => innerWidth >= 1200, null, {timeout: 5000});
  assert.ok((await squad.post(squad.host, 'advance')).ok());
  const [ana, ben] = squad.seats;
  const anaPhone = await squad.page(ana.key, false, {viewport: {width: 320, height: 568}, isMobile: true, hasTouch: true});
  const benPhone = await squad.page(ben.key, false, {viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true});
  const phoneOf = seat => seat === ana ? anaPhone : seat === ben ? benPhone : undefined;
  await teamTv.locator('.edge-game[data-edge="question"]').waitFor({timeout: 15000});
  const startState = await squad.get(ana.key);
  assert.equal(startState.party.teamPlay, true);
  assert.equal(startState.party.teams.length, 3);
  assert.notEqual(startState.party.yourTeam.id, (await squad.get(ben.key)).party.yourTeam.id, 'Ana and Ben are on different teams');
  let teamRound = 0, teamDrops = 0, teamDpad = false;
  for (let guard = 0; guard < 400; guard++) {
    const state = await squad.get(squad.host);
    if (state.phase === 'finished') break;
    if (state.phase === 'edge-question') {
      await anaPhone.locator('.edge-answer').first().waitFor({timeout: 15000});
      await benPhone.locator('.edge-answer').first().waitFor({timeout: 15000});
      assert.equal(await anaPhone.locator('.edge-phone-head .edge-team').count(), 1, 'the phone shows its team');
      if (teamRound === 0) {
        assert.equal(await teamTv.locator('.edge-board .edge-team-row').count(), 3, 'the TV shows three team tallies');
        assert.match(await teamTv.locator('.edge-earn').innerText(), /team/i);
        await noSideways(anaPhone, 'teams question 320px');
        await noSideways(benPhone, 'teams question landscape');
        await shot(teamTv, 'teams-question-tv');
        await shot(anaPhone, 'teams-question-phone-320');
        await shot(benPhone, 'teams-question-phone-landscape');
      }
      // Each team (seats are dealt round-robin: team = seat % 3) answers as one, a different option per team, so
      // usually one team is right and earns two counters.
      await anaPhone.locator('.edge-answer').nth(teamRound % 4).click();
      await benPhone.locator('.edge-answer').nth((teamRound + 1) % 4).click();
      for (const [index, seat] of squad.seats.entries()) {
        if (seat === ana || seat === ben) continue;
        assert.ok((await squad.post(seat.key, 'party', {action: 'answer', option: (index % 3 + teamRound) % 4})).ok());
      }
      await teamTv.locator('.edge-game[data-edge="reveal"]').waitFor({timeout: 15000});
      continue;
    }
    if (state.phase === 'edge-reveal') {
      await anaPhone.locator('.edge-verdict').waitFor({timeout: 10000});
      assert.match(await anaPhone.locator('.edge-verdict').innerText(), /Team \w+: \d of \d right/);
      if (teamRound === 0) { await shot(teamTv, 'teams-reveal-tv'); await shot(anaPhone, 'teams-reveal-phone-320'); }
      if (!teamDpad) {
        await teamTv.locator('.edge-actions [data-action="advance"]').waitFor();
        let onButton = false;
        for (let press = 0; press < 12 && !onButton; press++) {
          await teamTv.keyboard.press(press < 6 ? 'ArrowDown' : 'Tab');
          onButton = await teamTv.evaluate(() => document.activeElement?.dataset.action === 'advance');
        }
        assert.ok(onButton, 'the D-pad reaches the main button in Teams');
        await teamTv.keyboard.press('Enter');
        teamDpad = true;
      } else assert.ok((await squad.post(squad.host, 'advance')).ok());
      teamRound++;
      await teamTv.waitForFunction(() => document.querySelector('.edge-game')?.dataset.edge !== 'reveal', null, {timeout: 10000});
      continue;
    }
    if (state.phase === 'edge-drop') {
      assert.ok(state.party.order.every(row => row.isTeam), 'teams drop, not players');
      const dropper = squad.seats.find(seat => seat.id === state.party.dropper.id);
      const phone = phoneOf(dropper);
      await teamTv.locator('.edge-game[data-edge="drop"] .edge-banner-team').waitFor({timeout: 10000});
      if (phone) {
        await phone.locator('.edge-chute').first().waitFor({timeout: 10000});
        assert.match(await phone.locator('.edge-phone-head .edge-kicker').innerText(), /TEAM/);
        if (teamDrops < 3) { await shot(phone, 'teams-drop-' + (phone === anaPhone ? 'phone-320' : 'phone-landscape')); await shot(teamTv, 'teams-drop-tv'); }
        await noSideways(phone, 'teams chute choice');
        await phone.locator(`.edge-chute[data-chute="${(teamDrops % 4) + 1}"]`).click();
      } else {
        assert.ok((await squad.post(dropper.key, 'party', {action: 'drop', chute: (teamDrops % 4) + 1, drop: state.party.drop, dropId: 'team-drop-' + teamDrops})).ok());
      }
      teamDrops++;
      await teamTv.locator('.edge-game[data-edge="watch"]').waitFor({timeout: 10000});
      if ((await squad.get(squad.host)).phase === 'edge-watch') await squad.post(squad.host, 'advance');
      await teamTv.waitForFunction(() => document.querySelector('.edge-game')?.dataset.edge !== 'watch', null, {timeout: 15000});
      continue;
    }
    if (state.phase === 'edge-watch') { await squad.post(squad.host, 'advance'); continue; }
    throw new Error('Unexpected phase ' + state.phase);
  }
  await teamTv.locator('.edge-finished').waitFor({timeout: 15000});
  await anaPhone.locator('.edge-finished').waitFor({timeout: 15000});
  const teamFinal = await squad.get(squad.host);
  assert.ok(teamFinal.party.winnerTeams.length >= 1, 'a winning team');
  assert.ok(teamDrops > 0, 'teams earned and dropped counters');
  assert.match(await teamTv.locator('.edge-final-head h1').innerText(), /Team /);
  assert.match(await anaPhone.locator('.edge-note').innerText(), /Team \w+ finished/);
  for (const team of teamFinal.party.teams) {
    for (const member of team.members) assert.equal(teamFinal.party.scores.find(row => row.id === member.id).points, team.points, 'members carry their team’s points');
  }
  await shot(teamTv, 'teams-finished-tv');
  await shot(anaPhone, 'teams-finished-phone-320');
  await shot(benPhone, 'teams-finished-phone-landscape');
  console.log(`PASS: nine players in three teams played six questions to the end (${teamDrops} drops; team points ${teamFinal.party.teams.map(row => row.points).join('/')})`);

  // ---------- Pot mode: drop first, then answer for the pot ----------
  // The script knows the Easy answers from the question banks (Node side only), so it can bank one pot and miss
  // another on purpose. Nothing here is sent to the browser; the room still never shows a key before the verdict.
  // A large draw keeps one question from each group of related facts, so a pot can ask a sibling it left out: add every
  // authored row (its first option is the answer) behind the drawn ones (19 December 2026).
  const answerOf = new Map([...choiceRowsForAudit().map(({row}) => [row[0], row[1]]),
    ...makeQuestions('mixed', 100000, new Set(), 'choice', false, 'standard', 'easy').map(q => [q.prompt, q.options[q.correct]])]);
  const potRoom = await room({questionDifficulty: 'easy', phaseTimers: {pot: 15}}, ['Nia', 'Omar', 'Pip']);
  const potTv = await potRoom.page(potRoom.host, true, fire);
  await potTv.locator('.game.host-screen').waitFor({timeout: 15000});
  await potTv.waitForFunction(() => innerWidth >= 1200, null, {timeout: 5000});
  // The TV chooses Pot in the game settings: the style selector, its note, and the Pot question timer in place of
  // the everyone-answers timer.
  await potTv.locator('[data-action="configure"]:visible').first().click();
  const potForm = potTv.locator('#configure-form');
  await potForm.locator('select[name="edgeStyle"]').waitFor({timeout: 10000});
  assert.equal(await potForm.locator('[data-phase-field="pot"]').isVisible(), false, 'the pot timer hides in the classic style');
  await potForm.locator('select[name="edgeStyle"]').selectOption('pot');
  await potForm.locator('[data-phase-field="pot"]').waitFor({state: 'visible', timeout: 5000});
  assert.equal(await potForm.locator('[data-phase-field="answer"]').isVisible(), false, 'the everyone-answers timer hides in Pot mode');
  assert.match(await potForm.locator('[data-edge-style-note]').innerText(), /pot/i);
  await potForm.locator('select[name="phase-pot-seconds"]').selectOption('15');
  await potForm.locator('select[name="edgeStyle"]').scrollIntoViewIfNeeded();
  await shot(potTv, 'pot-settings-tv');
  await potForm.locator('button[type="submit"]').click();
  await potTv.waitForFunction(() => !document.querySelector('#configure-form'), null, {timeout: 10000}).catch(() => {});
  const configured = await potRoom.get(potRoom.host);
  assert.equal(configured.edgeStyle, 'pot', 'the room is in Pot mode');
  assert.equal(configured.phaseTimers?.pot, 15);
  await potTv.locator('text=Pot mode').first().waitFor({timeout: 10000}).catch(() => {});
  await shot(potTv, 'pot-lobby-tv');
  const [nia, omar, pip] = potRoom.seats;
  const niaPhone = await potRoom.page(nia.key, false, {viewport: {width: 320, height: 568}, isMobile: true, hasTouch: true});
  const omarPhone = await potRoom.page(omar.key, false, {viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true});
  const pipPhone = await potRoom.page(pip.key, false, {viewport: {width: 320, height: 568}, isMobile: true, hasTouch: true, reducedMotion: 'reduce'});
  const potPhones = new Map([[nia.id, niaPhone], [omar.id, omarPhone], [pip.id, pipPhone]]);
  assert.ok((await potRoom.post(potRoom.host, 'advance')).ok());
  await potTv.locator('.edge-game.is-pot-mode[data-edge="drop"]').waitFor({timeout: 15000});
  const potRaw = async key => (await api.request.get(`${site}/api/rooms/${potRoom.code}`, {headers: {'x-game-key': key}})).text();
  const seen = {banked: 0, returned: 0, timedOut: 0, empty: 0, guesses: 0};
  let potDrops = 0, watchedPot = false, potDpad = false, pots = 0, shotQuestion = false;
  for (let guard = 0; guard < 300; guard++) {
    const state = await potRoom.get(potRoom.host);
    if (state.phase === 'finished') break;
    const pot = state.party.pot;
    if (state.phase === 'edge-drop') {
      const dropper = potRoom.seats.find(seat => seat.id === state.party.dropper.id);
      const phone = potPhones.get(dropper.id);
      await potTv.locator('.edge-game[data-edge="drop"] .edge-pot-panel').waitFor({timeout: 10000});
      await phone.locator('.edge-chute').first().waitFor({timeout: 10000});
      for (const [id, other] of potPhones) if (id !== dropper.id) assert.equal(await other.locator('.edge-chute').count(), 0, 'only the turn’s player has chutes');
      assert.match(await phone.locator('.edge-phone-head').innerText(), new RegExp(`Drop ${pot.dropNumber} of 3`, 'i'));
      await noSideways(phone, 'pot drop');
      if (potDrops === 0) { await potTv.waitForTimeout(1500); await shot(potTv, 'pot-drop-tv'); await shot(phone, 'pot-drop-phone'); }
      await phone.locator(`.edge-chute[data-chute="${(potDrops % 4) + 1}"]`).click();
      potDrops++;
      await potTv.locator('.edge-game[data-edge="watch"]').waitFor({timeout: 10000});
      const watching = await potRoom.get(potRoom.host);
      assert.equal(watching.party.pot.before + watching.party.replay.points, watching.party.pot.points, 'the pot is the sum of its drops');
      if (!watchedPot && watching.party.replay.points > 0) {
        // Watch this replay to the end: the pot's number on the TV changes only when the counters land.
        const before = watching.party.pot.before;
        assert.equal(await potTv.locator('[data-edge-before]').first().innerText(), String(before));
        assert.equal(await potTv.locator('[data-edge-after]').first().isHidden(), true, 'the new pot waits for the replay');
        await potTv.locator('[data-edge-tally]:not([hidden])').waitFor({timeout: watching.party.replay.lead + watching.party.replay.run + 5000});
        await potTv.locator('[data-edge-after]:not([hidden])').waitFor({timeout: 3000});
        await shot(potTv, 'pot-replay-result-tv');
        // The reduced-motion phone shows the new pot at once; the others swap it when the replay lands.
        await shot(pipPhone, 'pot-watch-phone-320-reduced');
        watchedPot = true;
        console.log('PASS: Pot mode: the TV adds a drop’s counters to the pot when the replay lands');
      }
      if ((await potRoom.get(potRoom.host)).phase === 'edge-watch') await potRoom.post(potRoom.host, 'advance');
      await potTv.waitForFunction(() => document.querySelector('.edge-game')?.dataset.edge !== 'watch', null, {timeout: 15000});
      continue;
    }
    if (state.phase === 'edge-watch') { await potRoom.post(potRoom.host, 'advance'); continue; }
    if (state.phase === 'edge-pot') {
      pots++;
      for (const key of [potRoom.host, nia.key, omar.key, pip.key]) {
        const body = await potRaw(key);
        assert.ok(!/"correct"/.test(body), 'no answer key while the pot question is open');
        // A field named seed, not the word: an answer option such as "Seeds" is fine (19 December 2026).
        assert.ok(!/"[^"]*seed[^"]*"\s*:/i.test(body), 'the seed never leaves the server');
      }
      const answerer = potRoom.seats.find(seat => seat.id === pot.player.id);
      const phone = potPhones.get(answerer.id);
      await phone.locator('.edge-answer').first().waitFor({timeout: 10000});
      assert.match(await phone.locator('.edge-phone-head .edge-kicker').innerText(), new RegExp(`FOR ${pot.points} POINT`));
      await potTv.locator('.edge-game[data-edge="pot"] .edge-pot-panel.is-big').waitFor({timeout: 10000});
      assert.match(await potTv.locator('.edge-pot-panel').innerText(), new RegExp(`${answerer.name}[\\s\\S]*playing for[\\s\\S]*${pot.points}`));
      // Someone else locks a private play-along guess: their phone shows it, nobody else's does, the TV counts it.
      const guesser = potRoom.seats.find(seat => seat !== answerer);
      const guessPhone = potPhones.get(guesser.id);
      await guessPhone.locator('.edge-answer').first().waitFor({timeout: 10000});
      await guessPhone.locator('.edge-answer').nth(pots % 4).click();
      await guessPhone.locator('.edge-locked').waitFor({timeout: 10000});
      await potTv.locator('.edge-count', {hasText: 'playing along'}).waitFor({timeout: 10000});
      for (const seat of potRoom.seats) if (seat !== guesser) assert.equal((await potRoom.get(seat.key)).party.selected, undefined, 'a guess is private');
      seen.guesses++;
      await noSideways(phone, 'pot question');
      await noSideways(guessPhone, 'play-along');
      const q = (await potRoom.get(answerer.key)).party.question;
      const right = q.options.indexOf(answerOf.get(q.prompt));
      assert.ok(right >= 0, 'the script found the answer in the bank');
      const discs = (await potRoom.get(potRoom.host)).party.tray.discs.length;
      if (!shotQuestion) { await shot(potTv, 'pot-question-tv'); await shot(phone, phone === omarPhone ? 'pot-question-phone-landscape' : 'pot-question-phone-320'); await shot(guessPhone, 'pot-playalong-phone'); shotQuestion = true; }
      if (seen.timedOut === 0 && seen.banked > 0 && seen.returned > 0) {
        // Nobody answers: the visible pot timer runs out and the pot goes back on the tray.
        await phone.locator('.edge-clock .timer').waitFor({timeout: 5000});
        await potTv.locator('.edge-game[data-edge="verdict"]').waitFor({timeout: 22000});
        const verdict = (await potRoom.get(potRoom.host)).party.verdict;
        assert.equal(verdict.timedOut, true);
        assert.match(await potTv.locator('.edge-verdict-line').innerText(), /Time ran out/);
        seen.timedOut++;
        console.log('PASS: Pot mode: the 15-second pot timer runs out and the pot goes back on the tray');
      } else {
        const choose = seen.banked === 0 ? right : seen.returned === 0 ? (right + 1) % 4 : right;
        await phone.locator('.edge-answer').nth(choose).click();
        await potTv.locator('.edge-game[data-edge="verdict"]').waitFor({timeout: 10000});
      }
      const after = await potRoom.get(potRoom.host);
      const verdict = after.party.verdict;
      assert.equal(typeof after.party.correct, 'number', 'the verdict reveals the answer');
      if (verdict.right) {
        seen.banked++;
        assert.match(await potTv.locator('.edge-verdict-line').innerText(), new RegExp(`${answerer.name} banks ${verdict.points} point`));
        await phone.locator('.edge-verdict[data-right="true"]').waitFor({timeout: 10000});
        if (seen.banked === 1) { await shot(potTv, 'pot-banked-tv'); await shot(phone, 'pot-banked-phone'); }
      } else {
        if (!verdict.timedOut) seen.returned++;
        // `returned` already counts the Lighthouse token when the pot held it (it is one of the pot's items).
        assert.equal(after.party.tray.discs.length, discs + verdict.returned, 'the pot’s counters are back on the tray');
        assert.match(await potTv.locator('.edge-verdict-line').innerText(), /back on the tray/);
        await guessPhone.locator('.edge-verdict small').waitFor({timeout: 10000});
        if (seen.returned === 1 && !verdict.timedOut) {
          await potTv.waitForTimeout(1100); // the counters settle back onto the bed
          await shot(potTv, 'pot-returned-tv'); await shot(phone, 'pot-returned-phone'); await shot(guessPhone, 'pot-returned-guesser-phone');
        }
      }
      continue;
    }
    if (state.phase === 'edge-verdict') {
      if (state.party.verdict.empty) seen.empty++;
      if (!potDpad) {
        await potTv.locator('.edge-actions [data-action="advance"]').waitFor();
        let onButton = false;
        for (let press = 0; press < 12 && !onButton; press++) {
          await potTv.keyboard.press(press < 6 ? 'ArrowDown' : 'Tab');
          onButton = await potTv.evaluate(() => document.activeElement?.dataset.action === 'advance');
        }
        assert.ok(onButton, 'the D-pad reaches Next turn');
        await potTv.keyboard.press('Enter');
        potDpad = true;
      } else await potRoom.post(potRoom.host, 'advance');
      await potTv.waitForFunction(() => document.querySelector('.edge-game')?.dataset.edge !== 'verdict', null, {timeout: 10000});
      continue;
    }
    throw new Error('Unexpected phase ' + state.phase);
  }
  await potTv.locator('.edge-finished').waitFor({timeout: 15000});
  await niaPhone.locator('.edge-finished').waitFor({timeout: 15000});
  const potFinal = await potRoom.get(potRoom.host);
  assert.equal(potFinal.party.style, 'pot');
  assert.equal(potFinal.index, 6, 'three players, six questions: two rounds of one turn each');
  assert.ok(potFinal.party.winners.length >= 1);
  assert.ok(seen.banked >= 1 && seen.returned >= 1, `a banked and a missed pot (${JSON.stringify(seen)})`);
  await noSideways(niaPhone, 'pot finish 320px');
  await noSideways(omarPhone, 'pot finish landscape');
  await shot(potTv, 'pot-finished-tv');
  await shot(niaPhone, 'pot-finished-phone-320');
  await shot(omarPhone, 'pot-finished-phone-landscape');
  console.log(`PASS: Pot mode: three players took six turns to the end (${potDrops} drops; ${JSON.stringify(seen)}; points ${potFinal.party.scores.map(row => row.points).join('/')})`);

  // Pot mode in Teams: four players in two teams on a Fire TV and a 320px phone; one member drops the whole turn and
  // answers for the team's pot; the next turn goes to the next member.
  const potTeams = await room({edgeStyle: 'pot', playStyle: 'teams', teamCount: 2, questionDifficulty: 'easy'}, ['Rae', 'Sol', 'Tam', 'Uma']);
  const potTeamTv = await potTeams.page(potTeams.host, true, fire);
  await potTeamTv.locator('.game.host-screen').waitFor({timeout: 15000});
  const raePhone = await potTeams.page(potTeams.seats[0].key, false, {viewport: {width: 320, height: 568}, isMobile: true, hasTouch: true});
  assert.ok((await potTeams.post(potTeams.host, 'advance')).ok());
  await potTeamTv.locator('.edge-game.is-pot-mode[data-edge="drop"]').waitFor({timeout: 15000});
  let teamPots = 0, teamTurnDroppers = [];
  for (let guard = 0; guard < 300; guard++) {
    const state = await potTeams.get(potTeams.host);
    if (state.phase === 'finished') break;
    if (state.phase === 'edge-drop') {
      const dropper = potTeams.seats.find(seat => seat.id === state.party.dropper.id);
      if (state.party.pot.drops === 0) teamTurnDroppers.push(dropper.name);
      else assert.equal(dropper.name, teamTurnDroppers.at(-1), 'one member drops the whole turn');
      if (teamTurnDroppers.length === 1 && state.party.pot.drops === 0) {
        await potTeamTv.locator('.edge-pot-panel small', {hasText: 'for Team'}).waitFor({timeout: 10000});
        await potTeamTv.waitForTimeout(1200);
        await shot(potTeamTv, 'pot-teams-drop-tv');
      }
      const d = await potTeams.get(dropper.key);
      assert.ok((await potTeams.post(dropper.key, 'party', {action: 'drop', chute: 1 + (teamTurnDroppers.length % 4), drop: d.party.drop, dropId: 'pot-team-' + guard})).ok());
      continue;
    }
    if (state.phase === 'edge-watch' || state.phase === 'edge-verdict') { await potTeams.post(potTeams.host, 'advance'); continue; }
    if (state.phase === 'edge-pot') {
      teamPots++;
      const answerer = potTeams.seats.find(seat => seat.id === state.party.pot.player.id);
      assert.equal(answerer.name, teamTurnDroppers.at(-1), 'the turn’s dropper answers for the team');
      if (teamPots === 1) {
        await potTeamTv.locator('.edge-game[data-edge="pot"]').waitFor({timeout: 10000});
        await raePhone.locator('.edge-answer').first().waitFor({timeout: 10000});
        await noSideways(raePhone, 'teams pot question 320px');
        await shot(potTeamTv, 'pot-teams-question-tv');
        await shot(raePhone, 'pot-teams-question-phone-320');
      }
      const q = (await potTeams.get(answerer.key)).party.question;
      assert.ok((await potTeams.post(answerer.key, 'party', {action: 'answer', option: Math.max(0, q.options.indexOf(answerOf.get(q.prompt)))})).ok());
      continue;
    }
    throw new Error('Unexpected phase ' + state.phase);
  }
  await potTeamTv.locator('.edge-finished').waitFor({timeout: 15000});
  const potTeamFinal = await potTeams.get(potTeams.host);
  assert.equal(teamTurnDroppers.length, 6, 'two teams, six questions: three rounds of one turn each');
  assert.equal(new Set(teamTurnDroppers).size, 4, 'every member took a turn');
  for (const team of potTeamFinal.party.teams) for (const member of team.members)
    assert.equal(potTeamFinal.party.scores.find(row => row.id === member.id).points, team.points, 'members carry their team’s points');
  await shot(potTeamTv, 'pot-teams-finished-tv');
  console.log(`PASS: Pot mode in Teams: ${teamTurnDroppers.join(', ')} took the turns; team points ${potTeamFinal.party.teams.map(row => row.points).join('/')}`);

  assert.deepEqual(errors, [], 'no page errors');
  console.log('PASS: Tumble Tray on a TV, a 320px phone and a landscape phone, with the drop timer and Teams');
} finally { await browser.close(); }
