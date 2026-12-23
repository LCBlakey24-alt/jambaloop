// The box under the shelf is one size and shape for every game (owner, 29 November 2026): at each screen size,
// every game's box measures the same, Host a party and Full details sit in one line inside it,
// and the game name, description, steps and button labels all fit.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { homeLauncherModes } from '../public/home-launcher.js';
import { showShelf } from './settings-helpers.mjs';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const expectedModes = new Set(homeLauncherModes().map(([id]) => id));
const tv = 'Mozilla/5.0 (Linux; Android 9; AFTSSS Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 JambaloopTV/1.2';
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
try {
  for (const [width, height, agent] of [[1280, 720, tv], [1920, 1080], [1366, 768], [1024, 768]]) {
    const page = await (await browser.newContext({ reducedMotion: 'reduce', viewport: { width, height }, ...(agent ? { userAgent: agent } : {}) })).newPage();
    await page.goto(site + '/');
    if (agent) await showShelf(page);
    await page.locator('.carousel-info').waitFor();
    await page.locator('.brand-intro').waitFor({state:'detached'});
    const total = await page.locator('.carousel-card').count();
    assert.equal(total, expectedModes.size, 'the shelf includes every playable entry');
    const visited = new Set();
    const sizes = new Set();
    for (let i = 0; i < total; i++) {
      const box = await page.evaluate(async () => {
        await document.fonts.ready;
        const info = document.querySelector('.carousel-info');
        const outer = info.getBoundingClientRect();
        const buttons = [...info.querySelectorAll('.carousel-actions .button')];
        const cut = element => element.scrollHeight > element.clientHeight + 1 || element.scrollWidth > element.clientWidth + 1;
        const name = info.querySelector('.carousel-name');
        return { mode: info.dataset.mode, size: Math.round(outer.width) + 'x' + Math.round(outer.height),
          oneLine: new Set(buttons.map(button => Math.round(button.getBoundingClientRect().top))).size === 1,
          inside: buttons.every(button => { const b = button.getBoundingClientRect(); return b.bottom <= outer.bottom + 1 && b.right <= outer.right + 1; }),
          nameCut: cut(name), descriptionCut: cut(info.querySelector('.carousel-description')),
          stepsCut: [...info.querySelectorAll('.carousel-steps li')].some(cut) || cut(info.querySelector('.carousel-steps')),
          buttonCut: buttons.some(cut) };
      });
      const where = `${box.mode} at ${width}x${height}`;
      sizes.add(box.size);
      visited.add(box.mode);
      assert.ok(box.oneLine, where + ': the buttons sit in one line');
      assert.ok(box.inside, where + ': the buttons are inside the box');
      assert.ok(!box.nameCut, where + ': the name fits');
      assert.ok(!box.descriptionCut, where + ': the description fits');
      assert.ok(!box.stepsCut, where + ': the steps fit');
      assert.ok(!box.buttonCut, where + ': the button labels fit');
      await page.evaluate(() => document.querySelector('.carousel-arrow[data-direction="1"]').click());
    }
    assert.deepEqual(visited, expectedModes, 'the selector visited every game at ' + width + 'x' + height);
    assert.equal(sizes.size, 1, `one box size for all ${total} games at ${width}x${height}: ${[...sizes].join(', ')}`);
    if (agent) await page.screenshot({ path: 'browser-screenshots/carousel-info-tv.png' });
    await page.context().close();
    console.log(`PASS ${width}x${height}${agent ? ' TV' : ''}: ${total} games, one ${[...sizes][0]} box, buttons in one line, nothing cut off`);
  }
} finally {
  await browser.close();
}
