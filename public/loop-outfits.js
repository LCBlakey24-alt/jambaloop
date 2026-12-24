// What Loop wears (owner, 24 December 2026: "give him little looks for specific games ... if it's appropriate").
// Every outfit is an original drawing laid behind and over Loop. Loop is always the same drawing underneath, and the
// official logo is a separate file that nothing here touches. A game that suits no outfit has none.
import { boardMap } from './board-maps.js';

const ink = '#12033a';
/** Shapes with Loop's own thick outline. */
const inked = (shapes, width = 8) => `<g stroke="${ink}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round">${shapes}</g>`;
/** A band round the forehead, above the eyes on both sides of Loop's loop: a sweatband, or the wider edge of a hat. */
const sweatband = colour => inked(`<path fill="${colour}" d="M7 60C30 40 58 32 87 32c28 0 49 10 63 27 14-17 35-27 63-27 29 0 57 8 80 28l4 19c-27-19-56-28-85-27-26 1-47 12-62 28-15-16-36-27-62-28-29-1-58 8-85 27z"/>`, 6);
const cuff = colour => inked(`<path fill="${colour}" d="M4 52C28 30 58 20 87 20c30 0 51 14 63 32 12-18 33-32 63-32 29 0 59 10 83 32l5 24c-28-20-58-29-88-28-27 1-48 13-63 30-15-17-36-29-63-30-30-1-60 8-88 28z"/>`);

