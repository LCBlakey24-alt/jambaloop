// On a short phone (360×640, a very common Android size) every answer button
// must be fully on screen and not covered by anything, for the captain (who
// also has room controls) and for an ordinary player.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { verifiedNewsNovember29 } from '../verified-news-2026-11-29.js';
import { rollKeys } from './wheel-spinners.mjs';
const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const call = async (path, key, data) => {
  const response = await fetch(site + '/api/rooms' + path, { method: data === undefined ? 'GET' : 'POST', headers: { ...(key && { 'x-game-key': key }), 'content-type': 'application/json' }, body: data === undefined ? undefined : JSON.stringify(data) });
  return response.status === 204 ? undefined : response.json();
};
const games = [
  ['classic', { format: 'choice' }], ['classic', { format: 'boolean' }], ['classic', { format: 'order' }],
  ['knockout', { format: 'choice' }], ['showdown', { format: 'choice', playStyle: 'teams', teamCount: 2 }], ['dice', { format: 'choice' }],
];
// The JUICE question exposed equal-height rows on a 320×568 phone: the long
// agency names made even "NASA" four lines tall. Keep the real wording and
// choices in the regression, both following the TV and with the full prompt.
const juice = verifiedNewsNovember29.find(question => question.id === 'news-juice-agency-2023');
const longChoices = { title: 'World News', questions: [{type: 'choice', prompt: juice.prompt,
  options: [juice.answer, ...juice.distractors], correct: 0}] };
