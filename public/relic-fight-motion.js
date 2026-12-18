// Relic Riot fights: the timeline. Built from the look test (prototypes/relic-riot-fights/motion.js) for the real TV.
// Every frame is a pure function of the clock and of fights the server has already settled (relic-fight-events.js):
// who is hit, for how much, blocked or knocked out all comes from the public event. Nothing here decides an outcome,
// and nothing here touches the DOM, so the unit tests can step through a fight in Node.
import {TRAVELS} from './relic-fight-events.js';

// Seconds: when the blow lands (hit) and how long the whole move takes (len). All between 1.3 and 2.7 seconds.
export const TIMING = Object.freeze({
  strike:{hit:.95, len:2.2}, jab:{hit:.56, len:1.55}, lunge:{hit:1.05, len:2.55}, bolt:{hit:1.1, len:2.0},
  slam:{hit:1.05, len:2.45}, steal:{hit:1.0, len:2.5}, pinch:{hit:.95, len:2.25}, chains:{hit:1.3, len:2.65},
  sides:{hit:.85, len:1.9}, support:{hit:.95, len:2.05}, self:{hit:.5, len:1.3}, storm:{hit:1.0, len:2.3},
});
const MELEE = {
  strike:{go:[0, .55], hops:2, hopH:.26, wind:[.55, .8], swing:[.8, .95], back:[1.3, 1.95], stand:1.3, reach:.3, leanBack:.3, leanFwd:.55},
  jab:{go:[0, .36], hops:1, hopH:.2, wind:[.36, .44], swing:[.44, .56], back:[.8, 1.3], stand:1.25, reach:.35, leanBack:.15, leanFwd:.45},
  lunge:{go:[0, .45], hops:3, hopH:.13, wind:[.45, .8], swing:[.8, 1.05], back:[1.65, 2.3], stand:2.0, reach:1.1, leanBack:.35, leanFwd:.7, leap:.75},
  steal:{go:[0, .6], hops:3, hopH:.1, crouch:.9, wind:[.6, .85], swing:[.85, 1.0], back:[1.55, 2.25], stand:1.3, reach:.3, leanBack:.2, leanFwd:.5},
  pinch:{go:[0, .55], hops:3, hopH:.1, crouch:.9, wind:[.55, .8], swing:[.8, .95], back:[1.4, 2.0], stand:1.3, reach:.3, leanBack:.2, leanFwd:.45},
  chains:{go:[0, .7], glide:true, wind:[.7, 1.1], swing:[1.15, 1.3], back:[1.75, 2.4], stand:1.35, reach:.3, leanBack:.3, leanFwd:.5},
  support:{go:[0, .55], hops:2, hopH:.22, wind:[.55, .75], swing:[.75, .95], back:[1.25, 1.8], stand:1.3, reach:.12, leanBack:.05, leanFwd:.25},
};
// What the projectile or wave looks like for a card, and its colour.
const STYLE = {wand:['spark', '#c9a6ff'], vanish:['spark', '#c9a6ff'], marsh:['wisp', '#d8f59a'], cushion:['gust', '#cfe6ff'], splat:['glob', '#7fe0c3'],
  flash:['light', '#fff0a4'], stomp:['quake', '#d9c08a'], flutter:['dust', '#e6cdb8'], skip:['stones', '#b7b3c9']};
/** Badges stay up this long after they appear, as the classic TV keeps its change badges a moment. */
export const BADGE_SECONDS = 1.9;
/** Reduced motion: each play is three still pictures (Before, The hit, After), held this long. */
export const STILL_SECONDS = 1.25;
/** The standee is an arch 1.3 wide and 1.75 tall (arena units); its face picture is 520 × 700 (400 px a unit). */
export const STANDEE = Object.freeze({w:1.3, h:1.75, r:.65, px:400});

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (r, a, b) => clamp((r - a) / (b - a));
const ease = u => u * u * (3 - 2 * u);
const out = u => 1 - (1 - u) * (1 - u);
const bump = (r, a, peak, b) => r <= a || r >= b ? 0 : r < peak ? ease((r - a) / (peak - a)) : 1 - ease((r - peak) / (b - peak));
const lerp = (a, b, u) => a + (b - a) * u;
const unit = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1; return {x:dx / d, z:dz / d, d}; };

/**
 * Seats stand in a shallow crescent across the back of the arena, in table order from left to right, so no figure
 * hides another and every fight happens on the open floor in front of them, facing the TV.
 */
export function layoutSeats(seats) {
  const n = seats.length;
  const spacing = 1.6;
  const rx = Math.max(2.6, spacing / 2 * (n - 1));
  const rz = .32 * rx + .7;
  const pos = {};
  seats.forEach((seat, i) => {
    const x = n === 1 ? 0 : -rx + 2 * rx * i / (n - 1);
    pos[seat.id] = {x, z:-rz * Math.sqrt(Math.max(0, 1 - (x / (rx * 1.18)) ** 2)) + .2};
  });
  return {pos, rx, rz, spacing:n > 1 ? 2 * rx / (n - 1) : rx};
}

