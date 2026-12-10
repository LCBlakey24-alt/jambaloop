// Real room regression: a timed 320×568 So Close phone clipped Lock in my
// guess although the document reported zero overflow. Check the hit target,
// ruler alignment and full prompt, for ordinary players and captains. Way Off
// shares this controller. No DOM fixtures or forced scrolling are used.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {makeSoCloseQuestions} from '../questions.js';
import {questionHistoryId} from '../public/question-history.js';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({headless: true, executablePath: process.env.CHROME_BIN || undefined,
  args: ['--no-sandbox', '--disable-dev-shm-usage']});
const errors = [];
const streams = [];
const call = async (path, key, data) => {
  const response = await fetch(site + '/api/rooms' + path, {method: data === undefined ? 'GET' : 'POST',
    headers: {'content-type': 'application/json', ...(key && {'x-game-key': key})},
    body: data === undefined ? undefined : JSON.stringify(data)});
  assert.ok(response.ok, `${path}: ${response.status} ${response.ok ? '' : await response.text()}`);
  return response.status === 204 ? undefined : response.json();
};
// Use actual history to draw the longest Animals estimate first, rather than
// relying on a fortunate short random question for the full-phone layout.
const questions = makeSoCloseQuestions('animals', 1000);
const longest = [...questions].sort((a, b) => b.prompt.length - a.prompt.length)[0];
const seenQuestions = questions.filter(question => question.prompt !== longest.prompt).map(question => questionHistoryId(question.prompt));
const dimensions = [[320, 568], [390, 844], [844, 390]];

async function check(page, label) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const result = await page.evaluate(() => {
    const problems = [];
    const editor = document.querySelector('.so-close-editor');
    const buttons = [...editor.querySelectorAll('button, input'), ...document.querySelectorAll('.round-footer button')];
    for (const control of buttons) {
      const box = control.getBoundingClientRect();
      if (!box.height || control.hidden) continue;
      const name = control.getAttribute('aria-label') || control.textContent.trim() || 'number input';
      if (box.left < 0 || box.right > innerWidth + 1 || box.top < 0 || box.bottom > innerHeight + 1) problems.push(`${name} outside viewport: ${box.bottom}`);
      for (const y of [box.top + box.height / 2, box.bottom - 3]) {
        const hit = document.elementFromPoint(box.left + box.width / 2, y);
        if (!hit || !control.contains(hit)) problems.push(`${name} is clipped or covered by ${hit?.className || 'viewport edge'}`);
      }
      if (!control.matches('[data-precision]') && box.height < 44) problems.push(`${name} is shorter than 44px`);
    }
    const currentNumber = editor.querySelector('.ruler-number.current');
    const current = currentNumber.getBoundingClientRect();
    const pointer = editor.querySelector('.ruler-pointer').getBoundingClientRect();
    const ruler = editor.querySelector('.ruler-wheel').getBoundingClientRect();
    if (Math.abs((current.top + current.bottom) / 2 - (pointer.top + pointer.bottom) / 2) > 2) problems.push('Current number is not centred on the reading line');
    if (current.top < ruler.top || current.bottom > ruler.bottom) problems.push('Current number is clipped');
    if (currentNumber.scrollWidth > currentNumber.clientWidth + 1) problems.push('Current number loses digits');
    const input = editor.querySelector('input');
    if (!input.labels?.length) problems.push('Input lost its label');
    const heading = document.querySelector('.question-panel > h2');
    const range = document.createRange(); range.selectNodeContents(heading);
    if ([...range.getClientRects()].some(rect => rect.top < 0 || rect.bottom > innerHeight || rect.right > innerWidth)) problems.push('Question text is clipped');
    return {problems, rulerHeight: ruler.height, submitBottom: editor.querySelector('[data-action="submit-special"]').getBoundingClientRect().bottom,
      scroll: [document.querySelector('#app').scrollTop, scrollY], width: [document.documentElement.scrollWidth, innerWidth]};
  });
  if (result.problems.length) await page.screenshot({path: `browser-screenshots/${label}-failure.png`});
  assert.deepEqual(result.problems, [], `${label}: ${JSON.stringify(result)}`);
  assert.deepEqual(result.scroll, [0, 0], `${label}: controls fit without scrolling`);
  assert.ok(result.width[0] <= result.width[1] + 1, `${label}: no sideways overflow`);
  return result;
}

async function reachableWithScroll(page, label) {
  // Extra-small viewports and a keyboard must retain the existing accessible
  // scroll escape rather than compressing controls into one another.
  for (const control of await page.locator('.so-close-editor button, .so-close-editor input, .round-footer button').all()) {
    if (!await control.isVisible()) continue;
    await control.evaluate(element => element.scrollIntoView({block: 'center'}));
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
    const reachable = await control.evaluate(element => {
      const box = element.getBoundingClientRect();
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return box.height >= 24 && element.contains(hit);
    });
    assert.ok(reachable, `${label}: ${await control.getAttribute('aria-label') || await control.textContent()} is reachable`);
  }
}

