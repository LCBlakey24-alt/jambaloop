#!/usr/bin/env node
/**
 * Deterministic, original SVG card art for the isolated Bank prototype.
 * No external images, typefaces or dependencies. Ranks use vector strokes;
 * the title/description and manifest retain their ordinary text equivalents.
 *
 *   node prototypes/bank/build-card-art.mjs
 *   node prototypes/bank/build-card-art.mjs --check
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = dirname(fileURLToPath(import.meta.url));
const output = join(project, 'art', 'cards');
const manifestPath = join(project, 'card-manifest.json');
const args = process.argv.slice(2);
if (args.some(arg => arg !== '--check')) throw new Error('Use no arguments to export, or --check to verify the committed exports.');
const checkOnly = args.includes('--check');

const palette = Object.freeze({
  navy: '#111f36', steel: '#506a85', ivory: '#fbf5e7', pale: '#dfdfd3',
  amber: '#cb9237', coral: '#b94339', line: '#c8bda5',
});
const suits = ['clubs', 'diamonds', 'hearts', 'spades'];
const suitPaths = Object.freeze({
  clubs: 'M0-28a13 13 0 1 0 0 26a13 13 0 1 0 0-26ZM-13-10a13 13 0 1 0 0 26a13 13 0 1 0 0-26ZM13-10a13 13 0 1 0 0 26a13 13 0 1 0 0-26ZM-5 6C-4 15-8 23-14 28H14C8 23 4 15 5 6Z',
  diamonds: 'M0-28 23 0 0 28-23 0Z',
  hearts: 'M0 24C-9 15-26 4-26-9C-26-26-6-30 0-14C6-30 26-26 26-9C26 4 9 15 0 24Z',
  spades: 'M0-30C-10-18-26-6-26 7C-26 24-7 29 0 12C7 29 26 24 26 7C26-6 10-18 0-30ZM-5 12C-4 21-10 27-15 31H15C10 27 4 21 5 12Z',
});

// Original monoline characters, drawn in a 24 × 32 grid. These avoid font
// substitution while keeping even the 10 corner label crisp at small sizes.
const glyphs = Object.freeze({
  '0': 'M12 2C0 2 0 30 12 30S24 2 12 2Z',
  '1': 'M6 8 12 2V30M5 30H19',
  '2': 'M3 8C3-1 22-1 22 8C22 14 4 21 3 30H22',
  '3': 'M3 5C10-1 22 1 22 9C22 14 17 16 10 16C17 16 22 18 22 23C22 31 10 34 3 27',
  '4': 'M18 30V2L2 22H23',
  '5': 'M22 2H4V15C10 10 22 13 22 22C22 31 10 33 3 27',
  '6': 'M20 4C6-5 0 17 4 26C8 35 23 30 22 21C21 12 7 11 3 20',
  '7': 'M2 2H22L7 30',
  '8': 'M12 2C-1 2 0 16 12 16S25 2 12 2ZM12 16C-2 16-2 30 12 30S26 16 12 16Z',
  '9': 'M4 28C18 37 24 15 20 6C16-3 1 2 2 11C3 20 17 21 21 12',
  A: 'M2 30 12 2 22 30M6 20H18',
  B: 'M3 2V30H13C26 30 26 16 13 16H3M3 2H13C25 2 25 16 13 16',
  E: 'M22 2H3V30H22M3 16H18',
  J: 'M4 2H22M17 2V23C17 33 2 33 2 23',
  K: 'M3 2V30M22 2 4 18M10 12 22 30',
  N: 'M3 30V2L21 30V2',
  O: 'M12 2C-2 2-2 30 12 30S26 2 12 2Z',
  Q: 'M12 2C-2 2-2 28 12 28S26 2 12 2ZM14 21 23 31',
  R: 'M3 30V2H13C26 2 26 17 13 17H3M13 17 23 30',
});

function letters(label, x, y, height, colour, attribute = '') {
  const scale = height / 32;
  const width = (label.length * 24 + (label.length - 1) * 5) * scale;
  const paths = [...label].map((letter, index) => {
    if (!glyphs[letter]) throw new Error(`No vector glyph for ${letter}`);
    return `<path transform="translate(${index * 29} 0)" d="${glyphs[letter]}"/>`;
  }).join('');
  return `<g ${attribute} transform="translate(${x - width / 2} ${y}) scale(${scale})" fill="none" stroke="${colour}" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round">${paths}</g>`;
}

const pipLayouts = Object.freeze({
  1: [[120, 168]],
  2: [[120, 96], [120, 240]],
  3: [[120, 94], [120, 168], [120, 242]],
  4: [[79, 98], [161, 98], [79, 238], [161, 238]],
  5: [[79, 98], [161, 98], [120, 168], [79, 238], [161, 238]],
  6: [[79, 94], [161, 94], [79, 168], [161, 168], [79, 242], [161, 242]],
  7: [[79, 94], [161, 94], [120, 131], [79, 168], [161, 168], [79, 242], [161, 242]],
  8: [[79, 94], [161, 94], [120, 131], [79, 168], [161, 168], [120, 205], [79, 242], [161, 242]],
  9: [[79, 82], [161, 82], [79, 139], [161, 139], [120, 168], [79, 197], [161, 197], [79, 254], [161, 254]],
  10: [[79, 82], [161, 82], [120, 110], [79, 139], [161, 139], [79, 197], [161, 197], [120, 226], [79, 254], [161, 254]],
});

function paper(dark = false) {
  return `<rect x="3" y="3" width="234" height="330" rx="18" fill="${palette.ivory}" stroke="${palette.steel}" stroke-width="2"/>
<rect x="11" y="11" width="218" height="314" rx="12" fill="${dark ? palette.navy : palette.ivory}" stroke="${palette.line}" stroke-width="1.2"/>`;
}

function document(meta, body, defs = '') {
  const prefix = `bank-${meta.id}`;
  const rank = meta.rank === null ? '' : ` data-rank="${meta.rank}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="336" viewBox="0 0 240 336" role="img" aria-labelledby="${prefix}-title ${prefix}-desc" data-card-id="${meta.id}" data-card-kind="${meta.kind}" data-suit="${meta.suit}"${rank} data-pip-count="${meta.pipCount}">
<title id="${prefix}-title">${meta.label}</title>
<desc id="${prefix}-desc">${meta.description}</desc>
${defs ? `<defs>${defs}</defs>\n` : ''}${body}
</svg>
`;
}

function suitUse(id, x, y, scale, colour, extras = '', rotation = 0) {
  return `<use href="#bank-${id}-suit" transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale})" fill="${colour}" ${extras}/>`;
}

function standardCorners(meta, colour) {
  const top = letters(meta.rankLabel, 32, 22, meta.rank === 10 ? 25 : 30, colour, 'data-rank-label="' + meta.rankLabel + '"')
    + suitUse(meta.id, 32, 73, 0.27, colour, 'data-corner-suit="true"');
  return `<g data-corner="top">${top}</g>\n<g data-corner="bottom" transform="rotate(180 120 168)">${top}</g>`;
}

function court(meta, colour) {
  const crowns = {
    11: '<path d="M87 131 91 108 105 120 120 103 135 120 149 108 153 131Z"/>',
    12: '<path d="M84 131 79 107 98 119 105 97 120 113 135 97 142 119 161 107 156 131Z"/><path d="M113 97 120 87 127 97 120 104Z"/>',
    13: '<path d="M83 131 78 101 102 117 120 89 138 117 162 101 157 131Z"/><path d="M111 88H129M120 79V98" fill="none" stroke-width="4"/>',
  };
  return `<g data-court="${meta.rankLabel}">
<path d="M120 89 182 132V211L120 250 58 211V132Z" fill="${palette.pale}" stroke="${palette.steel}" stroke-width="1.4"/>
<circle cx="120" cy="174" r="59" fill="${palette.navy}" stroke="${palette.amber}" stroke-width="3"/>
<circle cx="120" cy="174" r="51" fill="none" stroke="${palette.steel}" stroke-width="1.3"/>
<g fill="${palette.amber}" stroke="${palette.navy}" stroke-width="2" stroke-linejoin="round">${crowns[meta.rank]}<path d="M85 134H155V141H85Z"/></g>
${letters(meta.rankLabel, 120, 151, 45, palette.ivory)}
${suitUse(meta.id, 120, 221, 0.3, colour, 'data-court-suit="true"')}
<path d="M67 159 72 164 67 169 62 164ZM173 159 178 164 173 169 168 164Z" fill="${palette.amber}"/>
</g>`;
}

function standard(suit, rank) {
  const rankLabel = ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' })[rank] ?? String(rank);
  const rankName = ({ 1: 'Ace', 11: 'Jack', 12: 'Queen', 13: 'King' })[rank] ?? String(rank);
  const colour = ['diamonds', 'hearts'].includes(suit) ? palette.coral : palette.navy;
  const pipCount = rank <= 10 ? rank : 0;
  const meta = {
    id: `${suit}-${rank}`, file: `art/cards/${suit}-${rank}.svg`, kind: 'standard',
    rank, rankLabel, suit, pipCount, label: `${rankName} of ${suit}`,
    description: rank <= 10
      ? `${rankName} of ${suit}, rank ${rank}. ${pipCount} central ${suit} ${pipCount === 1 ? 'symbol' : 'symbols'} and two clear corner indices. Original Jambaloop Bank card.`
      : `${rankName} of ${suit}, rank ${rank}. Original geometric crown and medallion with two clear corner indices. Jambaloop Bank card.`,
  };
  let centre;
  if (rank <= 10) {
    if (pipLayouts[rank].length !== rank) throw new Error(`Incorrect pip layout: ${rank}`);
    const scale = rank === 1 ? 1.25 : rank <= 3 ? 0.65 : rank < 9 ? 0.54 : 0.49;
    centre = `<g data-pip-field="true">${pipLayouts[rank].map(([x, y], index) =>
      suitUse(meta.id, x, y, scale, colour, `data-pip="true" data-pip-index="${index + 1}"`, y > 168 ? 180 : 0)
    ).join('')}</g>`;
  } else centre = court(meta, colour);
  const svg = document(meta, `${paper()}\n${standardCorners(meta, colour)}\n${centre}`,
    `<path id="bank-${meta.id}-suit" d="${suitPaths[suit]}"/>`);
  return { meta, svg };
}

function jesterHat(scale = 1) {
  return `<g transform="translate(120 126) scale(${scale})"><path d="M-43 5C-52-7-58-15-61-12L-50-38-20-11 0-52 20-11 50-38 61-12C52-15 46-6 43 5Z" fill="${palette.steel}" stroke="${palette.navy}" stroke-width="3" stroke-linejoin="round"/><path d="M0-52 20-11 0 5-20-11Z" fill="${palette.amber}"/><circle cx="0" cy="-53" r="6" fill="${palette.amber}" stroke="${palette.navy}" stroke-width="2"/><circle cx="-51" cy="-38" r="5" fill="${palette.ivory}" stroke="${palette.navy}" stroke-width="2"/><circle cx="51" cy="-38" r="5" fill="${palette.ivory}" stroke="${palette.navy}" stroke-width="2"/></g>`;
}

function joker(variant) {
  const accent = variant === 1 ? palette.amber : palette.coral;
  const meta = {
    id: `joker-${variant}`, file: `art/cards/joker-${variant}.svg`, kind: 'joker',
    rank: 0, rankLabel: 'JOKER', suit: 'joker', pipCount: 0, variant,
    label: `Joker ${variant}`,
    description: `Joker ${variant}. An original friendly jester in a three-point hat, with a ${variant === 1 ? 'warm amber' : 'coral'} collar. This is a Joker, not a ranked suit card. Jambaloop Bank card.`,
  };
  const corner = `${letters('J', 32, 23, 28, palette.navy, 'data-rank-label="JOKER"')}<path d="M24 68 28 73 32 65 36 73 40 68 38 80H26Z" fill="${accent}"/>`;
  const body = `${paper()}
<g data-corner="top">${corner}</g><g data-corner="bottom" transform="rotate(180 120 168)">${corner}</g>
<path d="M120 69 183 111V213L120 254 57 213V111Z" fill="${palette.pale}" stroke="${palette.line}" stroke-width="1.5"/>
<circle cx="120" cy="165" r="57" fill="${palette.navy}"/>
<path d="M84 212 99 195 120 213 141 195 156 212 139 229 120 220 101 229Z" fill="${accent}" stroke="${palette.navy}" stroke-width="2" stroke-linejoin="round"/>
<path d="M81 141C81 116 159 116 159 141V165C159 192 141 210 120 210S81 192 81 165Z" fill="${palette.ivory}" stroke="${palette.navy}" stroke-width="3"/>
${jesterHat()}
<path d="M80 134C104 129 136 129 160 134V142C136 137 104 137 80 142Z" fill="${accent}" stroke="${palette.navy}" stroke-width="2"/>
<path d="M100 157Q105 150 110 157M130 157Q135 150 140 157" fill="none" stroke="${palette.navy}" stroke-width="4" stroke-linecap="round"/>
<path d="M104 181Q120 196 136 181" fill="none" stroke="${palette.navy}" stroke-width="3.5" stroke-linecap="round"/>
<circle cx="94" cy="174" r="4" fill="${palette.coral}" opacity=".55"/><circle cx="146" cy="174" r="4" fill="${palette.coral}" opacity=".55"/>
${letters('JOKER', 120, 260, 19, palette.navy)}
<path d="M98 244H142" stroke="${accent}" stroke-width="2"/>`;
  return { meta, svg: document(meta, body) };
}

function back() {
  const meta = {
    id: 'back', file: 'art/cards/back.svg', kind: 'back', rank: null,
    rankLabel: null, suit: 'none', pipCount: 0, label: 'Bank card back',
    description: 'Face-down Bank card. A navy and cool-steel geometric pattern surrounds an amber vault wheel. No rank, suit or future-card information is shown.',
  };
  const diamonds = [];
  for (const y of [38, 64, 90, 116, 142, 168, 194, 220, 246, 272, 298]) {
    for (const x of [32, 58, 84, 110, 136, 162, 188, 214]) {
      diamonds.push(`<path d="M${x} ${y - 4}l4 4-4 4-4-4Z"/>`);
    }
  }
  const spokes = [0, 60, 120, 180, 240, 300].map(angle => `<path transform="rotate(${angle} 120 168)" d="M120 137V115"/>`).join('');
  const body = `${paper(true)}
<rect x="20" y="20" width="200" height="296" rx="7" fill="none" stroke="${palette.amber}" stroke-width="1.5"/>
<g fill="${palette.steel}" opacity=".42">${diamonds.join('')}</g>
<path d="M120 81 198 125V211L120 255 42 211V125Z" fill="${palette.navy}" stroke="${palette.steel}" stroke-width="2"/>
<circle cx="120" cy="168" r="66" fill="${palette.navy}" stroke="${palette.amber}" stroke-width="3"/>
<circle cx="120" cy="168" r="57" fill="none" stroke="${palette.steel}" stroke-width="2"/>
<g fill="none" stroke="${palette.ivory}" stroke-width="5" stroke-linecap="round">${spokes}</g>
<circle cx="120" cy="168" r="28" fill="${palette.steel}" stroke="${palette.amber}" stroke-width="3"/>
<path d="M120 152 136 168 120 184 104 168Z" fill="${palette.amber}"/>
${letters('BANK', 120, 35, 18, palette.ivory)}
<g transform="rotate(180 120 168)">${letters('BANK', 120, 35, 18, palette.ivory)}</g>`;
  return { meta, svg: document(meta, body) };
}

const cards = suits.flatMap(suit => Array.from({ length: 13 }, (_, index) => standard(suit, index + 1)));
cards.push(joker(1), joker(2), back());
if (cards.length !== 55 || new Set(cards.map(card => card.meta.id)).size !== 55) throw new Error('Expected 55 unique assets.');
const manifest = {
  schemaVersion: 1,
  title: 'Jambaloop Bank original vector cards',
  generator: 'build-card-art.mjs',
  provenance: 'Original deterministic vector geometry created for Jambaloop Bank. No external assets, fonts or dependencies.',
  width: 240, height: 336, viewBox: [0, 0, 240, 336],
  counts: { standard: 52, joker: 2, back: 1, total: 55 },
  palette,
  cards: cards.map(({ meta, svg }) => ({ ...meta, sha256: createHash('sha256').update(svg).digest('hex') })),
};
const manifestJson = JSON.stringify(manifest, null, 2) + '\n';

if (checkOnly) {
  if (!existsSync(output)) throw new Error('Card exports are missing; run the generator first.');
  const names = readdirSync(output).filter(name => name.endsWith('.svg')).sort();
  const expected = cards.map(card => `${card.meta.id}.svg`).sort();
  if (JSON.stringify(names) !== JSON.stringify(expected)) throw new Error('Exported SVG file set differs from the 55-card manifest.');
  for (const { meta, svg } of cards) {
    if (readFileSync(join(project, meta.file), 'utf8') !== svg) throw new Error(`Export differs from generator: ${meta.file}`);
  }
  if (readFileSync(manifestPath, 'utf8') !== manifestJson) throw new Error('Card manifest differs from generator.');
  console.log('PASS: all 55 Bank SVG cards and their manifest match the deterministic generator.');
} else {
  mkdirSync(output, { recursive: true });
  for (const { meta, svg } of cards) writeFileSync(join(project, meta.file), svg);
  writeFileSync(manifestPath, manifestJson);
  console.log('Exported 52 exact suit cards, 2 original Jokers and 1 card back (55 SVG assets).');
}
