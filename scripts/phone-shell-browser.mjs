// Shared phone chrome must fit beside a live clock and keep the game's own ink
// colours. Exercise real rooms rather than a screenshot-only fixture.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined,
  args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const call = async (path, key, body) => {
  const response = await fetch(site + '/api/rooms' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', ...(key && { 'x-game-key': key }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  assert.ok(response.ok, 'room operation: ' + response.status);
  return response.status === 204 ? undefined : response.json();
};
try {
  await mkdir('browser-screenshots', { recursive: true });
  for (const mode of ['classic', 'punchline', 'cards']) {
    const room = await call('', undefined, { mode, count: 5, seconds: 60, category: 'general' });
    const players = [];
    for (const name of ['Maya', 'Oliver', 'Asha']) players.push(await call('/' + room.code + '/join', undefined, { name }));
    const context = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    await context.addInitScript(session => {
      sessionStorage.setItem('quizmas-session', JSON.stringify(session));
      sessionStorage.setItem('jambaloop-welcomed', session.code);
    }, { code: room.code, key: players[0].key, host: false });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(site);
    await page.locator('.phone-lobby').waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.getByRole('button', { name: 'I’m ready', exact: true }).isVisible());
    assert.equal(await page.locator('.player-game-guide').getAttribute('open'), null, 'rules start optional');
    if (mode === 'classic') {
      assert.equal(await page.locator('.phone-content-notes').isVisible(), false, 'dates do not crowd the captain controls');
      await page.locator('.player-game-guide summary').click();
      assert.ok(await page.locator('.phone-content-notes .facts-checked').isVisible(), 'fact-check information remains available');
      await page.locator('.player-game-guide summary').click();
    }
    await page.screenshot({ path: `browser-screenshots/phone-shell-${mode}-lobby-320.png` });
    let state = await call('/' + room.code, room.host);
    await call('/' + room.code + '/advance', room.host, { game: state.game, phase: state.phase,
      index: state.index, lobbyVersion: state.lobbyVersion });
    await page.waitForFunction(() => !['lobby', 'loading'].includes(document.querySelector('.game')?.dataset.phase));
    // Pause through the actual host endpoint so slow CI can inspect the same
    // live countdown layout without a question expiring during screenshots.
    state = await call('/' + room.code, room.host);
    if (state.ends && !state.pausedAt) {
      await call('/' + room.code + '/pause', room.host, {
        game: state.game, phase: state.phase, index: state.index, clockVersion: state.clockVersion, paused: true,
      });
      assert.ok((await call('/' + room.code, room.host)).pausedAt, 'the host paused the actual clock');
      await page.waitForFunction(() => document.querySelector('.game')?.dataset.paused === 'true');
    }
    for (const [width, height] of [[320, 568], [390, 844]]) {
      await page.setViewportSize({ width, height });
      const result = await page.evaluate(() => {
        const title = document.querySelector('.screen-mode-title');
        const box = title.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(title);
        const titleFits = [...range.getClientRects()].every(r => r.left >= box.left - 1 && r.right <= box.right + 1 && r.bottom <= box.bottom + 1);
        const buttons = [...document.querySelectorAll('.game-top [data-action="leave"], .game-top [data-action="room-safety"]')].map(button => {
          const b = button.getBoundingClientRect(), icon = button.querySelector('.phone-utility-icon');
          const style = getComputedStyle(icon), top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
          return { label: button.getAttribute('aria-label'), width: b.width, height: b.height,
            onScreen: b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight,
            exposed: button.contains(top), iconVisible: style.display !== 'none' && style.maskImage !== 'none',
            inkMatches: style.backgroundColor === getComputedStyle(button).color };
        });
        return { titleFits, titleBox: {width:box.width,height:box.height}, titleLines:[...range.getClientRects()].map(r=>({left:r.left-box.left,right:r.right-box.left,top:r.top-box.top,bottom:r.bottom-box.top})), buttons, overflow: document.documentElement.scrollWidth > innerWidth + 1 };
      });
      await page.screenshot({ path: `browser-screenshots/phone-shell-${mode}-play-${width}.png` });
      assert.ok(result.titleFits, `${mode} title fits beside controls at ${width}: ${JSON.stringify(result)}`);
      assert.equal(result.overflow, false, 'no horizontal overflow');
      assert.equal(result.buttons.length, 2);
      for (const button of result.buttons) {
        assert.ok(button.label && button.width >= 44 && button.height >= 44, 'named thumb target');
        assert.ok(button.onScreen && button.exposed && button.iconVisible && button.inkMatches, `${mode} ${button.label} remains visible in its own theme`);
      }
    }
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await page.locator('[data-action="room-safety"]').focus();
    const highContrast = await page.locator('.game-top [data-action="room-safety"]').evaluate(button => {
      const icon = button.querySelector('.phone-utility-icon');
      return { focused: document.activeElement === button,
        ink: getComputedStyle(icon).backgroundColor, paper: getComputedStyle(button).backgroundColor,
        mask: getComputedStyle(icon).maskImage };
    });
    assert.ok(highContrast.focused && highContrast.mask !== 'none' && highContrast.ink !== highContrast.paper,
      'keyboard focus and safety icon remain available in forced colours: ' + JSON.stringify(highContrast));
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS: ${mode} phone lobby, full title, accessible themed controls at320/390`);
  }
} finally { await browser.close(); }
