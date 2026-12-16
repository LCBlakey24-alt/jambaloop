// Over the Edge: the shared two-tier counter pusher (owner approval, 13 December 2026).
//
// One module, run by the server (which owns every result) and by the TV (which replays the server's stored drop
// for smooth animation and always ends on the server's recorded tray). Everything here is deterministic:
//  - fixed steps counted in whole ticks (TICK_HZ a second); the shelf's position comes from the tick number alone;
//  - the step loop uses only + − × ÷ and Math.sqrt (plus exact comparisons, Math.abs/min/max/floor), so a replay in
//    any browser gives bit-identical numbers;
//  - discs are visited in array order and pairs in a fixed grid order, so nothing depends on object or hash order.
//
// It is arcade physics, stated plainly in the rules: a top-down 2D model of discs on two tiers. Discs push each
// other but never stack. Tier 0 is the moving shelf's deck, tier 1 is the bed in front of it.
//  - The shelf slides forwards and back (a triangle wave). Counters on its deck ride with it; when it slides back,
//    the fixed back wall holds them, so a full deck creeps forwards and counters tip off its front edge onto the bed.
//  - The shelf's front face pushes the bed's counters towards the front edge. A counter whose centre passes the
//    front edge falls and scores for whoever's drop window it falls in. Past the side rails, a counter whose centre
//    passes a side edge drops into a gutter and scores for nobody.
//
// A tray is plain data ({tick, nextId, discs:[{id, kind, tier, x, y, vx, vy}]}) so it survives the sealed room
// handover unchanged, and it is frozen between drops: only runDrop advances it.

export const TICK_HZ = 60;
export const TRAY = Object.freeze({
  width: 100,
  backWall: 0,
  shelfFront: 26,   // front edge of the shelf deck (and its face) when fully back
  stroke: 14,       // how far the shelf slides forwards
  front: 76,        // the front edge of the bed: past it, a counter falls and scores
  railEnd: 62,      // side rails run from the back to here; in front of them are the side gutters
  shelfHeight: 6,   // for drawing: the deck's height above the bed
  radius: 5.2,
  lighthouseRadius: 6.4,
  period: 180,      // ticks for one full shelf cycle (three seconds)
});
// Every drop window runs two full shelf cycles, then up to four more seconds while anything is still sliding.
export const WINDOW_TICKS = 2 * TRAY.period;
export const EXTEND_TICKS = 4 * TICK_HZ;
// "Still moving": a counter sliding faster than this (tray units per tick) keeps the window open.
export const MOVING_SPEED = 0.02;
export const LIGHTHOUSE_POINTS = 15;

const FRICTION = 0.93;
const ITERATIONS = 2;
const RESTITUTION = 0.35;
const CELL = 14;
const COLUMNS = Math.ceil(TRAY.width / CELL) + 3;

// Four short copper slides, marked by shape, colour and number. `x` and `y` are the nominal landing point on the
// shelf deck; the server adds a small offset to each drop from its private seed.
export const CHUTES = Object.freeze([
  Object.freeze({id: 1, x: 20, y: 15, shape: 'circle', symbol: '●', colour: '#e8574a', name: 'Coral'}),
  Object.freeze({id: 2, x: 40, y: 15, shape: 'triangle', symbol: '▲', colour: '#f2b33d', name: 'Amber'}),
  Object.freeze({id: 3, x: 60, y: 15, shape: 'square', symbol: '■', colour: '#3fb8a7', name: 'Sea green'}),
  Object.freeze({id: 4, x: 80, y: 15, shape: 'star', symbol: '★', colour: '#6f8cf0', name: 'Harbour blue'}),
]);
export const LANDING_SPREAD = 3; // the largest offset either way, in tray units
export const LANDING_SPEED = 0.22; // a counter leaves the slide moving forwards at this speed (units per tick)

export const radiusOf = disc => disc.kind === 'lighthouse' ? TRAY.lighthouseRadius : TRAY.radius;

/** How far forward the shelf is (0 … stroke) at a tick: a triangle wave worked out from the whole tick number. */
export function shelfOffset(tick) {
  const period = TRAY.period;
  const half = period / 2;
  const phase = ((tick % period) + period) % period;
  return phase <= half ? TRAY.stroke * phase / half : TRAY.stroke * (period - phase) / half;
}
export const shelfFace = tick => TRAY.shelfFront + shelfOffset(tick);

/** A deep copy of a tray (plain data in, plain data out). */
export function copyTray(tray) {
  return {tick: tray.tick, nextId: tray.nextId, discs: tray.discs.map(disc => ({...disc}))};
}

