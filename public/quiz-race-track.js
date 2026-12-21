/* Lightweight arc-length SVG race track. Visual coordinates never decide who wins. */
const ns = 'http://www.w3.org/2000/svg';
import { coursePath as pathData, steeringWheel, raceLaneCount } from './race-course.js';
import { raceStuntPose } from './race-stunts.js';
const createSvg = (tag, attrs = {}) => {
  const node = document.createElementNS(ns, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
};
export function raceTrackMarkup() {
  return `<div class="quiz-race-scene"><div class="race-track-stage">
    <svg class="quiz-race-svg" viewBox="0 0 1160 420" role="img" aria-label="Winding course with racers and coloured progress trails">
      <path class="race-road-outline" d="${pathData}"/><path class="race-road" d="${pathData}"/>
      <path class="race-road-centre" d="${pathData}"/>
      <path class="race-centerline" id="race-curve" d="${pathData}" fill="none" stroke="transparent" stroke-width="1"/>
      <g id="race-path-layers"></g>
      <g class="race-finish" transform="translate(1080 180)"><rect x="-11" y="-56" width="22" height="112" fill="#fff" stroke="#172139" stroke-width="3"/><path d="M-11 -56 h11 v14 h11 v14 h-11 v14 h11 v14 h-11 v14 h11 v14 h-11 v14 h11 v14 h-22 v-14 h11 v-14 h-11 v-14 h11 v-14 h-11 v-14 h11 v-14 h-11z" fill="#16223e"/><text x="0" y="-75" text-anchor="middle" fill="#fff" font-size="20" font-weight="800">FINISH</text></g>
      <g id="race-racers"></g>
      <text x="75" y="358" fill="#d9e6fa" font-size="18" font-weight="700">START</text>
    </svg></div></div>`;
}

// The road is 123 units across. Fit the numbered discs inside it, including
// at full lock. Wider fields start in rows, all converging on the same flag.
export function raceMarkerPlacement(racer, count, trackLength, msAhead = 0) {
  const columns = raceLaneCount(count);
  const slot = (racer.marker - 1) % columns;
  const row = Math.floor((racer.marker - 1) / columns);
  const spacing = Math.min(54, 112 / columns);
  const scale = Math.min(1, spacing / 50);
  const lane = (slot - (columns - 1) / 2) * spacing + steeringWheel(racer, msAhead) * 4;
  const ahead = racer.finishedAt !== undefined ? 0 : racer.speed * msAhead / 1000;
  const progress = Math.max(0, Math.min(1, (racer.distance + ahead) / trackLength));
  const rowsBehind = Math.ceil(count / columns) - row - 1;
  const stagger = columns > 2 && slot % 2 === 0 ? .5 : 0;
  const start = (rowsBehind + stagger) * .026;
  return {lane, scale, start, position:start + progress * (1 - start)};
}

// The course never changes. Sample it once, lazily, only when the fallback
// actually draws. Native SVG length queries for every point of 30 trails
// would otherwise walk the same path thousands of times on each frame.
const steps = 192;
let centreline;
function sampleCourse(guide) {
  const length = guide.getTotalLength();
  const samples = Array.from({length:steps + 1}, (_, i) => guide.getPointAtLength(length * i / steps));
  // Interpolate both the centre and the normal so drivers on the outside
  // of a bend don't jump sideways when they cross a segment boundary.
  return samples.map(({x, y}, i) => {
    const before = samples[Math.max(0, i - 1)], after = samples[Math.min(steps, i + 1)];
    const dx = after.x - before.x, dy = after.y - before.y;
    const length = Math.hypot(dx, dy) || 1;
    return {x, y, nx:-dy / length, ny:dx / length};
  });
}

export function mountQuizRaceTrack(root) {
  const svg = root.querySelector('.quiz-race-svg');
  if (!svg) return { update() {}, dispose() {} };
  const guide = svg.querySelector('#race-curve');
  const trailLayer = svg.querySelector('#race-path-layers');
  const racersLayer = svg.querySelector('#race-racers');
  const objects = new Map();
  const offsetPoint = (ratio, lane) => {
    const at = Math.max(0, Math.min(steps, ratio * steps));
    const i = Math.min(steps - 1, Math.floor(at));
    const a = centreline[i], b = centreline[i + 1], blend = at - i;
    return [
      (a.x + a.nx * lane) * (1 - blend) + (b.x + b.nx * lane) * blend,
      (a.y + a.ny * lane) * (1 - blend) + (b.y + b.ny * lane) * blend,
    ];
  };
  const pathPart = (start, end, lane, samples = 26) => {
    const items = [];
    for (let i = 0; i <= samples; i++) {
      const [x, y] = offsetPoint(start + (end - start) * i / samples, lane);
      items.push(`${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return items.join(' ');
  };
  function add(racer) {
    const line = createSvg('path', {class:'race-progress-path',stroke:racer.color,fill:'none'});
    const wake = createSvg('path', {class:'race-wake-path',stroke:racer.color,fill:'none'});
    trailLayer.append(line, wake);
    const group = createSvg('g', {class:'race-racer'});
    const outer = createSvg('circle', {r:22,fill:'#101626',stroke:racer.color,'stroke-width':5});
    const center = createSvg('circle', {r:17,fill:racer.color});
    const numeral = createSvg('text', {'text-anchor':'middle',dy:'7','font-size':21,'font-weight':900,fill:'#101626'});
    numeral.textContent = racer.marker;
    group.append(outer,center,numeral);
    racersLayer.append(group);
    const item = {line,wake,group};
    objects.set(racer.id,item);
    return item;
  }
  return {
    update(players, trackLength, msAhead = 0, reduced = false, sim) {
      const count = players.length;
      centreline ??= sampleCourse(guide);
      players.forEach(racer => {
        const item = objects.get(racer.id) ?? add(racer);
        const {lane, scale, start, position} = raceMarkerPlacement(racer, count, trackLength, msAhead);
        const pose = raceStuntPose(racer.stunts,sim,reduced);
        const [x,y] = offsetPoint(position,lane + pose.lateral * 25 * scale);
        item.group.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-(pose.spin + pose.lunge) * 180 / Math.PI).toFixed(1)}) scale(${scale})`);
        item.group.toggleAttribute('data-race-impact', pose.hit || racer.power === 'rammed');
        const distance = reduced ? .045 : racer.speed > 1.02 ? .085 : .06;
        item.line.setAttribute('d',pathPart(start,position,lane,Math.max(3,Math.ceil(38*(position-start)))));
        item.wake.setAttribute('d',pathPart(Math.max(start,position-distance),position,lane,12));
        item.wake.setAttribute('opacity',racer.speed>1.02?'1':racer.speed<.9?'.34':'.65');
      });
    },
    dispose(){objects.clear();}
  };
}
