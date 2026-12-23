// Draws every game's tile symbol (owner, 23 December 2026: simple tiles, same fonts and colours).
//
//   node scripts/build-tile-covers.mjs
//
// Each cover is one flat field in the game's own colour with one bold symbol in the centre. The field and the two or
// three symbol colours come from public/game-identities.js, so a palette change only needs this script run again.
// All shapes are original and drawn here by hand. No pictures, textures, gradients or lettering: the page sets the
// name in the game's own typeface. test/game-tiles.test.js checks that the files in public/covers match this script.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { identities, marbleIdentity } from '../public/game-identities.js';

// A 200 × 200 square. Every symbol stays inside 28–172, so it can be shown small, large, or cropped a little.
// f: field, a: the game's accent, b: its second accent, k: its ink.
const star = (x, y, r, fill) => `<path fill="${fill}" d="M${Array.from({ length: 10 }, (_, i) => {
  const angle = -Math.PI / 2 + i * Math.PI / 5, radius = i % 2 ? r * .42 : r;
  return `${+(x + radius * Math.cos(angle)).toFixed(1)} ${+(y + radius * Math.sin(angle)).toFixed(1)}`;
}).join('L')}Z"/>`;
const wedge = (from, to, r, fill) => {
  const at = degrees => [100 + r * Math.sin(degrees * Math.PI / 180), 104 - r * Math.cos(degrees * Math.PI / 180)].map(v => +v.toFixed(1)).join(' ');
  return `<path fill="${fill}" d="M100 104L${at(from)}A${r} ${r} 0 0 1 ${at(to)}Z"/>`;
};