function separate(a, b, first) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const reach = radiusOf(a) + radiusOf(b);
  const distanceSquared = dx * dx + dy * dy;
  if (distanceSquared >= reach * reach) return;
  let nx = 1, ny = 0, distance = Math.sqrt(distanceSquared);
  if (distance > 1e-9) { nx = dx / distance; ny = dy / distance; }
  else { distance = 0; nx = a.id < b.id ? 1 : -1; ny = 0; }
  const push = (reach - distance) / 2;
  a.x -= nx * push; a.y -= ny * push;
  b.x += nx * push; b.y += ny * push;
  if (!first) return;
  // A sliding counter knocks into a resting one: equal masses swap most of their speed along the line between them.
  const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (closing <= 0) return;
  const impulse = closing * (1 + RESTITUTION) / 2;
  a.vx -= impulse * nx; a.vy -= impulse * ny;
  b.vx += impulse * nx; b.vy += impulse * ny;
}

function walls(disc, face) {
  const r = radiusOf(disc);
  if (disc.tier === 0) {
    if (disc.y < TRAY.backWall + r) { disc.y = TRAY.backWall + r; if (disc.vy < 0) disc.vy = 0; }
  } else if (disc.y < face + r) { disc.y = face + r; if (disc.vy < 0) disc.vy = 0; }
  // The shelf deck has rails along both sides; the bed has them only as far as railEnd.
  if (disc.tier === 0 || disc.y < TRAY.railEnd) {
    if (disc.x < r) { disc.x = r; if (disc.vx < 0) disc.vx = 0; }
    if (disc.x > TRAY.width - r) { disc.x = TRAY.width - r; if (disc.vx > 0) disc.vx = 0; }
  }
}

function collide(discs, face) {
  // The grid is built once a step: nothing moves more than a fraction of a cell between iterations.
  const cells = new Map();
  for (let index = 0; index < discs.length; index++) {
    const disc = discs[index];
    const key = (Math.floor(disc.x / CELL) + 1) + COLUMNS * (Math.floor(disc.y / CELL) + 1);
    const list = cells.get(key);
    if (list) list.push(index); else cells.set(key, [index]);
  }
  for (let iteration = 0; iteration < ITERATIONS; iteration++) {
    for (let index = 0; index < discs.length; index++) {
      const disc = discs[index];
      const cx = Math.floor(disc.x / CELL) + 1;
      const cy = Math.floor(disc.y / CELL) + 1;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const list = cells.get((cx + ox) + COLUMNS * (cy + oy));
        if (!list) continue;
        for (const other of list) {
          if (other <= index) continue;
          const neighbour = discs[other];
          if (neighbour.tier === disc.tier) separate(disc, neighbour, iteration === 0);
        }
      }
    }
    for (const disc of discs) walls(disc, face);
  }
}

/**
 * Advance a tray by one fixed step, in place. Returns the counters that left the tray this step as
 * [{id, kind, where:'front'|'gutter', tick}].
 */
export function stepTray(tray) {
  const before = shelfOffset(tray.tick);
  tray.tick += 1;
  const after = shelfOffset(tray.tick);
  const ride = after - before;
  const face = TRAY.shelfFront + after;
  for (const disc of tray.discs) {
    if (disc.tier === 0) disc.y += ride;
    disc.x += disc.vx;
    disc.y += disc.vy;
    disc.vx *= FRICTION;
    disc.vy *= FRICTION;
    if (Math.abs(disc.vx) < 1e-4) disc.vx = 0;
    if (Math.abs(disc.vy) < 1e-4) disc.vy = 0;
  }
  collide(tray.discs, face);
  const gone = [];
  const kept = [];
  for (const disc of tray.discs) {
    // Off the front of the shelf deck: it drops to the bed where it is, still sliding a little.
    if (disc.tier === 0 && disc.y > face) { disc.tier = 1; if (disc.y < face + radiusOf(disc)) disc.y = face + radiusOf(disc); }
    if (disc.tier === 1 && disc.y > TRAY.front) { gone.push({id: disc.id, kind: disc.kind, where: 'front', tick: tray.tick, x: disc.x, y: disc.y}); continue; }
    if (disc.tier === 1 && disc.y >= TRAY.railEnd && (disc.x < 0 || disc.x > TRAY.width)) {
      gone.push({id: disc.id, kind: disc.kind, where: 'gutter', tick: tray.tick, x: disc.x, y: disc.y});
      continue;
    }
    kept.push(disc);
  }
  if (gone.length) tray.discs = kept;
  return gone;
}

export const trayMoving = tray => tray.discs.some(disc => Math.abs(disc.vx) + Math.abs(disc.vy) > MOVING_SPEED);