/**
 * Where an attacker stands to hit a target: in front of the target (towards the TV), a little to the attacker's
 * side. The look test stood further to the side, which on 7 to 8 player tables put the attacker over the next figure
 * along; here the sideways step is capped at a third of the gap between figures, and the rest goes forwards.
 */
export function standPoint(home, target, dist, spacing = 1.6) {
  const side = Math.sign(home.x - target.x) || 1;
  const lateral = Math.min(.55, spacing * .34) * side;
  const forward = Math.sqrt(Math.max(.2, dist * dist - lateral * lateral));
  return {x:target.x + lateral, z:target.z + forward};
}

/** Puts fights on the clock from `now`, one after another. */
export function scheduleSteps(steps, now, gap = .35) {
  let t = now;
  return steps.map(step => {
    const move = step.fight.move;
    const timing = TIMING[move] ?? TIMING.self;
    const scheduled = {...step, move, t0:t, hit:t + timing.hit, end:t + timing.len, style:step.fight.card ? STYLE[step.fight.card.key] ?? null : null};
    t += timing.len + gap;
    return scheduled;
  });
}

/** Reduced motion: three stills per fight, no movement at all. */
export function scheduleStills(steps, now) {
  let t = now;
  return steps.map(step => {
    const timing = TIMING[step.fight.move] ?? TIMING.self;
    const stills = [{index:0, start:t, at:.01}, {index:1, start:t + STILL_SECONDS, at:timing.hit + (step.fight.move === 'chains' ? .05 : .12)},
      {index:2, start:t + 2 * STILL_SECONDS, at:timing.len - .01}];
    const scheduled = {...step, move:step.fight.move, stills, t0:t, hit:t + STILL_SECONDS, end:t + 3 * STILL_SECONDS,
      style:step.fight.card ? STYLE[step.fight.card.key] ?? null : null};
    t += 3 * STILL_SECONDS + .25;
    return scheduled;
  });
}

/** The time when everything scheduled is over (badges included). */
export const settledAt = steps => steps.length ? steps.at(-1).end + BADGE_SECONDS * .4 : 0;

/**
 * Everything needed to draw time T: figures, effects, badges, numbers and camera.
 * scene: {seats, pos, spacing, rx, current: seat stats from the server now, active: id or null, steps}.
 * With reduced motion a scheduled step carries `stills`; the frame shows the still that is due, frozen.
 */
export function frameAt(scene, T) {
  const figs = {};
  for (const seat of scene.seats) {
    const p = scene.pos[seat.id];
    figs[seat.id] = {id:seat.id, hero:seat.heroId, x:p.x, z:p.z, y:0, dir:{x:0, z:1}, turn:0, lean:0, leanDir:{x:0, z:1}, squash:1, alpha:1, flash:0, grey:0, cast:false};
  }
  const effects = [], badges = [];
  const camera = {fx:0, fz:0, zoom:1, shake:0};
  const world = {darken:0, flash:0};
  let current = null, still = null, local = 0;
  for (const step of scene.steps) if (step.t0 <= T && T < step.end) current = step;
  // The numbers: the server's, except that during a fight the plates show the "before" numbers until the hit lands.
  let stats = scene.current;
  if (current) {
    if (current.stills) {
      for (const item of current.stills) if (item.start <= T) still = item;
      local = still.at;
    } else local = T - current.t0;
    const timing = TIMING[current.move] ?? TIMING.self;
    stats = local + .04 < timing.hit ? current.before : current.after;
  }
  const byId = new Map(stats.map(seat => [seat.id, seat]));
  // Knocked-out characters stay down, except the one the current fight is knocking out (it falls during the fight).
  for (const seat of scene.seats) {
    const st = byId.get(seat.id);
    const falling = current && current.fight.knockedOut.includes(seat.id);
    if (st?.eliminated && !falling) Object.assign(figs[seat.id], restingKo(scene.pos[seat.id]));
  }
  if (current) animateStep(scene, current, local, figs, effects, badges, camera, world);
  // Badges of a fight that has just finished stay up a moment.
  for (const step of scene.steps) {
    if (step === current || T < step.end) continue;
    const age = T - step.end;
    if (age < .6 && !step.stills) stepBadges(step, badges, (TIMING[step.move] ?? TIMING.self).len + age);
  }
  if (current?.stills) { camera.shake = 0; world.flash = 0; camera.zoom = 1; camera.fx = 0; camera.fz = 0; }
  const active = scene.active && !byId.get(scene.active)?.eliminated ? scene.active : null;
  if (active && figs[active] && !(current && current.fight.actor === active)) figs[active].cast = true;
  return {figs, effects, badges, stats, camera, world, current, still, local, active, T};
}

// A knocked-out figure falls backwards, away from the floor where the fights happen, and lies there greyed. (The
// look test laid it on the floor in front, where an attacker on a crowded table could stand on it.)
const restingKo = pos => ({lean:1.32, leanDir:{x:pos.x > 0 ? .25 : -.25, z:-1}, grey:1, z:pos.z - .3, alpha:.92});

