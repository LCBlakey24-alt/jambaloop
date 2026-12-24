// Draws the four Board Race boards into public/boards/ (owner, 24 December 2026: "a much more intricate board… more
// intricate designs… different boards for different lengths of games"). Everything is original artwork made of plain
// shapes in this file: no image generator, stock art, font, photograph or third-party source.
// Run again after changing a route in public/board-maps.js: the roads are part of the picture, and a test checks it.
//   node scripts/draw-board-maps.mjs [garden island summit space]
import { mkdirSync, writeFileSync } from 'node:fs';
import { SHEET, SIGNPOST, boardMaps, boardPlaces, routeMark } from '../public/board-maps.js';
import { boardCorners } from '../public/board-route.js';

const INK = '#2a1b40', { width: W, height: H } = SHEET;
const at = (x, y, inner, scale = 1, turn = 0) => `<g transform="translate(${x} ${y})${turn ? ` rotate(${turn})` : ''}${scale === 1 ? '' : ` scale(${scale})`}">${inner}</g>`;
const p = (d, fill = 'none', extra = '') => `<path d="${d}" fill="${fill}"${extra ? ' ' + extra : ''}/>`;
const c = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${extra ? ' ' + extra : ''}/>`;
const e = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${extra ? ' ' + extra : ''}/>`;
const r = (x, y, w, h, fill, round = 0, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${round ? ` rx="${round}"` : ''} fill="${fill}"${extra ? ' ' + extra : ''}/>`;
const NO = 'stroke="none"', line = (d, colour, width, extra = '') => p(d, 'none', `stroke="${colour}" stroke-width="${width}"${extra ? ' ' + extra : ''}`);

/** The same numbers every time, so that the pictures only change when this file does. */
function dice(seed) { let n = seed; return () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; }; }

/** What is still free on a board: away from the roads, the name plaque and what already stands there. */
function ground(spaces) {
  const map = boardMaps[spaces], { main, questions, roads } = boardPlaces(spaces), [sx, sy, sw, sh] = map.sign;
  const road = [...main, ...questions, ...Object.values(roads).flatMap(d => d.slice(1).split('L').map(pair => pair.split(' ').map(Number)))];
  const placed = [], posts = Object.values(map.signs);
  const free = (x, y, size, gap = 8) => posts.every(([px, py]) => Math.abs(px - x) > SIGNPOST.width / 2 + size || Math.abs(py - y) > SIGNPOST.height / 2 + size) && road.every(([rx, ry]) => Math.hypot(rx - x, ry - y) > map.space / 2 + size + gap)
    && !(x > sx - size && x < sx + sw + size && y > sy - size && y < sy + sh + size) && placed.every(([px, py, ps]) => Math.hypot(px - x, py - y) > ps + size);
  return {
    free,
    /** Stand something large by hand; it says so if it is in the way. */
    put(x, y, size, art) { if (!free(x, y, size, -6)) console.warn(`  ${map.id}: something at ${x},${y} is on the road`); placed.push([x, y, size]); return at(x, y, art); },
    /** Scatter small things wherever there is room. */
    scatter(random, count, size, draw, inside = () => true, keep = 1.15) {
      let art = '';
      for (let tries = 0, done = 0; tries < count * 40 && done < count; tries++) {
        const x = Math.round(random() * W), y = Math.round(random() * H);
        if (!inside(x, y) || !free(x, y, size, 2)) continue;
        placed.push([x, y, size * keep]); done++;
        art += at(x, y, draw(random, done));
      }
      return art;
    },
  };
}

/** The road and an empty place for every space. Gold is the Power Lane and teal the Question Trail on every board. */
function route(spaces, { edge, road, power, questions, mark, dash = '2 26', socket = '#fff7e6', burst = '#ff5d8f' }) {
  const { space } = boardMaps[spaces], { main, questions: trail, roads } = boardPlaces(spaces), corners = boardCorners(spaces);
  const wide = Math.round(space * .72);
  const stroke = (d, colour, width, extra = '') => `<path d="${d}" stroke="${colour}" stroke-width="${width}"${extra}/>`;
  const all = [['lead', road], ['rest', road], ['questions', questions], ['power', power]];
  const star = (x, y) => { const points = Array.from({ length: 24 }, (_, i) => { const a = i * Math.PI / 12, far = space * (i % 2 ? .56 : .72); return `${Math.round(x + Math.sin(a) * far)} ${Math.round(y - Math.cos(a) * far)}`; }); return `<path d="M${points.join('L')}Z" fill="${burst}" stroke="${INK}" stroke-width="4"/>`; };
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${all.map(([part]) => stroke(roads[part], edge, wide + 14)).join('')}${all.map(([part, colour]) => stroke(roads[part], colour, wide)).join('')}
${all.map(([part]) => stroke(roads[part], mark, 5, ` stroke-dasharray="${dash}"`)).join('')}</g>
${corners.map(index => star(...main[index])).join('')}<g fill="${socket}" stroke="${INK}" stroke-width="4">${[...main, ...trail.slice(1, -1)].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${space / 2 - 2}"/>`).join('')}</g>`;
}

const sheet = (spaces, defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" data-route="${routeMark(spaces)}"><defs>${defs}</defs>
<g stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>\n`;
const ink = (art, width = 4) => `<g stroke="${INK}" stroke-width="${width}">${art}</g>`;

