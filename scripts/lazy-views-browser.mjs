// Lazy game views (6 December 2026, docs/LAZY_GAME_VIEWS_2026-12-06.md) in a real browser:
//  1. the home screen, on a phone and on the TV, fetches no game's view code;
//  2. the TV's lobby fetches the picked game's view before Start, so the game never waits on a holding frame;
//  3. a phone that opens straight into a game whose view code cannot be fetched sees a plain "try again" message
//     (never a blank screen or any game data), and Try again draws the game;
//  4. the same after a connection drop: when the browser is back online the view is fetched again by itself;
//  5. a slow view shows the neutral holding frame, then the game, with an unfinished reply kept.
// Round two (6 December 2026):
//  6. the TV's lobby fetches the how-to-play guide but no voice lines; Sound on fetches the host calls, and Read
//     questions the question reader, each at its versioned address;
//  7. So Close and Knockout opened on a phone with their modules held back: the holding frame, then the game;
//  8. the quiz library opens once its editor arrives.
// Usage: SITE=http://127.0.0.1:32051 CHROME_BIN=... node scripts/lazy-views-browser.mjs
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {minimumPlayers, questionCounts} from '../public/game-config.js';
import {featureImporters, viewImporters} from '../public/view-loader.js';
import {settingsPage, showMoreOptions} from './settings-helpers.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({headless:true, executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome', args:['--no-sandbox','--disable-dev-shm-usage']});
const fireAgent = 'Mozilla/5.0 (Linux; Android 9; AFTKA Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.4.1 Chrome/120.0.6099.230 Safari/537.36';
const phone = {viewport:{width:390,height:844}, isMobile:true, hasTouch:true};
const tv = {viewport:{width:960,height:540}, deviceScaleFactor:1, isMobile:true, hasTouch:false, userAgent:fireAgent};
const lazyFiles = new Set([...Object.keys(viewImporters), ...Object.keys(featureImporters), 'relic-riot-view', 'card-table-moments', 'bloodmoon-challenge-view', 'bloodmoon-story',
  'shade-grid', 'fork-cards', 'race-course', 'race-symbols', 'so-close-scale', 'host-calls-2026-12-01', 'host-calls-2026-12-01b', 'host-calls-2026-12-26',
  'prompt-recordings', 'prompt-recordings-2026-12-01', 'debate-recordings', 'debate-recordings-2026-12-01', 'guide-scripts'].map(key => `/${key}.js`));
const scriptPath = url => new URL(url).pathname;

async function room(request, mode, extra = {}) {
  const format = extra.format ?? 'choice';
  const created = await request.post(site + '/api/rooms', {data:{mode, category:'mixed', format, count:questionCounts(mode, format, 'mixed')[0], seconds:0, playStyle:'individual', ...extra}});
  assert.equal(created.status(), 201, await created.text());
  const {code, host} = await created.json();
  const keys = [];
  for (let i = 0; i < Math.max(3, minimumPlayers(mode)); i++) {
    const joined = await request.post(site + '/api/rooms/' + code + '/join', {data:{name:'Player ' + (i + 1)}});
    assert.equal(joined.status(), 201, await joined.text());
    keys.push((await joined.json()).key);
  }
  const start = async () => {
    const started = await request.post(site + '/api/rooms/' + code + '/advance', {headers:{'x-game-key':host}, data:{phase:'lobby', index:0, game:1}});
    assert.equal(started.status(), 204, await started.text());
  };
  return {code, host, keys, start};
}

async function seat(context, code, key, host) {
  await context.addInitScript(({code, key, host}) => {
    sessionStorage.setItem('quizmas-session', JSON.stringify({code, key, host}));
    sessionStorage.setItem('jambaloop-welcomed', code);
  }, {code, key, host});
}