function stepBadges(step, badges, r) {
  const timing = TIMING[step.move] ?? TIMING.self;
  const h = timing.hit;
  for (const badge of step.fight.badges) {
    const effect = step.fight.effects[badge.id] ?? {};
    let at = badge.late ? h + .15 : h;
    if (step.move === 'chains' && badge.text.startsWith('◇ −') && effect.shieldLost) at = h - .35;
    if (step.move === 'steal' && badge.text.startsWith('◇ +')) at = h + .55;
    if (badge.kind === 'again') at = timing.len - .55;
    if (step.stills) at = Math.min(at, h + .1);
    if (r >= at && r < at + BADGE_SECONDS) badges.push({id:badge.id, text:badge.text, kind:badge.kind, age:r - at});
  }
}

function animateStep(scene, step, r, figs, effects, badges, camera, world) {
  const timing = TIMING[step.move] ?? TIMING.self;
  const h = timing.hit, len = timing.len;
  const fight = step.fight;
  stepBadges(step, badges, r);
  const actor = fight.actor && figs[fight.actor];
  const home = fight.actor && scene.pos[fight.actor];
  const first = fight.targets[0] && scene.pos[fight.targets[0]];
  if (actor) actor.cast = r < len - .15;
  // The camera leans a little towards the action and back.
  if (home) {
    const mid = first && step.move !== 'sides' ? {x:(home.x + first.x) / 2, z:(home.z + first.z) / 2} : home;
    const w = bump(r, 0, .55, len);
    camera.fx = mid.x * .3 * w; camera.fz = mid.z * .25 * w; camera.zoom = 1 + .06 * w;
  }
  const move = step.move;
  if (MELEE[move] && actor && first) melee(scene, step, r, h, MELEE[move], actor, home, first, figs, effects);
  else if (move === 'bolt' && actor && first) bolt(step, r, h, actor, home, first, effects);
  else if (move === 'slam' && actor && first) slam(scene, step, r, h, actor, home, first, effects, camera);
  else if (move === 'sides' && actor) sides(scene, step, r, h, actor, home, effects, camera, world);
  else if (move === 'storm') storm(scene, step, r, h, len, effects, world, camera);
  else if (actor) self(r, actor);
  // Each player the play reached reacts to what actually happened to them.
  for (const id of Object.keys(fight.effects)) {
    const fig = figs[id];
    if (!fig) continue;
    const pos = scene.pos[id];
    const from = move === 'storm' || !home || id === fight.actor ? null
      : MELEE[move] ? standPoint(home, pos, MELEE[move].stand, scene.spacing) : move === 'slam' ? standPoint(home, pos, 1.05, scene.spacing) : home;
    react(step, r, h, fig, pos, from, fight.effects[id], effects, camera, world);
  }
}