for (const [phoneView, captainSeat] of [['answers', 0], ['full', 0], ['full', 1]]) games.push(['showdown', {
  format: 'choice', playStyle: 'teams', teamCount: 2, phoneView, customQuiz: longChoices,
}, {captainSeat}]);
games.push(['classic', {
  format: 'order', phoneView: 'full', autoReveal: false,
  customQuiz: { title: 'Ordering controls', questions: [{
    type: 'order', prompt: 'Arrange these numbers from smallest to largest.',
    options: ['One hundred', 'Two thousand', 'Three million', 'Four billion'],
  }] },
}, { orderControls: true }]);
try {
  await mkdir('browser-screenshots', {recursive: true});
  for (const [mode, extra, {captainSeat = 0, orderControls = false} = {}] of games) {
    const scenario = orderControls ? 'classic-order-controls' : `${mode}-${extra.format}${extra.customQuiz ? '-juice-' + extra.phoneView + (captainSeat ? '-sapphire' : '') : ''}`;
    const { code, host } = await call('', undefined, { mode, category: 'mixed', count: 5, seconds: 0, ...extra });
    assert.ok(code, mode + ' room');
    const keys = [];
    for (const name of ['Maya', 'Oliver']) keys.push((await call('/' + code + '/join', undefined, { name })).key);
    let state = await call('/' + code, host);
    // Sapphire / Poppy's longer team caption naturally wraps on the smallest
    // phone. Transfer room controls through the real lobby action so the
    // regression exercises that two-line caption beside the captain control.
    if (captainSeat) {
      await call('/' + code + '/captain', host, {game: state.game, player: state.players.find(player => player.name === 'Oliver').id});
      state = await call('/' + code, host);
    }
    await call('/' + code + '/advance', host, { game: state.game, phase: state.phase, index: state.index, lobbyVersion: state.lobbyVersion });
    for (let i = 0; i < 80; i++) {
      state = await call('/' + code, host);
      if (state.phase === 'question') break;
      if (state.phase === 'ready') for (const key of await rollKeys(site, code, host, keys, state)) await call('/' + code + '/roll', key, { game: state.game, index: state.index });
      await new Promise(done => setTimeout(done, 150));
    }
    assert.equal(state.phase, 'question', mode);
    const sizes = orderControls ? [[320, 568], [390, 844], [844, 390], [568, 320]] : [[360, 640], [320, 568]];
    for (const [who, key] of [['captain', keys[captainSeat]], ['player', keys[1 - captainSeat]]]) for (const [width, height] of sizes) {
      const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      await page.addInitScript(([code, key]) => { sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: false })); sessionStorage.setItem('jambaloop-welcomed', code); }, [code, key]);
      await page.goto(site + '/?room=' + code);
      await page.locator('.answers button, .answers [draggable], .order-list li').first().waitFor({ timeout: 15000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(900);
      const found = await page.evaluate(() => {
        const answers = [...document.querySelectorAll('.answers button, .order-list li')];
        const problems = [];
        for (const answer of answers) {
          const box = answer.getBoundingClientRect();
          if (box.bottom > innerHeight + 1 || box.top < 0) { problems.push('off screen: ' + answer.textContent.trim().slice(0, 24)); continue; }
          // The element actually drawn at the middle and near the bottom of the button must be the button itself.
          for (const y of [box.top + box.height / 2, box.bottom - 6]) {
            const top = document.elementFromPoint(box.left + box.width / 2, y);
            if (top && !answer.contains(top) && !top.contains(answer)) problems.push('covered by ' + (top.className || top.tagName) + ': ' + answer.textContent.trim().slice(0, 24));
          }
          // Fitting a button must not hide any of the words inside it. Check
          // every rendered text line, not merely the answer's outer box.
          if (answer.matches('.answer')) for (const child of answer.children) {
            const range = document.createRange();
            range.selectNodeContents(child);
            if ([...range.getClientRects()].some(rect => rect.top < box.top - 1 || rect.bottom > box.bottom + 1 || rect.left < box.left - 1 || rect.right > box.right + 1)) {
              problems.push('text outside answer: ' + answer.textContent.trim().slice(0, 24));
            }
          }
        }
        const captain = document.querySelector('.question-panel .captain-next');
        const team = document.querySelector('.question-panel .your-team');
        let teamLines = 0;
        if (team) {
          const range = document.createRange();
          range.selectNodeContents(team);
          teamLines = new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size;
        }
        return { count: answers.length, problems: [...new Set(problems)],
          captainBottom: captain?.getBoundingClientRect().bottom, teamText: team?.textContent, teamLines };
      });
      if (found.problems.length || extra.customQuiz) await page.screenshot({path: `browser-screenshots/short-phone-${scenario}-${who}-${width}x${height}.png`});
      assert.ok(found.count >= 2, `${mode} ${extra.format}: answers are shown`);
      assert.deepEqual(found.problems, [], `${scenario} ${who} ${width}×${height}`);
      if (extra.customQuiz && !orderControls && who === 'captain') assert.ok(found.captainBottom <= height + 1,
        `${scenario} captain control fits at ${width}×${height}: ${found.captainBottom}`);
      if (captainSeat && who === 'captain' && width === 320) {
        assert.match(found.teamText, /Team Sapphire.*Captain Poppy/);
        assert.ok(found.teamLines >= 2, 'the long-caption regression must actually render more than one line');
      }
      if (orderControls) {
        const controls = page.locator('[data-order] button, [data-action="submit-special"]');
        const problems = await controls.evaluateAll(buttons => buttons.filter(button => {
          const box = button.getBoundingClientRect();
          return box.width < 44 || box.height < 44 || box.top < 0 || box.bottom > innerHeight
            || box.left < 0 || box.right > innerWidth
            || !button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
        }).map(button => button.getAttribute('aria-label') || button.textContent));
        assert.equal(await controls.count(), 9);
        assert.deepEqual(problems, [], 'every arrow and lock button fits and can be reached');
        // Lock only at the last size so each player can exercise every layout.
        if (width === 568) {
          const labels = page.locator('[data-order] li > span:nth-child(2)');
          const before = await labels.allTextContents();
          await page.locator('[data-item="0"][data-move="1"]').press('Enter');
          assert.deepEqual(await labels.allTextContents(), [before[1], before[0], ...before.slice(2)]);
          assert.equal(await page.locator('[data-item="1"][data-move="1"]').evaluate(b => b === document.activeElement), true);
          await page.getByRole('button', { name: 'Lock in order' }).tap();
          await page.locator('[data-action="submit-special"]').waitFor({state: 'detached'});
          assert.deepEqual((await call('/' + code, key)).selection, [1, 0, 2, 3]);
        }
      }
      await context.close();
    }
    console.log(`PASS: ${scenario} answers and their full text are visible and uncovered on short phones`);
  }
  // Spotlight Wheel: everybody has a turn as contestant, the captain too, with a Pause button. Nothing sits on an answer.
  {
    const { code, host } = await call('', undefined, { mode: 'spotlight', category: 'mixed', count: 1, seconds: 0 });
    const keys = [], pages = [];
    for (const name of ['Bartholomew', 'Maya', 'Theo']) keys.push((await call('/' + code + '/join', undefined, { name })).key);
    for (const key of keys.slice(0, 2)) {
      const context = await browser.newContext({ viewport: { width: 568, height: 320 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
      await context.addInitScript(([code, key]) => { sessionStorage.setItem('quizmas-session', JSON.stringify({ code, key, host: false })); sessionStorage.setItem('jambaloop-welcomed', code); }, [code, key]);
      const page = await context.newPage();
      await page.goto(site + '/', { waitUntil: 'domcontentloaded' });
      pages.push(page);
    }
    const seen = new Set();
    for (let tries = 0; tries < 120 && !seen.has('captain spotlight-answer acting'); tries++) {
      const state = await call('/' + code, host);
      if (state.phase === 'finished') break;
      if (['spotlight-expert', 'spotlight-answer'].includes(state.phase)) for (const [who, key, page] of [['captain', keys[0], pages[0]], ['player', keys[1], pages[1]]]) {
        const { party } = await call('/' + code, key);
        const acting = state.phase === 'spotlight-expert' ? party.expertTurn : party.contestantTurn, name = `${who} ${state.phase} ${acting ? 'acting' : 'watching'}`;
        if (seen.has(name)) continue;
        seen.add(name);
        for (const [width, height] of [[568, 320], [667, 331], [320, 568]]) {
          await page.setViewportSize({ width, height });
          await page.locator(`.game[data-phase="${state.phase}"] .spotlight-question-stage`).waitFor({ timeout: 15000 });
          await page.waitForTimeout(500);
          const covered = await page.evaluate(() => {
            const bar = document.querySelector('.round-pace')?.getBoundingClientRect();
            const boxes = [...document.querySelectorAll('.spotlight-options > *, .spotlight-question-stage li, .game-top button, .spotlight-footer .button')].filter(part => part.getBoundingClientRect().width);
            const outside = boxes.filter(part => { const box = part.getBoundingClientRect(); return box.bottom > innerHeight + 1 || box.right > innerWidth + 1; });
            const under = !bar?.width ? [] : boxes.filter(part => { const box = part.getBoundingClientRect(); return Math.min(box.right, bar.right) - Math.max(box.left, bar.left) > 1 && Math.min(box.bottom, bar.bottom) - Math.max(box.top, bar.top) > 1; });
            return [...outside, ...under].map(part => part.textContent.trim());
          });
          await page.screenshot({ path: `browser-screenshots/${name.replaceAll(' ', '-')}-${width}x${height}.png` });
          assert.deepEqual(covered, [], `${name} ${width}x${height}: the time and Pause cover nothing`);
        }
      }
      await call('/' + code + '/advance', host, { game: state.game, phase: state.phase, index: state.index, lobbyVersion: state.lobbyVersion }).catch(() => {});
      await new Promise(done => setTimeout(done, 300));
    }
    assert.ok(seen.has('captain spotlight-answer acting'), 'the captain had a turn as contestant: ' + [...seen]);
    console.log('PASS: Spotlight Wheel answers are clear of the time and the captain\'s Pause');
  }
} finally { await browser.close(); }
