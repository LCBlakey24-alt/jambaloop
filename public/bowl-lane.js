// Pinfall Party's lane without 3D. The TV's own lane is 3D (strike-alley.js; the owner kept it, 23 December 2026: "it'll
// work best"). This one takes over where that cannot run: no WebGL, reduced motion, or a TV stick too slow to keep up.
// The phone's aiming picture is the same lane as an SVG. Nothing here decides anything: both only draw what
// strike-sim.js worked out. Both are in the colours of the alley being played (strike-alleys.js).
import {looksLikeTvBrowser} from './device.js';
import {alleyLook} from './strike-alleys.js';
import {BALL_RADIUS, frameAt, LANE, TICKS_PER_SECOND} from './strike-sim.js';

const PIN_HEIGHT = 0.381;
/** The pins get at least this share of the picture's height, or a hundred of them would be specks. */
const FALL_TICKS = 0.24 * TICKS_PER_SECOND;
const DROP_MS = 420;

/**
 * Where a point of the lane is in the picture. `width` × `height` is the picture. The run-up is squeezed and the pin
 * deck stretched, so the pins stay big without hiding each other; straight lines stay straight.
 * `kept` is the share of the width left clear on the right, where the TV's scores stand over a wide lane.
 * at(x, y) → {x, y, s}: the point on the boards, and how many pixels a metre is there.
 */
export function laneView(lane, width, height, kept = 0) {
  const wide = lane.halfWidth > 1;
  const reach = lane.halfWidth + LANE.gutterWidth;
  const far = wide ? 0.66 : 0.58; // how much smaller things are at the very back
  const across = width * (1 - kept), ppm = across * 0.98 / (2 * reach);
  const pins = PIN_HEIGHT * (wide ? 1.25 : 1);
  const top = Math.max(height * 0.1, pins * ppm * far * 0.98);
  const bottom = height * 0.985;
  const deckFrom = LANE.headY - (wide ? 1.4 : 0.9);
  const deckShare = wide ? 0.44 : 0.4; // the part of the picture's depth the pin deck takes
  const split = 1 - deckShare;
  const k = 1 / (1 + (far - 1) * split) - 1; // perspective along the run-up, so it meets the deck without a kink in size
  const depth = y => y <= deckFrom
    ? (1 - 1 / (1 + k * Math.max(-0.02, y / deckFrom))) / (1 - far)
    : split + deckShare * Math.min(1.02, (y - deckFrom) / (lane.pitY - deckFrom));
  const at = (x, y) => {
    const t = depth(y);
    const scale = 1 + (far - 1) * t;
    return {x: across / 2 + x * ppm * scale, y: bottom - (bottom - top) * t, s: ppm * scale};
  };
  return {at, reach, wide, pinHeight: pins, width, height};
}

/** How far over a pin is, 0 (standing) to 1 (flat), and which way it falls in the picture (-1 left, 1 right). */
export function pinTilt(tick, downTick, fx, index) {
  if (!(tick >= downTick)) return {tilt: 0, side: 1};
  const k = Math.min(1, (tick - downTick) / FALL_TICKS);
  return {tilt: k * k * (3 - 2 * k), side: Math.abs(fx ?? 0) > 0.08 ? Math.sign(fx) : index % 2 ? 1 : -1};
}

// Half the pin's outline, [half width, height], as shares of its height.
const OUTLINE = [[0.075, 0], [0.12, 0.13], [0.158, 0.33], [0.135, 0.52], [0.075, 0.68], [0.066, 0.76], [0.088, 0.88], [0.062, 0.97], [0, 1]];
/** The pin's shape as an SVG path, standing on (0, 0), one unit high. */
export const PIN_PATH = (() => {
  const right = OUTLINE.map(([w, h]) => [w, -h]);
  const left = [...OUTLINE].reverse().slice(1).map(([w, h]) => [-w, -h]);
  const points = [...right, ...left];
  const f = value => +value.toFixed(3);
  let path = `M${f(points[0][0])} ${f(points[0][1])}`;
  for (let index = 1; index < points.length - 1; index++) {
    const [x, y] = points[index], [nx, ny] = points[index + 1];
    path += `Q${f(x)} ${f(y)} ${f((x + nx) / 2)} ${f((y + ny) / 2)}`;
  }
  return `${path}L${f(points.at(-1)[0])} 0Z`;
})();
const BAND = {y: -0.745, h: 0.075, w: 0.17};