const symbols = {
  // Three quiz desks, each with its buzzer.
  classic: ({ a, b }) => `<path fill="${a}" d="M30 116h40v52H30zM80 84h40v84H80zM130 116h40v52h-40z"/>
    <path fill="${b}" d="M36 108a14 14 0 0 1 28 0zM86 76a14 14 0 0 1 28 0zM136 108a14 14 0 0 1 28 0z"/>`,
  // The wheel and its pointer.
  wheel: ({ a, b, k }) => `${Array.from({ length: 8 }, (_, i) => wedge(i * 45, i * 45 + 45, 64, i % 2 ? b : a)).join('')}
    <circle cx="100" cy="104" r="15" fill="${k}"/><path fill="${k}" d="M84 26h32l-16 32z"/>`,
  // One playing piece on the track.
  board: ({ a, b, k }) => `<path fill="${a}" d="M28 142h48v26H28zM124 142h48v26h-48z"/><path fill="${b}" d="M76 142h48v26H76z"/>
    <circle cx="100" cy="56" r="24" fill="${k}"/><path fill="${k}" d="M88 74h24l14 60H74z"/>`,
  dice: ({ a, k, f }) => `<g transform="rotate(-12 74 82)"><rect x="36" y="44" width="76" height="76" rx="14" fill="${a}"/>
    <g fill="${f}"><circle cx="56" cy="64" r="8"/><circle cx="92" cy="64" r="8"/><circle cx="74" cy="82" r="8"/><circle cx="56" cy="100" r="8"/><circle cx="92" cy="100" r="8"/></g></g>
    <g transform="rotate(10 128 126)"><rect x="92" y="90" width="72" height="72" rx="14" fill="${k}"/>
    <g fill="${f}"><circle cx="112" cy="110" r="8"/><circle cx="128" cy="126" r="8"/><circle cx="144" cy="142" r="8"/></g></g>`,
  // A heart breaking in two.
  knockout: ({ a }) => `<path fill="${a}" d="M92 58C82 40 62 34 46 44 26 56 26 84 42 104l50 54 10-26-18-20 20-20z"/>
    <path fill="${a}" d="M108 54c10-14 30-20 46-10 20 12 20 40 4 60l-52 56 10-28-16-20 20-22z"/>`,
  // The potato, still steaming.
  potato: ({ a, b, f }) => `<path fill="${a}" d="M40 130c-6-28 22-54 60-54 40 0 66 20 62 50-3 26-26 42-62 42-34 0-54-12-60-38z"/>
    <g fill="${f}"><ellipse cx="76" cy="112" rx="8" ry="6"/><ellipse cx="118" cy="104" rx="8" ry="6"/><ellipse cx="102" cy="140" rx="8" ry="6"/><ellipse cx="140" cy="132" rx="7" ry="6"/></g>
    <path fill="none" stroke="${b}" stroke-width="9" stroke-linecap="round" d="M68 62c-10-10 8-16 0-28M100 58c-10-10 8-16 0-28M132 62c-10-10 8-16 0-28"/>`,
  // Two sides meet in the middle.
  showdown: ({ a, b, k }) => `<path fill="${a}" d="M28 44h22l40 56-40 56H28z"/><path fill="${b}" d="M172 44h-22l-40 56 40 56h22z"/>
    <path fill="${k}" d="M100 34l11 32-11 16-11-16zM100 118l11 16-11 32-11-32z"/>`,
  // A lamp, its beam and the star of the moment.
  spotlight: ({ a, b, f }) => `<path fill="${a}" d="M72 62l28-16 72 98a52 18 0 0 1-104 10z"/>
    <path fill="${b}" d="M34 48l42-24 24 42-42 24a24 24 0 0 1-24-42z"/>${star(120, 134, 20, f)}`,
  brain: ({ a, b }) => `<path fill="${a}" d="M62 54h14v114H62zM124 54h14v114h-14z"/><path fill="${a}" d="M70 76h60v13H70zM70 104h60v13H70zM70 132h60v13H70z"/>
    <circle cx="100" cy="42" r="15" fill="${b}"/>`,
  rare: ({ a, b, k }) => `<path fill="${a}" d="M62 44h76l34 40H28z"/><path fill="${b}" d="M28 84h144l-72 84z"/><path fill="${k}" d="M72 84h56l-28 84z"/>`,
  // A ruler and the mark you hope is right.
  soclose: ({ a, b, f }) => `<rect x="28" y="96" width="144" height="58" rx="8" fill="${a}"/>
    <path fill="${f}" d="M46 96h7v30h-7zM66 96h7v18h-7zM86 96h7v18h-7zM106 96h7v30h-7zM126 96h7v18h-7zM146 96h7v18h-7z"/><path fill="${b}" d="M92 42h36l-18 42z"/>`,
  // The target, and a dart that missed it.
  wayoff: ({ a, b, k, f }) => `<circle cx="84" cy="116" r="54" fill="${a}"/><circle cx="84" cy="116" r="37" fill="${f}"/><circle cx="84" cy="116" r="20" fill="${k}"/>
    <path fill="none" stroke="${b}" stroke-width="11" stroke-linecap="round" d="M138 34l30 30M168 34l-30 30"/>`,
  catchup: ({ a, b }) => `<path fill="${b}" d="M28 48h30l34 52-34 52H28l34-52z"/><path fill="${a}" d="M72 48h30l34 52-34 52H72l34-52zM116 48h22l34 52-34 52h-22l34-52z"/>`,
  moreless: ({ a, b, k }) => `<path fill="${a}" d="M46 36h46v116H46z"/><path fill="${b}" d="M108 94h46v58h-46z"/><path fill="${k}" d="M30 158h140v10H30z"/>`,
  gridgambit: ({ a, b, k }) => `${Array.from({ length: 9 }, (_, i) => `<rect x="${34 + i % 3 * 46}" y="${34 + Math.floor(i / 3) * 46}" width="40" height="40" rx="6" fill="${i === 4 ? k : i % 2 ? b : a}"/>`).join('')}`,
  // Counters on the shelf, and one going over the edge.
  edge: ({ a, b, k }) => `<path fill="${k}" d="M28 118h104v14H28z"/><g fill="${a}"><circle cx="50" cy="98" r="19"/><circle cx="92" cy="98" r="19"/><circle cx="71" cy="62" r="19"/></g>
    <circle cx="148" cy="146" r="22" fill="${b}"/>`,
  punchline: ({ a, f }) => `<path fill="${a}" d="M100 34c42 0 72 24 72 56s-30 56-72 56c-8 0-15-1-22-2l-34 24 6-36c-14-10-22-24-22-42 0-32 30-56 72-56z"/>
    <path fill="${f}" d="M62 84h76c-2 24-16 38-38 38S64 108 62 84z"/>`,
  // A phrase card with its gap still to fill.
  cards: ({ a, b, f }) => `<rect x="70" y="34" width="78" height="112" rx="10" fill="${b}" transform="rotate(12 109 90)"/>
    <rect x="46" y="46" width="82" height="116" rx="10" fill="${a}"/><path fill="${f}" d="M60 68h54v9H60zM60 88h34v9H60zM60 134h54v9H60z"/>`,
  // One line in, two ways out.
  tracks: ({ a, b, k }) => `<path fill="none" stroke="${a}" stroke-width="20" d="M100 122C100 88 56 96 56 62"/><path fill="none" stroke="${b}" stroke-width="20" d="M100 122c0-34 44-26 44-60"/>
    <path fill="${a}" d="M56 28l28 38H28z"/><path fill="${b}" d="M144 28l28 38h-56z"/><path fill="${k}" d="M90 116h20v54H90z"/>`,
  bluff: ({ a, f }) => `<path fill="${a}" d="M28 70c26-14 48-14 72 0 24-14 46-14 72 0 0 40-16 66-40 66-16 0-24-12-32-24-8 12-16 24-32 24-24 0-40-26-40-66z"/>
    <path fill="${f}" d="M46 88c16-8 28-6 38 8-14 12-30 10-38-8zM154 88c-16-8-28-6-38 8 14 12 30 10 38-8z"/>`,
  // A crescent moon and one drop.
  bloodmoon: ({ a, b }) => `<path fill="${a}" d="M112 34a66 66 0 1 0 48 100 54 54 0 0 1-48-100z"/><path fill="${b}" d="M146 52c12 18 20 26 20 37a20 20 0 0 1-40 0c0-11 8-19 20-37z"/>`,
  // A race car from above, heading for the corner (owner, 23 December 2026: a race car rather than the symbols).
  quizrace: ({ a, b, k, f }) => `<g transform="rotate(45 100 100)"><g fill="${k}"><rect x="58" y="48" width="20" height="34" rx="6"/><rect x="122" y="48" width="20" height="34" rx="6"/><rect x="54" y="116" width="24" height="42" rx="7"/><rect x="122" y="116" width="24" height="42" rx="7"/></g>
    <path fill="${b}" d="M62 20h76v15H62zM58 162h84v17H58z"/><path fill="${a}" d="M92 16h16l6 60 12 18v44l-12 34H86l-12-34V94l12-18z"/><path fill="${f}" d="M88 90h24v22a12 12 0 0 1-24 0z"/><circle cx="100" cy="112" r="9" fill="${k}"/></g>`,
  // Two answers, one overlap.
  samepage: ({ a, b, k }) => `<circle cx="76" cy="100" r="46" fill="${a}"/><circle cx="124" cy="100" r="46" fill="${b}"/><path fill="${k}" d="M100 60.8a46 46 0 0 1 0 78.4 46 46 0 0 1 0-78.4z"/>`,
  topanswers: ({ a, b, k }) => `<rect x="30" y="38" width="140" height="34" rx="8" fill="${a}"/><rect x="30" y="83" width="98" height="34" rx="8" fill="${b}"/><rect x="30" y="128" width="62" height="34" rx="8" fill="${k}"/>`,
  shade: ({ a, b }) => `<path fill="${a}" d="M100 28C76 62 52 84 52 118a48 48 0 0 0 48 50z"/><path fill="${b}" d="M100 28c24 34 48 56 48 90a48 48 0 0 1-48 50z"/>`,
  dontlook: ({ a, b, f }) => `<path fill="${a}" d="M28 100c40-54 104-54 144 0-40 54-104 54-144 0z"/><circle cx="100" cy="100" r="22" fill="${f}"/>
    <path stroke="${f}" stroke-width="30" d="M46 158L154 42"/><path stroke="${b}" stroke-width="13" stroke-linecap="round" d="M46 158L154 42"/>`,
  sketch: ({ a, b, k }) => `<path fill="none" stroke="${b}" stroke-width="10" stroke-linecap="round" d="M36 164c20-20 34 14 54-4s34 8 74 0"/>
    <path fill="${a}" d="M130 34l30 30-70 70-30-30z"/><path fill="${k}" d="M60 104l30 30-40 10z"/>`,
  debate: ({ a, b }) => `<path fill="${a}" d="M38 34h72a10 10 0 0 1 10 10v42a10 10 0 0 1-10 10H70l-26 22V96h-6a10 10 0 0 1-10-10V44a10 10 0 0 1 10-10z"/>
    <path fill="${b}" d="M134 82h28a10 10 0 0 1 10 10v42a10 10 0 0 1-10 10h-6v22l-26-22H90a10 10 0 0 1-10-10v-24h38a16 16 0 0 0 16-16z"/>`,
  // The vault door.
  bank: ({ a, b, f }) => `<rect x="32" y="32" width="136" height="136" rx="16" fill="${a}"/><circle cx="100" cy="100" r="44" fill="${f}"/>
    <path fill="none" stroke="${b}" stroke-width="12" stroke-linecap="round" d="M100 72v56M72 100h56"/><circle cx="100" cy="100" r="14" fill="${b}"/>`,
  relicriot: ({ a, b }) => `<path fill="${a}" d="M100 28l62 20v48c0 36-26 60-62 76-36-16-62-40-62-76V48z"/><path fill="${b}" d="M100 60l30 38-30 40-30-40z"/>`,
  colourcircuit: ({ a, b, k }) => `<rect x="64" y="44" width="72" height="104" rx="10" fill="${b}" transform="rotate(-20 100 150)"/>
    <rect x="64" y="44" width="72" height="104" rx="10" fill="${k}" transform="rotate(20 100 150)"/><rect x="64" y="40" width="72" height="112" rx="10" fill="${a}"/>`,
  strike: ({ a, b, k }) => `<path fill="${k}" d="M124 28c14 0 20 12 18 26-2 12-4 18 2 32 8 18 10 42 0 82h-40c-10-40-8-64 0-82 6-14 4-20 2-32-2-14 4-26 18-26z"/>
    <path fill="${a}" d="M107 62h34v11h-34z"/><circle cx="68" cy="130" r="38" fill="${b}"/>`,
  // A suitcase with its claim ticket.
  offer: ({ a, b, f }) => `<path fill="none" stroke="${a}" stroke-width="12" d="M76 66V44h48v22"/><rect x="28" y="62" width="144" height="100" rx="12" fill="${a}"/>
    <path fill="${f}" d="M54 62h9v100h-9zM137 62h9v100h-9z"/><rect x="80" y="94" width="40" height="36" rx="5" fill="${b}"/>`,
  // A championship belt.
  slamdeck: ({ a, b, f }) => `<path fill="${a}" d="M28 72h144v56H28z"/><circle cx="100" cy="100" r="58" fill="${f}"/><circle cx="100" cy="100" r="50" fill="${b}"/>${star(100, 100, 31, f)}`,
  marble: ({ a, b, k }) => `<path fill="${k}" d="M28 122l144 34v14H28z"/><circle cx="92" cy="82" r="50" fill="${a}"/><path fill="${b}" d="M46 62c32-20 62 0 58 24s16 34 36 14c-10 26-32 34-52 32 12-20 0-36-18-38s-26-14-24-32z"/>`,
};

export const coverIds = Object.keys(symbols);

export function coverSvg(id) {
  const identity = id === 'marble' ? marbleIdentity : identities[id];
  const { tile: f, accent: a, accent2: b, ink: k } = identity;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 200 200"><path fill="${f}" d="M0 0h200v200H0z"/>${
    symbols[id]({ f, a, b, k }).replace(/\n\s*/g, '')}</svg>\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const id of coverIds) writeFileSync(new URL(`../public/covers/${id}.svg`, import.meta.url), coverSvg(id));
  console.log(`Wrote ${coverIds.length} tile covers.`);
}
