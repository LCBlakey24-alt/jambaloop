// Real rooms and real actions: semantic entrances on the TV/phone, without
// replaying on live publications or delaying an answer. No fixture endpoints.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {keepTestSeatsOnline} from './keep-test-seats.mjs';
import {questionCounts} from '../public/game-config.js';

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
  assert.equal(response.status, status, path + ': ' + await response.clone().text());
  return status === 204 ? undefined : response.json();
}

async function room(mode, names = ['Ada', 'Bo'], extra = {}) {
  const result = await api('', null, {mode, category:'mixed', format:'choice', count:questionCounts(mode, 'choice', 'mixed')[0], seconds:0,
    playStyle:'individual', ...extra}, 201);
  result.path = '/' + result.code;
  result.players = [];
  for (const name of names) result.players.push({name, ...await api(result.path + '/join', null, {name}, 201)});
  result.state = (key = result.host) => api(result.path, key);
  result.advance = async () => {
    const s = await result.state();
    await api(result.path + '/advance', result.host,
      {game:s.game, phase:s.phase, index:s.index, lobbyVersion:s.lobbyVersion});
  };
  return result;
}

async function screen(room, key, host, viewport = host ? {width:1280,height:720} : {width:390,height:844}) {
  const context = await browser.newContext({viewport, isMobile:!host, hasTouch:!host});
  contexts.push(context);
  await context.addInitScript(({code, key, host}) => {
    if (code) {
      sessionStorage.setItem('quizmas-session', JSON.stringify({code, key, host}));
      sessionStorage.setItem('jambaloop-welcomed', code);
    }
    window.__screenEntrances = [];
    window.__screenMarks = [];
    window.__screenAnimationEvents = [];
    document.addEventListener('animationstart', event => {
      if (!event.animationName.startsWith('screen-')) return;
      const element = event.target;
      const entry = {name:event.animationName, id:element.id, cycle:element.dataset.screenCycle,
        classes:String(element.className), phase:element.closest('.game')?.dataset.phase,
        card:element.dataset.bankCard, question:element.closest('[data-question-id]')?.dataset.questionId};
      window.__screenAnimationEvents.push({...entry, elapsed:event.elapsedTime});
      // A same-cycle DOM replacement continues from a negative delay; it is
      // still one entrance, not a new animation from the beginning.
      if (!window.__screenEntrances.some(prior => prior.cycle === entry.cycle && prior.id === entry.id && prior.classes === entry.classes)) {
        window.__screenEntrances.push(entry);
      }
    }, true);
    // The browser can deliver animationstart after a 260ms entrance has already
    // finished on a busy CI runner. Hold the real CSS animation at its midpoint
    // as soon as the controller marks the incoming DOM, then hit its real button.
    // This tests interaction during motion without relying on runner speed.
    const holdAtMidpoint = element => {
      const animations = element.getAnimations().filter(animation => animation.animationName?.startsWith('screen-'));
      for (const animation of animations) {
        const {delay, duration} = animation.effect.getTiming();
        animation.pause();
        animation.currentTime = delay + duration / 2;
      }
      return animations;
    };
    new MutationObserver(records => {
      for (const {target:element} of records) {
        if (!element.isConnected || !element.dataset.screenEnter) continue;
        const animation = getComputedStyle(element).animationName;
        if (!animation.startsWith('screen-')) continue;
        window.__screenMarks.push({animation, classes:String(element.className),
          cycle:element.dataset.screenCycle, question:element.closest('[data-question-id]')?.dataset.questionId});
        if (window.__pauseEntrance && element.matches(window.__pauseEntrance)) holdAtMidpoint(element);
      }
      const click = window.__clickDuringEntrance;
      const element = click && document.querySelector(`${click.surface}[data-screen-enter]`);
      const button = element?.querySelector(click.button);
      if (button) {
        const animations = holdAtMidpoint(element);
        if (!animations.length) return;
        window.__clickDuringEntrance = null;
        const rect = button.getBoundingClientRect();
        const atPoint = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
        window.__entranceClick = {enabled:!button.disabled,
          reachable:button === atPoint || button.contains(atPoint),
          opacity:Number(getComputedStyle(element).opacity),
          midEntrance:animations.some(animation => {
            const progress = animation.effect.getComputedTiming().progress;
            return progress > 0 && progress < 1;
          })};
        button.click();
      }
    }).observe(document, {subtree:true, attributes:true, attributeFilter:['data-screen-enter']});
  }, {code:room?.code, key, host});
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(site, {waitUntil:'domcontentloaded', timeout:30000});
  return page;
}

