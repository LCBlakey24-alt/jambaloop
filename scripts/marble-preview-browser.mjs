// Watch a solo practice heat on a TV or phone: pick, start, then gravity alone.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const output = process.env.SCREENSHOT_DIR || await mkdtemp(join(tmpdir(), 'jambaloop-marble-'));
await mkdir(output, {recursive: true});
const baseArgs = ['--no-sandbox', '--disable-dev-shm-usage'];
const executablePath = process.env.CHROME_BIN || '/usr/bin/google-chrome';

async function fits(page, selectors, label) {
  const layout = await page.evaluate(selectors => {
    const fields = selectors.flatMap(selector => [...document.querySelectorAll(selector)].map(el => {
      const {left, right, top, bottom, width, height} = el.getBoundingClientRect();
      return {selector, button: el.tagName === 'BUTTON', left, right, top, bottom, width, height};
    }).filter(field => field.width > 0 && field.height > 0));
    return {width: innerWidth, height: innerHeight, scroll: document.documentElement.scrollWidth, fields};
  }, selectors);
  assert.ok(layout.scroll <= layout.width + 1, `${label} scrolls horizontally`);
  for (const selector of selectors) assert.ok(layout.fields.some(field => field.selector === selector), `Missing ${selector}`);
  for (const field of layout.fields) {
    assert.ok(field.width > 0 && field.height > 0 && field.left >= -1 && field.top >= -1 &&
      field.right <= layout.width + 1 && field.bottom <= layout.height + 1, `${label} clips ${JSON.stringify(field)}`);
    if (field.button) assert.ok(field.width >= 44 && field.height >= 44, `${label} has a small target ${field.selector}`);
  }
}

