// The symbols of the symbol race, shared by the server (which deals the grids) and the phone
// (which draws them). Each symbol has its own shape and its own colour, so colour helps but is
// never the only way to tell two apart.
export const raceSymbols = Object.freeze([
  { id: 'circle', name: 'circle', colour: '#ff5d6c', path: '<circle cx="50" cy="50" r="36"/>' },
  { id: 'square', name: 'square', colour: '#4aa8ff', path: '<rect x="16" y="16" width="68" height="68" rx="8"/>' },
  { id: 'triangle', name: 'triangle', colour: '#ffd34d', path: '<path d="M50 12 90 84H10Z"/>' },
  { id: 'star', name: 'star', colour: '#ff9a3d', path: '<path d="M50 8l12 27 30 3-22 20 6 30-26-15-26 15 6-30L8 38l30-3z"/>' },
  { id: 'heart', name: 'heart', colour: '#ff7ad9', path: '<path d="M50 88C20 66 8 50 8 34a20 20 0 0 1 42-8 20 20 0 0 1 42 8c0 16-12 32-42 54z"/>' },
  { id: 'diamond', name: 'diamond', colour: '#3ee0c5', path: '<path d="M50 6 88 50 50 94 12 50Z"/>' },
  { id: 'plus', name: 'plus', colour: '#9bea5c', path: '<path d="M36 10h28v26h26v28H64v26H36V64H10V36h26z"/>' },
  { id: 'moon', name: 'moon', colour: '#c9b8ff', path: '<path d="M66 8a44 44 0 1 0 26 60A36 36 0 0 1 66 8z"/>' },
  { id: 'bolt', name: 'lightning bolt', colour: '#fff06a', path: '<path d="M58 4 18 56h26l-8 40 46-56H54z"/>' },
  { id: 'hexagon', name: 'hexagon', colour: '#8f6bff', path: '<path d="M27 10h46l23 40-23 40H27L4 50z"/>' },
  { id: 'arrow', name: 'arrow', colour: '#6fe3ff', path: '<path d="M50 6 92 50H66v44H34V50H8z"/>' },
  { id: 'ring', name: 'ring', colour: '#f4f1ea', path: '<path fill-rule="evenodd" d="M50 10a40 40 0 1 0 0 80 40 40 0 0 0 0-80zm0 22a18 18 0 1 1 0 36 18 18 0 0 1 0-36z"/>' },
  // Eight more on 22 December 2026, so a sixteen-symbol grid can be all shapes. Each outline is unlike the others.
  { id: 'house', name: 'house', colour: '#ff8f7a', path: '<path d="M50 8 92 46H80v44H58V62H42v28H20V46H8z"/>' },
  { id: 'crown', name: 'crown', colour: '#ffc21f', path: '<path d="M10 82V28l22 20 18-34 18 34 22-20v54z"/>' },
  { id: 'cloud', name: 'cloud', colour: '#bfe4ff', path: '<path d="M26 80a20 20 0 0 1-3-40 27 27 0 0 1 52-4 22 22 0 0 1 0 44z"/>' },
  { id: 'drop', name: 'raindrop', colour: '#3fc3ff', path: '<path d="M50 6c18 26 30 40 30 56a30 30 0 0 1-60 0c0-16 12-30 30-56z"/>' },
  { id: 'fish', name: 'fish', colour: '#ffa8c9', path: '<path d="M6 50c14-22 40-30 62-8l24-20v56L68 58C46 80 20 72 6 50z"/>' },
  { id: 'flag', name: 'flag', colour: '#62e08a', path: '<path d="M20 6h10v6h56L70 33l16 21H30v40H20z"/>' },
  { id: 'hourglass', name: 'hourglass', colour: '#e58bff', path: '<path d="M18 8h64v12L58 50l24 30v12H18V80l24-30-24-30z"/>' },
  { id: 'mushroom', name: 'mushroom', colour: '#ffb27d', path: '<path d="M8 54a42 40 0 0 1 84 0H66v26a16 14 0 0 1-32 0V54z"/>' },
]);
const byId = new Map(raceSymbols.map(symbol => [symbol.id, symbol]));
export const raceSymbol = id => byId.get(id);

export { symbolGridSize } from './play-controls.js';

/** The drawing of one symbol, in its own colour. */
export function symbolMarkup(id, label = false) {
  const symbol = byId.get(id);
  if (!symbol) return '';
  return `<svg class="race-symbol" viewBox="0 0 100 100" ${label ? `role="img" aria-label="${symbol.name}"` : 'aria-hidden="true"'} fill="${symbol.colour}">${symbol.path}</svg>`;
}

const glyphColours = ['#ff5d6c', '#4aa8ff', '#ffd34d', '#ff9a3d', '#ff7ad9', '#3ee0c5', '#9bea5c', '#c9b8ff', '#fff06a', '#8f6bff', '#6fe3ff', '#f4f1ea'];
/** What a tile token is called: 'shape:star' is "star", 'num:42' is "number 42", 'let:K' is "letter K". */
export function tileName(token) {
  const [kind, value] = String(token).split(':');
  return kind === 'shape' ? byId.get(value)?.name ?? 'symbol' : kind === 'num' ? 'number ' + value : 'letter ' + value;
}
/** Short label for the target banner. */
export function tileLabel(token) {
  const [kind, value] = String(token).split(':');
  return kind === 'shape' ? byId.get(value)?.name ?? '' : kind === 'num' ? 'number' : 'letter';
}
/** The drawing of one tile: a shape, or a big number or letter in a colour of its own. */
export function tileMarkup(token) {
  const [kind, value] = String(token).split(':');
  if (kind === 'shape') return symbolMarkup(value);
  const text = String(value).replace(/[^0-9A-Z]/g, '');
  const colour = glyphColours[[...text].reduce((sum, char) => sum * 7 + char.charCodeAt(0), kind === 'num' ? 3 : 5) % glyphColours.length];
  return `<svg class="race-symbol race-glyph" viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="54" text-anchor="middle" dominant-baseline="middle" font-size="${text.length > 1 ? 62 : 80}" font-weight="900" font-family="system-ui, sans-serif" fill="${colour}">${text}</text></svg>`;
}