// ---------- Moves ----------
function melee(scene, step, r, h, m, fig, home, target, figs, effects) {
  const fight = step.fight;
  const stand = standPoint(home, target, m.stand, scene.spacing);
  const u = unit(stand, target), w = unit(home, stand);
  const effect = fight.effects[fight.targets[0]] ?? {};
  const guard = fight.guards[fight.targets[0]];
  const dodge = guard === 'dodge', walled = guard && !dodge;
  const go = seg(r, ...m.go), back = seg(r, ...m.back);
  const travel = go < 1 ? ease(go) : 1 - ease(back);
  let x = lerp(home.x, stand.x, travel), z = lerp(home.z, stand.z, travel), y = 0;
  const moving = go < 1 ? go : back;
  if (m.glide) y = .18 * Math.sin(Math.PI * clamp(go < 1 ? go : back)) + .06 * Math.sin(r * 9);
  else if ((go > 0 && go < 1) || (back > 0 && back < 1)) y = m.hopH * Math.abs(Math.sin(Math.PI * m.hops * moving));
  fig.dir = back > 0 ? {x:-w.x, z:-w.z} : go < 1 ? {x:w.x, z:w.z} : {x:u.x, z:u.z};
  fig.turn = go < 1 ? ease(seg(r, 0, .15)) : back > 0 ? 1 - ease(seg(r, m.back[1] - .25, m.back[1])) : .55;
  if (back > 0 && back < 1) fig.turn = 1;
  // Wind up, swing, follow through.
  const wind = ease(seg(r, ...m.wind)), swing = out(seg(r, ...m.swing));
  const settle = ease(seg(r, m.swing[1], m.swing[1] + .4));
  let lean = -m.leanBack * wind * (1 - swing) + m.leanFwd * swing * (1 - settle);
  let reach = m.reach * swing * (1 - settle);
  if (dodge) { reach += .55 * swing * (1 - settle); lean += .2 * swing * (1 - settle); }
  if (walled) { reach -= .45 * bump(r, h, h + .1, h + .55); lean -= .45 * bump(r, h, h + .08, h + .5); }
  if (m.leap) y += m.leap * Math.sin(Math.PI * seg(r, m.swing[0] - .1, m.swing[1]));
  x += u.x * reach; z += u.z * reach;
  if (m.crouch && go > 0 && back < 1) fig.squash = lerp(1, m.crouch, ease(seg(r, 0, .2)) * (1 - ease(seg(r, m.back[0], m.back[0] + .3))));
  fig.squash *= 1 - .07 * wind * (1 - swing);
  Object.assign(fig, {x, z, y, lean, leanDir:{x:u.x, z:u.z}});
  const colour = scene.colours?.[fig.hero] ?? '#eecb85';
  const sw = bump(r, m.swing[0], m.swing[1], m.swing[1] + .2);
  if (sw > 0 && step.move !== 'support') effects.push({type:'glow', p:[x + u.x * .7, 1.05, z + u.z * .7], s:.9 + .5 * sw, o:.55 * sw, c:colour});
  if (step.move === 'lunge') {
    for (let i = 0; i < 4; i++) {
      const rr = r - (i + 1) * .06;
      const k = out(seg(rr, m.swing[0], m.swing[1]));
      if (rr > m.swing[0] && rr < h + .2) effects.push({type:'glow', p:[lerp(stand.x, x, k) - u.x * .3 * i, 1.0 + .3 * Math.sin(Math.PI * k), lerp(stand.z, z, k) - u.z * .3 * i], s:.7 - i * .1, o:.5 - i * .1, c:'#fff0a4'});
    }
    dust(effects, x, z, r, h + .02);
  }
  if (step.move === 'chains') {
    const spin = bump(r, m.wind[0] - .2, m.wind[1], m.swing[1] + .15);
    if (spin > 0) effects.push({type:'chain', p:[x, 1.0, z], s:1.6 * spin + .2, o:spin, rot:r * 9});
  }
  if (step.move === 'steal') {
    const lost = Math.min(5, effect.shieldLost ?? 0);
    for (let i = 0; i < lost; i++) {
      const k = seg(r, h + .05 + i * .07, h + .6 + i * .07);
      if (k <= 0 || k >= 1) continue;
      const kk = ease(k);
      effects.push({type:'token', p:[lerp(target.x, x, kk), 1.4 + .9 * Math.sin(Math.PI * kk), lerp(target.z, z, kk)], s:.32, o:1, rot:r * 6 + i});
    }
  }
  if (step.move === 'pinch') {
    // A face-down card back floats over: which card it was is never shown.
    const drawn = Math.min(2, fight.effects[fight.actor]?.drawn ?? 0);
    for (let i = 0; i < drawn; i++) {
      const k = seg(r, h + .25, h + .75);
      if (k > 0 && k < 1) effects.push({type:'card', p:[x - u.x * .2, .5 + 1.0 * ease(k), z - u.z * .2], s:.45, o:1 - seg(k, .75, 1), rot:.2, spin:0});
    }
  }
  if (step.move === 'support') {
    const k = seg(r, h - .05, h + .45);
    const friend = fight.effects[fight.targets[0]] ?? {};
    if (k > 0 && k < 1) effects.push({type:friend.healed ? 'heart' : 'token', p:[lerp(x, target.x, ease(k)), 1.2 + .5 * Math.sin(Math.PI * k), lerp(z, target.z, ease(k))], s:.34, o:1, rot:r * 4});
  }
}

function dust(effects, x, z, r, at) {
  const k = seg(r, at, at + .55);
  if (k > 0 && k < 1) for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + .4;
    effects.push({type:'dust', p:[x + Math.cos(a) * .5 * out(k), .15 + .25 * k, z + Math.sin(a) * .35 * out(k)], s:.5 + .6 * k, o:.55 * (1 - k)});
  }
}

function bolt(step, r, h, fig, home, target, effects) {
  const u = unit(home, target);
  const step1 = ease(seg(r, 0, .3)) * (1 - ease(seg(r, h + .25, h + .65)));
  const x = home.x + u.x * .6 * step1, z = home.z + u.z * .6 * step1;
  const wind = ease(seg(r, .3, .55)), cast = out(seg(r, .55, .67)), rest = ease(seg(r, .67, 1.0));
  fig.x = x; fig.z = z;
  fig.y = .18 * Math.abs(Math.sin(Math.PI * seg(r, 0, .3))) + .12 * bump(r, .45, .6, .8);
  fig.lean = -.3 * wind * (1 - cast) + .35 * cast * (1 - rest);
  fig.leanDir = {x:u.x, z:u.z};
  fig.dir = {x:u.x, z:u.z};
  fig.turn = .55 * bump(r, 0, .3, h + .6);
  const [kind, colour] = step.style ?? ['spark', '#fff0a4'];
  const charge = bump(r, .3, .62, .72);
  if (charge > 0) effects.push({type:'glow', p:[x + u.x * .45, 1.25, z + u.z * .45], s:.4 + .5 * charge, o:charge, c:colour});
  const k = seg(r, .67, h);
  const arcH = kind === 'gust' ? .25 : .7;
  const at = q => [lerp(x + u.x * .5, target.x - u.x * .25, q), lerp(1.25, 1.0, q) + arcH * Math.sin(Math.PI * q), lerp(z + u.z * .5, target.z - u.z * .25, q)];
  if (k > 0 && k < 1) {
    effects.push({type:'bolt', p:at(k), s:kind === 'gust' ? .9 : .55, o:1, c:colour, kind});
    for (let i = 1; i <= 4; i++) { const q = k - i * .07; if (q > 0) effects.push({type:'glow', p:at(q), s:(kind === 'gust' ? .75 : .45) - i * .07, o:.55 - i * .11, c:colour}); }
  }
}

