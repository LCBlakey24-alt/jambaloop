// Original artwork for The Night Broker (13 December 2026): a seaside railway station's left-luggage hall after midnight.
// Teal-and-brass lockers with round number tags, a departure-style flip board, a pneumatic tube with a printed
// ticket and the Broker as an unseen figure behind frosted glass. No text, no red boxes, no telephone, no studio.
// Drawn here as vector shapes and exported to WebP through Chromium's canvas encoder:
//   node scripts/build-offer-art.mjs
// Writes build/set-previews/offer.webp (800), build/set-previews/offer-small.webp (360), public/live-art/offer-set.webp
// (1600×900, TV) and public/live-art/phone/offer.webp (480×288, phone; kept under 40 KiB).
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const c = { night:'#071a1e', deep:'#0b2328', teal:'#1f4b50', tealLight:'#2c6a6d', panel:'#16393f', brass:'#e8b04a',
  brassDark:'#a87622', mint:'#7fd8cf', paper:'#fff4dc', glass:'#9cc9c4', tile:'#0d2a2f' };

const range = count => Array.from({length:count}, (_, i) => i);
const locker = (x, y, w, h, open = false) => open
  ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c.night}" stroke="${c.mint}" stroke-opacity=".5" stroke-width="2"/>
     <rect x="${x - w * .55}" y="${y + 2}" width="${w * .5}" height="${h - 4}" rx="3" fill="${c.tealLight}" stroke="${c.mint}" stroke-width="2" transform="skewY(-8)" transform-origin="${x} ${y}"/>`
  : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c.teal}" stroke="${c.mint}" stroke-width="2"/>
     <path d="M${x + w * .14} ${y + h * .72}h${w * .44}M${x + w * .14} ${y + h * .8}h${w * .44}M${x + w * .14} ${y + h * .88}h${w * .44}" stroke="${c.deep}" stroke-width="2.5"/>
     <circle cx="${x + w * .74}" cy="${y + h * .24}" r="${Math.min(w, h) * .13}" fill="${c.brass}" stroke="${c.brassDark}" stroke-width="2"/>
     <rect x="${x + w * .82}" y="${y + h * .48}" width="${w * .06}" height="${h * .16}" rx="2" fill="${c.brass}"/>`;