function sprite(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  draw(canvas.getContext('2d'), canvas.width, canvas.height);
  return canvas;
}
/** One pin, drawn once and then copied. Its foot is at the middle of the bottom edge. */
const pinSprite = (high, [body, stripe]) => sprite(high * 0.42, high * 1.04, (ctx, w, h) => {
  ctx.translate(w / 2, h - high * 0.02);
  ctx.scale(high, high);
  const shape = new Path2D(PIN_PATH);
  ctx.fillStyle = body; ctx.fill(shape);
  ctx.save(); ctx.clip(shape);
  ctx.fillStyle = '#4a2a6e33'; ctx.fillRect(0.05, -1.1, 0.3, 1.2); // the shaded side
  ctx.fillStyle = stripe; ctx.fillRect(-BAND.w, BAND.y, BAND.w * 2, BAND.h);
  ctx.restore();
  ctx.lineWidth = Math.max(0.018, 1.4 / high); ctx.strokeStyle = '#2a1640'; ctx.lineJoin = 'round'; ctx.stroke(shape);
});

const quad = (ctx, colour, a, b, c, d) => { ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill(); };

/** The empty lane: gutters, boards, arrows, foul line and the dark pit behind the pins. Drawn once per lane. */
function drawBoards(ctx, view, lane, {flat, accents}) {
  const {at, reach, height} = view;
  const near = -0.35, end = lane.deckEnd, half = lane.halfWidth;
  const strip = (colour, from, to, y0 = near, y1 = end) => quad(ctx, colour, at(from, y0), at(to, y0), at(to, y1), at(from, y1));
  // The pit: a dark opening with a lit edge, tall enough to stand behind the back row.
  const back = at(-reach, end), backRight = at(reach, end), tall = view.pinHeight * back.s * 1.12;
  const roof = Math.max(3, back.y - tall);
  ctx.fillStyle = flat.pit; ctx.fillRect(back.x, roof, backRight.x - back.x, back.y - roof + 1);
  ctx.strokeStyle = accents[1]; ctx.lineWidth = Math.max(3, height * 0.009); ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(back.x, back.y); ctx.lineTo(back.x, roof); ctx.lineTo(backRight.x, roof); ctx.lineTo(backRight.x, back.y); ctx.stroke();
  strip(flat.gutter, -reach, -half); strip(flat.gutter, half, reach);
  strip(flat.wood, -half, half);
  const boards = view.wide ? 16 : 12;
  for (let board = 0; board < boards; board += 2) strip(flat.wood2, -half + board * 2 * half / boards, -half + (board + 1) * 2 * half / boards);
  strip(flat.deck, -half, half, LANE.headY - 0.7, end); // the lit pin deck
  if (lane.bumpers) for (const side of [-1, 1]) strip('#5fe0ff', side * half, side * (half + 0.09));
  const foul = at(-half, 0), foulRight = at(half, 0);
  ctx.fillStyle = '#2a1640'; ctx.fillRect(foul.x, foul.y - height * 0.006, foulRight.x - foul.x, height * 0.012);
  for (let index = -2; index <= 2; index++) {
    const x = index * half * 0.36, y = 5.2 - Math.abs(index) * 0.45, tip = at(x, y + 0.9), base = at(x, y), wing = half * 0.055 * base.s;
    ctx.fillStyle = flat.arrow; ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(base.x + wing, base.y); ctx.lineTo(base.x - wing, base.y); ctx.closePath(); ctx.fill();
  }
}