function slam(scene, step, r, h, fig, home, target, effects, camera) {
  const stand = standPoint(home, target, 1.05, scene.spacing);
  const u = unit(stand, target), w = unit(home, stand);
  const crouch = bump(r, 0, .22, .32);
  const leap = seg(r, .27, h), back = seg(r, h + .45, h + 1.05);
  const k = leap < 1 ? ease(leap) : 1 - ease(back);
  const peak = step.fight.card?.key === 'dive' ? 2.3 : 1.7;
  let y = 0;
  if (leap > 0 && leap < 1) y = peak * Math.sin(Math.PI * leap) * (1 - .15 * leap);
  if (back > 0 && back < 1) y = .7 * Math.sin(Math.PI * back);
  Object.assign(fig, {x:lerp(home.x, stand.x, k), z:lerp(home.z, stand.z, k), y, dir:back > 0 ? {x:-w.x, z:-w.z} : {x:w.x, z:w.z}, leanDir:{x:u.x, z:u.z}});
  fig.turn = leap > 0 && back < 1 ? .9 : .9 * bump(r, 0, .2, .4);
  fig.lean = -.25 * crouch + (leap > .45 && leap < 1 ? .55 * seg(leap, .45, 1) : 0) + .55 * (1 - ease(seg(r, h, h + .35))) * (r >= h ? 1 : 0);
  fig.squash = 1 - .15 * crouch - .2 * bump(r, h - .02, h + .05, h + .3);
  if (step.fight.card?.key === 'landslide') {
    // Boulder Bob carries his shield into the hit: it glows on the way down.
    const glow = bump(r, .2, h - .1, h + .1);
    if (glow > 0) effects.push({type:'glow', p:[fig.x, 1.0 + y, fig.z], s:1.4, o:.5 * glow, c:'#9fd3f0'});
  }
  const ring = seg(r, h, h + .5);
  if (ring > 0 && ring < 1) effects.push({type:'ring', p:[stand.x + u.x * .5, .03, stand.z + u.z * .5], s:.6 + 2.4 * out(ring), o:.8 * (1 - ring), c:'#eecb85'});
  dust(effects, stand.x + u.x * .4, stand.z + u.z * .4, r, h);
  camera.shake = Math.max(camera.shake, .14 * Math.exp(-(r - h) * 7) * (r >= h ? 1 : 0));
}

function sides(scene, step, r, h, fig, home, effects, camera, world) {
  const up = seg(r, 0, .6);
  fig.y = .85 * Math.sin(Math.PI * up) * (up < 1 ? 1 : 0);
  fig.squash = 1 - .12 * bump(r, 0, .08, .16) - .2 * bump(r, .58, .64, .85);
  fig.turn = 0;
  const [kind, colour] = step.style ?? ['quake', '#d9c08a'];
  for (const id of step.fight.targets) {
    const to = scene.pos[id];
    if (!to) continue;
    const k = seg(r, .6, h);
    if (k > 0 && k < 1) {
      const p = [lerp(home.x, to.x, k), kind === 'light' ? 1.1 : kind === 'stones' ? .25 + .45 * Math.abs(Math.sin(Math.PI * 3 * k)) : .2, lerp(home.z, to.z, k)];
      effects.push({type:kind === 'quake' ? 'ring' : 'bolt', p, s:kind === 'quake' ? .8 : .6, o:1, c:colour, kind});
      if (kind !== 'stones') effects.push({type:'glow', p:[lerp(home.x, to.x, k * .85), p[1], lerp(home.z, to.z, k * .85)], s:.55, o:.5, c:colour});
    }
  }
  const wave = seg(r, .6, 1.1);
  if (wave > 0 && wave < 1) effects.push({type:'ring', p:[home.x, .03, home.z], s:.5 + 2.6 * out(wave), o:.85 * (1 - wave), c:colour});
  if (kind === 'light') world.flash = Math.max(world.flash, .35 * bump(r, .58, .64, .9));
  if (kind === 'quake') camera.shake = Math.max(camera.shake, .08 * Math.exp(-(r - .6) * 8) * (r >= .6 ? 1 : 0));
}

function self(r, fig) {
  fig.y = .35 * Math.sin(Math.PI * seg(r, .08, .45));
  fig.squash = 1 - .12 * bump(r, .42, .48, .65);
}

