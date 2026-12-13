// The Night Broker in real browsers: a TV at 1280×720 driven with the remote's arrow keys and OK, and three phones
// (320×568 portrait, 568×320 landscape, 390×844) completing a Quick game through their own buttons. Every
// step checks that a tipster's secret locker and lean appear on their phone alone, that nothing unopened is
// drawn on the TV or another phone, that no screen scrolls sideways and that reduced motion stays still.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const output = process.env.OFFER_SCREENSHOTS || 'browser-screenshots';
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome', args:['--no-sandbox', '--disable-dev-shm-usage']});
await mkdir(output, {recursive:true});
const fireAgent = 'Mozilla/5.0 (Linux; Android 9; AFTKA Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 Chrome/120.0.6099.230 Safari/537.36';
const errors = [];
const failedAssets = [];
const capture = (page, name) => page.screenshot({animations:'disabled', path:`${output}/offer-${name}.png`});
const session = page => page.evaluate(() => JSON.parse(sessionStorage.getItem('quizmas-session')));

async function screen(name, options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(name + ': ' + error.message));
  page.on('response', response => {
    const path = new URL(response.url()).pathname;
    if (response.status() >= 400 && /\.(svg|webp|css|js|woff2|png)$/.test(path)) failedAssets.push(path + ':' + response.status());
  });
  return page;
}

async function send(page, button, endpoint, touch = false) {
  const [response] = await Promise.all([
    page.waitForResponse(res => res.request().method() === 'POST' && new URL(res.url()).pathname.endsWith('/' + endpoint)),
    touch ? button.tap() : button.click(),
  ]);
  if (!response.ok()) assert.fail(endpoint + ' returned ' + response.status() + ' ' + await response.text());
}

/** No sideways scrolling, every stage element on screen horizontally; on phones every enabled button is a 44px target. */
async function fit(page, {tv = false} = {}) {
  await page.evaluate(() => document.fonts.ready);
  const result = await page.evaluate(tv => {
    const width = innerWidth, height = innerHeight;
    const root = document.scrollingElement;
    const stage = document.querySelector('.offer-stage');
    const boxes = [...document.querySelectorAll('.offer-stage, .offer-stage button:not([disabled]), .offer-locker, .offer-head')]
      .filter(element => element.getClientRects().length).map(element => {
        const box = element.getBoundingClientRect();
        return {x:box.x, right:box.right, bottom:box.bottom, w:box.width, h:box.height, button:element.tagName === 'BUTTON', label:(element.getAttribute('aria-label') || element.textContent).trim().slice(0, 40)};
      });
    return {width, height, stage:Boolean(stage), sideways:root.scrollWidth > width + 1, tall:root.scrollHeight > height + 1,
      bad:boxes.filter(box => box.x < -1 || box.right > width + 1 || (tv && box.bottom > height + 1) || (!tv && box.button && (box.w < 43.5 || box.h < 43.5)))};
  }, tv);
  assert.ok(result.stage && !result.sideways && !result.bad.length && (!tv || !result.tall), 'layout ' + JSON.stringify(result));
}

async function rendered(page, state) {
  await page.waitForFunction(({gameId, revision}) => {
    const stage = document.querySelector('.offer-stage');
    return stage?.dataset.offerGameId === gameId && Number(stage.dataset.offerRevision) === revision;
  }, {gameId:state.offer.gameId, revision:state.offer.revision}, {timeout:10000});
}

/** The remote: arrow keys until `selector` is highlighted, then OK. Fails if the arrows cannot reach it. */
async function remotePress(tv, selector, endpoint) {
  const target = tv.locator(selector).first();
  await target.waitFor();
  const reached = async () => tv.evaluate(selector => document.activeElement?.matches(selector), selector);
  for (const key of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp']) {
    if (await reached()) break;
    await tv.keyboard.press(key);
  }
  assert.ok(await reached(), 'the remote reaches ' + selector);
  const ring = await tv.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  assert.notEqual(ring, 'none', 'the highlighted control shows a focus ring');
  await Promise.all([
    tv.waitForResponse(res => res.request().method() === 'POST' && new URL(res.url()).pathname.endsWith('/' + endpoint)),
    tv.keyboard.press('Enter'),
  ]);
}

