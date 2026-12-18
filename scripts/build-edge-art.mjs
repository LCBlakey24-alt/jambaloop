// Renders Tumble Tray's still artwork from the game's own 3D tray (public/over-the-edge/tray-3d.js), so the
// previews, the phone scene and the TV set are original drawings made in code, in the game's own palette.
// Needs a running Jambaloop server (SITE) and Chromium; writes PNG frames that are then converted to WebP:
//   SITE=http://127.0.0.1:32000 node scripts/build-edge-art.mjs
// Output: build/set-previews/edge.webp (410²), build/set-previews/edge-small.webp (192²),
//         public/live-art/phone/edge.webp (480×288, under 40 KiB), public/live-art/edge-harbour.webp (1152×648).
import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const site = process.env.SITE || 'http://127.0.0.1:32000';
// Keep the original square set previews separate from the illustrated shelf posters.
mkdirSync('build/set-previews', {recursive: true});
const shots = [
  // [output, width, height, view, quality, darken]
  ['build/set-previews/edge.webp', 410, 410, {position: [-2.6, 4.6, 6.4], target: [0.2, 0.1, 0.9], fov: 42}, 82, 0],
  ['build/set-previews/edge-small.webp', 192, 192, {position: [-2.2, 3.9, 5.2], target: [0.1, 0.1, 1.2], fov: 44}, 80, 0],
  ['public/live-art/phone/edge.webp', 480, 288, {position: [0, 6.2, 9.6], target: [0, 1.2, -1.5], fov: 50}, 62, 0.25],
  ['public/live-art/edge-harbour.webp', 1152, 648, {position: [0, 5.4, 11.5], target: [0, 2.2, -4], fov: 58}, 74, 0],
];
const temp = mkdtempSync(join(tmpdir(), 'edge-art-'));
const browser = await chromium.launch({headless: true, executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
try {
  for (const [output, width, height, view, quality, darken] of shots) {
    const page = await browser.newPage({viewport: {width, height}, deviceScaleFactor: 1});
    await page.goto(site + '/', {waitUntil: 'domcontentloaded'});
    await page.evaluate(async ({width, height, view, darken}) => {
      document.body.innerHTML = '<div id="s" style="position:fixed;inset:0"></div>';
      const {createTray, seededRandom} = await import('/over-the-edge/pusher.js');
      const {createTray3D} = await import('/over-the-edge/tray-3d.js');
      const tray = createTray(seededRandom(20261213));
      const canvas = document.createElement('canvas');
      canvas.style.cssText = 'width:100%;height:100%;display:block';
      document.getElementById('s').append(canvas);
      if (darken) {
        const veil = document.createElement('div');
        veil.style.cssText = `position:fixed;inset:0;background:rgba(7,26,41,${darken})`;
        document.getElementById('s').append(veil);
      }
      const three = createTray3D(canvas, {view});
      three.resize(width, height);
      three.draw(tray, {time: 600});
    }, {width, height, view, darken});
    await page.waitForTimeout(400);
    const png = join(temp, 'frame.png');
    await page.screenshot({path: png});
    await page.close();
    execFileSync('python3', ['-I', '-c', `from PIL import Image\nImage.open(${JSON.stringify(png)}).convert('RGB').save(${JSON.stringify(output)}, 'WEBP', quality=${quality}, method=6)`]);
    console.log(output, statSync(output).size, 'bytes');
  }
} finally {
  await browser.close();
  rmSync(temp, {recursive: true, force: true});
}