try {
  // 1. Home screens.
  for (const [name, options, ready] of [['phone', phone, '.phone-home #home-room-code'], ['TV', tv, '.carousel-card']]) {
    const context = await browser.newContext({...options, reducedMotion:'reduce'});
    const page = await context.newPage();
    const errors = [], scripts = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (request.resourceType() === 'script') scripts.push(scriptPath(request.url())); });
    await page.goto(site, {waitUntil:'domcontentloaded'});
    await page.locator(ready).first().waitFor();
    await page.waitForLoadState('networkidle');
    const loaded = scripts.filter(path => lazyFiles.has(path));
    assert.deepEqual(loaded, [], name + ' home fetched game view code');
    assert.ok(scripts.length <= 85, `${name} home fetched ${scripts.length} scripts`);
    assert.deepEqual(errors, []);
    console.log(`PASS: ${name} home · ${scripts.length} scripts, no game view code`);
    await context.close();
  }

  // 2. The TV's lobby prefetches the picked game; Start draws it with no holding frame.
  {
    const context = await browser.newContext({...tv, reducedMotion:'reduce'});
    const r = await room(context.request, 'bank', {bankTarget:20, bankJokerCount:2});
    await seat(context, r.code, r.host, true);
    const page = await context.newPage();
    const errors = [], scripts = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (request.resourceType() === 'script') scripts.push(scriptPath(request.url())); });
    await page.goto(site, {waitUntil:'domcontentloaded'});
    await page.locator('section.game.host-screen[data-phase="lobby"]').waitFor();
    await page.waitForFunction(() => performance.getEntriesByType('resource').some(entry => new URL(entry.name).pathname === '/bank-view.js'));
    assert.ok(scripts.includes('/bank-view.js'), 'the lobby fetched Bank before Start');
    assert.equal(scripts.includes('/card-table-view.js'), false, 'only the picked game');
    // The page's own loader (the import map gives this the same module instance) has Bank ready before Start.
    await page.waitForFunction(() => import('./view-loader.js').then(({gameViews}) => gameViews.status('bank') === 'ready'));
    await page.evaluate(() => {
      window.sawHolding = false;
      new MutationObserver(() => { if (document.querySelector('.view-holding')) window.sawHolding = true; })
        .observe(document.querySelector('#app') ?? document.body, {childList:true, subtree:true});
    });
    await r.start();
    await page.locator('.bank-stage').waitFor();
    assert.equal(await page.evaluate(() => window.sawHolding), false, 'Start did not wait for the view');
    assert.ok(new URL(await page.evaluate(() => performance.getEntriesByType('resource').find(entry => new URL(entry.name).pathname === '/bank-view.js').name)).search.startsWith('?v='),
      'the view was fetched at its versioned address');
    assert.deepEqual(errors, []);
    console.log('PASS: TV lobby prefetches the picked game; Start draws Bank at once');
    await context.close();
  }

  // 3. A phone opening into a game whose view cannot be fetched: a retry message, then the game.
  {
    const context = await browser.newContext({...phone, reducedMotion:'reduce'});
    const r = await room(context.request, 'bloodmoon');
    await r.start();
    await seat(context, r.code, r.keys[0], false);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    let blocked = 0;
    await page.route('**/bloodmoon-view.js*', route => { blocked++; return route.abort('internetdisconnected'); });
    await page.goto(site, {waitUntil:'domcontentloaded'});
    const alert = page.locator('[data-view-holding="failed"]');
    await alert.waitFor();
    assert.ok(blocked >= 1);
    assert.equal(await alert.getAttribute('role'), 'alert');
    assert.match(await alert.innerText(), /Bloodmoon didn’t load/i);
    assert.equal(await page.locator('[class*="blood-"]').count(), 0, 'no part of the game, and so no role, is drawn');
    assert.equal(await page.locator('section.game.player-only').count(), 0);
    assert.equal(await page.evaluate(() => document.activeElement?.dataset.action), 'view-retry', 'Try again has focus');
    const width = await page.evaluate(() => document.scrollingElement.scrollWidth);
    assert.ok(width <= 391, 'the message fits a phone');
    await page.unroute('**/bloodmoon-view.js*');
    await page.getByRole('button', {name:'Try again'}).tap();
    await page.locator('section.game.player-only[data-mode="bloodmoon"] .blood-game, section.game.player-only[data-mode="bloodmoon"] .game-panel').first().waitFor();
    assert.equal(await page.locator('.view-holding').count(), 0);
    assert.deepEqual(errors, []);
    console.log('PASS: phone · failed game view shows Try again (no game data), and Try again draws Bloodmoon');
    await context.close();
  }

  // 4. Back online: the failed view is fetched again without a tap.
  {
    const context = await browser.newContext({...phone, reducedMotion:'reduce'});
    const r = await room(context.request, 'shade');
    await r.start();
    await seat(context, r.code, r.keys[1], false);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/shade-view.js*', route => route.abort('internetdisconnected'));
    await page.goto(site, {waitUntil:'domcontentloaded'});
    await page.locator('[data-view-holding="failed"]').waitFor();
    await page.unroute('**/shade-view.js*');
    await context.setOffline(true);
    await page.waitForFunction(() => !navigator.onLine);
    await context.setOffline(false);
    await page.locator('section.game.player-only[data-mode="shade"]').waitFor({timeout:20000});
    assert.equal(await page.locator('.view-holding').count(), 0);
    assert.deepEqual(errors, []);
    console.log('PASS: phone · a failed game view is fetched again when the connection comes back');
    await context.close();
  }

  // 5. A slow view: the neutral holding frame, then the game, with the unfinished reply kept.
  {
    const context = await browser.newContext({...phone, reducedMotion:'reduce'});
    const r = await room(context.request, 'punchline');
    await r.start();
    await seat(context, r.code, r.keys[0], false);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(site, {waitUntil:'domcontentloaded'});
    const reply = page.locator('#bluff-form textarea');
    await reply.waitFor();
    await reply.fill('A draft that must survive the wait');
    await page.waitForFunction(() => sessionStorage.getItem('jambaloop-reply-draft')?.includes('survive'));
    // Reopen the tab with the game's view held back for a moment.
    await page.route('**/punchline-show.js*', async route => { await new Promise(resolve => setTimeout(resolve, 1500)); return route.continue(); });
    await page.reload({waitUntil:'domcontentloaded'});
    const holding = page.locator('[data-view-holding="loading"]');
    await holding.waitFor();
    assert.equal(await holding.getAttribute('role'), 'status');
    assert.equal(await page.locator('#bluff-form, .bluff-prompt').count(), 0, 'no prompt while the view loads');
    await reply.waitFor();
    assert.equal(await reply.inputValue(), 'A draft that must survive the wait', 'the unfinished reply is kept');
    assert.deepEqual(errors, []);
    console.log('PASS: phone · slow view shows the holding frame, then the game with the draft kept');
    await context.close();
  }

  // 6. The TV: the guide comes with the lobby; voice lines only once they can be heard.
  {
    const context = await browser.newContext({...tv, reducedMotion:'reduce'});
    const r = await room(context.request, 'classic');
    await seat(context, r.code, r.host, true);
    const page = await context.newPage();
    const errors = [], scripts = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (request.resourceType() === 'script') scripts.push(request.url()); });
    const fetched = file => scripts.find(url => scriptPath(url) === file);
    // Request events can reach this script a moment after the page has used the module: wait a little for them.
    const arrived = async file => { for (let i = 0; i < 50 && !fetched(file); i++) await page.waitForTimeout(100); return fetched(file); };
    await page.goto(site, {waitUntil:'domcontentloaded'});
    await page.locator('section.game.host-screen[data-phase="lobby"]').waitFor();
    await page.waitForFunction(() => import('./view-loader.js').then(({onDemand}) => onDemand.status('guide') === 'ready'));
    assert.match(new URL(await arrived('/guide-show.js')).search, /^\?v=/, 'the guide is fetched at its versioned address');
    assert.ok(await arrived('/guide-scripts.js'), 'with its script');
    await r.start();
    await page.locator('section.game.host-screen[data-phase="question"]').waitFor();
    await page.waitForTimeout(1500);
    for (const file of ['/duo-scripts.js', '/public-prompt.js', '/host-calls-2026-12-01.js', '/prompt-recordings-2026-12-01.js'])
      assert.equal(fetched(file), undefined, file + ' is not fetched while the TV is silent');
    // The TV's controls sit in its top strip; a remote or a tap presses them, so press them directly here.
    await page.locator('[data-action="sound"]').evaluate(button => button.click());
    await page.waitForFunction(() => import('./view-loader.js').then(({onDemand}) => onDemand.status('host-calls') === 'ready'));
    assert.match(new URL(await arrived('/duo-scripts.js')).search, /^\?v=/);
    assert.ok(await arrived('/host-calls-2026-12-01.js'));
    assert.equal(fetched('/public-prompt.js'), undefined, 'the question reader waits for Read questions');
    const read = page.locator('[data-action="read-aloud"]');
    await read.waitFor({state:'attached'});
    if (await read.getAttribute('aria-pressed') !== 'true') await read.evaluate(button => button.click());
    await page.waitForFunction(() => import('./view-loader.js').then(({onDemand}) => onDemand.status('read-aloud') === 'ready'));
    assert.ok(await arrived('/prompt-recordings-2026-12-01.js') && await arrived('/debate-recordings-2026-12-01.js'));
    assert.equal(await page.locator('section.game.host-screen[data-phase="question"]').count(), 1);
    assert.deepEqual(errors, []);
    console.log('PASS: TV · guide fetched in the lobby; host calls with Sound on; the question reader with Read questions on');
    await context.close();
  }

  // 7. So Close and Knockout on a phone, their modules held back for a moment.
  for (const [mode, held, drawn] of [['soclose', 'so-close-ruler', '[data-editor], .so-close'], ['knockout', 'knockout-ladder', '.ko-phone-hearts']]) {
    const context = await browser.newContext({...phone, reducedMotion:'reduce'});
    const r = await room(context.request, mode, mode === 'soclose' ? {format:'estimate'} : {});
    await r.start();
    await seat(context, r.code, r.keys[0], false);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route(`**/${held}.js*`, async route => { await new Promise(resolve => setTimeout(resolve, 1500)); return route.continue(); });
    await page.goto(site, {waitUntil:'domcontentloaded'});
    await page.locator('[data-view-holding="loading"]').waitFor();
    assert.equal(await page.locator('.question-card, [data-editor], .ko-phone-hearts').count(), 0, 'no question while the view loads');
    await page.locator(drawn).first().waitFor();
    assert.equal(await page.locator('.view-holding').count(), 0);
    assert.deepEqual(errors, []);
    console.log(`PASS: phone · ${mode}: holding frame while ${held}.js arrives, then the game`);
    await context.close();
  }

  // 8. The quiz library: its editor is fetched when the library opens.
  {
    const context = await browser.newContext({...tv, reducedMotion:'reduce'});
    const r = await room(context.request, 'classic');
    await seat(context, r.code, r.host, true);
    const page = await context.newPage();
    const errors = [], scripts = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (request.resourceType() === 'script') scripts.push(scriptPath(request.url())); });
    await page.goto(site, {waitUntil:'domcontentloaded'});
    await page.locator('section.game.host-screen[data-phase="lobby"]').waitFor();
    await page.waitForTimeout(2000);
    assert.equal(scripts.includes('/quiz-editor.js'), false, 'the editor is not fetched with the lobby');
    await page.evaluate(() => document.querySelector('[data-action="configure"]')?.click());
    await settingsPage(page);
    await showMoreOptions(page);
    await page.locator('#app-dialog [data-action="library"], dialog [data-action="library"]').first().click();
    await page.locator('#quiz-library .saved-quizzes, #quiz-library form, #quiz-library button').first().waitFor();
    for (let i = 0; i < 50 && !scripts.includes('/quiz-editor.js'); i++) await page.waitForTimeout(100);
    assert.ok(scripts.includes('/quiz-editor.js'));
    assert.deepEqual(errors, []);
    console.log('PASS: TV · the quiz library opens once its editor arrives');
    await context.close();
  }
} finally {
  await browser.close();
}
