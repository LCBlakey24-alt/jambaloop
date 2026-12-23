// The phone page and the browser's own bars (owner, 23 December 2026: the page must know the size of the screen, allow
// for the address bar and never go past what can be seen). Some phone browsers report the bar-hidden height while the
// bar is showing. Here the browser is told the same thing: the window says one height, the bars really leave less.
// From the first page to the results, nothing a thumb presses may be under the bar.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
await mkdir('browser-screenshots', { recursive: true });
const call = async (path, key, data) => {
  const response = await fetch(site + '/api/rooms' + path, { method: data ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(key && { 'x-game-key': key }) }, body: data && JSON.stringify(data) });
  assert.ok(response.ok, path + ': ' + response.status);
  return response.status === 204 ? undefined : response.json();
};
// Anything to press that is under the bar or off the top. A long list (settings, the safety form) may scroll inside
// its own box, but that box must end above the bar too.
const hidden = bar => {
  const floor = innerHeight - bar + 1, found = [], root = [...document.querySelectorAll('dialog[open]')].pop() ?? document.body;
  const box = element => element.getBoundingClientRect(), shown = element => box(element).height > 1 && getComputedStyle(element).visibility !== 'hidden';
  for (const element of root.querySelectorAll('button,a,input,select,summary')) {
    if (!shown(element)) continue;
    let scroller = element.parentElement;
    while (scroller && !(/auto|scroll/.test(getComputedStyle(scroller).overflowY) && scroller.scrollHeight > scroller.clientHeight + 2)) scroller = scroller.parentElement;
    const inList = scroller && scroller.matches('.settings-groups, .room-safety-dialog'), part = box(inList ? scroller : element);
    if (part.bottom > floor || part.top < -1) found.push(`${(element.innerText || element.id).trim().replace(/\s+/g, ' ').slice(0, 30)}: ${Math.round(part.bottom - floor + 1)}px under`);
  }
  return found;
};
async function phone(width, visible, bar) {
  const tag = `${width}x${visible}` + (bar ? `+${bar}` : ''), errors = [];
  const context = await browser.newContext({ viewport: { width, height: visible + bar }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage(), devtools = await context.newCDPSession(page);
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(site, { waitUntil: 'domcontentloaded' });
  if (bar) await devtools.send('Emulation.setSmallViewportHeightDifferenceOverride', { difference: bar });
  await page.locator('#home-room-code').waitFor();
  await page.locator('.brand-intro').waitFor({ state: 'detached' });
  const size = () => page.evaluate(() => ['--phone-top', '--phone-height', '--phone-below'].map(name => parseFloat(document.documentElement.style.getPropertyValue(name))));
  const check = async name => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(350);
    assert.deepEqual(await page.evaluate(hidden, bar), [], `${tag} ${name}: everything to press is above the bar`);
    await page.screenshot({ path: `browser-screenshots/phone-bars-${name}-${tag}.png` });
  };
  await page.waitForFunction(height => parseFloat(document.documentElement.style.getPropertyValue('--phone-height')) === height, visible, { timeout: 5000 });
  assert.deepEqual(await size(), [0, visible, bar], tag + ': the page is the space the bars leave');
  await check('home');

  const { code, host } = await call('', undefined, { mode: 'classic', category: 'mixed', count: 5, format: 'choice', seconds: 0 });
  // The keyboard opens over the page while a name is typed, and an iPhone may leave the page pushed down afterwards.
  await page.locator('#home-room-code').fill(code);
  await page.locator('#home-player-name').fill('Bartholomew');
  const visual = (height, top) => page.evaluate(([height, top]) => {
    for (const [name, value] of [['height', height], ['offsetTop', top]]) if (value === null) delete visualViewport[name]; else Object.defineProperty(visualViewport, name, { configurable: true, value });
    visualViewport.dispatchEvent(new Event('resize'));
  }, [height, top]);
  if (visible > 400) {
    await visual(320, 60);
    await page.waitForFunction(() => document.documentElement.classList.contains('mobile-keyboard'));
    assert.deepEqual((await size()).slice(0, 2), [60, 320], tag + ': typing, the page is what the keyboard leaves');
    await visual(null, 24);
    await page.waitForFunction(() => !document.documentElement.classList.contains('mobile-keyboard'));
    assert.deepEqual((await size()).slice(0, 2), [24, visible - 24], tag + ': left pushed down, it still ends above the bar');
    await visual(null, null);
  }
  await page.locator('#home-join-form [type="submit"]').tap();
  await page.locator('.hand-lobby').waitFor();
  const others = [];
  for (const name of ['Persephone', 'Max', 'Gwen']) others.push((await call('/' + code + '/join', undefined, { name })).key);
  await check('lobby');
  await page.locator('.hand-lobby [data-page="how"]').tap(); await page.locator('.hand-steps').waitFor(); await check('how');
  await page.locator('.hand-done').tap();
  await page.locator('.hand-lobby [data-action="configure"]').tap(); await page.locator('dialog.settings-page[open]').waitFor(); await check('settings');
  await page.locator('dialog.settings-page .settings-head > .button').tap(); await page.locator('dialog[open]').waitFor({ state: 'detached' }).catch(() => {});
  await page.locator('.game-top [data-action="room-safety"]').tap(); await page.locator('.room-safety-dialog[open]').waitFor(); await check('safety');
  await page.keyboard.press('Escape');
  await page.locator('.game-top [data-action="leave"]').tap(); await page.locator('[data-picker-phone]').waitFor(); await check('picker');
  await page.locator('.game-top [data-action="leave"]').tap(); await page.locator('dialog[open] [data-action="leave-now"]').waitFor(); await check('leave');
  await page.keyboard.press('Escape');

  // One question, its answer and the results.
  const move = async () => { const state = await call('/' + code, host); await call('/' + code + '/advance', host, { game: state.game, phase: state.phase, index: state.index, lobbyVersion: state.lobbyVersion }); };
  await page.locator('dialog[open]').waitFor({ state: 'detached' });
  await page.locator('[data-action="picker-play"]').tap();
  await page.locator('dialog.settings-page [type="submit"]').tap();
  await page.locator('.hand-lobby').waitFor();
  for (let turn = 0; turn < 30; turn++) {
    const state = await call('/' + code, host);
    if (state.phase === 'question') break;
    await move().catch(() => {}); await page.waitForTimeout(300);
  }
  await page.locator('.answers > .answer:not(:disabled)').first().waitFor({ timeout: 12000 }); await check('question');
  await page.locator('.answers > .answer').first().tap();
  for (let turn = 0; turn < 40 && (await call('/' + code, host)).phase !== 'finished'; turn++) {
    const phase = (await call('/' + code, host)).phase;
    if (phase === 'reveal') { await page.locator('.game[data-phase="reveal"]').waitFor(); await check('reveal'); }
    await move().catch(() => {}); await page.waitForTimeout(300);
  }
  await page.locator('.game[data-phase="finished"]').waitFor();
  for (let turn = 0; turn < 20 && !await page.locator('.hand-after').count(); turn++) { await page.locator('dialog[open] button:visible, [data-action="award-next"]:visible').first().tap({ timeout: 500 }).catch(() => {}); await page.waitForTimeout(300); }
  await check('results');
  assert.deepEqual(errors, [], tag + ': no page errors');
  await context.close();
  console.log('PASS: phone pages end above the browser bar, ' + tag);
}
try {
  // Safari on an iPhone, a small Android phone, Chrome on an iPhone, and a phone on its side; the last reports the truth.
  const sizes = [[390, 664, 115], [360, 512, 56], [393, 657, 6], [740, 280, 56], [412, 732, 0]];
  for (let i = 0; i < sizes.length; i += 3) await Promise.all(sizes.slice(i, i + 3).map(size => phone(...size)));
} finally { await browser.close(); }
