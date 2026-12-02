// Design review capture: the opening play screen of every released game on a 1280x720 TV, a 390x844 phone and
// a 320x568 phone, plus home and lobby. It asserts nothing about looks; it saves pictures to
// browser-screenshots/design/ for a person to review, and notes sideways scrolling, clipped text and small targets.
//   SITE=http://127.0.0.1:32000 CHROME_BIN=/opt/pw-browsers/chromium node scripts/design-review-capture.mjs [mode ...]
// Options: --tag=after (file suffix), --big (also 1920x1080), --landscape (also 844x390 phone), --motion (keep motion),
// --players=8, --long (long player names), --contrast (writes browser-screenshots/design/contrast.json: WCAG AA
// failures and the smallest type on the opening TV and phone screens). Then: node scripts/design-review-sheet.mjs
import { modes } from '../public/game-config.js';
import { writeFile } from 'node:fs/promises';
import { advance, browser, contrast, finish, flag, notes, only, open, pause, room, shot, shots, site, state } from './design-review-lib.mjs';

const legibility = {};

if (!only.length || only.includes('home')) {
  for (const [width, height, label] of [[1280, 720, 'tv'], [390, 844, 'phone390'], [320, 568, 'phone320']]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...(label === 'tv' ? {} : { isMobile: true, hasTouch: true }) });
    const page = await context.newPage();
    page.label = label;
    await page.goto(site + (label === 'tv' ? '/?tv' : '/'));
    await pause(2500);
    await shot(page, 'home');
    await context.close();
  }
}

for (const [mode] of modes) {
  if (only.length && !only.includes(mode)) continue;
  try {
    const game = await room(mode);
    const pages = [await open(game, game.host, 'tv')];
    if (flag('big')) pages.push(await open(game, game.host, 'tv1080'));
    pages.push(await open(game, game.keys[0], 'phone390'), await open(game, game.keys[1], 'phone320'));
    if (flag('landscape')) pages.push(await open(game, game.keys[0], 'phoneland'));
    await pause(1800);
    if (mode === 'classic' || only.includes(mode)) await shots(pages, `${mode}-lobby`);
    const started = await advance(game);
    if (started.status !== 204) notes.push(mode + ' start ' + JSON.stringify(started.body));
    await pause(3800);
    let s = await state(game);
    await shots(pages, `${mode}-1-${s.phase}`);
    if (flag('contrast')) legibility[mode] = { tv: await contrast(pages[0]), phone: await contrast(pages.at(flag('big') ? 2 : 1)) };
    for (const page of pages) await page.context().close();
    console.log('captured', mode, s.phase);
  } catch (error) { notes.push(mode + ' failed: ' + error.message); console.log('FAILED', mode, error.message); }
}
if (flag('contrast')) await writeFile('browser-screenshots/design/contrast.json', JSON.stringify(legibility, null, 1));
await finish();