const entries = page => page.evaluate(() => window.__screenEntrances);
const clearEntries = page => page.evaluate(() => { window.__screenEntrances = []; window.__screenMarks = []; });
async function arrived(page, phase, selectorClass) {
  await page.waitForFunction(({phase, selectorClass}) => window.__screenEntrances.some(entry =>
    entry.phase === phase && entry.classes.includes(selectorClass)), {phase, selectorClass}, {timeout:15000});
}
async function noCanvasMotion(page) {
  assert.equal(await page.locator('[data-screen-enter] canvas, canvas[data-screen-enter], #board-stage[data-screen-enter], .dash-lanes[data-screen-enter], .dash-near[data-screen-enter]').count(), 0,
    'No new entrance transforms a canvas or one of its parents');
}
async function closeScreens(...pages) {
  await Promise.all(pages.map(page => page.context().close()));
}

try {
  // Home tab/filter changes share the motion language; typing is never an entrance.
  const home = await screen(null, null, true);
  await home.locator('#game-carousel .carousel-info').waitFor();
  await home.locator('.home-tabs [data-action="home-tab"][data-tab="topics"]').click();
  await home.waitForFunction(() => window.__screenEntrances.some(entry => entry.id === 'category-list'));
  await pause(350);
  const homeCount = (await entries(home)).length;
  const search = home.locator('#topic-search');
  await search.fill('sport');
  await pause(100);
  assert.equal((await entries(home)).length, homeCount, 'Topic typing does not replay an entrance');
  assert.equal(await search.evaluate(element => element === document.activeElement), true, 'Search keeps focus');
  await home.screenshot({path:'browser-screenshots/transitions-home-topics.png'});
  await closeScreens(home);
  console.log('PASS: real home navigation animates while topic typing keeps focus and stays still');

  // More or Less: question, result and next question on TV and both phone orientations.
  const comparisons = await room('moreless', ['Ada', 'Bo', 'Cy'], {moreLessStyle:'points', moreLessDifficulty:'medium'});
  await keepTestSeatsOnline(site, comparisons.code, [comparisons.players[2]], streams.signal);
  const tv = await screen(comparisons, comparisons.host, true);
  const phone = await screen(comparisons, comparisons.players[0].key, false);
  const landscape = await screen(comparisons, comparisons.players[1].key, false, {width:844,height:390});
  await Promise.all([tv, phone, landscape].map(page => page.locator('.game[data-phase="lobby"]').waitFor()));
  await Promise.all([tv, phone, landscape].map(clearEntries));
  await comparisons.advance();
  await Promise.all([tv, phone, landscape].map(page => arrived(page, 'moreless-vote', 'moreless-stage')));
  const originalPrompt = (await comparisons.state()).party.prompt;
  const before = await Promise.all([tv, landscape].map(entries));
  await phone.locator('[data-action="moreless-vote"]').first().click();
  await phone.getByText('Answer locked · A', {exact:true}).waitFor();
  await tv.getByText('1 of 3 answers locked', {exact:true}).waitFor();
  assert.deepEqual(await entries(tv), before[0], 'An answer count does not re-enter the TV screen');
  assert.deepEqual(await entries(landscape), before[1], 'Another player answering does not re-enter this phone');
  await tv.locator('.show-sting').waitFor({state:'detached'});
  await tv.screenshot({path:'browser-screenshots/transitions-moreless-tv-1280x720.png'});
  await landscape.screenshot({path:'browser-screenshots/transitions-moreless-phone-844x390.png'});
  const layout = await landscape.locator('.moreless-options').evaluate(element => {
    const boxes = [...element.children].map(child => child.getBoundingClientRect());
    return {width:innerWidth, documentWidth:document.scrollingElement.scrollWidth,
      boxes:boxes.map(({x,y,width,height}) => ({x,y,width,height}))};
  });
  assert.ok(layout.documentWidth <= layout.width + 2, JSON.stringify(layout));
  assert.ok(layout.boxes.every(box => box.width >= 44 && box.height >= 44 && box.x >= 0 && box.x + box.width <= layout.width + 1));
  await comparisons.advance();
  await Promise.all([tv, phone, landscape].map(page => arrived(page, 'moreless-reveal', 'moreless-stage')));
  await phone.evaluate(() => { window.__clickDuringEntrance = {surface:'.moreless-stage', button:'[data-action="moreless-vote"]'}; });
  await comparisons.advance();
  await phone.waitForFunction(() => Boolean(window.__entranceClick), null, {timeout:15000});
  const during = await phone.evaluate(() => window.__entranceClick);
  assert.deepEqual({enabled:during.enabled, reachable:during.reachable, midEntrance:during.midEntrance},
    {enabled:true, reachable:true, midEntrance:true}, 'The real answer button works during the entrance');
  assert.ok(during.opacity >= .8, 'Question is readable from its first animated frame');
  await phone.getByText('Answer locked · A', {exact:true}).waitFor();
  assert.equal((await comparisons.state(comparisons.players[0].key)).party.locked, true);
  assert.equal(await tv.locator('.moreless-stage').count(), 1, 'Only the new question exists');
  assert.ok(!(await tv.locator('.moreless-stage').innerText()).includes(originalPrompt), 'No outgoing question is retained');
  await phone.screenshot({path:'browser-screenshots/transitions-moreless-phone-390x844.png'});

  // Hold the real CSS entrance at its midpoint before animationstart can arrive
  // late on CI, then prove that changing the preference cancels that live motion.
  await landscape.evaluate(() => { window.__pauseEntrance = '.moreless-stage'; });
  await clearEntries(landscape);
  await comparisons.advance();
  await landscape.waitForFunction(() => {
    const element = document.querySelector('.game[data-phase="moreless-reveal"] .moreless-stage[data-screen-enter]');
    return element?.getAnimations().some(animation => {
      const progress = animation.effect.getComputedTiming().progress;
      return animation.animationName?.startsWith('screen-') && animation.playState === 'paused'
        && progress > 0 && progress < 1;
    });
  });
  assert.equal(await landscape.locator('[data-screen-enter]').count(), 1);
  await landscape.emulateMedia({reducedMotion:'reduce'});
  await landscape.waitForFunction(() => !document.querySelector('[data-screen-enter]'));
  assert.equal(await landscape.locator('.moreless-stage').evaluate(element =>
    element.getAnimations().filter(animation => animation.animationName?.startsWith('screen-')).length), 0,
  'Reduced motion cancels the held CSS animation as well as removing its entrance marker');
  await clearEntries(landscape);
  await comparisons.advance();
  await landscape.locator('[data-action="moreless-vote"]').first().waitFor();
  await pause(350);
  assert.equal((await entries(landscape)).length, 0, 'A reduced-motion phone gets no entrance on the next question');
  assert.equal(await landscape.locator('[data-action="moreless-vote"]').first().isEnabled(), true);
  await closeScreens(tv, phone, landscape);
  console.log('PASS: questions/results/next round, no live-update replay, immediate answers, reduced-motion cancellation, portrait/landscape');

  // A physical Bank draw changes without the room phase/index changing.
  // Bank shuffles who goes first (30 November audit), so the phone under test is whoever's turn it is.
  const bank = await room('bank', ['Ada', 'Bo'], {bankTarget:20, bankJokerCount:2});
  const bankTv = await screen(bank, bank.host, true);
  const bankPhones = await Promise.all(bank.players.map(player => screen(bank, player.key, false)));
  for (const page of bankPhones) await page.locator('.game[data-phase="lobby"]').waitFor();
  await bank.advance();
  const activeSeat = await (async () => {
    for (const [seat, player] of bank.players.entries()) {
      const own = await (await fetch(site + '/api/rooms/' + bank.code, {headers:{'x-game-key':player.key}})).json();
      if (own.bank?.currentPlayerId && own.bank.currentPlayerId === own.player?.id) return seat;
    }
    return 0;
  })();
  // The waiting player's phone stays open, which keeps their seat connected.
  const bankPhone = bankPhones[activeSeat];
  await arrived(bankPhone, 'bank-turn', 'bank-card');
  const firstCard = (await bank.state()).bank.currentCard.id;
  await Promise.all([bankTv, bankPhone].map(clearEntries));
  await bankPhone.locator('[data-bank-action="replace"]').click();
  await bankPhone.waitForFunction(old => document.querySelector('.bank-card')?.dataset.bankCard !== old, firstCard);
  await bankPhone.waitForFunction(() => window.__screenEntrances.some(entry => entry.classes.includes('bank-card')));
  await bankTv.waitForFunction(() => window.__screenEntrances.some(entry => entry.classes.includes('bank-card')));
  assert.equal(await bankPhone.locator('.bank-card').count(), 1);
  assert.equal(await bankTv.locator('.bank-card').count(), 1);
  await noCanvasMotion(bankTv);
  await bankPhone.screenshot({path:'browser-screenshots/transitions-bank-new-card.png'});
  await closeScreens(bankTv, ...bankPhones);
  console.log('PASS: a new Bank card enters on TV and phone without keeping an old card');

  // Symbol Dash: each phone's next symbols enter by themselves, while the live lanes on the TV stay as they are.
  const race = await room('quizrace', ['Ada', 'Bo'], {raceLength:'long', raceQuestionSeconds:0});
  await keepTestSeatsOnline(site, race.code, [race.players[1]], streams.signal);
  const raceTv = await screen(race, race.host, true);
  const racer = await screen(race, race.players[0].key, false);
  await racer.locator('.game[data-phase="lobby"]').waitFor();
  await race.advance();
  await racer.locator('.race-question[data-question-id]').waitFor({timeout:20000});
  await raceTv.locator('.dash-lanes').waitFor({timeout:30000});
  await raceTv.evaluate(() => { window.__keptLanes = document.querySelector('.dash-lanes'); });
  await arrived(racer, 'race', 'race-symbol-target');
  await arrived(racer, 'race', 'race-symbol-grid');
  const firstQuestion = await racer.locator('.race-question').getAttribute('data-question-id');
  await clearEntries(racer);
  await racer.locator('[data-action="race-pass"]').click();
  await racer.waitForFunction(first => {
    const question = document.querySelector('.race-question');
    return question && question.dataset.questionId !== first;
  }, firstQuestion, {timeout:15000});
  // A busy TV plus phone can consume the short paint window on
  // CI. Check that the actual next question received the real CSS entrance;
  // the earlier cases separately verify animation frames and mid-motion input.
  await racer.waitForFunction(first => window.__screenMarks.some(entry =>
    entry.animation === 'screen-content-in' && entry.classes.includes('race-symbol-grid') && entry.question !== first), firstQuestion);
  assert.equal(await racer.locator('.race-question').count(), 1, 'No old phone question is retained');
  assert.equal(await raceTv.evaluate(() => document.querySelector('.dash-lanes') === window.__keptLanes), true,
    'Phone question transitions preserve the live TV lanes');
  await noCanvasMotion(raceTv);
  await noCanvasMotion(racer);
  await racer.screenshot({path:'browser-screenshots/transitions-quizrace-next-question.png'});
  await closeScreens(raceTv, racer);
  console.log('PASS: private race symbols enter independently and the live TV lanes are preserved');
  assert.deepEqual(errors, [], 'No browser runtime errors');
} finally {
  streams.abort();
  await Promise.allSettled(contexts.map(context => context.close()));
  await browser.close();
}