// ------------------------------------------------------------------------------------------- Garden Dash, 16 spaces --
function garden() {
  const spaces = 16, land = ground(spaces), random = dice(16);
  const flower = (petal, heart = '#ffd84d') => `${line('M0 4V20', '#2f8f3f', 4)}${[0, 72, 144, 216, 288].map(a => `<circle cx="0" cy="-7" r="6.5" fill="${petal}" stroke="${INK}" stroke-width="2" transform="rotate(${a})"/>`).join('')}${c(0, 0, 5, heart, `stroke="${INK}" stroke-width="2"`)}`;
  const tulip = colour => `${line('M0 0V22M0 18Q-10 14-11 5M0 18Q10 14 11 5', '#2f8f3f', 4)}${p('M-9-14Q-5-9 0-16Q5-9 9-14Q12 4 0 4Q-12 4-9-14Z', colour, `stroke="${INK}" stroke-width="2.5"`)}`;
  const tuft = `${line('M-8 6Q-8-3-12-8M0 6V-11M8 6Q8-3 12-8', '#4c9f3c', 4)}`;
  const mushroom = `${r(-5, 0, 10, 13, '#fff3dc', 4)}${p('M-14 2Q-13-14 0-14Q13-14 14 2Z', '#c98a57')}${c(-5, -5, 2.5, '#f3d5b1', NO)}${c(5, -6, 2, '#f3d5b1', NO)}`;
  const butterfly = colour => ink(`${e(-7, -4, 8, 9, colour, 'transform="rotate(-20)"')}${e(7, -4, 8, 9, colour, 'transform="rotate(20)"')}${e(0, 0, 2.5, 9, INK)}`, 2.5);
  const tree = `${ink(`${p('M-13 20L-9-30H9L13 20Q0 28-13 20Z', '#a86a3d')}${p('M-62-40Q-72-78-38-86Q-30-120 6-112Q42-120 50-84Q78-72 64-38Q56-6 20-16Q-4 4-26-14Q-56-8-62-40Z', '#3fa648')}`)}${p('M-50-48Q-54-74-28-78Q-20-100 6-96', 'none', 'stroke="#7fd36a" stroke-width="7"')}${[[-34, -44], [2, -70], [34, -52], [14, -32], [-10, -40], [44, -72]].map(([x, y]) => `${c(x, y, 8, '#ff5b52', `stroke="${INK}" stroke-width="3"`)}${c(x - 2, y - 3, 2, '#ffd0c4')}`).join('')}`;
  const shed = ink(`${r(-74, -34, 148, 92, '#e8a35a', 6)}${line('M-37-34V58M0-34V58M37-34V58', '#c67f3d', 3)}${p('M-90-30L0-92L90-30Q88-18 78-18H-78Q-88-18-90-30Z', '#d94f4f')}${line('M-62-32L0-74L62-32', '#ff8a7a', 5)}${r(-22, -4, 44, 62, '#7a4a78', 5)}${c(12, 28, 4, '#ffd84d')}${r(-62, 0, 28, 28, '#bfeaff', 4)}${line('M-48 0V28M-62 14H-34', INK, 3)}${r(34, 0, 28, 28, '#bfeaff', 4)}${line('M48 0V28M34 14H62', INK, 3)}`)
    + at(-48, 40, `${r(-18, -4, 36, 11, '#8a5a38', 3, `stroke="${INK}" stroke-width="3"`)}${at(-10, -8, flower('#ff8fc0'), .6)}${at(10, -8, flower('#fff'), .6)}`) + at(48, 40, `${r(-18, -4, 36, 11, '#8a5a38', 3, `stroke="${INK}" stroke-width="3"`)}${at(-10, -8, flower('#ffd84d', '#ff8f3f'), .6)}${at(10, -8, flower('#ff8fc0'), .6)}`);
  const fountain = `${ink(`${e(0, 34, 92, 46, '#cfd6e6')}${e(0, 28, 78, 36, '#5cc7ee')}`)}${p('M-58 26Q-40 16-22 26M20 40Q38 30 56 38M-20 48Q-4 42 12 48', 'none', 'stroke="#d6f4ff" stroke-width="4"')}${ink(`${p('M-12 32L-8-14H8L12 32Q0 38-12 32Z', '#e3e8f3')}${e(0, -16, 40, 15, '#cfd6e6')}${e(0, -19, 31, 9, '#5cc7ee')}${p('M-6-20L-4-46H4L6-20Z', '#e3e8f3')}`)}${line('M0-48Q-4-74-24-70Q-38-64-36-34M0-48Q4-74 24-70Q38-64 36-34M0-50V-78M-30-14Q-50-8-52 20M30-14Q50-8 52 20', '#c9f1ff', 6)}`;
  const duck = ink(`${p('M-20 2Q-26-10-14-8Q-4-8 0-14Q-2-28 12-28Q26-27 22-12Q30 2 14 9Q-12 13-20 2Z', '#fff')}${p('M22-20L34-16L22-12Z', '#ff9d3f')}${c(13, -19, 2, INK)}`, 3);
  const lily = `${ink(p('M0 0L16-7A17 10 0 1 1 15 5Z', '#4fb457'), 3)}`;
  const pond = `${ink(`${p('M-104 6Q-112-34-62-48Q-20-66 26-54Q92-54 104-10Q112 40 52 50Q4 66-44 54Q-96 48-104 6Z', '#d9c69a')}${p('M-90 4Q-96-26-54-37Q-16-52 24-42Q80-42 90-8Q96 30 46 38Q2 52-40 42Q-84 38-90 4Z', '#4db8e8')}`)}${line('M-60 10Q-46 2-32 10M20 22Q34 14 48 22M10-26Q22-32 34-26', '#c8efff', 4)}${at(-48, -14, lily)}${at(52, 6, lily, .9, 160)}${at(-18, 26, lily, .8, 60)}${at(4, 2, duck)}${at(54, -18, duck, .55)}${line('M-92-14Q-96-40-90-56M-84-18Q-84-36-78-48', '#3c8a3f', 5)}${r(-94, -66, 8, 18, '#8a5a38', 4)}${r(-82, -58, 8, 16, '#8a5a38', 4)}`;
  const picnic = ink(`${p('M-58-22L40-34L62 26L-44 38Z', '#fff')}${p('M-34-25L-9-28L8 32L-19 35ZM16-31L40-34L62 26L36 29ZM-52-4L52 6L48-8L-57-17ZM-47 20L62 26L57 12L-50 6Z', '#ff6f6f', `${NO} fill-opacity=".62"`)}${p('M-58-22L40-34L62 26L-44 38Z')}`)
    + at(-14, -6, ink(`${e(0, 12, 26, 9, '#dfe6f5')}${p('M-19 11V-9H19V11Q0 19-19 11Z', '#ffd9a0')}${p('M-20-9Q-20-19 0-19Q20-19 20-9Q16-2 11-7Q6-1 0-7Q-6-1-11-7Q-16-2-20-9Z', '#ff9ec4')}${line('M0-20V-31', '#ffd84d', 4)}`, 3)) + at(34, 6, ink(`${p('M-10-14H10L7 13H-7Z', '#ffcf4d')}${line('M2-14L9-27', '#ff5d8f', 4)}`, 3));
  const hive = ink(`${line('M-20 36V48M20 36V48', INK, 6)}${r(-30, -6, 60, 42, '#ffce54', 6)}${line('M-30 8H30M-30 22H30', '#d99a25', 4)}${p('M-38-6L-28-26H28L38-6Z', '#fff')}${r(-10, 22, 20, 8, INK, 4)}`)
    + [[-42, -30], [44, -14], [30, -42]].map(([x, y]) => at(x, y, ink(`${e(-3, -6, 6, 4, '#e9f8ff')}${e(0, 0, 8, 6, '#ffd84d')}${line('M-2-5V5M3-5V5', INK, 3)}`, 2.5))).join('');
  const barrow = ink(`${line('M44-10L74-22M44 6L70-6', '#8a5a38', 7)}${p('M-46-20H50L34 20H-26Z', '#4aa3df')}${c(-34, 30, 14, '#5b6480')}${c(-34, 30, 5, '#cfd6e6')}${line('M26 20L32 42', INK, 6)}${p('M-46-20Q0-40 50-20Z', '#7a4a34')}`) + at(-26, -40, tulip('#ff5d8f')) + at(0, -46, tulip('#ffce3a')) + at(26, -40, tulip('#b07cf0'));
  const patch = `${ink(p('M-86-34H86V36H-86Z', '#8a5636', 'rx="10"'))}${[-20, 2, 24].map((y, row) => `${line(`M-76 ${y}H76`, '#6d4128', 5)}${[-60, -30, 0, 30, 60].map(x => row === 0 ? at(x, y - 4, `${p('M-6 0L0 13L6 0Z', '#ff8a3a', `stroke="${INK}" stroke-width="2.5"`)}${line('M0 0Q-7-9-9-13M0 0V-15M0 0Q7-9 9-13', '#4db04a', 4)}`) : row === 1 ? at(x, y - 2, ink(`${c(0, 0, 11, '#8fd66a')}${line('M0-9V9M-8-3Q0 2 8-3', '#5aa845', 3)}`, 2.5)) : at(x, y - 3, ink(`${line('M0 8V-10', '#4db04a', 4)}${c(-5, 0, 5, '#ff5b52')}${c(5, -5, 5, '#ff5b52')}`, 2.5))).join('')}`).join('')}`;
  const can = ink(`${line('M-22-6Q-46-28-24-32', '#3f7fd1', 6)}${p('M-20-16H18V22H-20Z', '#5aa2ee')}${p('M18 6L44-18L50-10L18 20Z', '#5aa2ee')}${e(-1, -16, 19, 6, '#3f7fd1')}`, 3.5);
  const sunflower = `${line('M0 0V56M0 40Q-18 36-22 22M0 46Q16 42 20 30', '#2f8f3f', 6)}${Array.from({ length: 12 }, (_, i) => `<path d="M0-12Q7-22 0-30Q-7-22 0-12Z" fill="#ffc531" stroke="${INK}" stroke-width="2.5" transform="rotate(${i * 30})"/>`).join('')}${c(0, 0, 13, '#8a5333', `stroke="${INK}" stroke-width="3"`)}${c(-4, -3, 1.8, '#c98a57')}${c(4, 2, 1.8, '#c98a57')}${c(0, 6, 1.8, '#c98a57')}`;
  // The hedge round the edge, clipped into waves.
  const wave = (n, length, turn) => Array.from({ length: n + 1 }, (_, i) => turn(i * length / n)).join('');
  const hedge = `${wave(24, W, x => c(x, 2, 30, '#2f8c42') + c(x, H, 28, '#2f8c42'))}${wave(18, H, y => c(0, y, 26, '#2f8c42') + c(W, y, 26, '#2f8c42'))}`;
  const leaves = `${wave(24, W, x => c(x + 6, -4, 20, '#4db257') + c(x + 6, H + 6, 20, '#4db257'))}${wave(18, H, y => c(-6, y, 18, '#4db257') + c(W + 6, y, 18, '#4db257'))}`;
  return sheet(spaces, `<pattern id="lawn" width="120" height="120" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><path fill="#86d25f" d="M0 0h120v120H0z"/><path fill="#7ac855" d="M0 0h60v120H0z"/></pattern>`,
    `<path fill="url(#lawn)" d="M0 0h${W}v${H}H0z"/><g stroke="${INK}" stroke-width="7">${hedge}</g>${hedge}${leaves}`
    + route(spaces, { edge: '#a9793f', road: '#f3dcae', power: '#ffc83d', questions: '#4fd6c2', mark: '#ffffffaa' })
    + land.put(438, 138, 76, shed) + land.put(290, 128, 46, tree) + land.put(818, 280, 84, fountain) + land.put(766, 668, 52, at(0, 0, pond, .7)) + land.put(356, 254, 20, at(0, 0, can, .66))
    + land.put(92, 392, 44, hive) + land.put(186, 420, 30, at(0, 0, barrow, .62)) + land.put(478, 268, 40, at(0, 0, patch, .55)) + land.put(148, 66, 30, at(0, 0, picnic, .72)) + land.put(1050, 88, 34, at(0, 26, tree, .62)) + land.put(912, 610, 22, at(0, -18, sunflower, .74))
    + ink(land.scatter(random, 5, 16, () => mushroom), 3)
    + land.scatter(random, 14, 18, (_, i) => tulip(['#ff5d8f', '#ffce3a', '#b07cf0', '#ff7d4d'][i % 4]))
    + land.scatter(random, 26, 14, (_, i) => at(0, 0, flower(['#fff', '#ff9ec4', '#ffe27a', '#c9a7ff'][i % 4], i % 4 === 2 ? '#ff8f3f' : '#ffd84d'), .82))
    + land.scatter(random, 6, 14, (_, i) => butterfly(['#ff9d5c', '#7ab8ff', '#ff8fc0'][i % 3]))
    + land.scatter(random, 34, 11, () => tuft));
}