/** A canvas that follows the match. One is kept for the whole game and moved into each new page. */
export function mountBowlLane({key, alley, wake = () => {}}) {
  const design = alleyLook(alley);
  const canvas = document.createElement('canvas');
  canvas.className = 'bowl-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('no canvas');
  const faces = new Map();
  let view, viewKey = '', boards, pin, pinHigh = 0, sizeKey = '', racked = '', rackedAt = 0, holder;
  const tv = looksLikeTvBrowser(globalThis.navigator?.userAgent);
  const resize = new ResizeObserver(() => wake());

  function measure() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return false;
    // A TV stick fills about half a million pixels comfortably; a computer can have them all.
    const scale = Math.min(globalThis.devicePixelRatio || 1, Math.sqrt((tv ? 520_000 : 1_600_000) / (width * height)));
    const w = Math.round(width * scale), h = Math.round(height * scale);
    if (`${w}x${h}` !== sizeKey) { sizeKey = `${w}x${h}`; canvas.width = w; canvas.height = h; viewKey = ''; }
    return true;
  }
  function look(lane) {
    const next = [sizeKey, lane.halfWidth, lane.pitY, lane.bumpers].join('/');
    if (next === viewKey) return;
    viewKey = next;
    view = laneView(lane, canvas.width, canvas.height, lane.halfWidth > 1 && canvas.width > canvas.height ? 0.24 : 0);
    boards = sprite(canvas.width, canvas.height, context => drawBoards(context, view, lane, design));
    pinHigh = view.pinHeight * view.at(0, LANE.headY).s;
    pin = pinSprite(pinHigh, design.pin);
  }
  function mascot(address) {
    if (!address) return undefined;
    let image = faces.get(address);
    if (!image) { image = new Image(); image.onload = () => wake(); image.src = address; faces.set(address, image); }
    return image.complete && image.naturalWidth ? image : undefined;
  }

  function drawPin(x, y, tilt, side, lift = 0) {
    const p = view.at(x, y), high = view.pinHeight * p.s, k = high / pinHigh;
    // A small shadow keeps a standing pin on the boards.
    ctx.fillStyle = '#5a2c1255'; ctx.beginPath(); ctx.ellipse(p.x, p.y, high * 0.13, high * 0.045, 0, 0, 7); ctx.fill();
    ctx.save();
    ctx.translate(p.x, p.y - lift - tilt * high * 0.1);
    if (tilt) ctx.rotate(side * tilt * 1.5);
    ctx.drawImage(pin, -pin.width * k / 2, -pin.height * k, pin.width * k, pin.height * k);
    ctx.restore();
  }
  function drawBall(x, y, {colour, avatar}, lane) {
    const sunk = Math.abs(x) > lane.halfWidth + 0.02 ? 0.45 : 0; // in the gutter
    const p = view.at(x, y), r = BALL_RADIUS * p.s * (view.wide ? 1.35 : 1);
    if (y > lane.deckEnd + 0.25) return;
    ctx.save();
    ctx.translate(p.x, p.y - r + sunk * r);
    ctx.fillStyle = '#5a2c1266'; ctx.beginPath(); ctx.ellipse(0, r * 0.94, r * 0.95, r * 0.26, 0, 0, 7); ctx.fill();
    ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.save(); ctx.rotate(y * 1.15);
    const image = mascot(avatar);
    if (image) ctx.drawImage(image, -r * 0.76, -r * 0.76, r * 1.52, r * 1.52);
    else { ctx.fillStyle = '#0008'; for (const [hx, hy] of [[-0.2, -0.38], [0.2, -0.38], [0, -0.06]]) { ctx.beginPath(); ctx.arc(hx * r, hy * r, r * 0.13, 0, 7); ctx.fill(); } }
    ctx.restore();
    ctx.strokeStyle = '#1b0d2e'; ctx.lineWidth = Math.max(1.5, r * 0.09); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
    ctx.restore();
  }
  function burst(x, y, k) {
    const p = view.at(x, y), r = view.pinHeight * p.s * (0.35 + k * 0.9);
    ctx.save(); ctx.translate(p.x, p.y - view.pinHeight * p.s * 0.4); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = Math.max(3, r * 0.1); ctx.lineCap = 'round';
    ctx.beginPath(); for (let ray = 0; ray < 9; ray++) { const a = ray * Math.PI * 2 / 9 - 1.57; ctx.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.stroke();
    ctx.restore();
  }

  /** Draw this moment. Returns true while something of its own is still moving (a new rack dropping in). */
  function draw(play, {lane, lookOf, reduced = false}) {
    if (!holder?.isConnected || !measure()) return false;
    look(lane);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(boards, 0, 0);
    let pins, balls, lift = 0, hit;
    if (play.sim) {
      const final = play.stage === 'rest';
      const frame = final ? null : frameAt(play.sim.frames, play.tick);
      pins = play.sim.pins.map((end, index) => {
        // At rest the TV shows the pins the server stored, never only its own replay.
        const stored = final ? play.last.after[index] : null;
        const [x, y, down] = stored ? [stored.x, stored.y, stored.down] : frame.pins[index];
        return {x, y, hidden: Boolean(stored?.down) && play.sweep, ...pinTilt(down ? play.tick : -1, down ? play.sim.down[index] : Infinity, end.fx, index), down: Boolean(down)};
      });
      balls = play.ballIds.map((id, index) => { const [x, y] = final ? [play.sim.balls[index].x, play.sim.balls[index].y] : frame.balls[index]; return {id, x, y}; });
      const first = Math.min(...play.sim.down);
      if (!final && play.tick >= first && play.tick < first + 60) { const at = play.sim.down.indexOf(first); hit = [play.last.before[at].x, play.last.before[at].y, (play.tick - first) / 60]; }
      racked = '';
    } else {
      const setup = play.setup ?? {pins: [], balls: []};
      const rack = setup.pins.map(entry => entry.n).join() + '/' + setup.balls.map(ball => ball.id + ball.x).join();
      if (rack !== racked) { racked = rack; rackedAt = performance.now(); }
      const k = reduced ? 1 : Math.min(1, (performance.now() - rackedAt) / DROP_MS);
      lift = (1 - k) * (1 - k) * canvas.height * 0.22;
      pins = setup.pins.map(entry => ({x: entry.x, y: entry.y, tilt: 0, side: 1, down: false}));
      balls = setup.balls.map(ball => ({id: ball.id, x: ball.x, y: 0.12}));
    }
    // Furthest away first, so nearer things cover them.
    const things = [...pins.filter(entry => !entry.hidden).map(entry => [entry.y + (entry.down ? 0.02 : 0), () => drawPin(entry.x, Math.min(entry.y, lane.pitY), entry.tilt, entry.side, lift)]),
      ...balls.map(ball => [ball.y, () => drawBall(ball.x, ball.y, lookOf(ball.id), lane)])].sort((a, b) => b[0] - a[0]);
    for (const [, paint] of things) paint();
    if (hit && !reduced) burst(...hit);
    // For the tests and for anyone inspecting the page: what is standing in the picture.
    const standing = String(pins.filter(entry => !entry.down).length);
    if (holder.dataset.standing !== standing) holder.dataset.standing = standing;
    if (holder.dataset.stage !== play.stage) holder.dataset.stage = play.stage;
    return lift > 0;
  }

  return {
    key, draw,
    attach(target) {
      if (!target || holder === target && canvas.parentNode === target) return;
      holder = target; resize.disconnect(); target.prepend(canvas); resize.observe(canvas);
    },
    dispose() { resize.disconnect(); canvas.remove(); holder = undefined; },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// The phone's aiming picture: the same lane, drawn once per throw. Only the aim line moves.
const PHONE = {w: 300, h: 240};
const phoneViews = new WeakMap();
export function phoneLaneView(lane) {
  if (!phoneViews.has(lane)) phoneViews.set(lane, laneView(lane, PHONE.w, PHONE.h));
  return phoneViews.get(lane);
}
/**
 * `pins` stand; `ghosts` have been knocked down already. `spot` is this bowler's place, `others` everyone else's;
 * `targetX` is where the aim points at `targetY`. The pins are drawn over the line, as they would hide it.
 */
export function phoneLane(lane, {pins = [], ghosts = [], spot, others = [], targetX = spot, targetY = LANE.headY, colour = '#ff8a4c', label = '', alley} = {}) {
  const {flat, pin: [body, stripe]} = alleyLook(alley);
  const view = phoneLaneView(lane), {at, reach} = view, half = lane.halfWidth, end = lane.deckEnd;
  const f = value => +value.toFixed(1);
  const strip = (cls, from, to, y0 = -0.35, y1 = end) => `<path class="${cls}" d="M${[at(from, y0), at(to, y0), at(to, y1), at(from, y1)].map(p => `${f(p.x)} ${f(p.y)}`).join('L')}Z"/>`;
  const back = at(-reach, end), right = at(reach, end), roof = Math.max(2, back.y - view.pinHeight * back.s * 1.12);
  const pin = (entry, cls) => { const p = at(entry.x, entry.y), high = view.pinHeight * p.s; return `<g class="${cls}" transform="translate(${f(p.x)} ${f(p.y)}) scale(${f(high)})"><path d="${PIN_PATH}"/><path class="pin-band" d="M-.07 -.7h.14v.06h-.14z"/></g>`; };
  const rows = [...pins.map(entry => [entry, 'pin-up']), ...ghosts.map(entry => [entry, 'pin-down'])].sort((a, b) => b[0].y - a[0].y);
  const start = spot === undefined ? undefined : at(spot, 0.12), target = at(targetX ?? 0, targetY), r = start ? Math.max(9, BALL_RADIUS * start.s * (view.wide ? 1.35 : 0.8)) : 0;
  return `<svg class="strike-phone-lane" style="--wood:${flat.wood};--deck:${flat.deck};--gutter:${flat.gutter};--pit:${flat.pit};--pin:${body};--band:${stripe}" viewBox="0 0 ${PHONE.w} ${PHONE.h}" role="img" aria-label="${label}">
    <path class="lane-pit" d="M${f(back.x)} ${f(back.y)}V${f(roof)}H${f(right.x)}V${f(back.y)}Z"/>
    ${strip('lane-gutter', -reach, reach)}${strip('lane-wood', -half, half)}${strip('lane-deck', -half, half, LANE.headY - 0.7, end)}
    ${lane.bumpers ? strip('lane-bumper', -half - 0.09, -half) + strip('lane-bumper', half, half + 0.09) : ''}
    ${start ? `<line class="aim-line" data-strike-aim-line x1="${f(start.x)}" y1="${f(start.y - r)}" x2="${f(target.x)}" y2="${f(target.y)}"/>
    <circle class="aim-tip" data-strike-aim-tip cx="${f(target.x)}" cy="${f(target.y)}" r="6"/>` : ''}
    <g class="lane-pins">${rows.map(([entry, cls]) => pin(entry, cls)).join('')}</g>
    ${others.map(x => { const p = at(x, 0.12); return `<circle class="other-spot" cx="${f(p.x)}" cy="${f(p.y - 8)}" r="6"/>`; }).join('')}
    ${start ? `<circle class="start-spot" cx="${f(start.x)}" cy="${f(start.y - r)}" r="${f(r)}" style="fill:${colour}"/>` : ''}
  </svg>`;
}
/** Where the aim line's tip is drawn when it points at `x` on the row at `targetY`. */
export const phoneAimX = (lane, x, targetY = LANE.headY) => phoneLaneView(lane).at(x, targetY).x;