function storm(scene, step, r, h, len, effects, world, camera) {
  const gather = ease(seg(r, 0, .8)) * (1 - ease(seg(r, len - .6, len)));
  world.darken = .55 * gather;
  const span = Math.max(4.5, scene.rx + 1.5);
  for (let i = 0; i < 5; i++) effects.push({type:'cloud', p:[-span + i * span / 2 + Math.sin(r * .8 + i) * .4, 4.1 + (i % 2) * .4, -.6 + (i % 3) * .5], s:3.2 + (i % 2) * .6, o:.9 * gather});
  for (const id of step.fight.targets) {
    const p = scene.pos[id];
    const z = bump(r, h - .03, h, h + .25);
    if (p && z > 0 && !(step.before.find(s => s.id === id)?.eliminated)) effects.push({type:'zap', p:[p.x, 2.4, p.z], s:2.6, o:z});
  }
  world.flash = Math.max(world.flash, .3 * bump(r, h - .02, h + .02, h + .2));
  camera.shake = Math.max(camera.shake, .06 * Math.exp(-(r - h) * 6) * (r >= h ? 1 : 0));
}

/** One player's reaction to what the play really did to them. */
function react(step, r, h, fig, pos, from, e, effects, camera, world) {
  const fight = step.fight;
  const u = from ? unit(from, pos) : {x:0, z:-1, d:1};
  const before = step.before.find(s => s.id === fig.id) ?? {};
  const knockedOut = fight.knockedOut.includes(fig.id);
  if (e.shieldLost && step.move === 'chains') {
    const b = h - .35;
    const show = bump(r, b - .3, b - .1, b + .02);
    if (show > 0) effects.push({type:'bubble', p:[pos.x, .95, pos.z], s:1.1, o:show});
    const k = seg(r, b, b + .55);
    if (k > 0 && k < 1) for (let i = 0; i < 9; i++) {
      const a = i * .7;
      effects.push({type:'shard', p:[pos.x + Math.cos(a) * (.9 + 1.4 * out(k)), .95 + Math.sin(a * 1.7) * .9 + (-1.6 * k * k), pos.z + Math.sin(a) * (.5 + .9 * out(k))], s:.16, o:1 - k, rot:r * 8 + i});
    }
  }
  if (e.shieldLost && step.move === 'steal') {
    const show = bump(r, h - .25, h - .05, h + .15);
    if (show > 0) effects.push({type:'bubble', p:[pos.x, .95, pos.z], s:1.05, o:show * .8});
  }
  if (e.guarded) {
    const style = fight.guards[fig.id] ?? 'wall';
    if (style === 'dodge') {
      // Whoops slips aside: the game's guard, shown as a dodge.
      const k = bump(r, h - .38, h - .1, h + .55);
      let side = {x:-u.z, z:u.x};
      if (from && side.x * (pos.x - from.x) < 0) side = {x:u.z, z:-u.x};
      const slip = {x:side.x * .75 + u.x * .65, z:side.z * .75 + u.z * .65};
      fig.x += slip.x * .9 * k; fig.z += slip.z * .9 * k;
      fig.alpha = 1 - .62 * k;
      fig.y += .15 * k;
      fig.dir = side; fig.turn = .7 * k; fig.lean = -.15 * k; fig.leanDir = {x:u.x, z:u.z};
    } else {
      const k = bump(r, h - .38, h - .15, h + .7);
      if (k > 0) effects.push({type:style === 'lamp' ? 'glow' : 'wall', p:[pos.x - u.x * .6, style === 'lamp' ? 1.0 : -1.7 + 1.7 * ease(seg(r, h - .38, h - .15)) - 1.7 * ease(seg(r, h + .45, h + .7)), pos.z - u.z * .6], s:style === 'lamp' ? 2.2 : 1, o:k, c:'#fff0a4', face:{x:-u.x, z:-u.z}});
      const spark = seg(r, h, h + .3);
      if (spark > 0 && spark < 1) effects.push({type:'burst', p:[pos.x - u.x * .7, 1.1, pos.z - u.z * .7], s:.5 + .7 * spark, o:1 - spark, c:'#9fd3f0'});
    }
  }
  const pierce = e.hit !== undefined && !e.guarded && !e.blocked && before.shield > 0 && !e.shieldLost && from;
  if (e.blocked || pierce) {
    const show = bump(r, h - .22, h, h + (pierce ? .25 : .5));
    if (show > 0) effects.push({type:'bubble', p:[pos.x, .95, pos.z], s:1.12 + .08 * bump(r, h, h + .06, h + .3), o:show * (pierce ? .55 : 1), crack:e.damage > 0 && !pierce});
  }
  if (e.openingPrevented) {
    const show = bump(r, h - .1, h + .05, h + .7);
    if (show > 0) {
      effects.push({type:'ring', p:[pos.x, .04, pos.z], s:1.3, o:show, c:'#eecb85'});
      effects.push({type:'glow', p:[pos.x, 1.0, pos.z], s:2.0, o:.45 * show, c:'#ffe4a8'});
    }
  }
  if (e.damage) {
    const heavy = e.damage >= 4;
    const push = (heavy ? .75 : .16 + .07 * e.damage) * out(seg(r, h, h + .14)) * (1 - ease(seg(r, h + (heavy ? .7 : .3), h + (heavy ? 1.2 : .7))));
    fig.x += u.x * push; fig.z += u.z * push;
    fig.lean += -(.34 + .05 * e.damage) * bump(r, h, h + .07, h + (heavy ? .7 : .45));
    fig.leanDir = {x:u.x, z:u.z};
    if (heavy) fig.y += .35 * Math.sin(Math.PI * seg(r, h, h + .4));
    fig.flash = Math.max(fig.flash, 1 - seg(r, h, h + .28)) * (r >= h ? 1 : 0);
    const b = seg(r, h, h + .38);
    if (b > 0 && b < 1 && from) effects.push({type:'burst', p:[pos.x - u.x * .45 + .25, 1.35, pos.z - u.z * .45], s:(heavy ? .6 : .4) + (heavy ? 1.0 : .6) * out(b), o:.9 * (1 - b * b), c:'#ffd6a8'});
    if (b > 0 && b < 1 && !from) effects.push({type:'burst', p:[pos.x, 1.4, pos.z], s:.5 + .7 * out(b), o:1 - b, c:'#d9d2ff'});
    if (heavy) {
      camera.shake = Math.max(camera.shake, .16 * Math.exp(-(r - h) * 6) * (r >= h ? 1 : 0));
      world.flash = Math.max(world.flash, .22 * bump(r, h - .01, h + .02, h + .15));
      const ring = seg(r, h, h + .45);
      if (ring > 0 && ring < 1) effects.push({type:'ring', p:[pos.x, .03, pos.z], s:.6 + 2 * out(ring), o:.7 * (1 - ring), c:'#ffd6a8'});
    }
  } else if (e.hit !== undefined && !e.guarded && from) {
    // Fully soaked by shield or the first-lap limit: a nudge, no flash.
    fig.lean += -.12 * bump(r, h, h + .06, h + .35); fig.leanDir = {x:u.x, z:u.z};
  }
  if (e.discarded) {
    const vanish = fight.card?.key === 'vanish';
    for (let i = 0; i < Math.min(3, e.discarded); i++) {
      const k = seg(r, h + i * .08, h + (vanish ? .45 : .85) + i * .08);
      if (k <= 0 || k >= 1) continue;
      const a = (i - (e.discarded - 1) / 2) * .9;
      const side = {x:-u.z, z:u.x};
      // Card backs only: which cards were lost is never shown, just how many (as in the public event).
      effects.push({type:'card', p:[pos.x + side.x * a * out(k) + u.x * .5 * k, 1.35 + 1.0 * Math.sin(Math.PI * k * .8) - (vanish ? 0 : 1.2 * k * k), pos.z + side.z * a * out(k) + u.z * .5 * k], s:.42, o:vanish ? 1 - k * k : 1 - seg(k, .8, 1), rot:a * .6 + k * 5, spin:k * 6});
      if (vanish && k > .55) effects.push({type:'glow', p:[pos.x + side.x * a, 1.6, pos.z + side.z * a], s:.7, o:(1 - k) * 2, c:'#c9a6ff'});
    }
  }
  if (e.healed) {
    for (let i = 0; i < 2; i++) {
      const k = seg(r, h + .12 + i * .15, h + .8 + i * .15);
      if (k > 0 && k < 1) effects.push({type:'heart', p:[fig.x + (i ? .35 : -.3), 1.5 + 1.0 * k, fig.z + .2], s:.36, o:1 - k * k});
    }
  }
  if (e.shieldGained && step.move !== 'steal') {
    const k = seg(r, h, h + .7);
    if (k > 0 && k < 1) effects.push({type:'token', p:[fig.x, 2.0 + .3 * out(k), fig.z + .1], s:.36 * bump(k, 0, .2, 1) + .05, o:1 - seg(k, .7, 1), rot:r * 5});
  }
  if (e.shieldGained && step.move === 'steal') {
    const k = seg(r, h + .5, h + 1.1);
    if (k > 0 && k < 1) effects.push({type:'glow', p:[fig.x, 1.0, fig.z], s:1.6, o:.6 * (1 - k), c:'#9fd3f0'});
  }
  if (e.guardGained) {
    const k = bump(r, h - .1, h + .2, h + .75);
    const style = fig.hero === 'moth' ? 'lamp' : fig.hero === 'ghost' ? 'dodge' : 'wall';
    if (k > 0 && style === 'wall') effects.push({type:'wall', p:[pos.x, -1.7 + 1.7 * ease(seg(r, h - .1, h + .2)) - 1.7 * ease(seg(r, h + .55, h + .75)), pos.z + .55], s:1, o:k, face:{x:0, z:1}});
    else if (k > 0 && style === 'lamp') effects.push({type:'glow', p:[pos.x, 1.0, pos.z + .3], s:2.2, o:k, c:'#fff0a4'});
    else if (k > 0) fig.alpha = Math.min(fig.alpha, 1 - .5 * k);
  }
  if (e.drawn && step.move !== 'pinch' && !e.healed) {
    const k = seg(r, h + .2, h + .7);
    if (k > 0 && k < 1) effects.push({type:'card', p:[fig.x, .4 + 1.2 * ease(k), fig.z + .15], s:.42, o:1 - seg(k, .75, 1), rot:.15, spin:0});
  }
  if (knockedOut) {
    // Knocked out: stars, then the figure topples backwards, away from the floor, and greys out.
    const k = seg(r, h + .32, h + .82);
    const fall = k * k;
    const rest = restingKo(pos);
    fig.lean = lerp(fig.lean, rest.lean, fall);
    fig.leanDir = rest.leanDir;
    fig.z = lerp(fig.z, rest.z, ease(k));
    fig.x = lerp(fig.x, pos.x, ease(k));
    fig.grey = ease(seg(r, h + .6, h + 1.0));
    if (k >= 1) dust(effects, pos.x, pos.z - .6, r, h + .82);
    const stars = seg(r, h + .1, h + .9);
    if (stars > 0 && stars < 1) for (let i = 0; i < 3; i++) {
      const a = r * 5 + i * 2.1;
      effects.push({type:'burst', p:[pos.x + Math.cos(a) * .45, 2.05 - .2 * stars, pos.z + Math.sin(a) * .3], s:.32, o:1 - stars, c:'#fff0a4'});
    }
  }
}

