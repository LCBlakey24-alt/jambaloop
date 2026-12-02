// Sibling of screen-transitions-browser.mjs for the motion added on
// 1 December 2026: the game intro, the TV's per-game phase wipe and round
// card, lobby arrivals and staged choices. Real rooms and real actions.
// Each rule in docs/MOTION_AND_TRANSITIONS_2026-12-01.md is checked here:
// once per phase change, never on presence, reduced motion, controls usable
// at once, phones calm, drafts and focus kept, timers untouched.
// Frames mid-transition are written to browser-screenshots/ (ignored).
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';
import {modes, minimumPlayers, isEstimateShow, questionCounts} from '../public/game-config.js';
import {releasedGameIds} from '../released-games.js';
import {signatures} from '../public/phase-motion.js';
import {introLines} from '../public/show-sting.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({headless:true,
  executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader']});
const streams = new AbortController();
const errors = [];
const contexts = [];
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
await mkdir('browser-screenshots', {recursive:true});

async function api(path, key, data, status = data === undefined ? 200 : 204) {
  const response = await fetch(site + '/api/rooms' + path, {
    method:data === undefined ? 'GET' : 'POST',
    headers:{'content-type':'application/json', ...(key && {'x-game-key':key})},
    body:data === undefined ? undefined : JSON.stringify(data),
  });
  if (status) assert.equal(response.status, status, path + ': ' + await response.clone().text());
  return response.status === 204 || !response.ok ? {status:response.status} : response.json();
}

async function room(mode, names = ['Ada', 'Bo', 'Cy'], extra = {}) {
  const format = isEstimateShow(mode) ? 'estimate' : 'choice';
  const result = await api('', null, {mode, category:'mixed', format, count:questionCounts(mode, format, 'mixed')[0], seconds:0,
    ...(['board', 'tracks', 'showdown'].includes(mode) ? {playStyle:'teams', teamCount:2} : {playStyle:'individual'}), ...extra}, 201);
  result.path = '/' + result.code;
  result.players = [];
  for (const name of names) result.players.push({name, ...await api(result.path + '/join', null, {name}, 201)});
  result.state = (key = result.host) => api(result.path, key);
  result.advance = async (status = 204) => {
    const s = await result.state();
    return api(result.path + '/advance', result.host, {game:s.game, phase:s.phase, index:s.index, lobbyVersion:s.lobbyVersion}, status);
  };
  return result;
}

async function screen(room, key, host, {viewport = host ? {width:1280, height:720} : {width:390, height:844}, reducedMotion} = {}) {
  const context = await browser.newContext({viewport, isMobile:!host, hasTouch:!host, reducedMotion});
  contexts.push(context);
  await context.addInitScript(({code, key, host}) => {
    sessionStorage.setItem('quizmas-session', JSON.stringify({code, key, host}));
    sessionStorage.setItem('jambaloop-welcomed', code);
    window.__beats = [];
    window.__starts = [];
    document.addEventListener('animationstart', event => {
      const element = event.target;
      if (!/^screen-/.test(event.animationName)) return;
      window.__starts.push({name:event.animationName, classes:String(element.className), cycle:element.dataset.screenCycle,
        phase:document.querySelector('.game')?.dataset.phase});
    }, true);
    const watch = () => new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches('.phase-wipe')) {
          window.__beats.push({type:'wipe', wipe:node.dataset.wipe, kind:node.dataset.kind, mode:node.dataset.mode,
            round:node.querySelector('.phase-round')?.textContent ?? null, phase:document.querySelector('.game')?.dataset.phase});
          // Frame capture: hold the real CSS animations part-way through.
          if (window.__holdWipeAt) for (const animation of node.getAnimations({subtree:true})) {
            animation.pause();
            if (animation.animationName !== 'phase-wipe-life') animation.currentTime = window.__holdWipeAt;
          }
        }
        if (node.matches('.show-sting')) window.__beats.push({type:'sting', kind:node.dataset.kind, layout:node.dataset.layout ?? null});
      }
    }).observe(document.body, {childList:true});
    if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);
  }, {code:room.code, key, host});
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(site, {waitUntil:'domcontentloaded', timeout:30000});
  await page.locator('.game').waitFor({timeout:20000});
  return page;
}

