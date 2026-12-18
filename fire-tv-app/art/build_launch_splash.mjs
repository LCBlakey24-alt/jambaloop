#!/usr/bin/env node
// Exports the website's launch splash as the Fire TV app's native launch screen (13 December 2026).
//
// The app shows this picture (its window background) from the moment it opens, while the WebView starts and
// the server wakes. The page then paints its own splash (#launch-splash in public/index.html) on top, and the
// two are the same picture: this script draws the page's own splash markup and inline style, so the native
// launch screen cannot drift from the website's. No generated or redrawn logo: the lettering is
// public/branding/jambaloop-logo-white.webp.
//
// Run from the repository root with Playwright and Chromium available (and Python 3 with Pillow for the
// final opaque-RGB conversion):
//   node fire-tv-app/art/build_launch_splash.mjs
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {chromium} from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const output = path.join(root, 'fire-tv-app/app/src/main/res/drawable-nodpi/launch_splash.png');
const html = readFileSync(path.join(root, 'public/index.html'), 'utf8');
const style = html.match(/<style id="launch-splash-style">[\s\S]*?<\/style>/)[0];
const splash = html.match(/<div id="launch-splash"[^\n]*/)[0];
const logo = 'data:image/webp;base64,' + readFileSync(path.join(root, 'public/branding/jambaloop-logo-white.webp')).toString('base64');
// The dots hold at the middle of their pulse; the page's own dots carry on from there.
const page = `<!doctype html><html><head><meta charset="utf-8">${style}
<style>.launch-dots i{animation:none!important;opacity:.55!important}#launch-splash{animation:none!important}</style></head>
<body style="margin:0">${splash.replace('/branding/jambaloop-logo-white.webp', logo).replace(/ on(load|error)="[^"]*"/g, '')
  .replace('class="launch-splash-mark"', 'class="launch-splash-mark is-loaded"')}</body></html>`;

const browser = await chromium.launch({headless:true, executablePath:process.env.CHROME_BIN || undefined});
try {
  // The TV page is laid out 1280 wide; 1.5× gives the 1920×1080 a Fire TV draws its interface at.
  const tab = await browser.newPage({viewport:{width:1280, height:720}, deviceScaleFactor:1.5});
  await tab.setContent(page);
  await tab.locator('#launch-splash img').evaluate(image => image.decode());
  await tab.screenshot({path:output});
} finally {
  await browser.close();
}
// Opaque RGB, no alpha: the window behind the app is never seen through it.
execFileSync('python3', ['-c', `from PIL import Image\nimage = Image.open(${JSON.stringify(output)}).convert('RGB')\nassert image.size == (1920, 1080)\nimage.save(${JSON.stringify(output)}, optimize=True)`]);
console.log(path.relative(root, output));