// ----------------------------------------------------------------------------------------- Treasure Island, 24 spaces --
function island() {
  const spaces = 24, land = ground(spaces), random = dice(24), { roads } = boardPlaces(spaces);
  const shore = Object.values(roads).join('');
  const beach = (width, colour) => `<path d="${shore}" fill="none" stroke="${colour}" stroke-width="${width}"/>`;
  const palm = `${ink(p('M-6 34Q-14 0 2-34L12-32Q2 0 8 34Q0 40-6 34Z', '#b9793f'))}${line('M-8 18L6 16M-9 4L4 2M-6-10L6-12', '#8a5630', 3)}${ink(`${p('M6-34Q-18-62-50-40Q-26-44-10-30Q-34-34-44-12Q-22-30 4-28Z', '#35a455')}${p('M6-34Q28-64 60-42Q36-44 20-30Q46-34 54-10Q30-28 8-28Z', '#42b862')}${p('M4-34Q2-62 20-72Q18-50 12-32Z', '#35a455')}${c(0, -26, 7, '#8a5630')}${c(13, -24, 7, '#8a5630')}`)}`;
  const volcano = `${ink(p('M-92 62Q-46 30-26-44Q0-34 26-44Q46 30 92 62Q0 84-92 62Z', '#8a5a6b'))}${ink(p('M-26-44Q0-56 26-44Q30-28 22-14Q14-2 12-20Q4 24-4-16Q-12 10-18-14Q-32-24-26-44Z', '#ff7a35'))}${e(0, -44, 26, 9, '#ffce4d', `stroke="${INK}" stroke-width="4"`)}${line('M-58 48Q-40 34-34 14M52 46Q42 32 36 10M4 58Q2 44 6 34', '#6a4253', 5)}${ink(`${p('M-10-58Q-34-60-32-80Q-34-100-12-98Q-2-116 16-106Q40-108 38-86Q46-66 22-64Q8-52-10-58Z', '#e9e4f2')}`)}${line('M-18-78Q-14-88-4-84M12-90Q20-94 26-86', '#c4bbd6', 5)}`;
  const chest = ink(`${p('M-44-4Q-46-40-24-42H24Q46-40 44-4Z', '#b0713a')}${p('M-34-6Q-30-24-14-20Q-4-34 8-22Q24-30 34-6Z', '#ffd23f')}${r(-44, -6, 88, 42, '#c98445', 5)}${line('M-24-6V36M24-6V36', '#ffd23f', 8)}${r(-10, -2, 20, 20, '#ffd23f', 4)}${c(0, 6, 3.5, INK)}`) + ink(`${c(-52, 36, 8, '#ffd23f')}${c(54, 34, 8, '#ffd23f')}${c(42, 42, 7, '#ffe27a')}`, 3);
  const ship = ink(`${line('M0 22V-66M-34 20V-40', '#8a5630', 7)}${p('M4-62Q46-50 38-8Q20-16 4-8Z', '#fff')}${p('M-4-60Q-26-40-24-6Q-14-12-4-8Z', '#ff6f6f')}${p('M4-46Q30-42 40-28L39-18Q22-30 4-30Z', '#ff6f6f', NO)}${p('M-66 14H70Q62 48 34 50H-36Q-60 46-66 14Z', '#a8653a')}${line('M-60 28H64', '#7a4528', 5)}${c(-24, 38, 4, '#ffd84d')}${c(0, 38, 4, '#ffd84d')}${c(24, 38, 4, '#ffd84d')}${p('M0-66L-22-74L0-82Z', '#ffd23f')}`) + line('M-84 54Q-70 44-56 54T-28 54T0 54T28 54T56 54T84 54', '#eafcff', 6);
  const tail = ink(`${p('M-12 32Q-14 4-38-8Q-26-30 0-12Q26-30 38-8Q14 4 12 32Z', '#4a7fd0')}`) + line('M-34 34Q-18 24-2 34T32 34', '#eafcff', 6);
  const fin = ink(p('M-20 16Q-8-24 18-26Q6-6 22 16Z', '#6d7f9e')) + line('M-34 20Q-18 10-2 20T32 20', '#eafcff', 6);
  const hut = ink(`${line('M-34 40V58M34 40V58M0 42V58', '#8a5630', 7)}${r(-42, -6, 84, 48, '#e2b26c', 4)}${line('M-20-6V42M20-6V42', '#b98540', 3)}${r(-13, 8, 26, 34, '#5a3a55', 4)}${p('M-62 0Q-40-48 0-58Q40-48 62 0Q52 8 44 0Q34 10 24 0Q14 10 0 0Q-14 10-24 0Q-34 10-44 0Q-52 8-62 0Z', '#d99a3a')}${line('M-34-12Q-24-34-6-44M34-12Q24-34 6-44M0-14V-46', '#b67722', 4)}`);
  const fire = ink(`${line('M-24 20L24 8M-24 8L24 20', '#8a5630', 9)}${p('M-16 8Q-22-14-4-20Q-6-32 4-38Q6-24 16-16Q24-2 14 10Z', '#ff7a35')}${p('M-7 8Q-10-6 1-14Q10-4 7 8Z', '#ffd84d')}`);
  const tent = ink(`${p('M-50 34L0-40L50 34Z', '#ffd9a0')}${p('M-50 34L0-40L-14 34Z', '#ff8a5c')}${p('M50 34L0-40L14 34Z', '#ff8a5c')}${p('M-12 34L0-10L12 34Z', '#5a3a55')}${line('M0-40V-54', INK, 5)}${p('M0-54L18-48L0-42Z', '#4fd6c2')}`);
  const crab = ink(`${line('M-20 4L-32 12M-18 10L-28 20M20 4L32 12M18 10L28 20', '#d9413a', 5)}${p('M-20-6Q-32-14-30-24Q-20-22-18-14M20-6Q32-14 30-24Q20-22 18-14', '#ff6b5c')}${e(0, 2, 22, 15, '#ff6b5c')}${c(-7, -10, 4.5, '#fff')}${c(7, -10, 4.5, '#fff')}${c(-7, -10, 1.8, INK)}${c(7, -10, 1.8, INK)}${line('M-6 6Q0 11 6 6', INK, 3)}`, 3);
  const star = colour => ink(p('M0-15L5-5L16-4L8 4L10 15L0 9L-10 15L-8 4L-16-4L-5-5Z', colour), 3);
  const shell = ink(`${p('M-14 8Q-16-14 0-16Q16-14 14 8Q0 16-14 8Z', '#ffd0dc')}${line('M0 10V-12M-7 9L-9-8M7 9L9-8', '#e58fa8', 3)}`, 3);
  const pebble = `${e(0, 0, 10, 7, '#cda06a', `stroke="${INK}" stroke-width="2.5"`)}${line('M-4-3Q0-5 4-3', '#ecd0a2', 3)}`;
  const bush = ink(`${p('M-26 14Q-34-4-18-10Q-14-26 2-20Q20-24 22-8Q34 0 26 14Q0 20-26 14Z', '#2f9a4f')}`, 3.5) + c(-8, -4, 4, '#ff7ab0') + c(8, 4, 4, '#ffe27a') + c(10, -10, 3.5, '#ff7ab0');
  const wave = line('M-22 0Q-11-9 0 0T22 0', '#a8ecf7', 5);
  const compass = `${c(0, 0, 40, '#fff3d6', `stroke="${INK}" stroke-width="5"`)}${c(0, 0, 31, 'none', 'stroke="#c99b57" stroke-width="3"')}${ink(`${p('M0-36L8 0L0 36L-8 0Z', '#ff6f6f')}${p('M-36 0L0-8L36 0L0 8Z', '#4fb7d6')}${p('M0 0L8 0L0 36L-8 0Z', '#fff')}`, 3)}${c(0, 0, 5, '#ffd23f', `stroke="${INK}" stroke-width="3"`)}`;
  const jungle = `M330 470Q250 420 268 300Q262 176 400 168Q520 140 650 156Q830 150 878 236Q930 320 868 420Q800 528 700 560Q650 500 560 500Q450 470 330 470Z`;
  const wreck = ink(`${p('M-60 10Q-44 44 4 42L40 30L30 14L44 6L30-6Q-20 6-60 10Z', '#9a6238')}${line('M-46 20L22 16M-34 32L18 28', '#6f4325', 4)}${line('M-6 6L10-42M-6-20L24-12', '#8a5630', 6)}${p('M8-38L34-22L16-14Z', '#e9e4f2')}`);
  return sheet(spaces, '', `<path fill="#25a9d2" d="M0 0h${W}v${H}H0z"/>${beach(300, '#3dbddf')}${beach(240, '#7fdcee')}${beach(206, '#f2fdff')}${beach(190, '#ffe3a3')}${p(jungle, '#ffe3a3', 'stroke="#ffe3a3" stroke-width="150"')}`
    + `${p('M100 560L330 500L560 600L560 760L380 800L200 770Z', '#ffe3a3', 'stroke="#ffe3a3" stroke-width="60"')}${beach(150, '#ffd98b')}${p(jungle, '#58bf5c', 'stroke="#3f9f4b" stroke-width="14"')}${p('M360 440Q300 400 306 310Q300 210 412 200Q640 170 780 196Q850 230 850 320Q830 420 720 500Q640 462 540 462Q440 440 360 440Z', '#6fcf66')}`
    + route(spaces, { edge: '#a9743c', road: '#fff0c4', power: '#ffc02e', questions: '#36cdbf', mark: '#b98540aa', dash: '16 18' })
    + land.put(856, 312, 66, at(0, 0, volcano, .7)) + land.put(282, 318, 48, palm) + land.put(588, 462, 48, at(0, 0, hut, .86)) + land.put(648, 568, 36, at(0, 0, chest, .74)) + land.put(290, 640, 58, tent) + land.put(392, 690, 26, at(0, 0, fire, .8)) + land.put(196, 610, 26, at(0, 0, palm, .7))
    + land.put(868, 700, 46, at(0, 0, wreck, .85)) + land.put(966, 640, 24, at(0, 0, fin, .7)) + land.put(1048, 90, 60, at(0, 0, ship, .8)) + land.put(70, 90, 40, tail) + land.put(52, 420, 26, at(0, 0, fin, .8)) + land.put(56, 806, 44, compass)
    + land.put(770, 730, 24, at(0, 0, crab, .85)) + land.put(470, 640, 26, at(0, 0, palm, .62))
    + land.scatter(random, 12, 22, () => bush, (x, y) => x > 290 && x < 850 && y > 180 && y < 500)
    + land.scatter(random, 10, 15, (_, i) => star(['#ff8a5c', '#ffce4d', '#ff7ab0'][i % 3]), (x, y) => x > 130 && x < 1040 && y > 130)
    + land.scatter(random, 9, 15, () => shell, (x, y) => x > 130 && x < 1040 && y > 130)
    + land.scatter(random, 12, 10, () => pebble, (x, y) => x > 130 && x < 1040 && y > 130)
    + land.scatter(random, 26, 22, () => wave, (x, y) => x < 40 || x > 1086 || y < 26 || y > 848 || (x < 100 && y < 520 && y > 130) || (x < 60) || (x > 1000 && y < 170)));
}

