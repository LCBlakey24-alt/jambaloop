// Draws the players' sixty mascots, public/mascots/<id>.svg: original artwork, written here by hand as shapes. Run it
// again after changing one: node scripts/draw-mascots.mjs
//
// Each picture holds every mood of its face (owner, 24 December 2026: "smile if they get it right, sad if they get it
// wrong ... looking around while they're sitting and waiting"). The end of its address chooses one, so a mood costs no
// download: fox.svg is the usual face, fox.svg#happy, #sad, #blink, #left and #right the others. A browser that does not
// know the trick shows the usual face.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const I = '#2a1f45';
const flat = ' stroke="none"';
const sw = n => ` stroke-width="${n}"`;
const p = (d, fill, extra = '') => `<path fill="${fill}"${extra} d="${d}"/>`;
const c = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${extra}/>`;
const e = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${extra}/>`;
const line = (d, extra = '') => `<path fill="none"${extra} d="${d}"/>`;
const flip = s => `<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`;
const both = s => s + flip(s);
const body = fill => p('M14 106c0-22 14-32 36-32s36 10 36 32z', fill);

// ---- Faces ----
// Classes: e the usual eyes, o the usual mouth, h happy, s sad, b mid-blink.
const only = (mood, shapes) => `<g class="${mood}">${shapes}</g>`;
/**
 * Eyes: `usual` as drawn, and the other moods at each of `centres` ([x, y, r]). `brow` is how far above a sad eye its
 * brow is (0: no room for one). `ink` is for eyes on dark fur.
 */
const gaze = (centres, usual, brow = 1, ink = I) => {
  const strokes = (draw, width) => `<path fill="none" stroke="${ink}"${sw(width)} d="${centres.map(draw).join('')}"/>`;
  return only('e', usual) + only('h', strokes(([x, y, r]) => `M${x - r} ${y + r * .4}q${r} ${-r * 1.7} ${2 * r} 0`, 4.2)) + only('b', strokes(([x, y, r]) => `M${x - r} ${y + 1}q${r} ${r * .5} ${2 * r} 0`, 3.8))
    + only('s', centres.map(([x, y, r]) => c(x, y + r * .25, r * .9, ink, flat) + c(x + r * .25, y + r * .5, r * .32, ink === I ? '#fff' : I, flat)).join('')
      + (brow ? strokes(([x, y, r], i) => i ? `M${x + r + 1} ${y - r - brow}l${-1.7 * r} -4` : `M${x - r - 1} ${y - r - brow}l${1.7 * r} -4`, 3.2) : ''));
};
// Bright round eyes with a glint; `r` large reads at 24 px.
const eyes = (x, y, r = 5) => gaze([[50 - x, y, r], [50 + x, y, r]], [50 - x, 50 + x].map(cx => c(cx, y, r, I, flat) + c(cx + r * .3, y - r * .35, r * .36, '#fff', flat)).join(''));
const whites = (x, y, r = 8.5, pr = 4.6, look = 1) => [50 - x, 50 + x].map(cx => c(cx, y, r, '#fff', sw(4))).join('')
  + gaze([[50 - x, y, r * .56], [50 + x, y, r * .56]], [50 - x, 50 + x].map((cx, i) => c(cx + (i ? -look : look), y + .6, pr, I, flat) + c(cx + (i ? -look : look) + 1.5, y - 1, 1.5, '#fff', flat)).join(''), 0);
const cheeks = (x, y, fill = '#ff8fa3', r = 4.5) => c(50 - x, y, r, fill, flat) + c(50 + x, y, r, fill, flat);
const laugh = (y, w, h, x = 50, tongue = '#ff7f92') => p(`M${x - w} ${y}h${2 * w}q-1 ${h}-${w} ${h}t-${w}-${h}z`, '#7a1f3d', sw(4)) + e(x, y + h - 2.6, w * .5, 2.2, tongue, flat);
const frown = (y, w, x = 50) => line(`M${x - w} ${y}q${w} ${-w * .9} ${2 * w} 0`, sw(4));
/** A mouth: `usual` as drawn; happy, it opens wide from `y`; sad, it turns down. With no room (y 0) it stays as it is. */
const mouth = (usual, y, w = 7, h = 9, x = 50) => y ? only('o', usual) + only('h', laugh(y - 1, w, h, x)) + only('s', frown(y + Math.min(6, w * .7), Math.min(w, 8), x)) : usual;
/** A mouth already open wide on its teeth: only sadness closes it. */
const toothy = (usual, y, w) => `<g class="o t">${usual}</g>` + only('s', frown(y + 3, w * .7));
const smile = (y, w = 7, h = 6) => mouth(line(`M${50 - w} ${y}q${w} ${h} ${2 * w} 0`, sw(4)), y, w, Math.min(10, Math.max(7, h + 3)));
const grin = (y, w = 9, h = 11, tongue = '#ff7f92') => only('o', laugh(y, w, h, 50, tongue)) + only('h', laugh(y - 1.5, w + 1.5, h + 2, 50, tongue)) + only('s', frown(y + h * .6, w * .85));

const scarf = (fill, tail) => p('M25 76q25 14 50 0l3 10q-28 14-56 0z', fill) + (tail ? p('M62 86l12-3 4 18H64z', fill) : '');
const bow = fill => p('M50 84l-15-8v16zM50 84l15-8v16z', fill) + c(50, 84, 4.5, fill);
const nostrils = (x, y, r = 2) => c(50 - x, y, r, I, flat) + c(50 + x, y, r, I, flat);