/** The counter a drop adds, at its landing point (already including any offset). */
export function landingDisc(tray, landing) {
  const face = shelfFace(tray.tick);
  return {id: tray.nextId, kind: 'counter', tier: landing.y > face ? 1 : 0, x: landing.x, y: landing.y, vx: 0, vy: LANDING_SPEED};
}

/**
 * One drop window, from a frozen tray. Returns the tray afterwards (frozen again: every speed set to zero),
 * every counter that left during the window, and how many ticks the window ran. The input tray is not changed.
 * `onStep(tray, tickWithinWindow)` lets the TV draw along the way; it must not change the tray.
 */
export function runDrop(start, landing, {onStep} = {}) {
  const tray = copyTray(start);
  tray.discs.push(landingDisc(tray, landing));
  tray.nextId += 1;
  const events = [];
  let ticks = 0;
  while (ticks < WINDOW_TICKS || (ticks < WINDOW_TICKS + EXTEND_TICKS && trayMoving(tray))) {
    for (const event of stepTray(tray)) events.push({...event, at: ticks + 1});
    ticks += 1;
    onStep?.(tray, ticks);
  }
  for (const disc of tray.discs) { disc.vx = 0; disc.vy = 0; }
  return {tray, events, ticks};
}

/** Points for the counters that fell over the front edge in a window. Gutters score nothing. */
export function scoreEvents(events) {
  let points = 0, counters = 0, lighthouse = false;
  for (const event of events) {
    if (event.where !== 'front') continue;
    if (event.kind === 'lighthouse') { lighthouse = true; points += LIGHTHOUSE_POINTS; }
    else { counters += 1; points += 1; }
  }
  return {points, counters, lighthouse};
}

/**
 * A replay that can be stepped at any frame rate and always reaches the same tray: the TV asks for the tray at
 * a tick and the replay steps forward to it (never back). `tickAt(ms)` turns elapsed time into a whole tick.
 */
export function createReplay(start, landing) {
  const tray = copyTray(start);
  tray.discs.push(landingDisc(tray, landing));
  tray.nextId += 1;
  const events = [];
  let ticks = 0;
  return {
    tray,
    events,
    get ticks() { return ticks; },
    advanceTo(target, limit = WINDOW_TICKS + EXTEND_TICKS) {
      while (ticks < Math.min(target, limit)) {
        for (const event of stepTray(tray)) events.push({...event, at: ticks + 1});
        ticks += 1;
      }
      return tray;
    },
  };
}
export const tickAt = ms => Math.max(0, Math.floor(ms * TICK_HZ / 1000));

/** A small seeded generator (the same as Marble Race's) for laying out the starting tray. Not for secrets. */
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296);
}

export const STARTING_COUNTERS = 70;

/**
 * The starting tray for a game: about seventy counters on the deck and bed and one gold Lighthouse token near the
 * middle of the bed, then pre-settled for three shelf cycles so every viewer sees the same steady tray. Anything that
 * falls while it settles is simply removed: nobody scores before the first drop.
 */
export function createTray(random) {
  const discs = [];
  let nextId = 1;
  const r = TRAY.radius;
  const lighthouse = {id: nextId++, kind: 'lighthouse', tier: 1, x: 42 + random() * 16, y: 50, vx: 0, vy: 0};
  discs.push(lighthouse);
  // Loose honeycomb rows with a little jitter, a few gaps left at random, and the Lighthouse's patch left clear.
  const rows = (tier, top, bottom, gaps) => {
    const pitch = 2 * r * 1.04;
    for (let row = 0, y = top + r; y <= bottom - r; row++, y += pitch * 0.87) {
      for (let x = r + (row % 2 ? pitch / 2 : 0); x <= TRAY.width - r; x += pitch) {
        const px = x + (random() - 0.5) * 1.2, py = y + (random() - 0.5) * 1.2;
        if (random() < gaps) continue;
        if (tier === 1 && (px - lighthouse.x) * (px - lighthouse.x) + (py - lighthouse.y) * (py - lighthouse.y) < (r + TRAY.lighthouseRadius) * (r + TRAY.lighthouseRadius)) continue;
        discs.push({id: nextId++, kind: 'counter', tier, x: px, y: py, vx: 0, vy: 0});
      }
    }
  };
  rows(0, TRAY.backWall, TRAY.shelfFront + 0.5 * r, 0.05);
  rows(1, TRAY.shelfFront, TRAY.front + 0.5 * r, 0.06);
  const tray = {tick: 0, nextId, discs};
  for (let tick = 0; tick < 4 * TRAY.period || (tick < 8 * TRAY.period && trayMoving(tray)); tick++) stepTray(tray);
  for (const disc of tray.discs) { disc.vx = 0; disc.vy = 0; }
  // The game's single Lighthouse token always starts on the tray.
  if (!tray.discs.some(disc => disc.kind === 'lighthouse')) tray.discs.push({...lighthouse, x: 50, y: 50});
  return tray;
}