// ------------------------------------------------------------------------------------------- Snowy Summit, 32 spaces --
function summit() {
  const spaces = 32, land = ground(spaces), random = dice(32), { roads } = boardPlaces(spaces);
  const ledge = (d, drop) => `<g fill="none"><path d="${d}" stroke="#46507f" stroke-width="112" transform="translate(0 ${drop + 8})"/><path d="${d}" stroke="#6f7bb0" stroke-width="104" transform="translate(0 ${drop})"/><path d="${d}" stroke="#ffffff" stroke-width="108"/></g>`;
  const pine = `${ink(`${r(-5, 22, 10, 14, '#8a5638', 2)}${p('M0-44L16-18H8L22 4H12L28 26H-28L-12 4H-22L-8-18H-16Z', '#2c8a63')}`)}${p('M0-42L12-22Q4-16-2-22Q-8-16-12-22ZM-19 3Q-8 9 0 2Q8 9 19 3L12-6H-12ZM-25 25Q-12 30-4 23Q8 31 25 25L17 14H-17Z', '#fff')}`;
  const cabin = ink(`${r(-50, -8, 100, 54, '#b5713f', 5)}${line('M-50 6H50M-50 20H50M-50 34H50', '#8a5230', 3)}${r(22, -62, 18, 30, '#8c93b5', 2)}${p('M-64-4L0-52L64-4Q56 6 46 2Q30 12 14 2Q0 12-14 2Q-30 12-46 2Q-56 6-64-4Z', '#fff')}${r(-12, 12, 24, 34, '#5a3a55', 3)}${r(-40, 10, 20, 18, '#ffd84d', 3)}${r(22, 10, 20, 18, '#ffd84d', 3)}${line('M-30 10V28M32 10V28', INK, 3)}`) + line('M32-66Q24-78 34-86Q44-96 34-106', '#e8ecff', 8, 'opacity=".9"');
  const igloo = ink(`${p('M-48 30Q-50-34 0-36Q50-34 48 30Z', '#e8f4ff')}${line('M-44 8H44M-36-14H36M-20-14V-32M18-14V-33M-32 8V-14M0 8V-14M30 8V-14M-20 30V8M34 30V8', '#9fb8e0', 3)}${p('M-4 30V14Q-2-4 16-4Q32-4 34 14V30Z', '#bcd6f5')}${p('M4 30V16Q6 4 16 4Q26 4 27 16V30Z', '#2f3a6b')}`);
  const snowman = ink(`${c(0, 22, 20, '#fff')}${c(0, -8, 14, '#fff')}${r(-12, -30, 24, 5, '#5a4aa8', 2)}${r(-8, -44, 16, 15, '#5a4aa8', 3)}${line('M-18 14L-32 2M18 14L32 2', '#8a5638', 4)}${p('M-13 2Q0 10 13 2L12 8Q0 15-12 8Z', '#ff5d6c')}`, 3.5) + c(-5, -11, 2, INK) + c(5, -11, 2, INK) + p('M0-7L12-4L0-2Z', '#ff9d3f') + c(0, 18, 2.4, INK) + c(0, 28, 2.4, INK);
  const lake = `${ink(e(0, 0, 74, 38, '#8fd8f5'))}${line('M-46-6Q-20-20 6-10M-20 14Q12 4 46 12M20-18L38-10', '#e6f9ff', 4)}${at(8, -10, ink(`${line('M-4 16L-14 30M4 16L16 26M-22 32H-8M10 29H24', INK, 4)}${p('M-9 16L-7-8H7L9 16Z', '#ff5d6c')}${line('M-7-4L-22 4M7-4L22-10', '#ff5d6c', 6)}${c(0, -17, 9, '#ffd9b0')}${p('M-9-19Q0-34 9-19Z', '#5a4aa8')}${c(0, -29, 3.5, '#fff')}`, 3))}`;
  const goat = ink(`${line('M-14 12V28M-4 14V28M10 14V28M18 10V28', INK, 5)}${p('M-22 0Q-20-14 0-12Q14-12 18-22L30-28Q42-20 36-10L26-6Q24 14 6 16H-12Q-24 14-22 0Z', '#fff')}${p('M22-26Q12-44 0-40Q12-38 16-24ZM30-28Q28-46 16-50Q26-42 24-27Z', '#a08a6a')}${line('M30-6L30 4', '#fff', 5)}`, 3) + c(29, -18, 2, INK);
  const sledge = ink(`${line('M-30 14H24Q38 14 38 2', '#b5713f', 6)}${line('M-16 14V2M12 14V2', '#b5713f', 5)}${r(-26, -8, 52, 10, '#ff5d6c', 4)}${r(-18, -26, 20, 18, '#4fb7d6', 3)}${line('M-8-26V-8M-18-17H2', '#ffd84d', 4)}${r(5, -20, 15, 12, '#ffce4d', 3)}`, 3);
  const balloon = ink(`${p('M-34-24Q-34-64 0-64Q34-64 34-24Q32 2 12 20H-12Q-32 2-34-24Z', '#ff6f6f')}${p('M-13-61Q-20-20-7 20H7Q20-20 13-61Q0-66-13-61Z', '#ffe27a')}${line('M-11 22L-9 38M11 22L9 38', INK, 3)}${r(-12, 38, 24, 17, '#b5713f', 4)}`);
  const cloud = w => p(`M${-w} 12Q${-w - 14}-10 ${-w * .5}-14Q${-w * .3}-38 ${w * .1}-28Q${w * .5}-40 ${w * .62}-12Q${w + 16}-8 ${w} 12Z`, '#fff', 'opacity=".9"');
  const rock = ink(`${p('M-20 12L-14-8L2-14L18-4L22 12Z', '#8c93b5')}${p('M-14-8L2-14L18-4Q8 2 2-4Q-6 2-14-8Z', '#fff', NO)}`, 3.5);
  const flag = colour => ink(`${line('M0 18V-20', '#8a5638', 5)}${p('M0-20L22-12L0-4Z', colour)}`, 3);
  const cave = ink(`${p('M-36 26Q-38-28 0-30Q38-28 36 26Z', '#6f7bb0')}${p('M-24 26Q-24-14 0-15Q24-14 24 26Z', '#2a2f5c')}`) + c(-7, 6, 4, '#ffe27a') + c(8, 6, 4, '#ffe27a') + p('M-36-6Q-30-32 0-34Q30-32 36-6Q24-14 16-8Q8-16 0-9Q-10-17-18-8Q-28-14-36-6Z', '#fff');
  const peak = 'M-10 480L70 392L150 344L238 270L330 226L420 150L476 96L560 18L640 84L700 150L800 176L890 168L980 214L1066 226L1130 316V880H-10Z';
  return sheet(spaces, `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d4fb8"/><stop offset=".34" stop-color="#7f9bea"/><stop offset=".6" stop-color="#cfe0ff"/></linearGradient><linearGradient id="snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f8ff"/><stop offset="1" stop-color="#c9d8f7"/></linearGradient>`,
    `<path fill="url(#sky)" d="M0 0h${W}v${H}H0z"/>${line('M400 60Q600 6 780 60T1130 30', '#7ff0c8', 26, 'opacity=".28"')}${line('M380 100Q600 50 800 104T1130 76', '#b79bff', 22, 'opacity=".3"')}`
    + `${p('M640 260L800 60L900 150L1010 40L1130 190V400H640Z', '#8ea3e2')}${p('M800 60L842 98L818 122L796 104L770 124L752 120ZM1010 40L1056 92L1030 112L1006 92L978 116L950 100Z', '#eef4ff')}${p('M-10 400L60 250L150 300L240 210L330 330Z', '#8ea3e2')}`
    + ink(p(peak, 'url(#snow)'), 6)
    + `${p('M560 24L476 100L520 128L548 104L574 140L606 106L648 130L636 88Z', '#fff')}${p('M560 24L590 90L574 140L606 106L648 130L636 88Z', '#b9c9f0')}${p('M420 156L470 200L440 262L520 214ZM700 156L672 206L730 240L716 190ZM890 176L868 214L930 232L984 220ZM150 350L190 420L160 470L250 410Z', '#b4c4ee')}`
    + Object.values(roads).map(d => ledge(d, 26)).join('') + `<path d="${Object.values(roads).join('')}" fill="none" stroke="#ffffff" stroke-width="108"/>`
    + route(spaces, { edge: '#9fb4e2', road: '#e3edff', power: '#ffbf3b', questions: '#4ed3cf', mark: '#8fa6dcaa', dash: '3 20', burst: '#ff6b8b' })
    + land.put(908, 690, 52, at(0, 0, lake, .7)) + land.put(96, 690, 40, at(0, 0, igloo, .8)) + land.put(204, 716, 26, at(0, 0, snowman, .7)) + land.put(560, 716, 22, at(0, 0, sledge, .75)) + land.put(332, 318, 40, at(0, 8, cabin, .62)) + land.put(540, 368, 26, at(0, -4, goat, .72)) + land.put(886, 340, 30, at(0, 0, cave, .72))
    + land.put(170, 478, 34, at(0, 0, cabin, .5)) + land.put(806, 92, 58, at(0, 0, balloon, .9)) + land.put(962, 88, 40, `${c(0, 0, 34, '#ffe27a')}${c(0, 0, 46, '#ffe27a', 'opacity=".3"')}`) + at(1040, 128, cloud(44)) + at(690, 60, cloud(30)) + at(894, 142, cloud(28)) + at(436, 44, cloud(28))
    + land.scatter(random, 22, 26, (roll) => at(0, 0, pine, .62 + roll() * .16), (x, y) => y > 250 && (y > 420 || (x > 240 && x < 1060)) && y < 850)
    + land.scatter(random, 9, 17, () => at(0, 0, rock, .8), (x, y) => y > 330)
    + land.scatter(random, 9, 14, (_, i) => at(0, 0, flag(['#ff5d6c', '#4fb7d6', '#ffce4d'][i % 3]), .72), (x, y) => y > 330)
    + land.scatter(random, 90, 4, roll => c(0, 0, 1.6 + roll() * 2.2, '#fff'), (x, y) => y < 330));
}