/** Is the player's figure meant to leave its spot for this move? (Self-only cards keep a short effect in place.) */
export const travels = move => TRAVELS.includes(move);

/**
 * The camera for an arena of `width` × `height` pixels: far enough back that every figure fits across with a margin,
 * and aimed so the figures' heads sit `top` pixels below the top edge, leaving room for the plates above them.
 */
export function fitCamera(layout, width, height, {top = height * .3, margin = 70, bottom = height * .88} = {}) {
  // Aim a camera `d` back so the back figures' heads sit just below the plates.
  const aim = d => {
    const view = {d, look:[0, .95, -.55]};
    let lift = 0;
    for (let i = 0; i < 24; i++) {
      view.look = [0, .95 + lift, -.55];
      const head = makeProjector(cameraPose(view, null), width, height)(0, STANDEE.h + .1, -layout.rz + .2);
      if (!head) break;
      const error = top - head.y;
      if (Math.abs(error) < 1) break;
      // Looking lower moves the figures up the screen (the camera also drops a little with its aim).
      lift += error / head.scale * .8;
      lift = Math.max(-3, Math.min(4, lift));
    }
    return view;
  };
  // The nearest camera where every figure fits across with a margin and the front feet stay on screen: figures as
  // large as the arena allows.
  const feetOf = view => {
    const project = makeProjector(cameraPose(view, null), width, height);
    return Math.max(...Object.values(layout.pos).map(p => project(p.x, -.05, p.z + STANDEE.r * .5)?.y ?? Infinity));
  };
  let d = 4.2, view = aim(d);
  for (let i = 0; i < 60; i++) {
    view = aim(d);
    const edge = makeProjector(cameraPose(view, null), width, height)(layout.rx + STANDEE.w * .6, 0, -.2);
    if (edge && edge.x <= width - margin && feetOf(view) <= bottom) break;
    d *= 1.05;
  }
  // A wide table leaves empty floor below the figures: aim higher so they sit lower, their plates following them.
  for (let i = 0; i < 24; i++) {
    const feet = feetOf(view), gap = bottom - feet;
    if (gap < 4 || !Number.isFinite(feet)) break;
    const head = makeProjector(cameraPose(view, null), width, height)(0, STANDEE.h + .1, -layout.rz + .2);
    view.look = [0, view.look[1] + gap / head.scale * .6, -.55];
  }
  return view;
}

