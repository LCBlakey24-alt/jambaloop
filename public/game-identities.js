// Every show has its own look: a display face, a bold palette and a surface
// style, so no two games read alike on the TV, the phone or the launcher.
// One table feeds the game screens (as CSS custom properties), the launcher
// carousel and the tests. All fonts are self-hosted under the SIL OFL.
//
// scheme: 'dark' or 'light' page. bg: two-stop page gradient. surface /
// surface2: panels and raised panels. ink / muted: text on those surfaces.
// accent / accent2: highlights. question: whether prompts use the display
// face ('display') or the readable house sans ('body'). tile: the flat field of
// the game's tile, one of its own colours that its ink reads on at 4.5:1 or
// better. lettering: the largest size its name fits on the tile, in hundredths of
// the tile's width (measured in the game's own face, test/game-tiles.test.js).
import { assetUrl } from './asset-url.js';
export const identities = {
  relicriot: { title: 'The Moonmoss Arena', display: 'Show RelicRiot', weight: 800, question: 'body', upper: false, scheme: 'dark',
    bg: ['#5c5352', '#1b1727'], surface: '#251f35', surface2: '#352b46', ink: '#fff6e6', muted: '#dfcfdf', accent: '#eecb85', accent2: '#abdfbb', radius: '20px', tile: '#352b46', lettering: 14 },
  colourcircuit: { title: 'The Afterglow Table', display: 'Show ColourCircuit', weight: 800, question: 'body', upper: true, scheme: 'dark',
    bg: ['#316f79', '#091d2b'], surface: '#102b3b', surface2: '#183b4d', ink: '#f1fbff', muted: '#c3dee7', accent: '#75e3cd', accent2: '#e8b6ff', radius: '16px', tile: '#183b4d', lettering: 14 },
  strike: { title: 'The Starlight Lanes', display: 'Show Strike', weight: 400, question: 'body', upper: false, scheme: 'dark',
    bg: ['#4a2a6e', '#140a24'], surface: '#22123a', surface2: '#2f1a4c', ink: '#fff4ea', muted: '#e3d2ee', accent: '#ff8a4c', accent2: '#5fe0ff', radius: '14px', tile: '#4a2a6e', lettering: 14 },
  offer: { title: 'The Left-Luggage Hall', display: 'Show Offer', weight: 700, question: 'body', upper: true, scheme: 'dark',
    bg: ['#456f6c', '#071a1e'], surface: '#0e2a30', surface2: '#173a40', ink: '#fff4dc', muted: '#c9dcd8', accent: '#e8b04a', accent2: '#7fd8cf', radius: '10px', tile: '#173a40', lettering: 14 },
  slamdeck: { title: 'The Lightning Ring', display: 'Show SlamDeck', weight: 400, question: 'body', upper: true, scheme: 'dark',
    bg: ['#4a2fc0', '#150b3a'], surface: '#22145a', surface2: '#311f78', ink: '#fffaf0', muted: '#dcd3ff', accent: '#ff6a45', accent2: '#ffd23f', radius: '14px', tile: '#4a2fc0', lettering: 11.6 },
  bank: { title: 'The Midnight Card Room', display: 'Show Bank', weight: 400, question: 'body', upper: true, scheme: 'dark',
    bg: ['#506a85', '#081625'], surface: '#10263b', surface2: '#20364c', ink: '#fff1d1', muted: '#c9d9e6', accent: '#f2d88f', accent2: '#8de7f3', radius: '12px', tile: '#20364c', lettering: 18 },
  gridgambit: { title: 'The Brass Exchange', display: 'Show GridGambit', weight: 400, question: 'body', upper: false, scheme: 'dark',
    bg: ['#25492a', '#102c26'], surface: '#12372f', surface2: '#20453a', ink: '#fff4da', muted: '#daead8', accent: '#ffcd72', accent2: '#91dfb9', radius: '9px', tile: '#25492a', lettering: 14 },
  moreless: { title:'The Comparison Studio', display:'Show MoreLess', weight:700, question:'body', upper:false, scheme:'dark',
    bg:['#76618f','#191528'], surface:'#211b36', surface2:'#2b2341', ink:'#fff8e9', muted:'#e2d6e7', accent:'#ffb862', accent2:'#7de7dd', radius:'12px', tile: '#76618f', lettering: 14 },
  debate: { title:'The Listening Room', display:'Show Debate', weight:700, question:'display', upper:false, scheme:'dark',
    bg:['#284d49','#0d2426'], surface:'#143332', surface2:'#214441', ink:'#fff6e8', muted:'#c6ddd6', accent:'#ffad8e', accent2:'#99e1d2', radius:'12px', tile: '#284d49', lettering: 14 },
  classic:    { title: 'Golden Hour', display: 'Show Classic', weight: 700, question: 'display', upper: false, scheme: 'dark',
    bg: ['#0b1d6b', '#040b30'], surface: '#0f2479', surface2: '#18339b', ink: '#fffaf0', muted: '#ccd6ff', accent: '#ffc93c', accent2: '#ff6b5a', radius: '6px', tile: '#18339b', lettering: 14 },
  wheel:      { title: 'Carnival Midway', display: 'Show Wheel', weight: 400, question: 'body', upper: true, scheme: 'dark',
    bg: ['#7412c4', '#2b0548'], surface: '#3d0a6b', surface2: '#561092', ink: '#ffffff', muted: '#ead2ff', accent: '#ffd23f', accent2: '#ff3fa4', radius: '22px', tile: '#7412c4', lettering: 14 },
  board:      { title: 'Games Table', display: 'Show Board', weight: 700, question: 'display', upper: false, scheme: 'dark',
    bg: ['#0f5c3c', '#05281a'], surface: '#0a4029', surface2: '#12583a', ink: '#fff6e0', muted: '#d2e8d6', accent: '#f0c060', accent2: '#e0533d', radius: '4px', tile: '#0f5c3c', lettering: 14 },
  dice:       { title: 'Deco Salon', display: 'Show Dice', weight: 400, question: 'body', upper: true, scheme: 'dark',
    bg: ['#7d0f2b', '#2c0410'], surface: '#480817', surface2: '#661024', ink: '#fff3dc', muted: '#f3ccd3', accent: '#f2c14e', accent2: '#2ec4b6', radius: '2px', tile: '#7d0f2b', lettering: 14 },
  knockout:   { title: 'Fight Night', display: 'Show Knockout', weight: 400, question: 'display', upper: true, scheme: 'dark',
    bg: ['#1a1a1f', '#000000'], surface: '#141418', surface2: '#24242a', ink: '#ffffff', muted: '#cdcdd5', accent: '#ff2a2a', accent2: '#ffe600', radius: '0px', tile: '#1a1a1f', lettering: 14 },
  bluff:      { title: 'Case Files', display: 'Show Bluff', weight: 700, question: 'display', upper: false, scheme: 'dark',
    bg: ['#1d232b', '#0a0c0f'], surface: '#20252d', surface2: '#2c323b', ink: '#f2eee3', muted: '#bcbec4', accent: '#c6ff00', accent2: '#ff4d4d', radius: '3px', tile: '#2c323b', lettering: 14 },
  punchline:  { title: 'Comic Strip', display: 'Show Punchline', weight: 400, question: 'display', upper: true, scheme: 'light',
    bg: ['#ffe14d', '#ffb703'], surface: '#ffffff', surface2: '#fff4c2', ink: '#14110a', muted: '#55431a', accent: '#d81e23', accent2: '#1f5fd6', radius: '14px', tile: '#ffe14d', lettering: 14 },
  cards:      { title: 'Card Parlour', display: 'Show Cards', weight: 700, question: 'display', upper: false, scheme: 'light',
    bg: ['#f6ecdc', '#e3cfb2'], surface: '#fffaf2', surface2: '#f2e5d0', ink: '#2a1230', muted: '#6a4f66', accent: '#b8164f', accent2: '#1d6b5f', radius: '12px', tile: '#f6ecdc', lettering: 14 },
  tracks:     { title: 'Junction Box', display: 'Show Tracks', weight: 400, question: 'body', upper: true, scheme: 'dark',
    bg: ['#2b2e33', '#101113'], surface: '#1b1d20', surface2: '#2a2d31', ink: '#f7f7f2', muted: '#c6c9cc', accent: '#ffb300', accent2: '#35d06b', radius: '3px', tile: '#2b2e33', lettering: 13.6 },
  potato:     { title: 'Hot Seat', display: 'Show Potato', weight: 400, question: 'display', upper: false, scheme: 'dark',
    bg: ['#ff6a1f', '#a8220a'], surface: '#6e1706', surface2: '#8c210c', ink: '#fff6e8', muted: '#ffd9c4', accent: '#ffd23f', accent2: '#ffffff', radius: '18px', tile: '#a8220a', lettering: 14 },
  showdown:   { title: 'Arena Lights', display: 'Show Teams', weight: 700, question: 'body', upper: true, scheme: 'dark',
    bg: ['#0a52ff', '#001660'], surface: '#00217a', surface2: '#003099', ink: '#ffffff', muted: '#d2e2ff', accent: '#ff7a1a', accent2: '#00e0ff', radius: '8px', tile: '#0a52ff', lettering: 10.3 },
  samepage:   { title: 'Lagoon', display: 'Show SamePage', weight: 800, question: 'display', upper: false, scheme: 'dark',
    bg: ['#12b5a4', '#08636e'], surface: '#074e58', surface2: '#08595f', ink: '#ffffff', muted: '#d0f5ef', accent: '#fff36b', accent2: '#ff9ac6', radius: '24px', tile: '#08636e', lettering: 14 },
  spotlight:  { title: 'Velvet Theatre', display: 'Show Spotlight', weight: 400, question: 'display', upper: false, scheme: 'dark',
    bg: ['#9a1470', '#2c0420'], surface: '#400a2f', surface2: '#5c1045', ink: '#fff3e6', muted: '#f5cbe6', accent: '#ffd27a', accent2: '#ffffff', radius: '10px', tile: '#9a1470', lettering: 14 },
  brain:      { title: 'Neon Lab', display: 'Show Brain', weight: 800, question: 'body', upper: true, scheme: 'dark',
    bg: ['#04304f', '#010d18'], surface: '#031a2d', surface2: '#072f4d', ink: '#eafbff', muted: '#acd9e8', accent: '#2ef2ff', accent2: '#b6ff3b', radius: '4px', tile: '#072f4d', lettering: 14 },
  topanswers: { title: 'Seventies Survey', display: 'Show Top', weight: 400, question: 'display', upper: false, scheme: 'dark',
    bg: ['#de5a20', '#74270d'], surface: '#561d0a', surface2: '#70270f', ink: '#fff4e0', muted: '#ffdcbf', accent: '#4fe3da', accent2: '#ffc145', radius: '20px', tile: '#74270d', lettering: 14 },
  rare:       { title: 'Bronze Vault', display: 'Show Rare', weight: 400, question: 'display', upper: false, scheme: 'dark',
    bg: ['#5a3716', '#1e1107'], surface: '#2a180a', surface2: '#3d2410', ink: '#f6f0dc', muted: '#ead9c2', accent: '#e8c35a', accent2: '#7ee8ff', radius: '6px', tile: '#5a3716', lettering: 14 },
  bloodmoon:  { title: 'Moonlit Village', display: 'Show Bloodmoon', weight: 700, question: 'display', upper: false, scheme: 'dark',
    bg: ['#2a1846', '#0d0718'], surface: '#1a1030', surface2: '#2a1846', ink: '#ffffff', muted: '#cdbfe6', accent: '#ff8a8f', accent2: '#ffe9c2', radius: '18px', tile: '#2a1846', lettering: 14 },
  wayoff:     { title: 'Target Range', display: 'Show WayOff', weight: 400, question: 'body', upper: false, scheme: 'dark',
    bg: ['#4f5a12', '#1b2006'], surface: '#262c0a', surface2: '#343c10', ink: '#ffffff', muted: '#e6edc0', accent: '#ffd23f', accent2: '#5ee6ff', radius: '18px', tile: '#4f5a12', lettering: 14 },
  catchup:    { title: 'Floodlit Track', display: 'Show CatchUp', weight: 700, question: 'body', upper: false, scheme: 'dark',
    bg: ['#2327a8', '#0b0d52'], surface: '#0a0b3d', surface2: '#2327a8', ink: '#ffffff', muted: '#d3d6ff', accent: '#c8ff3d', accent2: '#4cc9f0', radius: '18px', tile: '#2327a8', lettering: 14 },
  shade:      { title: 'Gallery Wall', display: 'Show Shade', weight: 600, question: 'display', upper: false, scheme: 'dark',
    bg: ['#3a3a44', '#16161b'], surface: '#202027', surface2: '#2e2e38', ink: '#ffffff', muted: '#cfcfdc', accent: '#ff5fa2', accent2: '#5fd4ff', radius: '12px', tile: '#3a3a44', lettering: 18 },
  dontlook:   { title: 'Back to the Telly', display: 'Show DontLook', weight: 400, question: 'display', upper: false, scheme: 'dark',
    bg: ['#e0257a', '#6d0b38'], surface: '#7d0f45', surface2: '#981454', ink: '#ffffff', muted: '#ffd3e6', accent: '#7ff3ff', accent2: '#fff36b', radius: '20px', tile: '#981454', lettering: 14 },
  sketch:     { title: 'Sketch Pad', display: 'Show Sketch', weight: 700, question: 'display', upper: false, scheme: 'light',
    bg: ['#fdfcf7', '#ebe6d8'], surface: '#ffffff', surface2: '#f4f0e6', ink: '#1d2433', muted: '#545c6e', accent: '#1f5fd0', accent2: '#e0294c', radius: '16px', tile: '#fdfcf7', lettering: 14 },
  quizrace:   { title: 'Neon Grand Prix', display: 'Show Race', weight: 700, question: 'body', upper: true, scheme: 'dark',
    bg: ['#1a0838', '#05010f'], surface: '#100524', surface2: '#1d0b3d', ink: '#ffffff', muted: '#cbbcff', accent: '#ff2bd6', accent2: '#1df2e0', radius: '4px', tile: '#1d0b3d', lettering: 14 },
  edge:       { title: 'The Harbour Arcade', display: 'Show Edge', weight: 400, question: 'body', upper: false, scheme: 'dark',
    bg: ['#17405f', '#071a29'], surface: '#0e2a3e', surface2: '#163a52', ink: '#fff6e3', muted: '#cfe0ea', accent: '#f2b84b', accent2: '#ff8a6a', radius: '14px', tile: '#17405f', lettering: 14 },
  soclose:    { title: 'Measuring Studio', display: 'Show SoClose', weight: 600, question: 'body', upper: false, scheme: 'dark',
    bg: ['#0f5457', '#052a2d'], surface: '#073a3d', surface2: '#0d4b4f', ink: '#f6f4e6', muted: '#bfd8d5', accent: '#ffbf68', accent2: '#7fe3d6', radius: '6px', tile: '#0f5457', lettering: 14 },
};