// ---------------------------------------------------------------------------------------------- Space Trek, 40 spaces --
function space() {
  const spaces = 40, land = ground(spaces), random = dice(40), { main } = boardPlaces(spaces), [startX, startY] = main[0], [endX, endY] = main[40];
  const crater = (x, y, s, colour) => `${c(x, y, s, colour, NO)}${line(`M${x - s * .7} ${y - s * .4}Q${x} ${y - s * 1.1} ${x + s * .7} ${y - s * .4}`, '#00000030', 3)}`;
  const planet = (size, base, dark, extra = '') => `${c(0, 0, size, base, `stroke="${INK}" stroke-width="5"`)}${p(`M${size * .3} ${-size * .95}A${size} ${size} 0 0 1 ${size * .3} ${size * .95}A${size * 1.25} ${size * 1.25} 0 0 0 ${size * .3} ${-size * .95}Z`, dark)}${extra}`;
  const ringed = `${line('M-92 22Q-112 40-60 34Q28 22 92-20Q112-38 60-34', '#ffd9a0', 11)}${planet(52, '#ff9d6b', '#d96f55', `${line('M-46-18Q-6-6 40-24M-50 6Q-4 18 48-2M-38 30Q0 38 36 24', '#ffc9a0', 6)}`)}${line('M-92 22Q-70 28-30 20Q30 8 92-20', '#ffd9a0', 11)}${line('M-88 26Q-64 32-28 25Q34 12 90-16', '#e0a570', 3)}`;
  const rocket = ink(`${p('M-14 34L0 62L14 34Z', '#ffce4d')}${p('M-8 34L0 50L8 34Z', '#ff7a35')}${p('M-20 10L-36 38L-14 32ZM20 10L36 38L14 32Z', '#ff5d6c')}${p('M-18 34Q-26-18 0-54Q26-18 18 34Z', '#f4f6ff')}${p('M-15-22Q-8-42 0-54Q8-42 15-22Z', '#ff5d6c')}${c(0, -4, 9, '#5cc7ee')}`);
  const astronaut = ink(`${line('M-12 12L-26 26M12 12L28 18M-7 26L-12 44M7 26L14 42', '#f4f6ff', 12)}${r(-16, 0, 32, 30, '#f4f6ff', 10)}${r(-8, 10, 16, 10, '#ff8a5c', 3)}${c(0, -14, 20, '#f4f6ff')}${e(0, -13, 14, 11, '#3a3f86')}`, 3.5) + line('M-7-18Q-2-22 4-20', '#a8c5ff', 4);
  const saucer = `${p('M-20 14L-34 54H34L20 14Z', '#b9ff9c', 'opacity=".35"')}${ink(`${p('M-20-4Q-18-28 0-28Q18-28 20-4Z', '#a6f0ff')}${e(0, 4, 42, 14, '#a78bfa')}`)}${[-26, -9, 9, 26].map(x => c(x, 6, 4, '#ffe27a')).join('')}${c(0, -12, 7, '#7bd66a', `stroke="${INK}" stroke-width="3"`)}`;
  const satellite = ink(`${r(-56, -11, 32, 22, '#5a8bff', 2)}${r(24, -11, 32, 22, '#5a8bff', 2)}${line('M-45-11V11M-35-11V11M35-11V11M45-11V11M-24 0H24', INK, 3)}${r(-14, -16, 28, 32, '#e6e9f7', 5)}${line('M0-16V-28', INK, 4)}${c(0, -30, 5, '#ff5d6c')}`, 3.5);
  const comet = `${p('M8-10Q-50-34-104-26Q-56-14-112 2Q-52 2-84 24Q-32 12 8 12Z', '#7fd8ff', 'opacity=".55"')}${p('M8-6Q-34-18-70-14Q-38-4-60 8Q-24 6 8 8Z', '#d9f5ff', 'opacity=".8"')}${c(10, 1, 14, '#fff', `stroke="${INK}" stroke-width="4"`)}`;
  const rock = ink(`${p('M-18 4L-12-13L4-16L18-6L16 10L2 16L-12 14Z', '#8a7fa8')}${c(-3, -3, 4, '#6d6390', NO)}${c(7, 5, 3, '#6d6390', NO)}`, 3);
  const earth = `${c(0, 0, 118, '#7fd8ff', 'opacity=".22"')}${c(0, 0, 100, '#3d93e8', `stroke="${INK}" stroke-width="6"`)}${p('M-70-40Q-46-76-10-70Q8-54-10-40Q-4-24-26-18Q-34 4-58-6ZM18-58Q48-60 64-34Q82-10 74 14Q48 4 40-14Q18-22 18-58ZM-20 10Q14 6 22 34Q10 70-16 78Q-40 50-20 10Z', '#5cc46a')}${line('M-84-14Q-60-22-42-10M20-84Q42-82 56-70', '#fff', 9, 'opacity=".8"')}`;
  const station = `${c(0, 0, 92, '#ffe27a', 'opacity=".16"')}${c(0, 0, 70, '#ffe27a', 'opacity=".22"')}${ink(`${c(0, 0, 62, '#f7d774')}`, 5)}${crater(-34, -26, 11, '#dcb554')}${crater(36, 30, 13, '#dcb554')}${crater(-22, 42, 8, '#dcb554')}${crater(30, -38, 8, '#dcb554')}`;
  const spark = (size, colour) => p(`M0 ${-size}Q${size * .16} ${-size * .16} ${size} 0Q${size * .16} ${size * .16} 0 ${size}Q${-size * .16} ${size * .16} ${-size} 0Q${-size * .16} ${-size * .16} 0 ${-size}Z`, colour);
  const swirl = `${[46, 34, 22].map((s, i) => e(0, 0, s, s * .56, ['#5b3fb0', '#8a5be0', '#c58bff'][i], 'transform="rotate(-18)"')).join('')}${e(0, 0, 11, 7, '#120b30', 'transform="rotate(-18)"')}${line('M-52 12Q-30 34 8 26M52-14Q30-34-8-26', '#e6c8ff', 4)}`;
  const nebula = (x, y, size, colour) => `<circle cx="${x}" cy="${y}" r="${size}" fill="url(#${colour})"/>`;
  const glow = (id, colour) => `<radialGradient id="${id}"><stop offset="0" stop-color="${colour}" stop-opacity=".62"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient>`;
  return sheet(spaces, glow('pink', '#c23fa8') + glow('blue', '#2f6be0') + glow('teal', '#1f9fa8'),
    `<path fill="#17103f" d="M0 0h${W}v${H}H0z"/>${nebula(240, 260, 380, 'pink')}${nebula(860, 170, 400, 'blue')}${nebula(560, 700, 420, 'pink')}${nebula(1000, 640, 340, 'teal')}${nebula(120, 640, 280, 'blue')}`
    + Array.from({ length: 260 }, () => c(Math.round(random() * W), Math.round(random() * H), Math.round((.7 + random() * 1.9) * 10) / 10, ['#fff', '#cfe0ff', '#ffe9b8'][Math.floor(random() * 3)])).join('')
    + at(startX - 20, startY + 50, earth, .86) + at(endX, endY, station)
    + route(spaces, { edge: '#0d0830', road: '#8d7be8', power: '#ffb92e', questions: '#26c9ba', mark: '#ffffffcc', dash: '1 18', socket: '#efeaff', burst: '#ff5fa2' })
    + land.put(740, 196, 66, at(0, 0, ringed, .84)) + land.put(560, 186, 40, at(0, 0, satellite, .8)) + land.put(330, 184, 40, at(24, 0, comet, .78)) + land.put(168, 214, 40, at(0, 0, planet(34, '#5fd0c5', '#3aa39b', `${line('M-28-8Q0 2 28-10M-24 14Q2 20 24 10', '#a9f2ea', 5)}`))) + land.put(880, 190, 44, at(0, 0, saucer, .82))
    + land.put(404, 500, 42, at(0, 0, astronaut, .92)) + land.put(556, 540, 36, at(0, -2, rocket, .66, 24)) + land.put(790, 616, 48, planet(42, '#e8605c', '#b8404d', `${crater(-14, -12, 8, '#c94c50')}${crater(10, 12, 10, '#c94c50')}${crater(-16, 18, 5, '#c94c50')}`)) + land.put(938, 722, 34, at(0, 0, planet(28, '#a78bfa', '#7a5fd6', line('M-24-4Q0 6 24-6', '#d3c4ff', 5)))) + land.put(976, 420, 34, at(0, 0, swirl, .72)) + land.put(120, 440, 44, at(0, 0, swirl, .84)) + land.put(330, 730, 20, rock) + land.put(600, 736, 20, rock)
    + land.scatter(random, 12, 18, roll => at(0, 0, rock, .55 + roll() * .4))
    + land.scatter(random, 34, 11, (roll, i) => spark(6 + Math.round(roll() * 8), ['#fff', '#ffe27a', '#9fe8ff', '#ffb3dc'][i % 4])));
}

const boards = { garden, island, summit, space }, wanted = process.argv.slice(2);
mkdirSync('public/boards', { recursive: true });
for (const [name, draw] of Object.entries(boards)) {
  if (wanted.length && !wanted.includes(name)) continue;
  const svg = draw();
  writeFileSync(`public/boards/${name}.svg`, svg);
  console.log(name, Math.round(svg.length / 1024) + ' KB');
}
