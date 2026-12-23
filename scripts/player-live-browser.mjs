// Phone-first acceptance: a real room and two devices at both phone orientations.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({
  headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage']
});
await mkdir('browser-screenshots', { recursive: true });
try {
  for (const [width, height] of [[390, 844], [844, 390]]) {
    const context = await browser.newContext({
      viewport: { width, height }, deviceScaleFactor: 1, hasTouch: true, isMobile: true
    });
    const errors = [];
    const create = await context.request.post(site + '/api/rooms', { data: {
      mode: 'classic', format: 'choice', category: 'general', count: 5,
      seconds: 30, playStyle: 'individual', autoReveal: false
    } });
    assert.equal(create.status(), 201, await create.text());
    const { code, host } = await create.json();
    const playerKeys = [];
    for (const name of ['Alex', 'Bailey']) {
      const joined = await context.request.post(site + '/api/rooms/' + code + '/join', { data: { name } });
      assert.equal(joined.status(), 201, await joined.text());
      playerKeys.push((await joined.json()).key);
    }
    await context.addInitScript(session => {
      sessionStorage.setItem('quizmas-session', JSON.stringify(session));
    }, { code, key: playerKeys[0], host: false });

    const player = await context.newPage();
    player.on('pageerror', error => errors.push(error.message));
    await player.goto(site, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await player.locator('.hand-lobby').waitFor({ timeout: 15000 });
    const advance = await context.request.post(site + '/api/rooms/' + code + '/advance', {
      headers: { 'x-game-key': host }, data: { game: 1, index: 0, phase: 'lobby' }
    });
    assert.equal(advance.status(), 204, await advance.text());

    await player.locator('.player-only[data-phase="question"] .question-panel').waitFor({ timeout: 15000 });
    const choices = player.locator('.question-panel .answer[data-action="answer"]');
    assert.equal(await choices.count(), 4, 'Four real quiz choices should appear on the phone');
    assert.equal(await player.locator('.player-timer .timer').count(), 1, 'Time remaining should be legible');
    const layout = await player.evaluate(() => {
      const app = document.querySelector('#app');
      const choices = [...document.querySelectorAll('.question-panel .answer[data-action="answer"]')];
      return {
        // One screen (owner, 23 December 2026): nothing scrolls, so everything must be on the glass at once.
        scrollMode: getComputedStyle(app).overflowY, fit: document.querySelector('#app > .one-screen')?.dataset.fit ?? 'whole',
        off: [...document.querySelectorAll('.game-top button, .player-timer .timer, .question-panel > h2, .question-panel .answer, .question-panel button')]
          .filter(part => part.checkVisibility()).filter(part => { const box = part.getBoundingClientRect(); return box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1; })
          .map(part => part.className || part.tagName),
        hiddenChoices: choices.filter(choice => Boolean(choice.closest('[data-deck-hidden]'))).length,
        pagerVisible: [...document.querySelectorAll('.mobile-pager')].some(nav => !nav.hidden),
        choicesMinHeight: Math.min(...choices.map(choice => choice.getBoundingClientRect().height))
      };
    });
    assert.equal(layout.scrollMode, 'hidden', 'A question is one locked screen');
    assert.notEqual(layout.fit, 'scroll', 'An ordinary question never needs scrolling');
    assert.equal(layout.hiddenChoices, 0, 'No question options may be hidden behind another page');
    assert.equal(layout.pagerVisible, false, 'Do not paginate an active question');
    assert.deepEqual(layout.off, [], 'Everything is on the screen at ' + width + 'x' + height + ': ' + JSON.stringify(layout));
    assert.ok(layout.choicesMinHeight >= 55, 'Tappable answers should be comfortable in both orientations');
    await player.screenshot({ path: `browser-screenshots/player-question-${width}x${height}.png`, fullPage: false });

    await choices.nth(1).click();
    await player.locator('.player-answer-feedback[data-feedback="locked"]').waitFor({ timeout: 10000 });
    assert.equal(await choices.nth(1).isDisabled(), true, 'The selection must not be submitted twice');
    assert.match(await player.locator('.player-answer-feedback').innerText(), /Answer locked in/);
    await player.screenshot({ path: `browser-screenshots/player-locked-${width}x${height}.png`, fullPage: false });

    // A refreshed/reconnected phone must recover the server's locked answer,
    // not reopen voting or silently send the same choice a second time.
    const beforeReload = await context.request.get(site + '/api/rooms/' + code, {
      headers: { 'x-game-key': host }
    });
    assert.equal(beforeReload.status(), 200);
    assert.equal((await beforeReload.json()).answered, 1, 'The answer should be counted exactly once');
    await player.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await player.locator('.player-only[data-phase="question"] .player-answer-feedback[data-feedback="locked"]')
      .waitFor({timeout:15000});
    assert.equal(await player.locator('.question-panel .answer[data-action="answer"]').count(),4);
    assert.equal(await player.locator('.question-panel .answer[data-action="answer"]').nth(1).isDisabled(),true,
      'A restored player must not be allowed to resubmit an already-locked answer');
    const afterReload = await context.request.get(site + '/api/rooms/' + code, {
      headers: { 'x-game-key': host }
    });
    assert.equal(afterReload.status(),200);
    assert.equal((await afterReload.json()).answered,1,'A reloaded phone must not add another answer');
    await player.screenshot({ path: `browser-screenshots/player-reconnected-locked-${width}x${height}.png`, fullPage:false });


    const reveal = await context.request.post(site + '/api/rooms/' + code + '/advance', {
      headers: { 'x-game-key': host }, data: { game: 1, index: 0, phase: 'question' }
    });
    assert.equal(reveal.status(), 204, await reveal.text());
    await player.locator('.player-only[data-phase="reveal"] .player-answer-feedback').waitFor({ timeout: 10000 });
    const state = await player.locator('.player-answer-feedback').getAttribute('data-feedback');
    assert.ok(['correct', 'incorrect'].includes(state), 'Player receives a clear post-reveal result');
    // Reloading again after reveal retains the user's personal result.
    await player.reload({waitUntil:'domcontentloaded',timeout:30000});
    await player.locator('.player-only[data-phase="reveal"] .player-answer-feedback')
      .waitFor({timeout:15000});
    assert.equal(await player.locator('.player-answer-feedback').getAttribute('data-feedback'),state,
      'Reconnected phone must show the same server-authoritative reveal result');
    assert.equal(await player.locator('.question-panel .answer').count(), 4);
    assert.deepEqual(errors, []);
    await player.screenshot({ path: `browser-screenshots/player-reveal-${width}x${height}.png`, fullPage: false });
    await context.close();
    console.log('PASS: live phone question/answer/reveal at ' + width + 'x' + height);
  }
} finally {
  await browser.close();
}