// Marble Race is launched from the same shelf but is not a room game, so it stays out of the table above.
export const marbleIdentity = { title: 'Switchback Circuit', display: 'Marble Display', weight: 800, question: 'body', upper: true, scheme: 'dark',
  bg: ['#215a59', '#082f35'], surface: '#113e43', surface2: '#215a59', ink: '#fff2d8', muted: '#c1dcd3', accent: '#6fe4c0', accent2: '#ff7547', radius: '18px', tile: '#215a59', lettering: 14 };

export const identityOf = mode => Object.hasOwn(identities, mode) ? identities[mode] : identities.classic;

const variables = (key, id) => [
  `--id-display:'${id.display}'`, `--id-weight:${id.weight}`,
  `--id-question:${id.question === 'display' ? `'${id.display}'` : "'House Sans'"}`,
  `--id-case:${id.upper ? 'uppercase' : 'none'}`, `--id-bg1:${id.bg[0]}`, `--id-bg2:${id.bg[1]}`,
  `--id-surface:${id.surface}`, `--id-surface2:${id.surface2}`, `--id-ink:${id.ink}`, `--id-muted:${id.muted}`,
  `--id-accent:${id.accent}`, `--id-accent2:${id.accent2}`, `--id-radius:${id.radius}`,
  // The game's tile: its flat field, the size of its name (a share of the tile's width) and its one symbol.
  `--id-tile:${id.tile}`, `--id-lettering:${id.lettering}`, `--id-cover:url('${assetUrl(`/covers/${key}.svg`)}')`,
];

/** CSS custom properties for a game's screens and launcher tile. */
export function identityVariables(mode) {
  if (mode === 'marble') return variables('marble', marbleIdentity).join(';');
  const key = Object.hasOwn(identities, mode) ? mode : 'classic';
  // Lightweight vector scene underneath the game panels.
  return [...variables(key, identities[key]), `--id-scene:url('${assetUrl(`/scenes/${key}.svg`)}')`].join(';');
}
