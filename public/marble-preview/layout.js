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
  {id:12, name:'Ember', color:'#e44f43', pattern:'spark', mark:'✶'},
  {id:13, name:'Comet', color:'#5d80fd', pattern:'comet', mark:'↗'},
  {id:14, name:'Honey', color:'#f9bc31', pattern:'hive', mark:'⬡'},
  {id:15, name:'Orchid', color:'#b963df', pattern:'fan', mark:'✺'},
  {id:16, name:'Mint', color:'#9df8bd', pattern:'sprig', mark:'❧'},
  {id:17, name:'Berry', color:'#df4789', pattern:'berry', mark:'♥'},
  {id:18, name:'Jet', color:'#e1e3ea', pattern:'cross', mark:'✚'},
  {id:19, name:'Copper', color:'#c97f44', pattern:'spiral', mark:'↻'},
  {id:20, name:'Reef', color:'#1eb5af', pattern:'shell', mark:'⌒'},
  {id:21, name:'Dusk', color:'#8283dc', pattern:'moon', mark:'☾'},
  {id:22, name:'Peach', color:'#ffc0a5', pattern:'grid', mark:'▦'},
  {id:23, name:'Lime', color:'#badb3b', pattern:'arrow', mark:'»'},
];

export { marbleRaceCapacity } from '../game-config.js';

// A filled grid supports one human; an unfilled race still needs an opponent.
export const minimumMarblePicks = fill => fill === false ? 2 : 1;

import { switchback } from './courses.js';

export const pegRadius = .06;
export const dividerHalfWidth = .05;
const lengthOf = s => s.kind === 'line' ? s.length : s.degrees*Math.PI/180*(s.kind === 'spiral' ? (s.radius[0]+s.radius[1])/2 : s.radius);
const built = new WeakMap();

// The plan is drawn as straight rows, circular turns and spirals in metres; a
// turn of +1 swings a +x heading towards +z, downhill on the TV.
// course-profile.js fairs the joins. Every distance below is a fraction of
// the drawn plan length.
export function buildLayout(course) {
  if (built.has(course)) return built.get(course);
  const planSegments = course.segments;
  const planLength = planSegments.reduce((sum, s) => sum + lengthOf(s), 0);
  const starts = planSegments.map((_, i) => planSegments.slice(0, i).reduce((sum, s) => sum + lengthOf(s), 0));
  const at = metres => metres / planLength;
  const sectors = planSegments.map((s, i) => ({
    from:at(starts[i]), to:i === planSegments.length-1 ? 1 : at(starts[i+1]), kind:s.kind === 'line' ? 'row' : s.kind === 'spiral' ? 'funnel' : s.degrees > 180 ? 'helix' : 'hairpin', name:s.name,
  }));
  sectors[0].from = 0;
  const zone = (id, name, kind, from, to, extra = {}) => ({id, name, kind, at:at((from+to)/2), from:at(from), to:at(to), ...extra});
  // Every feature the field meets, in course order. Pegs and fans knock
  // marbles sideways, splits make lanes that rejoin, pinches squeeze the pack,
  // drops throw it into the air and the spring bars hold up whoever hits them.
  const hazards = course.hazards(starts).map(entry => zone(...entry));
  // Staggered rows. Every opening is wider than a marble, so a ball can
  // always pass; the stuck marshal in dynamics.js covers the rest. Bumpers are
  // fatter, springier posts.
  const pegs = hazards.filter(h => h.kind === 'pegs' || h.kind === 'bumpers').flatMap(h => {
    const rows = [];
    const count = Math.round((h.to-h.from)*planLength/(h.spacing ?? 1.2));
    const pattern = h.rows ?? [[-.5,.5],[0]];
    for (let i=0; i<=count; i++) {
      const p = h.from + (h.to-h.from)*i/count;
      for (const x of pattern[i%pattern.length]) rows.push({at:p, x, zone:h.id, ...(h.radius ? {r:h.radius} : {}), ...(h.kick ? {kick:h.kick} : {}), ...(h.slide ? {slide:h.slide} : {})});
    }
    return rows;
  });
  const layout = {
    course, planSegments, planLength, starts, sectors, hazards, pegs, pegRadius, dividerHalfWidth,
    splits:hazards.filter(h => h.kind === 'split'),
    // A chicane (8 December 2026) is a single-file pinch that also weaves.
    pinches:hazards.filter(h => h.kind === 'pinch' || h.kind === 'chicane'),
    drops:hazards.filter(h => h.kind === 'drop'),
    fans:hazards.filter(h => h.kind === 'fan'),
  };
  built.set(course, layout);
  return layout;
}

// Switchback Circuit, the first course, stays the default for every caller
// that does not name one.
const standard = buildLayout(switchback);
export const {planSegments, planLength, sectors, hazards, pegs, splits, pinches, drops, fans} = standard;