try {
  await mkdir('browser-screenshots', {recursive: true});
  for (const [mode, phoneView, seconds] of [
    ['soclose', 'answers', 120], ['soclose', 'full', 120],
    ['wayoff', 'answers', 120], ['wayoff', 'full', 120], ['soclose', 'answers', 0],
  ]) {
    const {code, host} = await call('', undefined, {mode, format: 'estimate', category: 'animals', count: 5, seconds, phoneView, seenQuestions});
    // A real TV live connection prevents the separate emergency host-recovery
    // panel from replacing the normal games-night controller during this check.
    const controller = new AbortController(); streams.push(controller);
    const live = await fetch(site + '/api/rooms/' + code + '/live', {headers: {'x-game-key': host}, signal: controller.signal});
    assert.equal(live.status, 200);
    void live.body.pipeTo(new WritableStream({write() {}})).catch(error => { if (error.name !== 'AbortError') errors.push(error.message); });
    const players = [];
    for (const name of ['Maya', 'Oliver', 'Rory']) players.push(await call('/' + code + '/join', undefined, {name}));
    const lobby = await call('/' + code, host);
    await call('/' + code + '/advance', host, {game: lobby.game, index: lobby.index, phase: lobby.phase, lobbyVersion: lobby.lobbyVersion});
    const round = await call('/' + code, host);
    assert.equal(round.question.prompt, longest.prompt, 'History selects the longest authored Animals question');
    for (const [seat, who] of [[1, 'player'], [0, 'captain']]) {
      const context = await browser.newContext({viewport: {width: 320, height: 568}, isMobile: true, hasTouch: true, reducedMotion: 'reduce'});
      await context.addInitScript(({code, key}) => {
        sessionStorage.setItem('quizmas-session', JSON.stringify({code, key, host: false}));
        sessionStorage.setItem('jambaloop-welcomed', code);
      }, {code, key: players[seat].key});
      const page = await context.newPage(); page.on('pageerror', error => errors.push(error.message));
      await page.goto(site + '/?room=' + code, {waitUntil: 'domcontentloaded'});
      await page.locator('.so-close-editor').waitFor({timeout: 20000});
      for (const [width, height] of seconds ? dimensions : [dimensions[0]]) {
        await page.setViewportSize({width, height});
        const label = `${mode}-${phoneView}-${seconds ? 'timed' : 'untimed'}-${who}-${width}x${height}`;
        const result = await check(page, label);
        if (width === 320) await page.screenshot({path: `browser-screenshots/${label}.png`});
        console.log(`PASS: ${label}; ruler ${result.rulerHeight.toFixed(1)}px, Lock bottom ${result.submitBottom.toFixed(1)}px`);
      }
      if (mode === 'soclose' && phoneView === 'full' && who === 'captain') {
        await page.setViewportSize({width: 320, height: 400});
        await reachableWithScroll(page, '400px-high accessibility fallback');
        await page.setViewportSize({width: 390, height: 844});
        await page.locator('[data-number]').focus();
        // Headless Chrome does not open an OS keyboard. Exercise the production
        // visualViewport resize handler explicitly; device keyboard testing is
        // still a separate check, not something this emulation can guarantee.
        await page.evaluate(() => {
          Object.defineProperty(visualViewport, 'height', {configurable: true, value: 320});
          visualViewport.dispatchEvent(new Event('resize'));
        });
        await page.waitForFunction(() => document.documentElement.classList.contains('mobile-keyboard'));
        await page.waitForTimeout(350); // mobile-deck.js keeps the focused field above the keyboard.
        await reachableWithScroll(page, 'simulated keyboard viewport');
        await page.screenshot({path: 'browser-screenshots/soclose-simulated-keyboard.png'});
        await page.evaluate(() => { delete visualViewport.height; visualViewport.dispatchEvent(new Event('resize')); });
        await page.waitForFunction(() => !document.documentElement.classList.contains('mobile-keyboard'));
        console.log('PASS: 400px-high and simulated keyboard viewports retain reachable controls');
      }
      // The compact ruler preserves the actual arrow/precision/input behaviour.
      await page.setViewportSize({width: 320, height: 568});
      await page.evaluate(() => { document.querySelector('#app').scrollTop = 0; scrollTo(0, 0); });
      await page.locator('[data-precision="1000"]').click();
      await page.locator('.so-close-wheel [data-step="1"]').click();
      assert.equal(await page.locator('[data-number]').inputValue(), '1000');
      await page.locator('[data-number]').fill('999999999999');
      await check(page, `${mode}-${phoneView}-${who}-maximum-number`);
      await page.locator('[data-number]').fill('765432');
      await check(page, `${mode}-${phoneView}-${who}-typed`);
      await page.locator('[data-action="submit-special"]').click();
      await page.getByText('GUESS LOCKED', {exact: true}).waitFor();
      assert.equal((await call('/' + code, players[seat].key)).selection, 765432);
      await context.close();
    }
    controller.abort();
  }
  assert.deepEqual(errors, [], 'No browser JavaScript errors');
} finally { for (const stream of streams) stream.abort(); await browser.close(); }