function hall(width, height) {
  const unit = height / 900;
  const s = v => v * unit;
  const lockerW = s(118), lockerH = s(140);
  const cols = Math.max(3, Math.floor((width * .62) / (lockerW + s(14))));
  const wallX = s(60), wallY = s(170);
  const lockers = range(4).flatMap(row => range(cols).map(col => locker(wallX + col * (lockerW + s(14)), wallY + row * (lockerH + s(14)), lockerW, lockerH, (row * 7 + col * 3) % 9 === 4)));
  const wallW = cols * (lockerW + s(14)) + s(20);
  const boardX = wallX + wallW + s(50), boardW = Math.max(s(220), width - boardX - s(60));
  const flaps = range(9).map(i => `<rect x="${boardX + s(22)}" y="${s(214) + i * s(40)}" width="${boardW - s(44)}" height="${s(30)}" rx="${s(3)}" fill="${i % 3 === 1 ? c.deep : c.panel}" stroke="${c.mint}" stroke-opacity=".35"/>
    <path d="M${boardX + s(22)} ${s(229) + i * s(40)}h${boardW - s(44)}" stroke="${c.night}" stroke-width="${s(2)}"/>
    ${range(5).map(k => `<rect x="${boardX + s(32) + k * s(30)}" y="${s(220) + i * s(40)}" width="${s(22)}" height="${s(18)}" rx="${s(2)}" fill="${i % 3 === 1 ? c.night : c.brass}" opacity="${i % 3 === 1 ? .9 : .78}"/>`).join('')}`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <radialGradient id="g" cx=".45" cy=".18" r=".95"><stop offset="0" stop-color="${c.tealLight}"/><stop offset=".55" stop-color="${c.deep}"/><stop offset="1" stop-color="${c.night}"/></radialGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.tile}"/><stop offset="1" stop-color="${c.night}"/></linearGradient>
    <linearGradient id="frost" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.glass}" stop-opacity=".55"/><stop offset="1" stop-color="${c.glass}" stop-opacity=".2"/></linearGradient>
    <radialGradient id="lamp" cx=".5" cy="0" r="1"><stop offset="0" stop-color="${c.brass}" stop-opacity=".45"/><stop offset="1" stop-color="${c.brass}" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#g)"/>
  ${range(Math.ceil(width / s(160)) + 1).map(i => `<path d="M${i * s(160)} 0v${s(120)}" stroke="${c.teal}" stroke-width="${s(10)}" opacity=".7"/>`).join('')}
  <path d="M0 ${s(120)}h${width}" stroke="${c.brass}" stroke-width="${s(5)}" opacity=".7"/>
  ${range(3).map(i => `<ellipse cx="${width * (.2 + i * .3)}" cy="${s(128)}" rx="${s(150)}" ry="${s(220)}" fill="url(#lamp)"/><rect x="${width * (.2 + i * .3) - s(24)}" y="${s(110)}" width="${s(48)}" height="${s(16)}" rx="${s(8)}" fill="${c.brass}"/>`).join('')}
  <rect x="0" y="${s(780)}" width="${width}" height="${height - s(780)}" fill="url(#floor)"/>
  ${range(Math.ceil(width / s(90)) + 2).map(i => `<path d="M${i * s(90) - s(200)} ${height}L${width / 2 + (i * s(90) - width / 2) * .35} ${s(780)}" stroke="${c.teal}" stroke-width="${s(2)}" opacity=".55"/>`).join('')}
  <rect x="${wallX - s(16)}" y="${wallY - s(22)}" width="${wallW + s(12)}" height="${4 * (lockerH + s(14)) + s(30)}" rx="${s(8)}" fill="${c.panel}" stroke="${c.brass}" stroke-width="${s(5)}"/>
  ${lockers}
  <rect x="${boardX}" y="${s(176)}" width="${boardW}" height="${s(420)}" rx="${s(8)}" fill="${c.night}" stroke="${c.brass}" stroke-width="${s(5)}"/>
  ${flaps}
  <circle cx="${boardX + boardW / 2}" cy="${s(118)}" r="${s(40)}" fill="${c.paper}" stroke="${c.brass}" stroke-width="${s(7)}"/>
  <path d="M${boardX + boardW / 2} ${s(118)}v-${s(26)}M${boardX + boardW / 2} ${s(118)}l${s(17)} ${s(10)}" stroke="${c.night}" stroke-width="${s(5)}" stroke-linecap="round"/>
  <rect x="${boardX + boardW * .12}" y="${s(620)}" width="${boardW * .76}" height="${s(150)}" rx="${s(10)}" fill="url(#frost)" stroke="${c.brass}" stroke-width="${s(5)}"/>
  <ellipse cx="${boardX + boardW / 2}" cy="${s(700)}" rx="${s(28)}" ry="${s(34)}" fill="${c.deep}" opacity=".55"/>
  <path d="M${boardX + boardW / 2 - s(58)} ${s(770)}q${s(58)}-${s(70)} ${s(116)} 0z" fill="${c.deep}" opacity=".55"/>
  <rect x="${boardX + boardW * .9}" y="${s(140)}" width="${s(30)}" height="${s(520)}" rx="${s(15)}" fill="${c.teal}" stroke="${c.brass}" stroke-width="${s(4)}"/>
  <path d="M${boardX + boardW * .9 + s(15)} ${s(660)}v${s(18)}c0 ${s(12)} ${s(30)} ${s(8)} ${s(36)} ${s(26)}l${s(10)} ${s(30)}-${s(56)} ${s(10)}z" fill="${c.paper}" stroke="${c.brass}" stroke-width="${s(3)}"/>
  <g transform="translate(${wallX + wallW * .18} ${s(705)})">
    <path d="M0 ${s(130)}h${s(190)}M${s(10)} ${s(130)}l-${s(16)} ${s(40)}M${s(180)} ${s(130)}l${s(16)} ${s(40)}" stroke="${c.mint}" stroke-width="${s(9)}" stroke-linecap="round"/>
    <circle cx="${s(-6)}" cy="${s(176)}" r="${s(14)}" fill="${c.night}" stroke="${c.mint}" stroke-width="${s(6)}"/><circle cx="${s(196)}" cy="${s(176)}" r="${s(14)}" fill="${c.night}" stroke="${c.mint}" stroke-width="${s(6)}"/>
    ${locker(s(28), s(-14), s(134), s(140))}
  </g>
  <rect width="${width}" height="${height}" fill="${c.night}" opacity=".12"/>
</svg>`;
}

// Keep the original square set previews separate from the illustrated shelf posters.
mkdirSync(new URL('../build/set-previews/', import.meta.url), {recursive: true});
const outputs = [
  ['build/set-previews/offer.webp', 800, 800, .78],
  ['build/set-previews/offer-small.webp', 360, 360, .72],
  ['public/live-art/offer-set.webp', 1600, 900, .74],
  ['public/live-art/phone/offer.webp', 480, 288, .62],
];

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {});
const page = await browser.newPage();
for (const [file, width, height, quality] of outputs) {
  // Square covers frame the wall and the trolley; the wide sets show the whole hall.
  const svg = width === height ? hall(Math.round(width * 1.15), height) : hall(width, height);
  const data = await page.evaluate(async ({svg, width, height, quality}) => {
    const image = new Image();
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), {width, height});
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, image.width * height / image.height, height);
    return canvas.toDataURL('image/webp', quality);
  }, {svg, width, height, quality});
  const bytes = Buffer.from(data.split(',')[1], 'base64');
  writeFileSync(new URL('../' + file, import.meta.url), bytes);
  console.log(file, width + '×' + height, bytes.length + ' bytes');
}
await browser.close();
