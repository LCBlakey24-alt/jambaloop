// Standalone prototype: a race must stay playable with or without a GPU.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const output = process.env.SCREENSHOT_DIR || await mkdtemp(join(tmpdir(), 'jambaloop-marble-'));
await mkdir(output, {recursive: true});
const entrants = ['Apricot', 'Cherry', 'Iris', 'Lagoon'];
const baseArgs = ['--no-sandbox', '--disable-dev-shm-usage'];
const executablePath = process.env.CHROME_BIN || '/usr/bin/google-chrome';

async function fits(page, label) {
  const geometry = await page.evaluate(() => {
    const controls = ['header a','#action','#call','#grid','h1'].map(selector => {
      const rect = document.querySelector(selector).getBoundingClientRect();
      return {selector, width: rect.width, height: rect.height, left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom};
    });
    return {width: innerWidth, height: innerHeight, docWidth: document.documentElement.scrollWidth, controls};
  });
  assert.ok(geometry.docWidth <= geometry.width + 1, label + ' has horizontal scrolling');
  for (const ctl of geometry.controls) {
    assert.ok(ctl.width > 0 && ctl.height > 0 && ctl.left >= -1 && ctl.top >= -1 &&
      ctl.right <= geometry.width + 1 && ctl.bottom <= geometry.height + 1, label + ' clips ' + JSON.stringify(ctl));
    if (ctl.selector === '#action') assert.ok(ctl.width >= 44 && ctl.height >= 44, 'Thumb-sized race action');
  }
}

async function run(browser, {name, width, height, reduced = false, noWebGL = false, loseContext = false}) {
  const mobile = width < 600;
  const context = await browser.newContext({
    viewport: {width, height}, isMobile: mobile, hasTouch: mobile, reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  const errors = [];
  const requests = new Set();
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => requests.add(new URL(req.url()).pathname));
  const action = page.locator('#action');
  const capture = phase => page.screenshot({path: join(output, name + '-' + phase + '.png')});
  const activate = () => mobile ? action.tap() : action.press('Enter');
  try {
    const response = await page.goto(new URL('/marble-preview/', site).href, {waitUntil:'domcontentloaded'});
    assert.equal(response.status(), 200);
    await page.waitForFunction(() => document.querySelectorAll('#grid li').length === 4);
    await page.evaluate(() => document.fonts.ready);
    assert.deepEqual((await page.locator('#grid li strong').allTextContents()).sort(), entrants);
    assert.equal(await page.locator('#call').getAttribute('role'), 'status');
    if (reduced || noWebGL) {
      await page.locator('#map:not([hidden]) .map-lane').first().waitFor();
      if (noWebGL) assert.equal(await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2'))), false);
    } else {
      await page.waitForFunction(() => document.querySelector('#map').hidden &&
        document.querySelector('#world canvas')?.getContext('webgl2'), null, {timeout:25000});
    }
    await fits(page,name + ' before start');
    await capture('starting-grid');
    await page.getByRole('button', {name:/Start heat/i}).waitFor();
    await activate();
    await page.getByRole('button', {name:'Boost', exact:true}).waitFor();
    await page.getByText('Gold gate open. Boost now!', {exact:true}).waitFor({timeout:23000});
    await activate();
    await page.getByRole('button', {name:'Boost used', exact:true}).waitFor();
    assert.equal(await action.getAttribute('aria-disabled'), 'true');
    const boostMessage = await page.locator('#call').innerText();
    assert.match(boostMessage, /boost/i);
    await page.keyboard.press('Enter'); // A second activation cannot spend the charge again.
    assert.equal(await action.getAttribute('aria-disabled'),'true');
    assert.equal(await page.locator('#call').innerText(), boostMessage);
    await capture('boost');
    if (loseContext) {
      await page.locator('#world canvas').evaluate(canvas => {
        const ext = canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context');
        if (!ext) throw Error('Test browser lacks the context-loss extension');
        ext.loseContext();
      });
      await page.locator('#map:not([hidden]) .map-lane').first().waitFor({timeout:8000});
      await capture('context-loss');
    }
    await page.getByRole('button',{name:'Replay heat'}).waitFor({timeout:32000});
    assert.equal(await page.locator('#standings-title').textContent(),'Finish order');
    assert.equal(await action.getAttribute('aria-disabled'),null);
    const final = await page.locator('#grid li').evaluateAll(rows => rows.map(row => ({
      name: row.querySelector('strong').textContent, rank: Number(row.querySelector('b').textContent),
      time: row.querySelector('small').textContent,
    })));
    assert.deepEqual(final.map(r=>r.name).sort(),entrants);
    assert.ok(final.every(r=>/^\d+\.\d\d s$/.test(r.time)),JSON.stringify(final));
    for (let i=1;i<final.length;i++) assert.ok(parseFloat(final[i-1].time)<=parseFloat(final[i].time),'Finish times out of order');
    const player = final.find(r=>r.name==='Lagoon');
    const result = await page.locator('#call').innerText();
    assert.match(result,new RegExp('Lagoon (takes|shares) ' + ['first','second','third','fourth'][player.rank-1] + ' place'));
    assert.ok(result.includes(player.time.replace(' s',' seconds')));
    await fits(page,name + ' final');
    await capture('finish');
    await activate();
    await page.getByRole('button',{name:'Boost',exact:true}).waitFor();
    assert.equal(await action.getAttribute('aria-disabled'),null);
    assert.equal(await page.locator('#standings-title').textContent(),'Race positions');
    if (reduced) assert.ok(!requests.has('/marble-preview/course.js'),'Reduced-motion heat requested the 3D renderer');
    assert.deepEqual(errors,[]);
    console.log('PASS: '+name+' → '+result+' Replay restored the boost.');
  } catch (error) {
    await capture('failure').catch(()=>{});
    throw error;
  } finally { await context.close(); }
}

console.log('Screenshots: ' + output);
const browser = await chromium.launch({executablePath,args:[...baseArgs,'--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  await run(browser,{name:'tv-3d',width:1280,height:720});
  await run(browser,{name:'phone-3d',width:390,height:844,loseContext:true});
  await run(browser,{name:'phone-reduced',width:390,height:844,reduced:true});
} finally { await browser.close(); }
const flatBrowser = await chromium.launch({executablePath,args:[...baseArgs,'--disable-webgl']});
try { await run(flatBrowser,{name:'tv-no-webgl',width:1280,height:720,noWebGL:true}); }
finally { await flatBrowser.close(); }