async function run(browser, {name, width, height, reduced = false, noWebGL = false, loseContext = false}) {
  const mobile = width < 600;
  const context = await browser.newContext({viewport: {width, height}, isMobile: mobile, hasTouch: mobile,
    reducedMotion: reduced ? 'reduce' : 'no-preference'});
  const page = await context.newPage();
  const errors = [];
  const requests = new Set();
  page.on('pageerror', error => errors.push(error.message));
  // Without WebGL the flat map is drawn and three.js is never started, so nothing is written to the console
  // (10 December 2026: three.js used to log "Error creating WebGL context" before the fallback took over).
  const consoleErrors = [];
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('request', req => requests.add(new URL(req.url()).pathname));
  const capture = phase => page.screenshot({path: join(output, `${name}-${phase}.png`)});
  const tap = selector => mobile ? page.locator(selector).tap() : page.locator(selector).press('Enter');
  try {
    await page.clock.install();
    const response = await page.goto(new URL('/marble-preview/', site).href, {waitUntil: 'domcontentloaded'});
    assert.equal(response.status(), 200);
    const picks = page.locator('#ball-picker [data-ball]');
    await picks.first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    if (reduced || noWebGL) {
      await page.locator('#map:not([hidden]) .map-lane').first().waitFor();
      if (noWebGL) assert.equal(await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2'))), false);
    } else {
      await page.waitForFunction(() => document.querySelector('#map').hidden &&
        document.querySelector('#world canvas')?.getContext('webgl2'), null, {timeout: 25000});
    }
    if (width >= 1100 && height >= 600) {
      // Practice in a TV-sized window reads like the room's TV: small labels 16px at 720p (10 December 2026).
      const floor = 16 * height / 720;
      const small = await page.locator('.series,.kicker,.positions h2,.strip-label,.clock span,#skin-page,.course-picker-label').evaluateAll((labels, floor) => labels
        .filter(label => label.getClientRects().length).map(label => [label.textContent.trim(), parseFloat(getComputedStyle(label).fontSize)])
        .filter(([, size]) => size < floor - .25), floor);
      assert.deepEqual(small, [], `${name} labels are at least ${floor}px`);
    }
    const firstStyles = await page.locator('#ball-picker [data-ball]:visible').evaluateAll(nodes => nodes.map(n => n.dataset.ball));
    await tap('#skin-next');
    const nextStyles = await page.locator('#ball-picker [data-ball]:visible').evaluateAll(nodes => nodes.map(n => n.dataset.ball));
    assert.ok(new Set([...firstStyles, ...nextStyles]).size >= 8, 'Eight or more individually selectable styles');
    const selected = '#ball-picker [data-ball="6"]';
    const chosenName = await page.locator(selected + ' span:last-child').textContent();
    await tap(selected);
    assert.equal(await page.locator(selected).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#ball-picker [aria-pressed="true"]').count(), 1);
    const entrants = (await page.locator('#grid li:visible strong').allTextContents()).sort();
    assert.equal(new Set(entrants).size, 4, 'The starting field contains four distinct marbles');
    assert.ok(entrants.includes(chosenName));
    await fits(page, ['#ball-picker button', '#start', '#grid'], name + ' starting grid');
    await capture('starting-grid');
    await tap('#start');
    await page.locator('body[data-phase="racing"]').waitFor();
    // Gravity edition (6 December 2026): nothing to press once the gate opens.
    assert.equal(await page.locator('#boost, #jump, .drive-controls').count(), 0, 'No race controls remain');
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 300)));
    await fits(page, ['#race-status', '#grid'], name + ' racing');
    await capture('racing');

    const fullRace = name !== 'tv-3d';
    const seen = new Set();
    const obstacles = new Map();
    let usedFallback = false;
    // Advance the page's clock in short strides: RAF, telemetry and cue decisions still come from the real game.
    for (let elapsed = 0; elapsed < 150_000;) {
      if (await page.locator('#rematch').isVisible()) break;
      const [cue, hazard, outcome] = await page.evaluate(() => {
        const {lastHazard, lastOutcome} = document.querySelector('#race-status').dataset;
        return [document.querySelector('#cue').dataset.kind, lastHazard, lastOutcome];
      });
      if (hazard && outcome) obstacles.set(hazard, outcome);
      if (cue) seen.add(cue);
      if (loseContext && !usedFallback && obstacles.size) {
        await page.locator('#world canvas').evaluate(canvas => {
          const ext = canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
          if (!ext) throw Error('Context-loss extension unavailable');
          ext.loseContext();
        });
        await page.locator('#map:not([hidden]) .map-lane').first().waitFor();
        await capture('context-loss');
        usedFallback = true;
      }
      // Physics advances through every step. The TV smoke can skip rendering the
      // middle of the race once the WebGL scene has shown an obstacle receipt.
      if (!fullRace && obstacles.size > 0) {
        await page.clock.fastForward(140_000);
        break;
      }
      const stride = 700;
      await page.clock.fastForward(stride);
      elapsed += stride;
    }
    assert.equal(usedFallback, loseContext);
    if (fullRace) {
      assert.ok(obstacles.size >= 3, `Different obstacles should register on the HUD: ${JSON.stringify([...obstacles])}`);
      assert.ok([...obstacles.values()].every(outcome => ['hit','cleared'].includes(outcome)), 'Only physical outcomes');
      assert.ok(seen.has('approach'), `The cue names what is ahead; observed ${[...seen]}`);
    } else assert.ok(obstacles.size, 'The WebGL heat crossed an obstacle');
    await page.locator('#rematch').waitFor({timeout: 4000});
    await page.clock.resume();
    const results = await page.locator('#grid li:visible').evaluateAll(rows => rows.map(row => ({
      name: row.querySelector('strong').textContent.trim(), rank: Number(row.querySelector('b').textContent),
      time: row.querySelector('small').textContent.trim(), winner:row.classList.contains('heat-winner'),
    })));
    assert.deepEqual(results.map(r => r.name).sort(), entrants);
    for (const [index, row] of results.entries()) {
      assert.ok(/^\d+\.\d\d s$/.test(row.time), `Missing finish time for ${row.name}: ${row.time}`);
      assert.equal(row.winner,row.rank === 1,'Only first-place finishers receive the winner treatment');
      if (index) assert.ok(parseFloat(results[index - 1].time) <= parseFloat(row.time), 'Finish times out of order');
    }
    assert.equal(results[0].rank, 1);
    assert.ok((await page.locator('#finish').textContent()).includes(results[0].name), 'Winner matches the finish order');
    await fits(page, ['#rematch', '#grid', '#finish'], name + ' finish');
    await capture('finish');
    await tap('#rematch');
    await page.locator('#start').waitFor();
    assert.equal(await page.locator(selected).getAttribute('aria-pressed'), 'true', 'Replay keeps the chosen ball');
    await tap('#start');
    await page.locator('body[data-phase="racing"]').waitFor();
    if (reduced) assert.ok(!requests.has('/marble-preview/course.js'), 'Reduced motion fetched the 3D scene');
    if (noWebGL) {
      assert.ok(!requests.has('/marble-preview/course.js'), 'Without WebGL the 3D scene is not fetched');
      assert.deepEqual(consoleErrors, [], 'Without WebGL nothing is written to the console');
    }
    assert.deepEqual(errors, []);
    console.log(`PASS ${name}: ${chosenName} raced; ${results[0].name} won in ${results[0].time}; the replay started a fresh heat.`);
  } catch (error) {
    await capture('failure').catch(() => {});
    throw error;
  } finally { await context.close(); }
}

console.log('Screenshots: ' + output);
const scenarios = [
  {name:'tv-3d', width:1280, height:720},
  {name:'phone-3d', width:390, height:844, loseContext:true},
  {name:'phone-reduced', width:390, height:844, reduced:true},
  {name:'tv-no-webgl', width:1280, height:720, noWebGL:true},
];
const requested = process.argv.slice(2);
assert.ok(requested.every(name => scenarios.some(scenario => scenario.name === name)), 'Unknown race scenario');
for (const scenario of scenarios) {
  if (requested.length && !requested.includes(scenario.name)) continue;
  const graphics = scenario.noWebGL ? ['--disable-webgl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({executablePath, args:[...baseArgs, ...graphics]});
  try { await run(browser, scenario); } finally { await browser.close(); }
}