const beats = page => page.evaluate(() => window.__beats);
const wipes = async page => (await beats(page)).filter(beat => beat.type === 'wipe');
const starts = page => page.evaluate(() => window.__starts);
const clear = page => page.evaluate(() => { window.__beats = []; window.__starts = []; });
const phaseIs = (page, phase) => page.locator(`.game[data-phase="${phase}"]`).waitFor({timeout:15000});
const closeScreens = (...pages) => Promise.all(pages.map(page => page.context().close()));
/** A seat connecting and leaving again: two presence publications to every screen. */
async function presenceFlap(room, player) {
  const controller = new AbortController();
  await keepTestSeatsOnline(site, room.code, [player], controller.signal);
  await pause(350);
  controller.abort();
  await pause(450);
}
/** Seek every running sting animation to one moment and hold it there for a frame. */
const holdSting = (page, at) => page.evaluate(at => {
  for (const animation of document.querySelector('.show-sting')?.getAnimations({subtree:true}) ?? []) {
    animation.pause();
    animation.currentTime = at;
  }
}, at);
const releaseSting = page => page.evaluate(() => {
  for (const animation of document.querySelector('.show-sting')?.getAnimations({subtree:true}) ?? []) animation.play();
});
/** The overlay never takes a pointer event and never sits in front of a control for hit-testing. */
async function assertUntouchable(page, selector, label) {
  const result = await page.evaluate(selector => {
    const overlay = document.querySelector(selector);
    if (!overlay) return null;
    const hit = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    return {events:getComputedStyle(overlay).pointerEvents, hidden:overlay.getAttribute('aria-hidden'),
      blocks:overlay === hit || overlay.contains(hit), inApp:Boolean(overlay.closest('#app'))};
  }, selector);
  assert.ok(result, label + ' is on screen');
  assert.deepEqual(result, {events:'none', hidden:'true', blocks:false, inApp:false}, label + ' is decorative and outside the game tree');
}

