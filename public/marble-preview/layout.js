// Normalised distances shared by the physical world, TV course and flat map.
export const marbles = [
  {id:0, name:'Lagoon', color:'#54ecd2', pattern:'wave', mark:'≈'},
  {id:1, name:'Apricot', color:'#ffad66', pattern:'stripe', mark:'//'},
  {id:2, name:'Iris', color:'#b9a0ff', pattern:'star', mark:'✦'},
  {id:3, name:'Cherry', color:'#ff829a', pattern:'dots', mark:'●'},
  {id:4, name:'Volt', color:'#e5fa75', pattern:'bolt', mark:'ϟ'},
  {id:5, name:'Tide', color:'#73bfff', pattern:'rings', mark:'◎'},
  {id:6, name:'Magma', color:'#fb785b', pattern:'flame', mark:'♨'},
  {id:7, name:'Frost', color:'#c2f5ff', pattern:'snow', mark:'❄'},
  {id:8, name:'Onyx', color:'#97a8bb', pattern:'diamond', mark:'◆'},
  {id:9, name:'Solar', color:'#ffd060', pattern:'sun', mark:'☀'},
  {id:10, name:'Petal', color:'#fc90d7', pattern:'blossom', mark:'✿'},
  {id:11, name:'Clover', color:'#88e98b', pattern:'clover', mark:'♣'},
];

export const marbleRaceCapacity = marbles.length;

// Switchback Circuit, gravity edition (6 December 2026). The plan is drawn as
// straight rows and circular turns in metres; a turn of +1 swings a +x
// heading towards +z, downhill on the TV. course-profile.js fairs the joins.
export const planSegments = [
  {kind:'line', length:5, name:'Hopper'},
  {kind:'line', length:30, name:'Peg Garden'},
  {kind:'arc', degrees:180, radius:2.5, turn:1, name:'Top Hairpin'},
  {kind:'line', length:30, name:'Fork Row'},
  {kind:'arc', degrees:540, radius:2.5, turn:-1, name:'Corkscrew'},
  {kind:'line', length:30, name:'Drop Row'},
  {kind:'arc', degrees:180, radius:2.5, turn:1, name:'Low Hairpin'},
  {kind:'line', length:28, name:'Gate Run'},
];
const lengthOf = s => s.kind === 'line' ? s.length : s.degrees*Math.PI/180*s.radius;
/** Centreline length of the drawn plan, before its joins are faired. */
export const planLength = planSegments.reduce((sum, s) => sum + lengthOf(s), 0);
const starts = planSegments.map((_, i) => planSegments.slice(0, i).reduce((sum, s) => sum + lengthOf(s), 0));
const at = metres => metres / planLength;

export const sectors = planSegments.map((s, i) => ({
  from:at(starts[i]), to:i === planSegments.length-1 ? 1 : at(starts[i+1]), kind:s.kind === 'arc' ? (s.degrees > 180 ? 'helix' : 'hairpin') : 'row', name:s.name,
}));
sectors[0].from = 0;

const zone = (id, name, kind, from, to, extra = {}) => ({id, name, kind, at:at((from+to)/2), from:at(from), to:at(to), ...extra});
// Every feature the field meets, in course order. Pegs and fans knock marbles
// sideways, splits make two lanes that rejoin, pinches squeeze the pack, drops
// throw it into the air and the two spring bars hold up whoever hits them.
export const hazards = [
  zone('upper-pegs', 'Peg Garden', 'pegs', 10.5, 13.5),
  zone('washboard', 'Washboard', 'bumps', 18, 21.5, {count:5}),
  zone('lower-pegs', 'Peg Thicket', 'pegs', 26, 29),
  zone('fork', 'The Fork', 'split', 47, 55),
  zone('funnel', 'Funnel', 'pinch', 60, 63.5, {width:1.1}),
  {...zone('swing-bar', 'Swing Bar', 'hurdle', 67.9, 68.1)},
  zone('corkscrew', 'Corkscrew', 'helix', starts[4], starts[5]),
  zone('step-one', 'Step Drop', 'drop', 101, 101.3, {height:.42}),
  zone('crosswind', 'Crosswind Fans', 'fan', 105.5, 112.5, {power:3.2, period:2300}),
  zone('step-two', 'Second Step', 'drop', 116.5, 116.8, {height:.45}),
  zone('rumble', 'Rumble Strip', 'bumps', 120.5, 123.5, {count:4}),
  zone('gate-pegs', 'Last Pegs', 'pegs', 139.5, 143),
  zone('squeeze', 'Squeeze', 'pinch', 146, 149, {width:1.05}),
  {...zone('quarry-bar', 'Gate Bar', 'barrier', 151.9, 152.1)},
  zone('final-fork', 'Final Fork', 'split', 154.5, 159),
];

export const pegRadius = .06;
// Staggered rows a metre apart. Every opening is wider than a marble, so a ball
// can always pass; the stuck marshal in dynamics.js covers the rest.
export const pegs = hazards.filter(h => h.kind === 'pegs').flatMap(h => {
  const rows = [];
  const count = Math.round((h.to-h.from)*planLength/1.2);
  for (let i=0; i<=count; i++) {
    const p = h.from + (h.to-h.from)*i/count;
    for (const x of i%2 ? [0] : [-.5,.5]) rows.push({at:p, x, zone:h.id});
  }
  return rows;
});
export const splits = hazards.filter(h => h.kind === 'split');
export const pinches = hazards.filter(h => h.kind === 'pinch');
export const drops = hazards.filter(h => h.kind === 'drop');
export const fans = hazards.filter(h => h.kind === 'fan');
export const dividerHalfWidth = .05;