try {
  const tv = await screen('tv', {viewport:{width:1280, height:720}, userAgent:fireAgent, hasTouch:false, reducedMotion:'reduce'});
  await tv.goto(site, {waitUntil:'domcontentloaded'});
  const created = await tv.request.post(site + '/api/rooms', {data:{mode:'offer', category:'mixed', format:'choice', count:1, seconds:0,
    playStyle:'individual', offerRules:{size:'quick'}}});
  assert.equal(created.status(), 201);
  const room = await created.json();
  const url = site + '/api/rooms/' + room.code;
  const snapshot = async key => {
    const response = await tv.request.get(url, {headers:{'x-game-key':key}});
    assert.equal(response.status(), 200);
    return response.json();
  };
  await tv.evaluate(room => sessionStorage.setItem('quizmas-session', JSON.stringify({code:room.code, key:room.host, host:true})), room);
  await tv.goto(site, {waitUntil:'domcontentloaded'});
  await tv.locator('.game[data-phase="lobby"]').waitFor();

  const phones = [];
  for (const [name, width, height, reducedMotion] of [['Ada', 320, 568, 'reduce'], ['Bo', 568, 320, 'reduce'], ['Cy', 390, 844, 'no-preference']]) {
    const page = await screen(name, {viewport:{width, height}, isMobile:true, hasTouch:true, reducedMotion});
    await page.goto(site + '/?join=' + room.code, {waitUntil:'domcontentloaded'});
    const form = page.locator('#join-form');
    await form.locator('input[name="name"]').fill(name);
    await send(page, form.locator('button[type="submit"]').first(), 'join', true);
    await page.locator('.game[data-phase="lobby"]').waitFor();
    const seat = await session(page);
    const personal = await snapshot(seat.key);
    phones.push({name, page, key:seat.key, id:personal.player.id, width, isCaptain:personal.isCaptain});
  }
  await capture(tv, 'tv-lobby');
  // The captain's settings form carries The Night Broker's own rules and none of the quiz settings.
  const captainSeat = phones.find(phone => phone.isCaptain);
  assert.ok(captainSeat, 'one phone is the captain');
  const captainPage = captainSeat.page;
  await captainPage.locator('[data-action="configure"]:visible').first().tap();
  const settings = captainPage.locator('#configure-form');
  await settings.locator('select[name="offerSize"]').waitFor();
  for (const name of ['seconds', 'count', 'difficulty', 'quiz']) assert.equal(await settings.locator(`[name="${name}"]`).isVisible(), false, name + ' is not an Offer setting');
  assert.equal(await settings.locator('select[name="offerSize"]').inputValue(), 'quick', 'the form shows the room’s rules');
  await settings.locator('select[name="offerFinalSwap"]').selectOption('off');
  await settings.locator('select[name="offerRanking"]').selectOption('best');
  await send(captainPage, settings.locator('button[type="submit"]'), 'configure', true);
  assert.deepEqual((await snapshot(room.host)).offerRules, {size:'quick', finalSwap:false, ranking:'best', spot:false, format:'auto', teams:3, draw:4});
  await captainPage.locator('[data-action="configure"]:visible').first().tap();
  await settings.locator('select[name="offerFinalSwap"]').selectOption('on');
  await settings.locator('select[name="offerRanking"]').selectOption('total');
  await send(captainPage, settings.locator('button[type="submit"]'), 'configure', true);
  assert.equal((await snapshot(room.host)).offerRules.finalSwap, true);
  await captainPage.locator('.game[data-phase="lobby"]').waitFor();
  const lobby = await snapshot(room.host);
  assert.match(await tv.locator('body').innerText(), /Fictional points only|Quick hall/);
  await tv.request.post(url + '/advance', {headers:{'x-game-key':room.host}, data:{game:lobby.game, phase:lobby.phase, index:lobby.index, lobbyVersion:lobby.lobbyVersion}});
  await tv.locator('.offer-stage').waitFor();
  assert.ok(await tv.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches));

  /** Every screen at the current revision, with the privacy rules checked on each. */
  async function check(label) {
    const truthHost = await snapshot(room.host);
    await rendered(tv, truthHost);
    for (const phone of phones) await rendered(phone.page, truthHost);
    const tvHtml = await tv.locator('.offer-stage').innerHTML();
    assert.ok(!tvHtml.includes('offer-secret'), label + ': the TV never draws a secret card');
    const turn = truthHost.offer.turn;
    const sealed = turn ? turn.lockers.filter(locker => !('value' in locker)).map(locker => locker.number) : [];
    for (const phone of phones) {
      const own = await snapshot(phone.key);
      const secret = phone.page.locator('.offer-secret');
      if (own.offer.mine) {
        assert.equal(await secret.count(), 1, label + ': ' + phone.name + ' sees their own secret');
        const text = await secret.innerText();
        if (own.offer.mine.locker) assert.match(text, new RegExp('Locker ' + own.offer.mine.locker + ' holds'));
        // Nobody else shows this locker's value while it is sealed for them.
        for (const other of [tv, ...phones.filter(entry => entry !== phone).map(entry => entry.page)]) {
          const ticket = other.locator(`.offer-locker[data-offer-number="${own.offer.mine.locker}"] .offer-locker-ticket`);
          if (own.offer.mine.locker && sealed.includes(own.offer.mine.locker)) assert.equal(await ticket.count(), 0, label + ': another screen shows ' + phone.name + '’s locker');
          if (other !== tv) {
            const words = await other.locator('.offer-secret').allInnerTexts();
            if (own.offer.mine.locker) assert.ok(!words.some(text => text.includes('Locker ' + own.offer.mine.locker + ' holds ' + own.offer.mine.value.toLocaleString('en-GB'))
              && !text.includes('ONLY ON YOUR PHONE')), label + ': ' + phone.name + '’s card copied elsewhere');
          }
        }
      } else assert.equal(await secret.count(), 0, label + ': ' + phone.name + ' has no secret card');
      for (const number of sealed) {
        assert.equal(await phone.page.locator(`.offer-locker[data-offer-number="${number}"] .offer-locker-ticket`).count(), 0, label + ': ' + phone.name + ' sees sealed locker ' + number);
      }
      await fit(phone.page);
    }
    for (const number of sealed) assert.equal(await tv.locator(`.offer-locker[data-offer-number="${number}"] .offer-locker-ticket`).count(), 0);
    await fit(tv, {tv:true});
    assert.equal(await tv.evaluate(() => document.getAnimations().filter(animation => animation.playState === 'running' && animation.effect?.target?.closest?.('.offer-stage')).length), 0, label + ': reduced motion keeps the TV still');
    return truthHost;
  }

  const plans = ['take', 'swap', 'keep'];
  for (let turnNumber = 0; turnNumber < 3; turnNumber++) {
    let state = await check('turn ' + (turnNumber + 1) + ' start');
    const contestant = phones.find(phone => phone.id === state.offer.turn.contestant.id);
    const tipsters = phones.filter(phone => phone !== contestant);
    assert.equal(await tv.locator('[data-action^="offer-"]').count(), 0, 'the TV has no contestant buttons');
    for (const phone of tipsters) assert.equal(await phone.page.locator('[data-action="offer-pick"]').count(), 0);
    if (turnNumber === 0) { await capture(tv, 'tv-pick'); await capture(contestant.page, 'phone-pick-' + contestant.width); }
    await send(contestant.page, contestant.page.locator('[data-action="offer-pick"]').nth(turnNumber + 2), 'offer', true);
    state = await check('picked');
    if (turnNumber === 0) for (const phone of tipsters) await capture(phone.page, 'phone-secret-' + phone.width);
    // Ask the room once, before opening.
    await send(contestant.page, contestant.page.locator('[data-action="offer-ask"]'), 'offer', true);
    state = await check('asking');
    if (turnNumber === 0) { await capture(tv, 'tv-asking'); await capture(tipsters[0].page, 'phone-claim-' + tipsters[0].width); }
    await send(tipsters[0].page, tipsters[0].page.locator('[data-action="offer-claim"][data-offer-band="high"]'), 'offer', true);
    await send(tipsters[1].page, tipsters[1].page.locator('[data-action="offer-claim"][data-offer-band="low"]'), 'offer', true);
    state = await check('claims');
    assert.equal(state.offer.turn.claims.length, 2);
    const plan = plans[turnNumber];
    for (;;) {
      state = await snapshot(room.host);
      const stage = state.offer.turn.stage;
      if (stage === 'open') {
        await rendered(contestant.page, state);
        await send(contestant.page, contestant.page.locator('[data-action="offer-open"]:enabled').first(), 'offer', true);
      } else if (stage === 'offer') {
        await check('offer ' + state.offer.turn.offers.length);
        if (turnNumber === 0 && state.offer.turn.offers.length === 1) { await capture(tv, 'tv-offer'); await capture(contestant.page, 'phone-offer-' + contestant.width); }
        await send(contestant.page, contestant.page.locator(`[data-action="offer-decide"][data-offer-choice="${plan === 'take' ? 'take' : 'play'}"]`), 'offer', true);
      } else if (stage === 'final') {
        await check('final');
        if (turnNumber === 1) { await capture(tv, 'tv-final'); await capture(contestant.page, 'phone-final-' + contestant.width); }
        await send(contestant.page, contestant.page.locator(`[data-action="offer-decide"][data-offer-choice="${plan}"]`), 'offer', true);
      } else break;
    }
    assert.equal(state.offer.turn.stage, 'reveal');
    await check('reveal');
    if (turnNumber === 0) await capture(tv, 'tv-reveal');
    await remotePress(tv, '.offer-next', 'advance');
    state = await check('result');
    assert.equal(state.phase, 'offer-result');
    assert.equal(state.offer.turn.decision.kind, plan === 'take' ? 'deal' : plan);
    await capture(tv, 'tv-result-' + (turnNumber + 1));
    for (const phone of phones) if (turnNumber === 1) await capture(phone.page, 'phone-result-' + phone.width);
    await remotePress(tv, '.offer-next', 'advance');
  }
  const finished = await snapshot(room.host);
  assert.equal(finished.phase, 'finished');
  await tv.locator('[data-offer-final]').waitFor();
  await fit(tv, {tv:true});
  await capture(tv, 'tv-finale');
  for (const phone of phones) {
    await phone.page.locator('[data-offer-final]').waitFor();
    await fit(phone.page);
    await capture(phone.page, 'phone-finale-' + phone.width);
  }
  assert.match(await tv.locator('.offer-finale').innerText(), /FICTIONAL POINTS ONLY/i);

  // A full hall for nine: the room plays in teams by default. The 20-locker TV and a team phone must fit.
  const big = await (await tv.request.post(site + '/api/rooms', {data:{mode:'offer', category:'mixed', format:'choice', count:1, seconds:0,
    playStyle:'individual', offerRules:{size:'full'}}})).json();
  const bigUrl = site + '/api/rooms/' + big.code;
  const seats = [];
  for (let n = 1; n <= 9; n++) {
    const joined = await tv.request.post(bigUrl + '/join', {data:{name:'Player ' + n}});
    assert.equal(joined.status(), 201);
    seats.push(await joined.json());
  }
  const bigLobby = await (await tv.request.get(bigUrl, {headers:{'x-game-key':big.host}})).json();
  await tv.request.post(bigUrl + '/advance', {headers:{'x-game-key':big.host}, data:{game:bigLobby.game, phase:bigLobby.phase, index:bigLobby.index, lobbyVersion:bigLobby.lobbyVersion}});
  await tv.evaluate(big => sessionStorage.setItem('quizmas-session', JSON.stringify({code:big.code, key:big.host, host:true})), big);
  await tv.goto(site, {waitUntil:'domcontentloaded'});
  await tv.locator('.offer-stage').waitFor();
  const bigState = await (await tv.request.get(bigUrl, {headers:{'x-game-key':big.host}})).json();
  assert.equal(bigState.offer.format, 'teams');
  assert.equal(await tv.locator('.offer-locker').count(), 20);
  await fit(tv, {tv:true});
  await capture(tv, 'tv-teams-full-hall');
  const teamPhone = phones[0].page;
  for (const seat of seats) {
    const view = await (await tv.request.get(bigUrl, {headers:{'x-game-key':seat.key}})).json();
    const role = bigState.offer.turn.contestant.members.includes(view.player.id) ? 'team' : 'tipster';
    if (await teamPhone.evaluate(role => document.body.dataset.offerShot === role, role)) continue;
    await teamPhone.evaluate(({big, seat}) => sessionStorage.setItem('quizmas-session', JSON.stringify({code:big.code, key:seat.key, host:false})), {big, seat});
    await teamPhone.goto(site, {waitUntil:'domcontentloaded'});
    await teamPhone.locator('.offer-stage').waitFor();
    await fit(teamPhone);
    await capture(teamPhone, 'phone-full-' + role + '-320');
    await teamPhone.evaluate(role => { document.body.dataset.offerShot = role; }, role);
  }
  assert.deepEqual(errors, []);
  assert.deepEqual([...new Set(failedAssets)], []);
  console.log('PASS: The Night Broker, three phones and a remote-driven TV complete a Quick game; secrets stay on their own phones; layouts fit at 320 portrait, 568 landscape, 390 and 1280×720; reduced motion is still.');
} finally {
  await browser.close();
}