const art = {
  fox: body('#ff8a3d') + scarf('#19b6a6', true)
    + '<g transform="translate(0 -5)">' + both(p('M21 42L17 9l29 15z', '#ff8a3d') + p('M25 28l-2-9 9 5z', I, flat))
    + p('M15 42q6-21 35-21t35 21q-4 22-35 38Q19 64 15 42z', '#ff8a3d', flat)
    + p('M16 45q22-3 34 15 12-18 34-15-5 20-34 35-29-15-34-35z', '#fff6e6', flat)
    + line('M15 42q6-21 35-21t35 21q-4 22-35 38Q19 64 15 42z') + eyes(14, 46) + e(50, 72, 6, 4.6, I, flat) + only('h', line('M44 77.5q6 4 12 0', sw(3.5))) + '</g>',
  cat: body('#b595f2') + p('M27 78q23 12 46 0l1 8q-24 12-48 0z', '#ffd23f') + c(50, 91, 5, '#ff8a3d', ' stroke-width="4"')
    + both(p('M19 44V11l27 14z', '#b595f2') + p('M25 28v-8l8 5z', '#ff9ec4', flat))
    + e(50, 49, 33, 28, '#b595f2')
    + p('M44 21h12l-2 12h-8z', '#7a55cf', flat) + both(line('M8 50l12 3M9 62l12-2', ' stroke-width="3.5"'))
    + whites(14, 47, 9, 5) + p('M45.5 58h9L50 63z', '#ff6fa3', ' stroke-width="3"') + mouth(line('M41 65q5 5 9-1 4 6 9 1', sw(4)), 65, 7, 9),
  bear: body('#a9683a') + bow('#ff4f6d') + both(c(23, 23, 11.5, '#a9683a') + c(24, 24, 5, '#f2c08a', flat))
    + e(50, 46, 32, 29, '#a9683a') + e(50, 57, 16, 13, '#f7d5a8', flat) + e(50, 51, 7, 5, I, flat) + mouth(line('M50 54v5M42 60q4 5 8 0 4 5 8 0', sw(4)), 59.5, 7, 9) + eyes(16, 41),
  frog: body('#5cc64f') + p('M30 82q20 18 40 0v24H30z', '#d9f5a4', flat) + both(c(29, 24, 14, '#5cc64f'))
    + p('M12 52q0-27 38-27t38 27q-2 26-38 26T12 52z', '#5cc64f') + p('M31 28q19-6 38 0l-4 8H35z', '#5cc64f', flat)
    + both(c(29, 23, 8.5, '#fff', sw(4))) + gaze([[29, 23, 5], [71, 23, 5]], [31, 69].map(x => c(x, 24, 4.6, I, flat)).join('')) + cheeks(26, 55, '#ff9f8a', 5) + mouth(line('M27 54q23 20 46 0'), 56, 19, 15) + c(45, 45, 1.8, I, flat) + c(55, 45, 1.8, I, flat),
  owl: body('#7455dd') + p('M33 80q17 12 34 0v26H33z', '#ffe2a8', flat) + line('M40 92l5 4 5-4 5 4 5-4', ' stroke-width="3.5"')
    + p('M17 16q14 1 20 7 13-3 26 0 6-6 20-7-2 9 0 24 1 38-33 38T17 40q2-15 0-24z', '#7455dd')
    + [33, 67].map(x => c(x, 45, 15, '#ffd23f') + c(x, 45, 9.5, '#fff', flat)).join('') + gaze([[33, 45, 5.4], [67, 45, 5.4]], [33, 67].map(x => c(x + (x < 50 ? 2 : -2), 45, 5.6, I, flat) + c(x + (x < 50 ? 4 : 0), 43, 1.9, '#fff', flat)).join(''), 0)
    + p('M44 54h12l-6 12z', '#ff8a3d', ' stroke-width="4"'),
  penguin: body('#3f59b8') + p('M32 82q18 10 36 0l3 24H29z', '#fff', flat) + e(50, 50, 31, 29, '#3f59b8')
    + p('M50 42q-7-9-16-5-10 5-8 18 3 18 24 18t24-18q2-13-8-18-9-4-16 5z', '#fff', flat) + eyes(12, 50) + cheeks(20, 60, '#ffb0bd', 4)
    + p('M41 57h18l-9 10z', '#ffa52e', ' stroke-width="4"')
    + p('M20 36q2-24 30-24t30 24z', '#ff4f6d') + p('M16 32h68v9H16z', '#ffd23f') + c(50, 11, 6.5, '#ffd23f'),
  rabbit: body('#ffc2d6') + bow('#3aa7f0')
    + both(p('M40 34Q24 30 25 10 27-1 36 4q12 8 11 28z', '#ffc2d6') + p('M39 28Q31 22 32 12q8 5 9 16z', '#ff7fa8', flat))
    + e(50, 52, 31, 26, '#ffc2d6') + e(50, 62, 13, 9, '#fff4f7', flat) + eyes(16, 49, 5.4) + cheeks(24, 60, '#ff8fb0') + p('M45.5 56h9L50 61z', '#ff4f7d', ' stroke-width="3"') + mouth(line('M42 64q4 6 8 1 4 5 8-1', sw(4)), 64, 7, 9),
  lion: body('#ffc83d')
    + p('M50 5l10 7 12-3 5 11 12 4-1 12 8 10-8 10 1 12-12 4-5 11-12-3-10 7-10-7-12 3-5-11-12-4 1-12-8-10 8-10-1-12 12-4 5-11 12 3z', '#ec6a2c')
    + both(c(27, 28, 7, '#ffc83d', ' stroke-width="4"')) + c(50, 47, 26, '#ffc83d') + e(50, 57, 13, 10, '#fff0c9', flat) + eyes(12, 43) + p('M43 50h14l-7 7z', I, flat) + mouth(line('M41 61q5 5 9-2 4 7 9 2', sw(4)), 60, 7, 9),
  octopus: both(p('M36 70Q28 92 12 86 2 80 8 72q8 5 12-4z', '#ff5d7d') + p('M42 72q-2 26-20 30h18q12-8 12-28z', '#ff5d7d')) + p('M40 74h20v32H40z', '#ff5d7d', flat)
    + p('M15 48q0-37 35-37t35 37q0 20-12 26-23 9-46 0-12-6-12-26z', '#ff5d7d') + both(c(27, 27, 4, '#ffb3c1', flat) + c(36, 19, 2.6, '#ffb3c1', flat)) + whites(15, 46, 11, 6, 2) + grin(61, 8, 9, '#ffb3c1'),
  robot: p('M18 106V88q0-10 10-10h44q10 0 10 10v18z', '#ff8a3d') + c(50, 92, 6, '#ffd23f', ' stroke-width="4"') + p('M40 68h20v11H40z', '#8b93b8') + line('M50 9v12') + c(50, 9, 6, '#ff4f6d')
    + both(p('M8 36h10v20H8q-3-10 0-20z', '#ffd23f')) + '<rect x="17" y="21" width="66" height="50" rx="14" fill="#7fe0dc"/><rect x="25" y="31" width="50" height="22" rx="11" fill="#fff"/>'
    + gaze([[38, 42, 5.4], [62, 42, 5.4]], c(38, 42, 6, I, flat) + c(62, 42, 6, I, flat) + c(40, 40, 2, '#fff', flat) + c(64, 40, 2, '#fff', flat), 0) + mouth(line('M38 61h24M46 59v4M54 59v4', sw(3.5)), 58, 10, 9),
  alien: body('#8a5cf0') + p('M36 78l14 14 14-14z', '#ffd23f') + both(line('M36 26Q33 19 30 14') + c(29, 13, 6, '#ff5fb0'))
    + p('M50 20q34 0 34 26 0 14-14 26-9 8-20 8t-20-8Q16 60 16 46q0-26 34-26z', '#b5e52f')
    + c(50, 35, 9, '#fff', ' stroke-width="4"') + c(50, 36, 4.8, I, flat) + whites(18, 50, 8.5, 4.6, 2) + smile(66, 8, 7),
  shark: body('#3f97ea') + p('M50 2q14 8 14 26H36Q40 14 50 2z', '#3f97ea') + both(p('M20 60L3 70l17 10z', '#3f97ea'))
    + p('M14 52q2-32 36-32t36 32q-1 28-36 28T14 52z', '#3f97ea') + p('M20 62q8 16 30 16t30-16q-8-8-30-8t-30 8z', '#f2f8ff', flat)
    + toothy(p('M24 60q26-10 52 0-6 15-26 15T24 60z', '#7a1f3d', sw(4)) + p('M28 59l5 8 5-10 6 9 6-10 6 10 6-9 5 10 5-8q-22-7-44 0z', '#fff', flat), 68, 15) + eyes(20, 43, 5.4),
  unicorn: body('#fff') + p('M43 27L50 3l9 24z', '#ffd23f') + line('M47 18l9 2', ' stroke-width="3"') + both(p('M26 34L20 14l19 10z', '#fff'))
    + p('M22 40q2-20 28-20t28 20q0 10-5 18l3 8q-3 14-26 14t-26-14l3-8q-5-8-5-18z', '#fff')
    + p('M50 18q-21-5-34 14-11 18-5 46 12-2 13-15 1-18 10-25 12-4 16-20z', '#ff6fb5') + p('M21 32q-9 14-6 32 6-3 7-14 1-12 7-18z', '#6fd3ff', flat)
    + e(50, 69, 17, 9, '#ffd0e2', flat) + c(43, 68, 2.2, I, flat) + c(57, 68, 2.2, I, flat) + eyes(15, 49, 5.4) + smile(74, 5, 3),
  dragon: body('#e23c45') + p('M33 82q17 10 34 0v24H33z', '#ffd98a', flat) + line('M34 92h32', ' stroke-width="3.5"')
    + both(p('M30 30Q14 26 16 7q14 4 24 18z', '#ffd98a') + p('M18 50L3 40l2 14-3 8 16 2z', '#ff9a3d'))
    + p('M44 20l6-12 6 12z', '#ff9a3d') + p('M18 44q2-24 32-24t32 24q0 12-6 18-2 18-26 18T24 62q-6-6-6-18z', '#e23c45') + e(50, 66, 20, 11, '#ff7a6b', flat) + c(42, 62, 2.6, I, flat) + c(58, 62, 2.6, I, flat)
    + whites(15, 43, 9, 5) + mouth(line('M38 70q12 7 24 0', sw(4)) + p('M41 71l3 6 4-4z', '#fff', flat), 68, 10, 9),
  panda: body('#fff') + p('M14 106q0-20 16-27l8 6v21zM86 106q0-20-16-27l-8 6v21z', '#3a3358', flat) + line('M14 106c0-22 14-32 36-32s36 10 36 32') + scarf('#3fc07a')
    + both(c(22, 21, 11, '#3a3358')) + e(50, 46, 34, 29, '#fff') + `<g stroke="none" fill="#3a3358"><ellipse cx="35" cy="45" rx="9" ry="11" transform="rotate(25 35 45)"/><ellipse cx="65" cy="45" rx="9" ry="11" transform="rotate(-25 65 45)"/></g>`
    + gaze([[36, 44, 4.6], [64, 44, 4.6]], c(36, 44, 4.6, '#fff', flat) + c(64, 44, 4.6, '#fff', flat) + c(37, 45, 2.6, I, flat) + c(63, 45, 2.6, I, flat), 0, '#fff') + cheeks(24, 59, '#ffb0bd') + e(50, 55, 5.5, 4, I, flat) + smile(62, 6, 6),
  hedgehog: body('#f8cf9c') + p('M50 4l7 9 11-6 3 12 13-1-2 12 12 4-6 10 9 9-10 7 5 12-13 1-1 12H22l-1-12-13-1 5-12-10-7 9-9-6-10 12-4-2-12 13 1 3-12 11 6z', '#7a4f3a')
    + p('M50 40q-8-12-19-7-11 6-9 20 4 26 28 26t28-26q2-14-9-20-11-5-19 7z', '#f8cf9c') + eyes(13, 52, 5.2) + cheeks(20, 63, '#ff9f8a') + e(50, 62, 6, 4.8, I, flat) + smile(69, 6, 5),
  parrot: body('#10b59b') + p('M36 78q14 10 28 0l4 28H32z', '#ffd23f', flat) + p('M50 24Q40 10 26 12q0 12 14 18zM50 24Q44 8 50 2q10 4 8 20zM50 24q6-12 20-14 2 12-12 20z', '#ff4757')
    + e(50, 48, 31, 29, '#10b59b') + both(e(34, 46, 12, 13, '#fff7d6', flat)) + eyes(16, 44, 5.4) + p('M50 42q14 0 14 14 0 6-6 8-2 12-8 12t-8-12q-6-2-6-8 0-14 14-14z', '#ff9f1c') + mouth(line('M37 58q13 8 26 0', sw(4)), 0),
  yeti: p('M12 106l4-18 6 2 2-10 26-6 26 6 2 10 6-2 4 18z', '#eaf7ff')
    + p('M50 6l7 7 10-4 3 10 11 0 0 11 10 5-5 10 7 9-8 7 2 11-11 1-4 10-10-3-12 6-12-6-10 3-4-10-11-1 2-11-8-7 7-9-5-10 10-5 0-11 11 0 3-10 10 4z', '#eaf7ff')
    + p('M50 34q-6-7-15-5-11 4-10 18 2 23 25 23t25-23q1-14-10-18-9-2-15 5z', '#6fb9ee') + whites(11, 45, 7.5, 4.2) + toothy(p('M37 57h26q-2 11-13 11T37 57z', '#7a1f3d', sw(4)) + p('M41 58h6l-3 6zM53 58h6l-3 6z', '#fff', flat), 62, 9),
  cactus: p('M24 106l-4-20h60l-4 20z', '#ef7a3b') + both(p('M28 66H20Q6 66 6 52v-8q0-6 6-6t6 6v6q0 4 4 4h6z', '#2fa862'))
    + p('M26 88V42q0-24 24-24t24 24v46z', '#2fa862') + line('M38 24v8M62 24v8M50 70v8M36 74v8M64 74v8', ' stroke="#bff0c8" stroke-width="3.5"') + p('M16 82h68v11H16z', '#ff9a5c') + eyes(11, 47, 5.2) + cheeks(17, 57, '#ff9ec4', 4) + smile(56, 6, 7)
    + p('M50 18q-15 3-14-7 5-8 11-2 3-10 9-4 9-3 8 5-1 9-14 8z', '#ff5fa8', ' stroke-width="4"') + c(50, 13, 3, '#ffd23f', flat),
  pineapple: p('M50 32Q34 28 26 12q12 0 17 6 0-10 7-17 7 7 7 17 5-6 17-6-8 16-24 20z', '#39b26a') + p('M17 64q0-36 33-36t33 36q0 40-33 40T17 64z', '#ffcb2e')
    + line('M24 44l52 50M46 29l38 37M76 44L24 94M54 29L16 66', ' stroke="#eb9a1d" stroke-width="3.5"') + e(50, 62, 24, 17, '#ffcb2e', flat) + line('M17 64q0-36 33-36t33 36q0 40-33 40T17 64z') + eyes(13, 58, 5.4) + cheeks(21, 68, '#ff9a5c') + grin(65, 8, 10),
  cloud: line('M22 78l-5 12M40 82l-5 13M60 82l-5 13M78 78l-5 12', ' stroke="#3aa7f0" stroke-width="6"')
    + p('M26 78Q6 78 6 60q0-14 15-17 0-26 27-28 20 0 25 18 21 0 21 24 0 21-21 21z', '#f4faff') + line('M30 38q4-11 16-12', ' stroke="#bfe0ff"') + eyes(14, 53, 5.6) + cheeks(24, 63, '#ffa6bd', 5) + smile(62, 7, 8),
  toast: p('M20 104V52Q8 48 10 34q3-18 24-18h32q21 0 24 18 2 14-10 18v52z', '#c9793a') + p('M29 100V48q-10-3-9-13 2-10 14-10h32q12 0 14 10 1 10-9 13v52z', '#ffe0a6', flat)
    + p('M33 14l32-5 5 17q-8-2-9 6-3 7-7 1-3-7-8-3-8 3-9-7z', '#ffd23f', ' stroke-width="4"') + eyes(13, 52, 5.6) + cheeks(20, 63, '#ff9a7a', 5) + grin(62, 8, 10),
  moose: body('#8d5b3c') + scarf('#ff4757', true)
    + both(p('M38 28Q24 30 17 23 11 16 16 8q5 2 5 7 2-7 7-9 4 4 2 10 4-5 8-4 2 5-2 9l6 3z', '#f2cf93', ' stroke-width="4"') + p('M27 42q-14-6-17 2 5 10 18 8z', '#8d5b3c'))
    + p('M26 44q2-20 24-20t24 20l-1 14q7 22-23 22t-23-22z', '#8d5b3c') + e(50, 66, 21, 12, '#d9a273', flat) + e(41, 62, 3, 4, I, flat) + e(59, 62, 3, 4, I, flat) + eyes(12, 43, 5.2) + smile(71, 7, 4),
  elephant: body('#8ea4f4') + both(p('M32 26Q4 12 4 40q0 28 30 26z', '#8ea4f4') + p('M28 32Q12 26 12 42q0 16 18 17z', '#ffb3cf', flat))
    + both(p('M37 62q-3 12-13 11 1 8 11 5 6-3 7-12z', '#fff', ' stroke-width="4"')) + e(50, 44, 26, 25, '#8ea4f4') + eyes(14, 43, 5.4) + cheeks(20, 55, '#ff9ec4', 4)
    + line('M50 56v18q0 13 15 11', ` stroke-width="21" stroke-linecap="butt"`) + line('M50 52v22q0 13 15 11', ' stroke="#8ea4f4" stroke-width="11.5"') + line('M46 66h8M46 75h8', ' stroke="#5f76cf" stroke-width="3"')
    + p('M42 14q2-10 8-10t8 10z', '#ffd23f'),
  dog: body('#f3c98b') + scarf('#ff4f6d') + c(50, 90, 5.5, '#ffd23f', sw(4)) + e(50, 45, 30, 29, '#f3c98b') + p('M57 18q20 4 21 25-5 13-15 11-11-8-6-36z', '#c98642', flat)
    + e(50, 59, 15, 12, '#fff6e6', flat) + both(p('M29 19Q8 20 7 44q2 16 11 15 9-4 11-22z', '#8f5a2c')) + eyes(14, 43) + only('o', p('M45 65h10v7q-5 6-10 0z', '#ff7f92', sw(3.5))) + e(50, 54, 7, 5.2, I, flat) + mouth(line('M41 64q5 4 9-1 4 5 9 1', sw(4)), 63, 8, 10),
  tiger: body('#ff9f2e') + p('M34 82q16 11 32 0v24H34z', '#fff3dc', flat) + both(c(23, 23, 11, '#ff9f2e') + c(24, 24, 5, '#ffe1bd', flat)) + e(50, 47, 33, 29, '#ff9f2e') + e(50, 61, 18, 12, '#fff6e6', flat)
    + p('M45 19h10l-5 14z', I, flat) + both(p('M31 23l8-3 2 12zM17 41l12 3-12 5zM18 56l10-1-7 8z', I, flat)) + eyes(15, 45, 5.4) + p('M43 53h14l-7 7z', '#ff5f77', sw(3)) + mouth(line('M41 65q5 5 9-2 4 7 9 2', sw(4)), 64, 8, 9),
  koala: body('#9fabbd') + p('M34 82q16 11 32 0v24H34z', '#eef2f7', flat) + both(c(18, 31, 15, '#9fabbd') + c(19, 32, 8, '#ffd3df', flat)) + e(50, 47, 31, 29, '#9fabbd') + eyes(16, 43, 5.4) + cheeks(22, 57, '#ffb0c4')
    + e(50, 53, 8, 12, I, flat) + e(47.5, 47, 2, 3, '#7f88a0', flat) + smile(68, 6, 4),
  pig: body('#ffa3bb') + bow('#5b8def') + both(p('M17 38L16 11l25 10z', '#ffa3bb') + p('M23 27l-1-8 8 3z', '#ff7a9e', flat)) + e(50, 47, 33, 28, '#ffa3bb') + eyes(18, 42, 5.4) + cheeks(25, 55, '#ff7a9e') + e(50, 56, 14, 10, '#ff86a6', sw(4)) + e(45, 56, 2.6, 4, I, flat) + e(55, 56, 2.6, 4, I, flat) + smile(69, 5, 3),
  cow: body('#fff') + p('M74 80q12 8 13 26H70z', '#4b3f6b', flat) + c(50, 89, 6, '#ffd23f', sw(4)) + both(p('M31 23Q17 20 19 6q12 2 19 13z', '#ffe2a8') + p('M23 34Q6 27 4 39q6 11 20 6z', '#fff'))
    + p('M23 42q0-24 27-24t27 24l-2 18q-1 16-25 16T25 60z', '#fff') + p('M55 21q18 2 19.5 20l-1 9q-14 5-19-8z', '#4b3f6b', flat) + whites(14, 42, 7.5, 4.4) + e(50, 65, 21, 12, '#ffb9c9', sw(4)) + nostrils(8, 62, 2.6) + smile(69, 7, 3),
  sheep: body('#fffaf0') + p('M26 64Q8 64 11 47 1 32 17 25 20 8 37 12q13-13 27-1 18-3 20 14 15 8 6 22 3 17-16 17z', '#fffaf0') + both(p('M33 45Q18 39 13 49q5 11 20 5z', '#ffd2ae'))
    + p('M31 43q3-12 19-12t19 12q3 34-19 34T31 43z', '#ffd2ae') + p('M34 36q-4-10 6-11 9-8 19 0 11 1 7 11-7 5-11-1-5 6-10 0-5 6-11 1z', '#fffaf0', sw(4)) + eyes(10, 50) + cheeks(13, 60, '#ff9f9f', 3.8) + p('M46 58h8l-4 4z', '#ff7a8f', sw(3)) + smile(66, 5, 4),
  monkey: body('#8d5b3a') + p('M34 82q16 11 32 0v24H34z', '#f6cfa4', flat) + both(c(15, 46, 12, '#8d5b3a') + c(16, 46, 6, '#f6cfa4', flat)) + e(50, 45, 32, 31, '#8d5b3a') + p('M43 15q-3-9 5-11 1 5 3 6 4-3 8-1-2 6-5 8z', '#8d5b3a', sw(4))
    + p('M50 35q-6-8-15-6-12 4-10 17 1 7 5 10-1 18 20 18t20-18q4-3 5-10 2-13-10-17-9-2-15 6z', '#f6cfa4', flat) + eyes(11, 44, 5.4) + nostrils(3, 54, 1.7) + grin(59, 11, 11),
  sloth: body('#a88d70') + p('M34 82q16 11 32 0v24H34z', '#e2ccae', flat) + e(50, 47, 33, 29, '#a88d70') + p('M38 20q2-12 12-13-2 5 0 6 6-4 12 0-5 2-6 8z', '#a88d70', sw(4)) + e(50, 51, 26, 20, '#f3e2c6', flat)
    + `<g stroke="none" fill="#6d5240"><ellipse cx="33" cy="49" rx="11" ry="7" transform="rotate(-24 33 49)"/><ellipse cx="67" cy="49" rx="11" ry="7" transform="rotate(24 67 49)"/></g>` + gaze([[36, 48, 4.8], [64, 48, 4.8]], [36, 64].map(x => p(`M${x - 6} 46h12q0 8-6 8t-6-8z`, '#fff', flat) + p(`M${x - 3} 46h7q0 6-3.5 6t-3.5-6z`, I, flat) + line(`M${x - 7} 46h14`, sw(3.5))).join(''), 0, '#fff') + e(50, 56, 6.5, 4.6, I, flat) + smile(62, 9, 7),
  giraffe: body('#ffd05e') + p('M24 88l10-4 4 10-10 6zM62 82l12 4-2 10-10-2z', '#d08a3c', flat) + both(line('M41 22L38 11', sw(8)) + c(37, 9, 5, '#9a5f2c') + p('M26 32Q9 22 6 33q5 12 21 8z', '#ffd05e'))
    + p('M26 38q0-19 24-19t24 19l-3 20q0 19-21 19T29 58z', '#ffd05e') + p('M33 28l8-4 3 7-7 4zM58 23l9 4-3 8-8-3z', '#d08a3c', flat) + e(50, 64, 19, 12, '#fff0cb', sw(4)) + nostrils(7, 61, 2.4) + eyes(14, 44, 5.4) + smile(68, 7, 4),
  raccoon: body('#9aa4b5') + both(p('M20 36L16 9l24 11z', '#9aa4b5') + p('M25 27l-2-9 9 4z', '#fff', flat)) + p('M12 46q6-27 38-27t38 27q-4 18-38 32Q16 64 12 46z', '#b3bccb') + both(p('M48 42q-15-9-27-1-8 7-4 14 16 7 31-3z', '#3a3358', flat) + line('M23 36q8-5 18-1', ' stroke="#fff"' + sw(4)))
    + e(50, 63, 11, 9, '#fff', flat) + gaze([[34, 47, 5], [66, 47, 5]], [34, 66].map(x => c(x, 47, 6.4, '#fff', flat) + c(x + (x < 50 ? 1 : -1), 47.6, 4, I, flat)).join(''), 0, '#fff') + e(50, 59, 6, 4.6, I, flat) + smile(67, 5, 3),
  mouse: body('#bcc3e0') + bow('#ff8a3d') + both(c(20, 25, 17, '#bcc3e0') + c(21, 26, 10, '#ffb9cf', flat)) + p('M18 48q2-21 32-21t32 21q-4 26-32 29-28-3-32-29z', '#bcc3e0') + eyes(14, 46, 5.6) + cheeks(21, 58, '#ffa8c2') + only('o', p('M45.5 65h9v8h-9z', '#fff', sw(3))) + mouth(line('M41 64q5 4 9-1 4 5 9 1', sw(4)), 65, 7, 8) + c(50, 58, 5, '#ff6f95', sw(3)) + both(line('M9 54l11 3M10 65l11-2', sw(3.5))),
  hippo: body('#9c91da') + both(c(26, 20, 9, '#9c91da') + c(27, 21, 4, '#ffb9d3', flat)) + e(50, 40, 28, 25, '#9c91da') + p('M9 62q1-17 41-17t41 17q0 19-41 19T9 62z', '#b8aef0') + both(p('M33 69h8v7q-4 3-8 0z', '#fff', sw(3.5)) + e(37, 56, 3.4, 2.8, I, flat)) + mouth(line('M24 67q26 8 52 0', sw(4)), 66, 12, 10) + eyes(13, 36, 5.4) + cheeks(33, 63, '#ff9ec4', 4),
  llama: body('#fff1dc') + both(p('M33 32Q21 16 27 3q12 5 16 22z', '#fff1dc') + p('M34 26q-6-9-4-16 6 5 8 14z', '#ffb9a0', flat)) + p('M27 44q0-20 23-20t23 20v12q0 21-23 21T27 56z', '#fff1dc') + p('M29 38q-4-14 9-15 3-10 13-9 9 0 11 9 13 1 9 15-6 5-11-1-4 6-10 1-5 5-10-1-5 6-11 1z', '#ffcf99', sw(4))
    + e(50, 63, 14, 10, '#ffe0bd', flat) + eyes(13, 48, 5.2) + p('M45 58h10l-5 5z', I, flat) + mouth(line('M43 67q4 4 7-1 3 5 7 1', sw(4)), 65, 6, 7) + p('M23 78q27 13 54 0l2 9q-29 13-58 0z', '#ff4f6d') + line('M32 88l4-5 4 6 5-5 5 6 5-6 5 5 4-6 4 5', ' stroke="#ffd23f"' + sw(3)),
  zebra: body('#fff') + p('M17 90l18 4-19 6zM83 90l-18 4 19 6z', I, flat) + p('M41 28q-3-16 2-24 4 3 7 0 3 3 7 0 5 8 2 24z', '#4b3f6b') + both(p('M30 32Q16 24 17 10q13 2 20 14z', '#fff')) + p('M26 40q0-20 24-20t24 20l-3 18q0 19-21 19T29 58z', '#fff')
    + p('M46 20h8l-4 14zM28.5 34l13 2-14 5zM71.5 34l-13 2 14 5zM30 53l9 1-8 5zM70 53l-9 1 8 5z', I, flat) + e(50, 65, 18, 11, '#7f76a3', sw(4)) + nostrils(7, 62, 2.4) + eyes(13, 45, 5.2) + smile(68, 6, 4),
  crocodile: body('#4db56d') + p('M32 82q18 11 36 0v24H32z', '#dff2a8', flat) + both(c(31, 24, 12, '#4db56d')) + p('M17 42q3-14 33-14t33 14l8 20q0 17-41 17T9 62z', '#4db56d') + p('M30 30q20-5 40 0l-3 7H33z', '#4db56d', flat) + both(c(31, 23, 7.5, '#fff', sw(4))) + gaze([[31, 23, 4.4], [69, 23, 4.4]], [33, 67].map(x => c(x, 24, 4.2, I, flat)).join(''))
    + toothy(p('M15 57q35 11 70 0-5 16-35 16T15 57z', '#7a1f3d', sw(4)) + p('M20 60l5 7 5-5.5 6 7 6-6 6 6.500h4l6-6.5 6 6 6-7 5 5.5 5-7q-30 7-60 0z', '#fff', flat), 66, 24) + both(e(41, 47, 3, 2.4, I, flat)),
  crab: both(line('M24 78L10 84M30 84l-9 11', sw(6)) + p('M22 54Q3 48 5 28 8 14 21 13l-3 13 13-8q7 13-4 24z', '#ff6a4d')) + e(50, 65, 34, 25, '#ff6a4d') + both(line('M39 42l-2-12', sw(6)) + c(37, 27, 9.5, '#fff', sw(4))) + gaze([[37, 27, 5.4], [63, 27, 5.4]], [[39, 1.5], [61, -1.5]].map(([x, glint]) => c(x, 27.6, 5, I, flat) + c(x + glint, 25.5, 1.7, '#fff', flat)).join('')) + cheeks(22, 66, '#ffb09c', 5) + grin(63, 10, 13),
  whale: line('M46 27V17M46 17q-8-12-16-3M46 17q8-12 16-3', ' stroke="#2f8fe0"' + sw(6)) + p('M76 60q8-10 4-26 11 1 13 10 4-6 7-5v18q-6 16-18 18z', '#4aa6ee') + p('M7 62q0-34 40-34 37 0 38 30 0 34-39 34T7 62z', '#4aa6ee') + p('M10 69q14 8 36 8t37-9q-5 21-37 21.500Q14 89 10 69z', '#e9f6ff', flat) + line('M34 82v6M46 83v7M58 82v6', ' stroke="#b7d9f2"' + sw(3)) + gaze([[30, 55, 5.6], [62, 55, 5.6]], [30, 62].map(x => c(x, 55, 5.6, I, flat) + c(x + 1.7, 53, 2, '#fff', flat)).join('')) + c(20, 65, 4.5, '#ff9ec4', flat) + c(72, 65, 4.5, '#ff9ec4', flat) + mouth(line('M39 63q7 7 14 0', sw(4)), 62, 8, 10, 46),
  turtle: both(e(21, 90, 12, 9, '#a5df6e')) + p('M9 88Q8 26 50 26t41 62z', '#2f9a72') + p('M50 30l13 10-4 14H41l-4-14z', '#6fcf97', flat) + both(p('M30 38l6 14-6 12-14 4q1-20 14-30z', '#6fcf97', flat)) + p('M7 84h86v9H7z', '#ffd98a') + e(50, 64, 25, 22, '#a5df6e') + eyes(11, 61, 5.6) + cheeks(18, 71, '#ff9f8a', 4) + smile(70, 7, 6),
  flamingo: p('M14 106q0-26 38-26 36 0 36 26z', '#ff86b3') + line('M54 92Q30 84 40 62', ' stroke-linecap="butt"' + sw(23)) + line('M56 94Q30 84 40 60', ' stroke="#ff86b3"' + sw(13)) + p('M40 16q-2-13 8-14 0 5 3 6 5-5 10-2-1 8-8 12z', '#ff5f97', sw(4)) + c(48, 38, 25, '#ff86b3') + gaze([[37, 34, 5.2], [59, 34, 5.2]], [37, 59].map(x => c(x, 34, 5.4, I, flat) + c(x + 1.6, 32, 2, '#fff', flat)).join('')) + p('M37 45q11-6 22 0 2 7-3 12H40q-5-5-3-12z', '#ffd9a0', sw(4)) + p('M40 57h16q1 10-9 14-7-3-7-14z', I, sw(4)) + c(29, 45, 4, '#ff5f97', flat) + c(67, 45, 4, '#ff5f97', flat),
  duck: body('#ffdc3f') + bow('#3aa7f0') + p('M44 18q-6-12 4-14 0 5 4 6 5-4 9 0-1 7-8 9z', '#ffdc3f', sw(4)) + e(50, 44, 30, 28, '#ffdc3f') + eyes(14, 38, 5.6) + cheeks(24, 48, '#ffab5c') + p('M31 54q19-11 38 0 5 7-3 10-16 9-32 0-8-3-3-10z', '#ff8a3d') + mouth(line('M34 57q16 7 32 0', sw(3.5)), 0),
  bee: both(p('M30 78Q4 60 3 78q2 18 27 14z', '#e2f4ff')) + body('#ffcf33') + p('M18 86q32 9 64 0l3 9q-35 9-70 0z', I, flat) + both(line('M39 24q-2-12-10-13') + c(27, 11, 5, I, flat)) + e(50, 47, 32, 28, '#ffcf33') + p('M24 34q26-13 52 0l-5-7q-21-11-42 0z', I, flat) + eyes(14, 48, 5.6) + cheeks(23, 59, '#ff9a5c') + grin(58, 8, 10),
  ghost: both(p('M20 66Q5 66 5 50q9-3 16 5z', '#f3f0ff')) + p('M16 97V48q0-41 34-41t34 41v49l-11-8-11 8-12-8-12 8-11-8z', '#f3f0ff') + p('M74 38q4 24 1 45', '#f3f0ff', ' stroke="#cfc6f5"' + sw(4)) + eyes(13, 42, 6.8) + cheeks(23, 56, '#ffb0cb', 5) + mouth(e(50, 61, 7, 8.5, '#7a1f3d', sw(4)) + e(50, 65, 3.5, 2.5, '#ff7f92', flat), 56, 10, 13),
  dinosaur: body('#38b8a8') + p('M34 82q16 11 32 0v24H34z', '#d8f5c8', flat) + p('M50 5l12 7 13-3 5 12 12 6-2 13 7 11-9 10-2 12H14l-2-12-9-10 7-11-2-13 12-6 5-12 13 3z', '#ff9d52') + both(c(18, 40, 4, '#ffd98a', flat) + c(27, 24, 4, '#ffd98a', flat)) + p('M23 48q0-20 27-20t27 20q0 11-7 19-7 12-20 12T30 67q-7-8-7-19z', '#38b8a8')
    + both(p('M29 36L24 12l17 17z', '#fff3d6')) + eyes(15, 48, 5.4) + p('M43 60l7-15 7 15q-7 4-14 0z', '#fff3d6', sw(4)) + smile(68, 9, 6),
  monster: body('#a06bf0') + both(p('M31 24Q15 20 18 4q14 2 22 14z', '#ffe2a8')) + p('M50 14q34 0 34 32 0 14-6 22-8 10-28 10t-28-10q-6-8-6-22 0-32 34-32z', '#a06bf0') + both(c(23, 58, 3.5, '#d9b8ff', flat) + c(29, 67, 2.5, '#d9b8ff', flat)) + c(50, 39, 17, '#fff') + gaze([[50, 39, 9]], c(51, 40, 9, '#2fb98f', flat) + c(51, 40, 5.5, I, flat) + c(54, 36.5, 2.6, '#fff', flat), 0) + toothy(p('M33 61h34q-2 12-17 12T33 61z', '#7a1f3d', sw(4)) + p('M38 62h7l-3.5 6zM55 62h7l-3.5 6z', '#fff', flat), 67, 11),
  star: `<g stroke-width="17"><path d="M50 14l11 23 25 3.5-18 17.5 4.5 25L50 71 27.5 83l4.5-25L14 40.5 39 37z"/></g><path fill="#ffd23f" stroke="#ffd23f" stroke-width="7" d="M50 14l11 23 25 3.5-18 17.5 4.5 25L50 71 27.5 83l4.5-25L14 40.5 39 37z"/>` + eyes(9, 47, 5.4) + cheeks(18, 56, '#ff9a5c', 4) + grin(56, 6.5, 8.5),
  moon: c(50, 57, 37, '#ffeaa6') + c(27, 70, 5, '#f3cd6b', flat) + c(74, 74, 6.5, '#f3cd6b', flat) + c(76, 49, 3.5, '#f3cd6b', flat) + p('M15 40Q20 8 54 9q26 1 38 21-10 0-16-3 8 6 8 14Q50 24 15 40z', '#5b7cf0') + p('M13 41q36-20 72 0l-2 9q-34-17-68 0z', '#fff') + c(91, 32, 6.5, '#fff') + gaze([[35.5, 61, 6], [64.5, 61, 6]], line('M29 60q6 6 13 0M58 60q7 6 13 0')) + cheeks(25, 70, '#ffa48a', 4.5) + smile(71, 7, 6),
  snowman: c(50, 98, 32, '#f4faff') + c(50, 50, 28, '#f4faff') + p('M31 25V4h38v21z', '#4b3f6b') + p('M31 17h38v9H31z', '#ff4f6d', sw(4)) + p('M19 25h62v8H19z', '#4b3f6b') + eyes(11, 46, 5) + cheeks(19, 57, '#ffb0bd', 4) + p('M47 51l25 6-25 5q-4-5 0-11z', '#ff8a3d', sw(4)) + mouth(line('M38 65q8 7 17 3', sw(4)), 63, 8, 8, 46) + p('M25 74q25 14 50 0l3 10q-28 14-56 0z', '#3fc07a') + p('M62 84l12-3 3 17H64z', '#3fc07a'),
  doughnut: c(50, 53, 41, '#e0a05a') + p('M50 16q34 1 36 34-3 10-10 6-5 12-13 6-4 12-14 7-9 6-14-6-9 4-12-6-8 2-9-8 4-32 36-33z', '#ff86b8') + line('M29 31l5-5M50 24h6M71 32l3 6M24 46l1-6', ' stroke="#fff27a"' + sw(4)) + line('M40 26l-5 2M63 27l5 3M78 47l1-5', ' stroke="#6fe0e8"' + sw(4)) + eyes(14, 44, 5.6) + mouth(e(50, 57, 9.5, 9.5, '#7a1f3d', sw(4)) + e(50, 63, 5, 2.8, '#ff7f92', flat), 52, 11, 15) + cheeks(24, 54, '#ff4f8b', 4.5),
  pizza: p('M50 97L13 34q37-20 74 0z', '#ffd76a') + c(27, 45, 7, '#e8503f', flat) + c(74, 44, 7, '#e8503f', flat) + c(50, 83, 5.5, '#e8503f', flat) + line('M50 97L13 34q37-20 74 0z') + p('M8 33Q50 1 92 33q0 9-8 9-34-22-68 0-8 0-8-9z', '#dd8f42') + eyes(10, 49, 5.6) + cheeks(17, 58, '#ff9a5c', 3.8) + grin(58, 8, 11),
  avocado: p('M50 5q17 0 21 24 17 14 17 35 0 32-38 32T12 64q0-21 17-35Q33 5 50 5z', '#3f9447') + p('M50 13q11 0 14 20 16 12 16 30 0 25-30 25T20 63q0-18 16-30 3-20 14-20z', '#eef3a6', flat) + c(50, 74, 12.5, '#a8642f', sw(4)) + c(46, 70, 3, '#d59659', flat) + eyes(9.5, 43, 5.2) + cheeks(17, 52, '#ffab7a', 4) + smile(51, 6, 6),
  strawberry: p('M50 97Q12 78 11 47q2-22 24-22h30q22 0 24 22-1 31-39 50z', '#ff4d61') + ['28 46', '72 46', '24 60', '76 60', '40 82', '60 82', '50 41'].map(at => { const [x, y] = at.split(' '); return e(x, y, 1.8, 2.8, '#ffe28a', flat); }).join('') + eyes(13, 55, 5.6) + cheeks(20, 65, '#ff9aa6', 4) + grin(64, 8, 10) + p('M50 33l-9 6-5-9-14 2 7-12-9-8 15 0L50 4l15 8 15 0-9 8 7 12-14-2-5 9z', '#43bf63'),
  burger: p('M14 73h72q3 21-16 21H30q-19 0-16-21z', '#eba34a') + p('M8 59h84q4 15-6 15H14q-10 0-6-15z', '#7d4528') + p('M18 58h64L66 71l-14-7z', '#ffd23f', sw(4)) + p('M5 56q3-10 12-7 6-6 11 0 6-6 11 0 5-6 11 0 6-6 11 0 5-6 11 0 6-6 11 0 9-3 12 7-6 8-11 2-6 6-12 0-5 6-11 0-6 6-11 0-6 6-11 0-6 6-12 0-6 6-12 0-7 4-11-2z', '#79d254') + p('M10 47Q10 8 50 8t40 39q-40 9-80 0z', '#eba34a') + ['31 20', '50 14.5', '69 20'].map(at => { const [x, y] = at.split(' '); return e(x, y, 3.2, 2, '#fff3d6', flat); }).join('') + eyes(14, 33, 5.4) + cheeks(24, 40, '#ff8a5c', 4) + smile(38, 6, 5),
  icecream: p('M27 58h46L50 101z', '#eeb263') + line('M37 64l21 22M63 64L42 86', ' stroke="#c98336"' + sw(3)) + p('M17 57q-7-6-1-14Q18 12 50 12t34 31q6 8-1 14-7 6-13-1-5 8-11 1-5 8-10 0-5 7-10-1-7 6-12 1-5 5-10 0z', '#ffb5d3') + line('M31 25l5-3M62 21l5 3M75 36l1 5', ' stroke="#6fd3ff"' + sw(4)) + line('M54 10q2-7 9-8', sw(3.5)) + c(50, 13, 7, '#ff4457') + eyes(13, 39, 5.6) + cheeks(22, 49, '#ff7fae', 4.5) + grin(47, 7, 8),
  mushroom: p('M31 52h38q3 20 9 35-28 15-56 0 6-15 9-35z', '#fff3dc') + p('M7 55Q8 11 50 11t43 44q-43 14-86 0z', '#c88452') + e(30, 36, 7, 5.5, '#eec59a', flat) + e(56, 26, 8, 5.5, '#eec59a', flat) + e(75, 42, 6, 5, '#eec59a', flat) + eyes(10, 70, 5.4) + cheeks(17, 79, '#ffab9a', 4) + smile(78, 6, 6),
  popcorn: p('M22 48h56l-7 53H29z', '#fff') + p('M22 48h12l4 53h-9zM44 48h12l-1 53H45zM66 48h12l-7 53h-9z', '#ff5262', flat) + line('M22 48h56l-7 53H29z') + p('M17 53q-10-9 1-17-3-13 11-14Q32 8 46 12q8-9 18-1 13-3 15 11 12 4 7 15 8 11-3 16-7 5-13-1-6 6-13 0-7 7-14 0-6 6-13 0-6 6-13 1z', '#fff0b8') + line('M33 32q3-5 8-3M58 24q5-2 7 3M67 40q4-2 6 2', ' stroke="#f0c75e"' + sw(3.5)) + e(50, 74, 21, 15, '#fff', sw(4)) + eyes(9, 71, 5) + smile(77, 6, 5),
  teapot: line('M24 48Q4 44 6 60t22 16', sw(16)) + line('M24 48Q4 44 6 60t22 16', ' stroke="#58b6ea"' + sw(7)) + p('M74 60q10-2 11-20l11-3q2 32-20 42z', '#58b6ea') + p('M17 64q0-28 33-28t33 28q0 28-33 28T17 64z', '#58b6ea') + p('M20 75q30 9 60 0-7 14.5-30 14.500T20 75z', '#fff', flat) + p('M30 38q4-15 20-15t20 15q-20 7-40 0z', '#58b6ea') + c(50, 18, 6, '#ffd23f') + eyes(13, 57, 5.6) + cheeks(22, 67, '#ff9ec4', 4.5) + smile(65, 7, 7)
};

const at = (moods, then) => moods.split(' ').map(mood => `#${mood}:target~g ${then}`).join(',');
const moods = `<style>.h,.s,.b{display:none}#happy:target~g .h,#sad:target~g .s,#blink:target~g .b{display:inline}${at('happy sad blink', '.e')},#happy:target~g .o:not(.t),#sad:target~g .o{display:none}`
  + '#left:target~g .e{transform:translate(-2.4px)}#right:target~g .e{transform:translate(2.4px)}</style>' + ['happy', 'sad', 'blink', 'left', 'right'].map(id => `<g id="${id}"/>`).join('');
/** Every mascot's picture, by id. */
export const mascotPictures = () => Object.entries(art).map(([id, shapes]) => [id,
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${moods}<g stroke="${I}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${shapes}</g></svg>\n`.replace(/\d+\.\d{3,}/g, value => String(Number(Number(value).toFixed(2))))]);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = new URL('../public/mascots/', import.meta.url), pictures = mascotPictures();
  mkdirSync(out, { recursive: true });
  for (const [id, svg] of pictures) writeFileSync(new URL(id + '.svg', out), svg);
  console.log(pictures.length + ' mascots drawn');
}