const outfits = {
  racer: { over: inked(`<path fill="#fb5a53" d="M-4 90C-4 6 62-38 150-38S304 6 304 90v14q0 9-9 9h-13c0-34-11-52-27-60-34-14-176-14-210 0-16 8-27 26-27 60H5q-9 0-9-9z"/>
    <path fill="#fbf7ea" d="M130-37q20-2 40 0l3 81q-23-2-46 0z"/><path fill="#6fdcf5" d="M37 52C36 24 50 8 72 2c46-12 110-12 156 0 22 6 36 22 35 50-60-20-166-20-226 0z"/>`) +
    '<path d="M62 27q8-10 24-13" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>' },
  vampire: { behind: inked(`<path fill="#2a1650" d="M40 186C-14 168-34 86-30-14 2 8 26 30 60 40h180c34-10 58-32 90-54 4 100-16 182-70 200z"/><path fill="#d8243f" stroke="none" d="M46 178C2 156-16 92-17 8c22 18 44 34 77 42h180c33-8 55-24 77-42-1 84-19 148-63 170z"/>`),
    over: inked(`<path fill="#33205e" d="M9 66C14 20 50-4 87-4c30 0 52 14 63 32C161 10 183-4 213-4c37 0 73 24 78 70-24-18-48-26-76-24-28 3-50 18-65 40-15-22-37-37-65-40-28-2-52 6-76 24z"/>`) +
      '<path d="M44 28Q62 10 88 10M206 10q18-2 34 8" fill="none" stroke="#6a51a8" stroke-width="7" stroke-linecap="round"/>',
    mouth: inked('<path fill="#fff" d="M132 131l6 15 7-11zM168 131l-6 15-7-11z"/>', 3) },
  gardener: { over: inked(`<path fill="#f2c14e" d="M6 34C50 8 96 2 150 2s100 6 144 32c-40 16-92 20-144 20S46 50 6 34z"/><path fill="#f7d47a" d="M84 14c0-58 24-68 66-68s66 10 66 68c-42 12-90 12-132 0z"/><path fill="#fb5a53" d="M84 14l2-20c42 12 86 12 128 0l2 20c-42 12-90 12-132 0z"/>`) +
    inked('<g fill="#fff"><circle cx="196" cy="-10" r="9"/><circle cx="212" cy="0" r="9"/><circle cx="206" cy="17" r="9"/><circle cx="187" cy="17" r="9"/><circle cx="181" cy="0" r="9"/></g>', 5) + '<circle cx="196" cy="5" r="9" fill="#fda800"/>' },
  pirate: { over: cuff('#fb5a53') + inked(`<path fill="#33205e" d="M-14 30C-6 6 22-6 58-12 92-18 118-40 150-66c32 26 58 48 92 54 36 6 64 18 72 42-28-4-46 0-64 8-34-12-66-18-100-18S84 26 50 38C32 30 14 26-14 30z"/>`) +
    '<path d="M8 20C70 8 104-10 150-44 196-10 230 8 292 20" fill="none" stroke="#fda800" stroke-width="7" stroke-linecap="round"/>' +
    inked('<circle cx="150" cy="-4" r="15" fill="#fda800"/>', 5) },
  climber: { over: inked(`<path fill="#fb5a53" d="M44 26C52-32 98-54 150-54s98 22 106 80z"/><circle cx="150" cy="-60" r="20" fill="#fbf7ea"/>`) +
    '<path d="M80-6l14-14 14 14 14-14 14 14 14-14 14 14 14-14 14 14 14-14 14 14" fill="none" stroke="#fbf7ea" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' + cuff('#fbf7ea') },
  astronaut: { behind: inked('<path fill="#c9d2ea" d="M150-44v-26" /><circle cx="150" cy="-76" r="9" fill="#fb5a53"/>'),
    over: `<path d="M-10 96C-10 2 58-42 150-42S310 2 310 96s-60 98-160 98S-10 190-10 96z" fill="#bfe9ff" fill-opacity=".07" stroke="${ink}" stroke-width="22"/><path d="M-10 96C-10 2 58-42 150-42S310 2 310 96s-60 98-160 98S-10 190-10 96z" fill="none" stroke="#eef2fc" stroke-width="10"/><path d="M34 14Q62-14 104-22" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/>` },
  bowler: { over: sweatband('#6fdcf5') + inked(`<circle cx="274" cy="156" r="40" fill="#fb5a53"/>`) + `<g fill="${ink}"><circle cx="262" cy="138" r="6.5"/><circle cx="281" cy="135" r="6.5"/><circle cx="274" cy="153" r="6.5"/></g>` },
  runner: { over: sweatband('#fbf7ea') + '<path d="M24 57Q54 41 87 42c28 1 48 12 63 28 15-16 35-27 63-28q33-1 63 15" fill="none" stroke="#fb5a53" stroke-width="6"/>' },
  host: { over: inked('<path fill="#fb5a53" d="M150 172c-16-18-36-24-50-20-6 12-6 32 0 44 14 4 34-6 50-24zM150 172c16-18 36-24 50-20 6 12 6 32 0 44-14 4-34-6-50-24z"/><rect x="137" y="160" width="26" height="26" rx="9" fill="#d8243f"/>') },
  showman: { over: inked('<path fill="#33205e" d="M94 22l-10-78q66-18 132 0l-10 78z"/><path fill="#fda800" d="M94 20l-3-22q59 13 118 0l-3 22z"/><path fill="#33205e" d="M46 14c30 16 178 16 208 0 12 4 14 18 4 24-34 20-182 20-216 0-10-6-8-20 4-24z"/>') + '<path d="M106-44l3 20" stroke="#6a51a8" stroke-width="8" stroke-linecap="round"/>' },
  dealer: { over: inked('<path fill="#17b47c" d="M20 40C44 2 96-8 150-8s106 10 130 48c12 12 20 24 22 38C250 48 206 42 150 42S50 48-2 78c2-14 10-26 22-38z"/>') + '<path d="M48 26Q74 10 112 8" fill="none" stroke="#a5f0d2" stroke-width="7" stroke-linecap="round"/>' },
  chef: { over: inked('<path fill="#fff" d="M96 22L90-14C58-16 54-56 88-62c8-26 48-32 62-14 14-18 54-12 62 14 34 6 30 46-2 48l-6 36q-54 14-108 0z"/><path fill="#e8edf8" d="M96 28l-3-22q57 14 114 0l-3 22q-54 14-108 0z"/>') + '<path d="M128-6l-3-22M172-6l3-22" stroke="#b9c3dc" stroke-width="6" stroke-linecap="round"/>' },
  scholar: { over: inked('<path fill="#33205e" d="M90 0v32q60 24 120 0V0z"/><path fill="#46308a" d="M150-52L286-10 150 30 14-10z"/><path fill="none" stroke="#fda800" stroke-width="7" d="M150-10l108 14v34"/><path fill="#fda800" d="M249 38h18l5 30h-28z"/>', 7) },
  boxer: { over: inked('<path fill="#fb5a53" d="M-26 150c-6-34 12-50 36-46 22-2 36 12 36 32 12-6 20 2 18 14-2 14-14 22-24 22l-2 14H-8l-4-14c-8-4-12-12-14-22z"/><path fill="#fbf7ea" d="M-12 178h54v18h-54z"/><path fill="#fb5a53" d="M326 150c6-34-12-50-36-46-22-2-36 12-36 32-12-6-20 2-18 14 2 14 14 22 24 22l2 14h46l4-14c8-4 12-12 14-22z"/><path fill="#fbf7ea" d="M312 178h-54v18h54z"/>') },
  explorer: { over: inked('<path fill="#d9b173" d="M66 18C66-38 104-52 150-52s84 14 84 70c-52 14-116 14-168 0z"/><path fill="#8a5a34" d="M66 18l2-18c54 14 110 14 164 0l2 18c-52 14-116 14-168 0z"/><path fill="#e6c48c" d="M10 38C50 14 92 12 150 12s100 2 140 26c-30 16-84 20-140 20S40 54 10 38z"/>') +
    inked('<path stroke-width="15" d="M282 170l22 24"/><circle cx="258" cy="146" r="33" fill="#bfe9ff" fill-opacity=".75"/>') + '<path d="M240 138q6-14 20-14" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>' },
};
export const loopOutfits = Object.freeze(Object.keys(outfits));

const boards = { garden: 'gardener', island: 'pirate', summit: 'climber', space: 'astronaut' };
const worn = { quizrace: 'racer', bloodmoon: 'vampire', strike: 'bowler', catchup: 'runner', classic: 'host', wheel: 'showman', dice: 'dealer',
  potato: 'chef', brain: 'scholar', knockout: 'boxer', rare: 'explorer' };
/** What Loop wears for this room's game, or nothing. Board Race has a different look for each board. */
export const outfitFor = state => state?.mode === 'board' ? boards[boardMap(state.boardLength).id] : worn[state?.mode];

/** The two layers of an outfit: `behind` Loop, and `over`. Fangs go over the mouth. */
export const outfitLayers = id => ({ behind: outfits[id]?.behind ?? '', over: (outfits[id]?.over ?? '') + (outfits[id]?.mouth ?? '') });