/** The TV camera for a frame (shared by the 3D arena, the flat version and the HTML plates). */
export function cameraPose(view, frame) {
  const c = frame?.camera ?? {fx:0, fz:0, zoom:1, shake:0};
  const T = frame?.T ?? 0;
  const d = view.d / c.zoom;
  const [lx, ly, lz] = view.look;
  const look = [lx + c.fx + Math.sin(T * 53) * c.shake, ly + Math.sin(T * 61 + 1) * c.shake * .6, lz + c.fz];
  return {pos:[look[0] * .5, .95 + .44 * d + (ly - .95) * .35, lz + .9 * d], look, fov:36};
}

/** Perspective projection to pixels, the same maths as three.js's PerspectiveCamera with a vertical fov. */
export function makeProjector(pose, width, height) {
  const [px, py, pz] = pose.pos, [lx, ly, lz] = pose.look;
  let fx = lx - px, fy = ly - py, fz = lz - pz;
  const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
  let rx = -fz, rz = fx; const rl = Math.hypot(rx, rz); rx /= rl; rz /= rl;
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
  const f = 1 / Math.tan(pose.fov * Math.PI / 360) * height / 2;
  return (x, y, z) => {
    const dx = x - px, dy = y - py, dz = z - pz;
    const cz = dx * fx + dy * fy + dz * fz;
    if (cz <= .1) return null;
    const cx = dx * rx + dz * rz, cy = dx * ux + dy * uy + dz * uz;
    return {x:width / 2 + cx / cz * f, y:height / 2 - cy / cz * f, scale:f / cz, depth:cz};
  };
}
