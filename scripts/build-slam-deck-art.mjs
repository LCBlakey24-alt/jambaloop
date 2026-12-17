// Turnbuckle Tussle's raster artwork, drawn in code and exported offline: the TV ring set, two square set previews
// and the compact phone scene. Everything here is original vector art (no third-party pack, no real
// wrestlers, promotions, belts or logos); the wrestlers are the same code-drawn portraits the cards use.
// Chromium (Playwright) rasterises the SVG and ImageMagick writes the WebP files.
//   node scripts/build-slam-deck-art.mjs
import {execFileSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {portraitSvg} from '../public/slam-deck-art.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const range = count => Array.from({length:count}, (_, i) => i);
// Seeded so the crowd and confetti are the same on every run.
let seed = 1213;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const inner = svg => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const portrait = (id, x, y, size) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 200 200">${inner(portraitSvg(id))}</svg>`;

const crowd = (width, top, rows, palette) => range(rows).map(row => range(Math.ceil(width / 46) + 1).map(i => {
  const x = i * 46 + (row % 2) * 23 + rand() * 10 - 5;
  const y = top + row * 34 + rand() * 6;
  const fill = palette[Math.floor(rand() * palette.length)];
  const arm = rand() < .22 ? `<path d="M${x + 10} ${y + 12} l${8 + rand() * 6} -${22 + rand() * 10}" stroke="${fill}" stroke-width="7" stroke-linecap="round"/>` : '';
  return `<circle cx="${x}" cy="${y}" r="12" fill="${fill}"/><path d="M${x - 17} ${y + 36} q17 -32 34 0z" fill="${fill}"/>${arm}`;
}).join('')).join('');

const ring = (cx, top, width, depth, posts = true) => {
  const left = cx - width / 2, right = cx + width / 2;
  const apron = `<path d="M${left} ${top} H${right} L${right + depth * .45} ${top + depth} H${left - depth * .45} Z" fill="#311f78" stroke="#ffd23f" stroke-width="6"/>
    <path d="M${left - depth * .45} ${top + depth} H${right + depth * .45} v${depth * .32} H${left - depth * .45} Z" fill="#ff3b30"/>
    <path d="M${left - depth * .45} ${top + depth + depth * .16} H${right + depth * .45}" stroke="#ffd23f" stroke-width="4" stroke-dasharray="26 18"/>`;
  const postsSvg = posts ? [left, right].map(x => `<rect x="${x - 11}" y="${top - depth * 1.25}" width="22" height="${depth * 1.3}" rx="8" fill="#fffaf0" stroke="#1a1033" stroke-width="4"/>
    <rect x="${x - 17}" y="${top - depth * 1.32}" width="34" height="24" rx="7" fill="#ff3b30" stroke="#1a1033" stroke-width="4"/>`).join('') : '';
  const ropes = posts ? [0, 1, 2].map(i => `<path d="M${left} ${top - depth * (1.05 - i * .3)} H${right}" stroke="${['#ff3b30', '#fffaf0', '#2f6bff'][i]}" stroke-width="9" stroke-linecap="round"/>`).join('') : '';
  return apron + postsSvg + ropes;
};

const bolt = (x, y, s, fill = '#ffd23f') => `<path d="M${x} ${y} l${-s * .5} ${s * 1.1} h${s * .42} l${-s * .3} ${s * .95} l${s * .9} ${-s * 1.3} h${-s * .46} l${s * .36} ${-s * .75} z" fill="${fill}" stroke="#1a1033" stroke-width="${Math.max(3, s * .06)}" stroke-linejoin="round"/>`;
const confetti = (width, height, count) => range(count).map(() => {
  const x = rand() * width, y = rand() * height, r = rand() * 360;
  const fill = ['#ffd23f', '#ff6a45', '#2f6bff', '#fffaf0', '#7fe3ff'][Math.floor(rand() * 5)];
  return `<rect x="${x}" y="${y}" width="10" height="5" rx="1.5" fill="${fill}" opacity=".8" transform="rotate(${r} ${x} ${y})"/>`;
}).join('');
const spotlights = (cx, width, height, count) => range(count).map(i => {
  const from = cx - width / 2 + i * width / (count - 1);
  return `<path d="M${from} -20 L${cx - 240 + i * 480 / (count - 1)} ${height} L${cx - 160 + i * 480 / (count - 1)} ${height} Z" fill="#fff4c8" opacity=".07"/>`;
}).join('');

const set = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
  <defs><radialGradient id="arena" cx="50%" cy="34%" r="78%"><stop offset="0" stop-color="#5b3fd4"/><stop offset=".55" stop-color="#2a1678"/><stop offset="1" stop-color="#150b3a"/></radialGradient></defs>
  <rect width="1600" height="900" fill="url(#arena)"/>
  ${spotlights(800, 1500, 900, 7)}
  <g opacity=".55">${crowd(1600, 92, 7, ['#1c0f4d', '#24135c', '#2d1a6a', '#1a0d44'])}</g>
  <rect y="330" width="1600" height="24" fill="#ff3b30"/><rect y="354" width="1600" height="8" fill="#ffd23f"/>
  ${range(16).map(i => `<circle cx="${50 + i * 100}" cy="342" r="5" fill="#fffaf0" opacity=".85"/>`).join('')}
  ${ring(800, 600, 1080, 150)}
  ${confetti(1600, 560, 90)}
</svg>`;

const cover = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
  <defs><radialGradient id="cover" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#6a4be0"/><stop offset=".6" stop-color="#2c1880"/><stop offset="1" stop-color="#150b3a"/></radialGradient></defs>
  <rect width="800" height="800" fill="url(#cover)"/>
  ${spotlights(400, 760, 800, 5)}
  <g opacity=".5">${crowd(800, 70, 4, ['#1c0f4d', '#24135c', '#2d1a6a'])}</g>
  ${ring(400, 640, 560, 96)}
  <g transform="rotate(-9 230 420)"><rect x="96" y="250" width="268" height="350" rx="26" fill="#fffaf0" stroke="#1a1033" stroke-width="8"/><rect x="112" y="266" width="236" height="318" rx="18" fill="#ff3b30"/>${portrait('granite-gran', 120, 276, 220)}<rect x="124" y="508" width="212" height="58" rx="12" fill="#1a1033"/><rect x="138" y="524" width="150" height="10" rx="5" fill="#ffd23f"/><rect x="138" y="542" width="110" height="10" rx="5" fill="#fffaf0" opacity=".7"/></g>
  <g transform="rotate(9 570 420)"><rect x="436" y="250" width="268" height="350" rx="26" fill="#fffaf0" stroke="#1a1033" stroke-width="8"/><rect x="452" y="266" width="236" height="318" rx="18" fill="#2f6bff"/>${portrait('polite-yeti', 460, 276, 220)}<rect x="464" y="508" width="212" height="58" rx="12" fill="#1a1033"/><rect x="478" y="524" width="150" height="10" rx="5" fill="#ffd23f"/><rect x="478" y="542" width="110" height="10" rx="5" fill="#fffaf0" opacity=".7"/></g>
  ${bolt(424, 236, 150)}
  ${confetti(800, 520, 46)}
</svg>`;

const phone = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
  <defs><radialGradient id="phone" cx="50%" cy="30%" r="80%"><stop offset="0" stop-color="#5b3fd4"/><stop offset="1" stop-color="#150b3a"/></radialGradient></defs>
  <rect width="400" height="400" fill="url(#phone)"/>
  ${spotlights(200, 380, 400, 4)}
  ${ring(200, 300, 300, 62)}
  <g transform="rotate(-7 200 190)"><rect x="128" y="86" width="144" height="190" rx="16" fill="#fffaf0" stroke="#1a1033" stroke-width="6"/><rect x="138" y="96" width="124" height="170" rx="11" fill="#ffd23f"/>${portrait('sir-scone', 142, 100, 116)}<rect x="146" y="222" width="108" height="32" rx="8" fill="#1a1033"/></g>
  ${bolt(318, 60, 64)}
</svg>`;

// Keep the original square set previews separate from the illustrated shelf posters.
mkdirSync(new URL('../build/set-previews/', import.meta.url), {recursive: true});
const scratch = mkdtempSync(join(tmpdir(), 'slam-art-'));
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const shot = async (svg, width, height, name) => {
    await page.setViewportSize({width, height});
    await page.setContent(`<!doctype html><style>html,body{margin:0;background:#150b3a}</style>${svg}`);
    const file = join(scratch, name + '.png');
    await page.screenshot({path:file, clip:{x:0, y:0, width, height}});
    return file;
  };
  const webp = (input, output, args) => execFileSync('convert', [input, ...args, '-strip', '-define', 'webp:method=6', root + output]);
  const setPng = await shot(set, 1600, 900, 'set');
  webp(setPng, 'public/live-art/slamdeck-set.webp', ['-quality', '74']);
  const coverPng = await shot(cover, 800, 800, 'cover');
  webp(coverPng, 'build/set-previews/slamdeck.webp', ['-define', 'webp:target-size=82000', '-define', 'webp:pass=6', '-quality', '80']);
  webp(coverPng, 'build/set-previews/slamdeck-small.webp', ['-filter', 'Lanczos', '-resize', '360x360', '-define', 'webp:target-size=22500', '-define', 'webp:pass=6', '-quality', '80']);
  const phonePng = await shot(phone, 400, 400, 'phone');
  webp(phonePng, 'public/live-art/phone/slamdeck.webp', ['-define', 'webp:target-size=30000', '-define', 'webp:pass=6', '-quality', '76']);
  if (process.argv.includes('--keep-svg')) for (const [name, svg] of Object.entries({set, cover, phone})) writeFileSync(join(scratch, name + '.svg'), svg);
} finally {
  await browser.close();
  if (!process.argv.includes('--keep-svg')) rmSync(scratch, {recursive:true, force:true});
}
console.log('Wrote the Turnbuckle Tussle set, previews and phone scene.');
