// Draws the Moonmoss portraits, casting poses and signature-card prints for the eight Relic Riot characters
// added on 2 December 2026 (Pip Thimble, Captain Marigold, Grumble Gus, Fizzwick, Snaggle, Madame Moth,
// Boulder Bob, Whoops), so they sit with the four painted heroes from PR #209. The drawings are code
// (scripts/relic-cast-art/), so the code is the master: nothing here is traced, generated or taken from a pack.
//
//   node scripts/build-relic-cast-art.mjs                export every WebP (needs Playwright's Chromium and ImageMagick)
//   node scripts/build-relic-cast-art.mjs --svg <dir>    also write the 24 SVGs to <dir> for editing or review
//
// Exports, at the same sizes as the painted four:
//   public/card-table/<id>.webp (384) and <id>-small.webp (144)                 portrait
//   public/card-table/hero-poses/<id>-cast.webp (304) and -small (144)          casting pose (the active TV seat)
//   public/card-table/relic-moves/<id>.webp (640×480) and -small (256×192)      signature card print
import {mkdirSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {svg, resetIds, actionSky} from './relic-cast-art/kit.mjs';
import {CAST} from './relic-cast-art/characters.mjs';
import {CHARACTERS} from '../relic-riot-game.js';

// Each character's own colour comes from the roster, so the art and the seat rings always agree.
const colourOf = id => CHARACTERS.find(character => character.id === id).colour;
const root = fileURLToPath(new URL('../', import.meta.url));
const art = root + 'public/card-table/';

export const compose = {
  portrait:item => svg(400, 400, item.scene(400, 400) + `<g transform="${item.frame ?? ''}">${item.figure('portrait')}</g>`),
  cast:(item, index) => svg(400, 400, actionSky(400, 400, colourOf(item.id), 200 + index * 17) + `<g transform="translate(200 260) scale(1.06) translate(-200 -260)">${item.figure('cast')}</g>`),
  move:item => svg(640, 480, item.scene(640, 480) + item.effect(640, 480) + `<g transform="translate(-30 64) scale(.98)">${item.figure('cast')}</g>`),
};
// [output stem, width, height, WebP quality] for each export of a drawing.
const outputs = {
  portrait:id => [[id, 384, 384, 82], [id + '-small', 144, 144, 76]],
  cast:id => [['hero-poses/' + id + '-cast', 304, 304, 80], ['hero-poses/' + id + '-cast-small', 144, 144, 76]],
  move:id => [['relic-moves/' + id, 640, 480, 80], ['relic-moves/' + id + '-small', 256, 192, 76]],
};

const drawings = [];
for (const [index, item] of CAST.entries()) for (const [kind, draw] of Object.entries(compose)) {
  resetIds();
  drawings.push({item, kind, svg:draw(item, index)});
}
const svgDir = process.argv[process.argv.indexOf('--svg') + 1];
if (process.argv.includes('--svg') && svgDir) {
  mkdirSync(svgDir, {recursive:true});
  for (const {item, kind, svg:source} of drawings) writeFileSync(`${svgDir}/${item.id}-${kind}.svg`, source);
}

const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const browser = await chromium.launch();
// Drawn at twice the size, then reduced, graded a little warmer and sharpened like the painted prints.
const page = await browser.newPage({deviceScaleFactor:2});
for (const {item, kind, svg:source} of drawings) {
  const [width, height] = kind === 'move' ? [640, 480] : [400, 400];
  await page.setViewportSize({width, height});
  await page.setContent(`<!doctype html><style>html,body{margin:0;background:#000}svg{display:block}</style>${source}`);
  const png = await page.screenshot({clip:{x:0, y:0, width, height}});
  for (const [stem, w, h, quality] of outputs[kind](item.id)) {
    execFileSync('convert', ['png:-', '-filter', 'Lanczos', '-resize', `${w}x${h}!`, '-modulate', '102,122', '-sigmoidal-contrast', '2.5x45%',
      '-unsharp', '0x0.6+0.6+0', '-strip', '-define', 'webp:method=6', '-quality', String(quality), art + stem + '.webp'], {input:png});
  }
}
await browser.close();
console.log(`Exported ${drawings.length * 2} Moonmoss WebPs for ${CAST.length} characters.`);