try {
  /* ---- 1. Intro, no clock running: three cards, skippable, never repeated ---- */
  const comparisons = await room('moreless', ['Ada', 'Bo', 'Cy'], {moreLessStyle:'points', moreLessDifficulty:'easy'});
  await keepTestSeatsOnline(site, comparisons.code, [comparisons.players[1]], streams.signal);
  let tv = await screen(comparisons, comparisons.host, true);
  const phone = await screen(comparisons, comparisons.players[0].key, false);
  await Promise.all([phaseIs(tv, 'lobby'), phaseIs(phone, 'lobby')]);
  assert.deepEqual(await beats(tv), [], 'Opening a lobby plays no sting or wipe');
  await comparisons.advance();
  const intro = tv.locator('.show-sting[data-kind="title"][data-layout="cards"]');
  await intro.waitFor({timeout:15000});
  await assertUntouchable(tv, '.show-sting', 'The intro');
  const cards = await intro.locator('.sting-card').evaluateAll(nodes => nodes.map(node => node.textContent.replace(/\s+/g, ' ').trim()));
  assert.equal(cards.length, 3, 'Name, aim and phone cards');
  assert.match(cards[0], /Now playing MORE OR ?LESS/i);
  assert.ok(cards[1].endsWith(introLines.moreless[0]) && cards[1].startsWith('The aim'), cards[1]);
  assert.ok(cards[2].endsWith(introLines.moreless[1]) && cards[2].startsWith('On your phone'), cards[2]);
  // The phone is never covered or delayed: it answers while the TV intro is still playing.
  await phone.locator('[data-action="moreless-vote"]').first().click();
  await phone.getByText('Answer locked. Watch the TV.', {exact:true}).waitFor();
  assert.equal(await intro.count(), 1, 'A phone answering is not a reason to end the intro');
  assert.equal(await phone.locator('.show-sting, .phase-wipe').count(), 0, 'Phones get no intro and no wipe');
  for (const [name, at] of [['1-name', 900], ['2-aim', 2500], ['3-phone', 4100]]) {
    await holdSting(tv, at);
    await tv.screenshot({path:`browser-screenshots/motion-intro-cards-${name}.png`});
    const shown = await intro.locator('.sting-card').evaluateAll(nodes => nodes.map(node => Number(getComputedStyle(node).opacity) > .9));
    assert.deepEqual(shown, [name[0] === '1', name[0] === '2', name[0] === '3'], 'One card at a time, fully drawn: ' + name);
  }
  await releaseSting(tv);
  await tv.keyboard.press('Enter');
  await intro.waitFor({state:'detached', timeout:1000});
  assert.equal((await beats(tv)).filter(beat => beat.type === 'sting').length, 1);
  console.log('PASS: untimed start plays the three-card intro on the TV only; the phone answers during it; any TV button skips it');

  /* ---- 2. One wipe per phase change, never on presence, round card, final band ---- */
  await clear(tv); await clear(phone);
  await presenceFlap(comparisons, comparisons.players[2]);
  await tv.getByText('1 of 3 answers locked', {exact:true}).waitFor();
  assert.deepEqual(await beats(tv), [], 'Presence and an answer count play no beat');
  await tv.evaluate(() => { window.__holdWipeAt = 240; });
  await comparisons.advance();
  await phaseIs(tv, 'moreless-reveal');
  await tv.waitForFunction(() => window.__beats.length === 1);
  assert.deepEqual((await wipes(tv))[0], {type:'wipe', wipe:signatures.moreless.wipe, kind:'reveal', mode:'moreless', round:null, phase:'moreless-reveal'});
  await assertUntouchable(tv, '.phase-wipe', 'The wipe');
  await tv.screenshot({path:'browser-screenshots/motion-wipe-moreless-reveal.png'});
  await tv.evaluate(() => { window.__holdWipeAt = 0; document.querySelector('.phase-wipe').getAnimations({subtree:true}).forEach(animation => animation.play()); });
  await tv.locator('.phase-wipe').waitFor({state:'detached', timeout:2000});
  await presenceFlap(comparisons, comparisons.players[2]);
  assert.equal((await beats(tv)).length, 1, 'A presence update never replays the wipe');
  assert.equal((await starts(tv)).filter(entry => entry.phase === 'moreless-reveal').length,
    new Set((await starts(tv)).filter(entry => entry.phase === 'moreless-reveal').map(entry => entry.classes)).size, 'Each entrance started once');
  await clear(tv);
  await tv.evaluate(() => { window.__holdWipeAt = 330; });
  await comparisons.advance();
  await phaseIs(tv, 'moreless-vote');
  await tv.waitForFunction(() => window.__beats.length === 1);
  const second = (await wipes(tv))[0];
  assert.equal(second.kind, 'prompt');
  assert.match(second.round, /^Round 2of \d+$/, 'The round card names the new round');
  await tv.screenshot({path:'browser-screenshots/motion-round-card-moreless.png'});
  const pill = await tv.locator('.phase-round').boundingBox();
  assert.ok(pill.y + pill.height < 720 * .1 && pill.height < 720 * .08, 'The round card is a small pill on the top edge, not a cover');
  await tv.evaluate(() => { window.__holdWipeAt = 0; document.querySelector('.phase-wipe').getAnimations({subtree:true}).forEach(animation => animation.play()); });
  await tv.locator('.phase-wipe').waitFor({state:'detached', timeout:3000});
  // Staged choices on the phone: position only, so they are opaque and enabled from the first frame.
  const options = (await starts(phone)).filter(entry => entry.name === 'screen-option-in' && entry.phase === 'moreless-vote');
  assert.equal(options.length, 2, 'Both choices follow the prompt in, once: ' + JSON.stringify(await starts(phone)));
  assert.equal(await phone.locator('[data-action="moreless-vote"]').first().evaluate(button => getComputedStyle(button).opacity), '1');
  console.log('PASS: one wipe per phase change in the game’s own shape, none on presence, round card on a new round, choices staged');

  /* ---- 3. A refresh or reconnect mid-game shows nothing again ---- */
  await tv.reload({waitUntil:'domcontentloaded'});
  await phaseIs(tv, 'moreless-vote');
  await pause(700);
  assert.deepEqual(await beats(tv), [], 'A refreshed TV plays no intro, wipe or round card');
  await presenceFlap(comparisons, comparisons.players[2]);
  assert.deepEqual(await beats(tv), []);
  await closeScreens(tv, phone);
  console.log('PASS: a mid-game refresh replays no intro and no beat');

  /* ---- 4. A running clock: title card, then a small strip; the timer is untouched ---- */
  const quiz = await room('classic', ['Ada', 'Bo', 'Cy'], {seconds:20, count:5});
  await keepTestSeatsOnline(site, quiz.code, quiz.players.slice(1), streams.signal);
  tv = await screen(quiz, quiz.host, true);
  const quizPhone = await screen(quiz, quiz.players[0].key, false);
  await Promise.all([phaseIs(tv, 'lobby'), phaseIs(quizPhone, 'lobby')]);
  const startedAt = Date.now();
  await quiz.advance();
  const strip = tv.locator('.show-sting[data-kind="title"][data-layout="strip"]');
  await strip.waitFor({timeout:15000});
  const opened = await quiz.state();
  assert.ok(opened.ends - startedAt <= 20000 + 1500 && opened.ends - startedAt >= 19000, 'The server deadline is the configured 20 seconds from the start');
  await quizPhone.locator('.answers .answer').first().click();
  await quizPhone.locator('.game[data-result="locked"]').waitFor({timeout:5000});
  assert.equal(await strip.count(), 1, 'The phone answered while the title card was still up');
  await holdSting(tv, 800);
  await tv.screenshot({path:'browser-screenshots/motion-intro-strip-1-title.png'});
  for (const [name, at, step] of [['2-aim', 2400, 2], ['3-phone', 4300, 3]]) {
    await holdSting(tv, at);
    await tv.screenshot({path:`browser-screenshots/motion-intro-strip-${name}.png`});
    const layout = await strip.evaluate((sting, step) => {
      const box = sting.querySelector(`.intro-card[data-step="${step}"]`).getBoundingClientRect();
      const bars = [...sting.querySelectorAll('.sting-bar')].map(bar => bar.getBoundingClientRect());
      return {top:box.top, bottom:box.bottom, left:box.left, right:box.right, width:innerWidth, height:innerHeight,
        barsOff:bars.every(bar => bar.left >= innerWidth || bar.right <= 0),
        titleGone:Number(getComputedStyle(sting.querySelector('.sting-card[data-step="1"]')).opacity) === 0};
    }, step);
    assert.ok(layout.barsOff && layout.titleGone, 'After the title card nothing covers the stage: ' + JSON.stringify(layout));
    assert.ok(layout.bottom < layout.height * .1 && layout.left >= 0 && layout.right <= layout.width, 'The strip is one pill on the top edge: ' + JSON.stringify(layout));
  }
  assert.equal((await quiz.state()).ends, opened.ends, 'Nothing about the intro moved the deadline');
  await releaseSting(tv);
  // The captain (here the host key) moves on: the strip gives way to the reveal's own caption.
  await quiz.advance();
  await phaseIs(tv, 'reveal');
  await strip.waitFor({state:'detached', timeout:1500});
  assert.deepEqual((await wipes(tv)).map(beat => [beat.wipe, beat.kind, beat.round]), [[signatures.classic.wipe, 'reveal', null]]);
  await clear(tv);
  // Two phase changes inside 450ms share one beat, so let the reveal's finish first.
  await pause(650);
  await tv.evaluate(() => { window.__holdWipeAt = 300; });
  await quiz.advance();
  await phaseIs(tv, 'question');
  await tv.waitForFunction(() => window.__beats.length === 1);
  assert.match((await wipes(tv))[0].round, /^Question 2of 5$/);
  await tv.screenshot({path:'browser-screenshots/motion-round-card-classic.png'});
  await closeScreens(tv, quizPhone);
  console.log('PASS: with a clock running the intro is a 1.6s title card then a small strip; deadline and answering are untouched');

  if (process.env.ONLY4) throw new Error('stop');
  /* ---- 5. A full intro steps aside when the game moves on ---- */
  const next = await room('soclose', ['Ada', 'Bo']);
  await keepTestSeatsOnline(site, next.code, next.players, streams.signal);
  tv = await screen(next, next.host, true);
  await phaseIs(tv, 'lobby');
  await next.advance();
  await tv.locator('.show-sting[data-layout="cards"]').waitFor({timeout:15000});
  await next.advance();
  await tv.locator('.show-sting').waitFor({state:'detached', timeout:2500});
  assert.deepEqual((await wipes(tv)).map(beat => [beat.wipe, beat.kind]), [[signatures.soclose.wipe, 'reveal']],
    'The new phase takes over from the intro with the game’s one wipe');
  await closeScreens(tv);
  console.log('PASS: the full-screen intro ends as soon as the captain moves the game on');

  /* ---- 6. Lobby arrivals: a face pops once when that player joins, never on presence ---- */
  // The party lobby ("Host a party") is the wall of faces. Before this change every face
  // popped again whenever anyone joined.
  const lobby = await room('classic', ['Ada', 'Bo', 'Cy'], {picker:true});
  tv = await screen(lobby, lobby.host, true);
  await tv.locator('ul.gather-players > li').nth(2).waitFor({timeout:15000});
  await pause(600);
  const arrivals = async () => (await starts(tv)).filter(entry => entry.name.startsWith('screen-arrive'));
  assert.deepEqual(await arrivals(), [], 'Faces already in the room when the TV opens do not pop');
  await presenceFlap(lobby, lobby.players[0]);
  assert.deepEqual(await arrivals(), [], 'A presence update pops nobody');
  assert.equal(await tv.locator('ul.players > li').evaluateAll(items => items.filter(item => getComputedStyle(item).animationName !== 'none').length), 0,
    'No lobby face is animating at rest');
  const late = await api(lobby.path + '/join', null, {name:'Dee'}, 201);
  await tv.locator('ul.gather-players > li').nth(3).waitFor({timeout:10000});
  await tv.waitForFunction(() => window.__starts.some(entry => entry.name === 'screen-arrive-pop'), null, {timeout:10000});
  await tv.screenshot({path:'browser-screenshots/motion-lobby-arrival.png'});
  await presenceFlap(lobby, {key:late.key});
  await pause(500);
  assert.equal((await arrivals()).length, 1, 'Only the new face pops, once: ' + JSON.stringify(await arrivals()));
  await closeScreens(tv);
  console.log('PASS: a lobby face pops once when its player joins; nobody re-pops on a join or a presence update');

  /* ---- 7. Reduced motion: no intro, no wipe, no entrance, no pop ---- */
  const calm = await room('moreless', ['Ada', 'Bo'], {moreLessStyle:'points', moreLessDifficulty:'easy'});
  await keepTestSeatsOnline(site, calm.code, calm.players, streams.signal);
  tv = await screen(calm, calm.host, true, {reducedMotion:'reduce'});
  await phaseIs(tv, 'lobby');
  await api(calm.path + '/join', null, {name:'Cy'}, 201);
  await calm.advance();
  await phaseIs(tv, 'moreless-vote');
  await calm.advance();
  await phaseIs(tv, 'moreless-reveal');
  await pause(400);
  assert.deepEqual(await beats(tv), [], 'Reduced motion: no intro and no wipe');
  assert.deepEqual(await starts(tv), [], 'Reduced motion: no entrance, option or arrival animation');
  assert.equal(await tv.locator('[data-screen-enter], [data-arrived]').count(), 0);
  await closeScreens(tv);
  console.log('PASS: reduced motion shows every screen at once, with no intro, wipe or pop');

  /* ---- 8. Drafts and focus survive presence updates during a written round ---- */
  const party = await room('punchline', ['Ada', 'Bo', 'Cy']);
  await keepTestSeatsOnline(site, party.code, [party.players[1]], streams.signal);
  const writer = await screen(party, party.players[0].key, false);
  await phaseIs(writer, 'lobby');
  await party.advance();
  const draft = writer.locator('#bluff-form textarea');
  await draft.waitFor({timeout:15000});
  await pause(450);
  await draft.fill('A half-written reply');
  await clear(writer);
  await presenceFlap(party, party.players[2]);
  assert.equal(await draft.inputValue(), 'A half-written reply', 'The draft survives presence updates');
  assert.equal(await draft.evaluate(element => element === document.activeElement), true, 'The draft keeps focus');
  assert.deepEqual(await starts(writer), [], 'No entrance replays while writing');
  await closeScreens(writer);
  console.log('PASS: a text draft and its focus survive presence updates with no replayed entrance');

  /* ---- 9. Every released game: its own intro lines and its own wipe ---- */
  const seen = new Map();
  let wiped = 0;
  for (const mode of releasedGameIds) {
    const count = Math.max(3, minimumPlayers(mode));
    const game = await room(mode, Array.from({length:count}, (_, index) => 'Player ' + (index + 1)));
    const controller = new AbortController();
    await keepTestSeatsOnline(site, game.code, game.players, controller.signal);
    const stage = await screen(game, game.host, true);
    await phaseIs(stage, 'lobby');
    await game.advance();
    const sting = stage.locator('.show-sting[data-kind="title"]');
    await sting.waitFor({timeout:20000});
    const lines = await sting.locator('.intro-line').allTextContents();
    assert.deepEqual(lines, introLines[mode], mode + ' intro shows its own aim and phone line');
    assert.equal(await sting.getAttribute('data-mode'), mode);
    await stage.keyboard.press('Escape');
    await sting.waitFor({state:'detached', timeout:1000});
    // The first phase change after the opening, where the host may make one.
    await stage.evaluate(() => { window.__beats = []; });
    const before = await game.state();
    const moved = await game.advance(0);
    if (moved.status === 204) {
      await stage.waitForFunction(({phase, index}) => {
        const view = document.querySelector('.game');
        return view && (view.dataset.phase !== phase || !view.dataset.deckKey.includes(`/${index}/`));
      }, {phase:before.phase, index:before.index}, {timeout:15000}).catch(() => {});
      await pause(150);
      const played = await wipes(stage);
      const after = await game.state();
      if (after.phase !== before.phase || after.index !== before.index) {
        if (after.phase !== 'finished' && !(await beats(stage)).some(beat => beat.type === 'sting')) {
          assert.equal(played.length, 1, mode + ' plays exactly one wipe for ' + before.phase + ' → ' + after.phase + ': ' + JSON.stringify(played));
          assert.equal(played[0].wipe, signatures[mode].wipe, mode + ' uses its own wipe');
          wiped++;
        }
      }
    }
    seen.set(mode, signatures[mode].wipe);
    controller.abort();
    await closeScreens(stage);
  }
  assert.equal(new Set(seen.values()).size, releasedGameIds.length, 'No two games share a wipe');
  assert.ok(wiped >= 20, 'Most games allow a host advance straight after the opening: ' + wiped);
  assert.deepEqual(modes.map(([id]) => id).filter(id => !seen.has(id)), [], 'Every launcher game was started');
  console.log(`PASS: all ${releasedGameIds.length} games start with their own intro lines; ${wiped} were advanced and each played its own wipe once`);

  assert.deepEqual(errors, [], 'No browser runtime errors');
} finally {
  streams.abort();
  await Promise.allSettled(contexts.map(context => context.close()));
  await browser.close();
}
