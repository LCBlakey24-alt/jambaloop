// Freeze each real opening animation at its hold so fast and slow machines
// measure the same frame. No live room or game clock is involved.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const site = process.env.SITE || 'http://127.0.0.1:32000';
const browser = await chromium.launch({
  executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args:['--no-sandbox','--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage();
  await page.goto(site);
  await page.evaluate(async () => {
    const [{modes}, {stingView}] = await Promise.all([import('/game-config.js'), import('/show-sting.js')]);
    document.body.replaceChildren();
    window.openingTest = {modes, stingView};
  });

  for (const [width, height] of [[1280,720], [1920,1080], [1024,768], [390,844]]) {
    await page.setViewportSize({width,height});
    const issues = await page.evaluate(async () => {
      const {modes,stingView} = window.openingTest;
      const failures = [];
      for (const [mode] of modes) {
        document.body.innerHTML = stingView('title', mode);
        const card = document.querySelector('.sting-card');
        const title = card.querySelector('.sting-title');
        const billing = card.querySelector('.sting-billing');
        const art = card.querySelector('.sting-illustration');
        for (const animation of document.getAnimations()) {
          animation.pause();
          animation.currentTime = 750;
        }
        await document.fonts.load(getComputedStyle(title).font);
        const panel = billing.getBoundingClientRect();
        for (const line of title.children) {
          const range = document.createRange();
          range.selectNodeContents(line);
          const r = range.getBoundingClientRect();
          if (r.left < panel.left - 1 || r.right > panel.right + 1
              || r.top < innerHeight * .05 || r.bottom > innerHeight * .95) {
            failures.push(mode + ' “' + line.textContent + '” exceeds the title panel: ' + [r.left, r.right, panel.left, panel.right, r.top, r.bottom].map(Math.round).join(', '));
          }
        }
        const bounds = art.getBoundingClientRect();
        const expected = mode + (innerWidth >= 1600 ? '.webp' : '-small.webp');
        if (bounds.width < 100 || bounds.height < 100 || !getComputedStyle(art).backgroundImage.includes('/' + expected)) {
          failures.push(mode + ' cover missing or incorrectly sized');
        }
      }
      return failures;
    });
    assert.deepEqual(issues, [], width + '×' + height);
    console.log('PASS all show title layouts at ' + width + '×' + height);
  }

  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await page.locator('.show-sting').isVisible(), false);
} finally {
  await browser.close();
}