/** The public view of a tray: rounded for drawing thumbnails (never used to re-run the simulation). */
export function trayPicture(tray) {
  return tray.discs.map(disc => [disc.kind === 'lighthouse' ? 1 : 0, disc.tier, Math.round(disc.x * 10) / 10, Math.round(disc.y * 10) / 10]);
}

/** Nominal landing area of a chute, and the counters near the front edge in front of it (for a phone hint). */
export function chuteNearEdge(tray, chute) {
  const from = chute.x - 10, to = chute.x + 10;
  return tray.discs.filter(disc => disc.tier === 1 && disc.x >= from && disc.x <= to && disc.y > TRAY.front - 14).length;
}

/**
 * Pot mode (owner request, 15 December 2026): a missed pot goes back onto the tray. Each counter (and the Lighthouse
 * token, placed first because it is the biggest) takes the free spot nearest the front edge of the bed, scanning a
 * fixed grid row by row from the front and from the middle outwards, so every server places them identically and
 * the next dropper has them waiting on the brink. A spot is free when the disc touches nothing on the bed and sits
 * clear of the shelf's face and of the front edge, so a frozen tray never moves by itself. If the bed is full the
 * shelf deck is tried the same way, and on a packed tray the roomiest spot on the deck is used. Returns the new tray (the input is not changed) and the ids
 * placed. Plain data in, plain data out; the TV and phones only ever draw the result.
 */
export function returnToTray(start, items) {
  const tray = copyTray(start);
  const placed = [];
  const ordered = [...items].sort((a, b) => (a.kind === 'lighthouse' ? 0 : 1) - (b.kind === 'lighthouse' ? 0 : 1));
  const face = shelfFace(tray.tick);
  const STEP = 1.5;
  const fits = (disc) => {
    const r = radiusOf(disc);
    if (disc.x < r + 0.5 || disc.x > TRAY.width - r - 0.5) return false;
    if (disc.tier === 1 && (disc.y - r < face + 0.25 || disc.y + r > TRAY.front - 0.25)) return false;
    if (disc.tier === 0 && (disc.y - r < TRAY.backWall || disc.y + r > face - 0.25)) return false;
    return tray.discs.every(other => other.tier !== disc.tier || (other.x - disc.x) * (other.x - disc.x) + (other.y - disc.y) * (other.y - disc.y) >= (radiusOf(other) + r) * (radiusOf(other) + r));
  };
  const columns = [];
  for (let k = 0; TRAY.width / 2 - k * STEP >= 0; k++) { columns.push(TRAY.width / 2 + k * STEP); if (k) columns.push(TRAY.width / 2 - k * STEP); }
  for (const item of ordered) {
    const disc = {id: item.id, kind: item.kind === 'lighthouse' ? 'lighthouse' : 'counter', tier: 1, x: 0, y: 0, vx: 0, vy: 0};
    const r = radiusOf(disc);
    let found = false;
    for (const tier of [1, 0]) {
      const top = tier === 1 ? TRAY.front - r - 0.25 : face - r - 0.25;
      const bottom = tier === 1 ? face + r + 0.25 : TRAY.backWall + r;
      for (let y = top; y >= bottom && !found; y -= STEP) {
        for (const x of columns) {
          disc.tier = tier; disc.x = x; disc.y = y;
          if (fits(disc)) { found = true; break; }
        }
      }
      if (found) break;
    }
    if (!found) {
      // A packed tray: the roomiest spot on the deck, even if it touches a neighbour. The next drop's first step
      // eases them apart, so the counter is never lost.
      let best = -Infinity, bx = 0, by = 0;
      for (let y = face - r - 0.25; y >= TRAY.backWall + r; y -= STEP) for (const x of columns) {
        if (x < r + 0.5 || x > TRAY.width - r - 0.5) continue;
        let room = Infinity;
        for (const other of tray.discs) if (other.tier === 0) room = Math.min(room, Math.sqrt((other.x - x) * (other.x - x) + (other.y - y) * (other.y - y)) - radiusOf(other) - r);
        if (room > best) { best = room; bx = x; by = y; }
      }
      disc.tier = 0; disc.x = bx; disc.y = by;
    }
    tray.discs.push(disc);
    placed.push(disc.id);
  }
  return {tray, placed};
}
