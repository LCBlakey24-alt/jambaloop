// Relic Riot fights look test: the timeline. Every frame is a pure function of the clock and of public events that
// the real rules engine produced (events.js), the way the game would present a result the server has already settled.
// Nothing here decides an outcome: who is hit, for how much, blocked or knocked out all comes from the event.
(function () {
  'use strict';
  const D = window.RRF_DATA;
  const RRF = window.RRF = window.RRF || {};
  const CHAR = RRF.CHAR = Object.fromEntries(D.characters.map(c => [c.id, c]));

  // Every card that reaches another player, by its public key, mapped to one of a few whole-body moves.
  // Cards that only help the player who played them use 'self' and never leave the seat.
  const ARCH = RRF.ARCH = Object.freeze({
    rattle:'strike', bash:'strike', swipe:'strike', hammer:'strike', toll:'strike', boo:'strike', nibble:'strike',
    jab:'jab', loop:'jab', pounce:'jab',
    lunge:'lunge',
    wand:'bolt', marsh:'bolt', cushion:'bolt', splat:'bolt', vanish:'bolt',
    dive:'slam', landslide:'slam',
    brolly:'steal', snatch:'steal',
    pocket:'pinch',
    chains:'chains',
    flash:'sides', stomp:'sides', flutter:'sides', skip:'sides',
    lining:'support', behind:'support',
  });
  // What the projectile or wave looks like for a card, and its colour.
  const STYLE = {wand:['spark', '#c9a6ff'], vanish:['spark', '#c9a6ff'], marsh:['wisp', '#d8f59a'], cushion:['gust', '#cfe6ff'], splat:['glob', '#7fe0c3'],
    flash:['light', '#fff0a4'], stomp:['quake', '#d9c08a'], flutter:['dust', '#e6cdb8'], skip:['stones', '#b7b3c9']};
  RRF.archetypeOf = event => event.type === 'storm' ? 'storm' : ARCH[event.card.key] || 'self';

  // Seconds: when the blow lands (hit) and how long the whole move takes (len). All between 1.3 and 2.7 seconds.
  const TIMING = RRF.TIMING = {
    strike:{hit:.95, len:2.2}, jab:{hit:.56, len:1.55}, lunge:{hit:1.05, len:2.55}, bolt:{hit:1.1, len:2.0},
    slam:{hit:1.05, len:2.45}, steal:{hit:1.0, len:2.5}, pinch:{hit:.95, len:2.25}, chains:{hit:1.3, len:2.65},
    sides:{hit:.85, len:1.9}, support:{hit:.95, len:2.05}, self:{hit:.5, len:1.3}, storm:{hit:1.0, len:2.3},
  };
  const MELEE = {
    strike:{go:[0, .55], hops:2, hopH:.26, wind:[.55, .8], swing:[.8, .95], back:[1.3, 1.95], stand:1.3, reach:.3, leanBack:.3, leanFwd:.55},
    jab:{go:[0, .36], hops:1, hopH:.2, wind:[.36, .44], swing:[.44, .56], back:[.8, 1.3], stand:1.25, reach:.35, leanBack:.15, leanFwd:.45},
    lunge:{go:[0, .45], hops:3, hopH:.13, wind:[.45, .8], swing:[.8, 1.05], back:[1.65, 2.3], stand:2.0, reach:1.1, leanBack:.35, leanFwd:.7, leap:.75},
    steal:{go:[0, .6], hops:3, hopH:.1, crouch:.9, wind:[.6, .85], swing:[.85, 1.0], back:[1.55, 2.25], stand:1.3, reach:.3, leanBack:.2, leanFwd:.5},
    pinch:{go:[0, .55], hops:3, hopH:.1, crouch:.9, wind:[.55, .8], swing:[.8, .95], back:[1.4, 2.0], stand:1.3, reach:.3, leanBack:.2, leanFwd:.45},
    chains:{go:[0, .7], glide:true, wind:[.7, 1.1], swing:[1.15, 1.3], back:[1.75, 2.4], stand:1.35, reach:.3, leanBack:.3, leanFwd:.5},
    support:{go:[0, .55], hops:2, hopH:.22, wind:[.55, .75], swing:[.75, .95], back:[1.25, 1.8], stand:1.3, reach:.12, leanBack:.05, leanFwd:.25},
  };
  const GAP = .45;

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const seg = (r, a, b) => clamp((r - a) / (b - a));
  const ease = u => u * u * (3 - 2 * u);
  const out = u => 1 - (1 - u) * (1 - u);
  const bump = (r, a, peak, b) => r <= a || r >= b ? 0 : r < peak ? ease((r - a) / (peak - a)) : 1 - ease((r - peak) / (b - peak));
  const lerp = (a, b, u) => a + (b - a) * u;
  RRF.util = {clamp, seg, ease, out, bump, lerp};

  // Seats stand in a shallow crescent across the back of the arena, in table order from left to right, so no standee
  // hides another and every fight happens on the open floor in front of them, facing the TV.
  function layout(seats) {
    const n = seats.length;
    const rx = Math.max(2.6, .8 * (n - 1)), rz = .32 * rx + .7;
    const pos = {};
    seats.forEach((seat, i) => {
      const x = n === 1 ? 0 : -rx + 2 * rx * i / (n - 1);
      pos[seat.id] = {x, z:-rz * Math.sqrt(Math.max(0, 1 - (x / (rx * 1.18)) ** 2)) + .2};
    });
    return {pos, rx, rz};
  }
  /** Where an attacker stands to hit a target: in front of the target (towards the TV) and to the attacker's side. */
  function standPoint(home, target, dist) {
    const u = unit(home, target);
    let vx = -u.x * .9, vz = -u.z * .9 + .75;
    const l = Math.hypot(vx, vz) || 1;
    return {x:target.x + vx / l * dist, z:target.z + vz / l * dist};
  }
  RRF.standPoint = standPoint;

  const NAMES_OF_SCENARIO = {
    strike:'Melee hit', jab:'Quick hit, go again', lunge:'Big hit (lunge)', bolt:'Ranged magic', pierce:'Hit that ignores shield', slam:'Heaviest hit (leap and slam)',
    dive:'Diving hit', steal:'Steal shield', pickpocket:'Pinch a card', vanish:'Make cards vanish', chains:'Break shield, then hit', sides:'Hit both sides',
    shield:'Shield soaks the hit', block:'Guard blocks it', dodge:'Guard as a dodge', 'first-lap':'First-lap protection', knockout:'Knock-out',
    support:'Help a teammate', 'guard-up':'Guard up (no target)', storm:'The lap storm',
  };
  RRF.SCENARIO_LABEL = NAMES_OF_SCENARIO;
  RRF.SCENARIOS = Object.keys(D.scenarios);

  /** Builds the whole scene from the query: scene=fight&move=<name>, scene=gallery, scene=table&players=3..8, scene=roster. */
  RRF.buildScene = function (params) {
    const move = params.get('move');
    const kind = move ? 'fight' : ['fight', 'gallery', 'table', 'roster'].includes(params.get('scene')) ? params.get('scene') : 'fight';
    const S = {kind, tables:[], segments:[], steps:[], marks:[], duration:0};
    let t = 0;
    const addTable = (seats, mode, label) => {
      const {pos, rx, rz} = layout(seats);
      S.tables.push({seats, pos, rx, rz, mode, label});
      S.segments.push({table:S.tables.length - 1, start:t});
      return S.tables.length - 1;
    };
    const addStep = (table, raw, name) => {
      const arch = RRF.archetypeOf(raw.event);
      const timing = TIMING[arch];
      const step = {table, arch, name, event:raw.event, before:raw.before, after:raw.after, t0:t, hit:t + timing.hit, end:t + timing.len};
      step.actor = raw.event.playerId ?? null;
      step.style = raw.event.card ? STYLE[raw.event.card.key] : null;
      step.byId = {};
      for (const effect of raw.event.effects ?? []) Object.assign(step.byId[effect.playerId] ??= {}, effect);
      const struck = raw.event.targetId ? [raw.event.targetId]
        : (raw.event.effects ?? []).filter(e => e.hit !== undefined && e.playerId !== step.actor).map(e => e.playerId);
      step.targets = arch === 'storm' ? (raw.event.effects ?? []).map(e => e.playerId) : struck;
      S.steps.push(step);
      S.marks.push({t, name:`start:${name}`}, {t:step.hit, name:`hit:${name}`}, {t:step.end, name:`end:${name}`});
      t += timing.len + GAP;
      return step;
    };
    const scenario = (name, lead = .8) => {
      const sc = D.scenarios[name];
      const table = addTable(sc.seats, sc.mode, NAMES_OF_SCENARIO[name] || name);
      t += lead;
      sc.steps.forEach((raw, i) => addStep(table, raw, sc.steps.length > 1 && i < sc.steps.length - 1 ? `${name}-${i}` : name));
    };
    if (kind === 'fight') {
      const name = D.scenarios[move] ? move : 'lunge';
      S.move = name;
      scenario(name, .9);
      t += .6;
    } else if (kind === 'gallery') {
      for (const name of RRF.SCENARIOS) { scenario(name, .7); t += .15; }
    } else if (kind === 'table') {
      const count = clamp(Math.round(Number(params.get('players')) || 6), 3, 8);
      const run = D.tables[count];
      S.players = count;
      const table = addTable(run.seats, run.mode, `${count} players`);
      t += .8;
      run.steps.forEach((raw, i) => addStep(table, raw, `play${i + 1}`));
      t += .4;
    } else {
      const seats = D.characters.map((c, i) => ({id:`r${i}`, name:c.name, heroId:c.id, side:c.side}));
      addTable(seats, 'ffa', 'All twelve characters');
      S.roster = seats;
      t = 1.0 + seats.length * .85 + 1.2;
    }
    S.duration = t;
    return S;
  };

  // Reduced motion: no movement at all. Each play becomes three stills (before, the hit, after) held for a moment.
  RRF.buildStills = function (S) {
    const stills = [];
    let t = 0;
    const HOLD = 1.25;
    for (const step of S.steps) {
      for (const [index, at] of [[0, step.t0 + .01], [1, step.hit + (step.arch === 'chains' ? .05 : .12)], [2, step.end - .01]]) {
        stills.push({start:t, at, index, step});
        t += HOLD;
      }
      t += .25;
    }
    if (!stills.length) stills.push({start:0, at:0, index:-1, step:null}), t = 4;
    return {stills, duration:t};
  };
  RRF.stillAt = (R, T) => { let found = R.stills[0]; for (const s of R.stills) if (s.start <= T) found = s; return found; };

  const unit = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1; return {x:dx / d, z:dz / d, d}; };

  /** Everything needed to draw time T: figures, effects, badges, numbers and camera. */
  RRF.frame = function (S, T, {reduced = false} = {}) {
    let segment = S.segments[0];
    for (const s of S.segments) if (s.start <= T) segment = s;
    const table = S.tables[segment.table];
    const steps = S.steps.filter(s => s.table === segment.table);
    const figs = {};
    for (const seat of table.seats) {
      const p = table.pos[seat.id];
      figs[seat.id] = {id:seat.id, hero:seat.heroId, x:p.x, z:p.z, y:0, dir:{x:0, z:1}, turn:0, lean:0, leanDir:{x:0, z:1}, squash:1, alpha:1, flash:0, grey:0, cast:false};
    }
    const effects = [], badges = [];
    let stats = steps[0]?.before ?? table.seats.map(s => ({id:s.id, health:12, maxHealth:12, shield:0, guard:false, handCount:4, eliminated:false}));
    let current = null, last = null;
    for (const step of steps) {
      if (step.hit + .04 <= T) stats = step.after;
      if (step.t0 <= T) last = step;
      if (step.t0 <= T && T < step.end) current = step;
    }
    const camera = {fx:0, fz:0, zoom:1, shake:0};
    const world = {darken:0, flash:0};
    // Knocked-out characters stay down; the current step animates its own knock-out.
    for (const s of stats) if (s.eliminated && figs[s.id] && !(current && current.event.eliminatedIds?.includes(s.id) && T < current.end)) {
      Object.assign(figs[s.id], {lean:1.78, leanDir:fallDir(steps, s.id, table), grey:1, z:figs[s.id].z + .75});
    }
    if (S.kind === 'roster') rosterFrame(S, T, figs, table);
    if (current) animateStep(current, T - current.t0, table, figs, effects, badges, camera, world, reduced);
    // Badges stay up a moment after the step, the way the TV keeps its delta badges.
    for (const step of steps) if (step !== current && T >= step.end && T < step.end + .6) stepBadges(step, badges, T, step.hit);
    if (reduced) { camera.shake = 0; world.flash = 0; camera.zoom = 1; camera.fx = 0; camera.fz = 0; }
    const active = S.kind === 'roster' ? null : (last ?? steps[0])?.actor;
    return {table, figs, effects, badges, stats, camera, world, current, last, active, T};
  };

  const koDir = (pos, from) => ({x:from && from.x > pos.x ? -1 : 1, z:0});
  function fallDir(steps, id, table) {
    const step = [...steps].reverse().find(s => s.event.eliminatedIds?.includes(id));
    return koDir(table.pos[id], step?.actor ? table.pos[step.actor] : null);
  }

  function rosterFrame(S, T, figs, table) {
    table.seats.forEach((seat, i) => {
      const f = figs[seat.id];
      const r = T - 1.0 - i * .85;
      f.y = .45 * bump(r, 0, .25, .55);
      f.squash = 1 - .1 * bump(r, .5, .58, .75);
      f.turn = .9 * bump(r, .05, .3, .8);
      f.dir = {x:Math.cos(i), z:Math.sin(i)};
      f.flash = .25 * bump(r, .15, .3, .6);
      if (r > -.2 && r < .85) f.spot = true;
    });
  }

  function pushBadge(badges, id, text, cls, t, T) {
    if (T >= t && T < t + 1.9) badges.push({id, text, cls, age:T - t});
  }
  /** The same short badges the real TV shows for a play (public/relic-riot-view.js deltas()). */
  function stepBadges(step, badges, T, at) {
    for (const effect of step.event.effects ?? []) {
      const id = effect.playerId;
      const t = step.arch === 'chains' && effect.shieldLost ? step.hit - .35 : step.arch === 'steal' && effect.shieldGained ? step.hit + .55 : at;
      if (effect.guarded) pushBadge(badges, id, 'BLOCKED', 'block', t, T);
      if (effect.blocked) pushBadge(badges, id, `◇ −${effect.blocked}`, 'block', t, T);
      if (effect.openingPrevented) pushBadge(badges, id, `SAFE ${effect.openingPrevented}`, 'block', t, T);
      if (effect.damage) pushBadge(badges, id, `♥ −${effect.damage}`, 'hit', t, T);
      if (effect.shieldLost) pushBadge(badges, id, `◇ −${effect.shieldLost}`, 'block', t, T);
      if (effect.discarded) pushBadge(badges, id, `▤ −${effect.discarded}`, 'hit', t, T);
      if (effect.healed) pushBadge(badges, id, `♥ +${effect.healed}`, 'good', t + .15, T);
      if (effect.shieldGained) pushBadge(badges, id, `◇ +${effect.shieldGained}`, 'good', t + .1, T);
      if (effect.guardGained) pushBadge(badges, id, 'GUARD UP', 'good', t, T);
      if (effect.drawn) pushBadge(badges, id, `▤ +${effect.drawn}`, 'good', t + .25, T);
    }
    if (step.event.card?.icons?.again) pushBadge(badges, step.actor, '↻ GO AGAIN', 'again', step.end - .55, T);
  }

  function animateStep(step, r, table, figs, effects, badges, camera, world, reduced) {
    const h = step.hit - step.t0, len = step.end - step.t0;
    const T = step.t0 + r;
    stepBadges(step, badges, T, step.hit);
    const actor = step.actor && figs[step.actor];
    const home = step.actor && table.pos[step.actor];
    const first = step.targets[0] && table.pos[step.targets[0]];
    if (actor) actor.cast = r < len - .15;
    // Camera leans a little towards the action and back.
    if (home) {
      const mid = first && step.arch !== 'sides' ? {x:(home.x + first.x) / 2, z:(home.z + first.z) / 2} : home;
      const w = bump(r, 0, .55, len);
      camera.fx = mid.x * .3 * w; camera.fz = mid.z * .25 * w; camera.zoom = 1 + .07 * w;
    }
    const arch = step.arch;
    if (MELEE[arch] && actor && first) melee(step, r, h, MELEE[arch], actor, home, first, figs, effects, camera);
    else if (arch === 'bolt' && actor && first) bolt(step, r, h, actor, home, first, effects);
    else if (arch === 'slam' && actor && first) slam(step, r, h, actor, home, first, effects, camera);
    else if (arch === 'sides' && actor) sides(step, r, h, actor, home, table, effects, camera, world);
    else if (arch === 'storm') storm(step, r, h, len, figs, table, effects, world, camera);
    else if (actor) self(step, r, h, actor, home, effects);
    // Each player the play reached reacts to what actually happened to them.
    for (const id of Object.keys(step.byId)) {
      const fig = figs[id];
      if (!fig) continue;
      const pos = table.pos[id];
      const from = arch === 'storm' || !home || id === step.actor ? null
        : MELEE[arch] ? standPoint(home, pos, MELEE[arch].stand) : arch === 'slam' ? standPoint(home, pos, 1.05) : home;
      react(step, r, h, fig, table.pos[id], from, step.byId[id], effects, camera, world);
    }
    if (reduced) return;
  }

  // ---------- Moves ----------
  function melee(step, r, h, m, fig, home, target, figs, effects, camera) {
    const stand = standPoint(home, target, m.stand);
    const u = unit(stand, target), w = unit(home, stand);
    const effect = step.byId[step.targets[0]] ?? {};
    const ghost = effect.guarded && figs[step.targets[0]]?.hero === 'ghost';
    const walled = effect.guarded && !ghost;
    const go = seg(r, ...m.go), back = seg(r, ...m.back);
    const travel = go < 1 ? ease(go) : 1 - ease(back);
    let x = lerp(home.x, stand.x, travel), z = lerp(home.z, stand.z, travel), y = 0;
    const moving = go < 1 ? go : back;
    if (m.glide) y = .18 * Math.sin(Math.PI * clamp(go < 1 ? go : back)) + .06 * Math.sin(r * 9);
    else if ((go > 0 && go < 1) || (back > 0 && back < 1)) y = m.hopH * Math.abs(Math.sin(Math.PI * m.hops * moving));
    fig.dir = back > 0 ? {x:-w.x, z:-w.z} : go < 1 ? {x:w.x, z:w.z} : {x:u.x, z:u.z};
    fig.turn = go < 1 ? ease(seg(r, 0, .15)) : back > 0 ? 1 - ease(seg(r, m.back[1] - .25, m.back[1])) * 1 : .55;
    if (back > 0 && back < 1) fig.turn = 1;
    // Wind up, swing, follow through.
    const wind = ease(seg(r, ...m.wind)), swing = out(seg(r, ...m.swing));
    const settle = ease(seg(r, m.swing[1], m.swing[1] + .4));
    let lean = -m.leanBack * wind * (1 - swing) + m.leanFwd * swing * (1 - settle);
    let reach = m.reach * swing * (1 - settle);
    if (ghost) { reach += .55 * swing * (1 - settle); lean += .2 * swing * (1 - settle); }
    if (walled) { reach -= .45 * bump(r, h, h + .1, h + .55); lean -= .45 * bump(r, h, h + .08, h + .5); }
    if (m.leap) y += m.leap * Math.sin(Math.PI * seg(r, m.swing[0] - .1, m.swing[1]));
    x += u.x * reach; z += u.z * reach;
    if (m.crouch && go > 0 && back < 1) fig.squash = lerp(1, m.crouch, ease(seg(r, 0, .2)) * (1 - ease(seg(r, m.back[0], m.back[0] + .3))));
    fig.squash *= 1 - .07 * wind * (1 - swing);
    Object.assign(fig, {x, z, y, lean, leanDir:{x:u.x, z:u.z}});
    const colour = RRF.CHAR[fig.hero]?.colour ?? '#eecb85';
    // A soft swoosh in the character's colour on the swing.
    const sw = bump(r, m.swing[0], m.swing[1], m.swing[1] + .2);
    if (sw > 0 && step.arch !== 'support') effects.push({type:'glow', p:[x + u.x * .7, 1.05, z + u.z * .7], s:.9 + .5 * sw, o:.55 * sw, c:colour});
    if (step.arch === 'lunge') {
      // The lantern's light trail and a dust kick on landing.
      for (let i = 0; i < 4; i++) {
        const back = (i + 1) * .06, rr = r - back;
        const k = out(seg(rr, m.swing[0], m.swing[1]));
        if (rr > m.swing[0] && rr < h + .2) effects.push({type:'glow', p:[lerp(stand.x, x, k) - u.x * .3 * i, 1.0 + .3 * Math.sin(Math.PI * k), lerp(stand.z, z, k) - u.z * .3 * i], s:.7 - i * .1, o:.5 - i * .1, c:'#fff0a4'});
      }
      dust(effects, x, z, r, h + .02);
    }
    if (step.arch === 'chains') {
      const spin = bump(r, m.wind[0] - .2, m.wind[1], m.swing[1] + .15);
      if (spin > 0) effects.push({type:'chain', p:[x, 1.0, z], s:1.6 * spin + .2, o:spin, rot:r * 9});
    }
    if (step.arch === 'steal') {
      const lost = Math.min(5, effect.shieldLost ?? 0);
      for (let i = 0; i < lost; i++) {
        const k = seg(r, h + .05 + i * .07, h + .6 + i * .07);
        if (k <= 0 || k >= 1) continue;
        const kk = ease(k);
        effects.push({type:'token', p:[lerp(target.x, x, kk), 1.4 + .9 * Math.sin(Math.PI * kk), lerp(target.z, z, kk)], s:.32, o:1, rot:r * 6 + i});
      }
    }
    if (step.arch === 'pinch') {
      const drawn = step.byId[step.actor]?.drawn ?? 0;
      for (let i = 0; i < drawn; i++) {
        const k = seg(r, h + .25, h + .75);
        if (k > 0 && k < 1) effects.push({type:'card', p:[x - u.x * .2, .5 + 1.0 * ease(k), z - u.z * .2], s:.45, o:1 - seg(k, .75, 1), rot:.2, spin:0});
      }
    }
    if (step.arch === 'support') {
      const k = seg(r, h - .05, h + .45);
      const friendFx = step.byId[step.targets[0]] ?? {};
      if (k > 0 && k < 1) effects.push({type:friendFx.healed ? 'heart' : 'token', p:[lerp(x, target.x, ease(k)), 1.2 + .5 * Math.sin(Math.PI * k), lerp(z, target.z, ease(k))], s:.34, o:1, rot:r * 4});
    }
    void camera;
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
    // Charge at the hands, then the projectile on a gentle arc.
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

  function slam(step, r, h, fig, home, target, effects, camera) {
    const stand = standPoint(home, target, 1.05);
    const u = unit(stand, target), w = unit(home, stand);
    const crouch = bump(r, 0, .22, .32);
    const leap = seg(r, .27, h), back = seg(r, h + .45, h + 1.05);
    const k = leap < 1 ? ease(leap) : 1 - ease(back);
    const peak = step.event.card.key === 'dive' ? 2.3 : 1.7;
    let y = 0;
    if (leap > 0 && leap < 1) y = peak * Math.sin(Math.PI * leap) * (1 - .15 * leap);
    if (back > 0 && back < 1) y = .7 * Math.sin(Math.PI * back);
    Object.assign(fig, {x:lerp(home.x, stand.x, k), z:lerp(home.z, stand.z, k), y, dir:back > 0 ? {x:-w.x, z:-w.z} : {x:w.x, z:w.z}, leanDir:{x:u.x, z:u.z}});
    fig.turn = leap > 0 && back < 1 ? .9 : .9 * bump(r, 0, .2, .4);
    fig.lean = -.25 * crouch + (leap > .45 && leap < 1 ? .55 * seg(leap, .45, 1) : 0) + .55 * (1 - ease(seg(r, h, h + .35))) * (r >= h ? 1 : 0);
    fig.squash = 1 - .15 * crouch - .2 * bump(r, h - .02, h + .05, h + .3);
    if (step.event.card.key === 'landslide') {
      // Boulder Bob carries his shield into the hit: the shield he holds glows on the way down.
      const glow = bump(r, .2, h - .1, h + .1);
      if (glow > 0) effects.push({type:'glow', p:[fig.x, 1.0 + y, fig.z], s:1.4, o:.5 * glow, c:'#9fd3f0'});
    }
    const ring = seg(r, h, h + .5);
    if (ring > 0 && ring < 1) effects.push({type:'ring', p:[stand.x + u.x * .5, .03, stand.z + u.z * .5], s:.6 + 2.4 * out(ring), o:.8 * (1 - ring), c:'#eecb85'});
    dust(effects, stand.x + u.x * .4, stand.z + u.z * .4, r, h);
    camera.shake = Math.max(camera.shake, .14 * Math.exp(-(r - h) * 7) * (r >= h ? 1 : 0));
  }

  function sides(step, r, h, fig, home, table, effects, camera, world) {
    const up = seg(r, 0, .6);
    fig.y = .85 * Math.sin(Math.PI * up) * (up < 1 ? 1 : 0);
    fig.squash = 1 - .12 * bump(r, 0, .08, .16) - .2 * bump(r, .58, .64, .85);
    fig.turn = 0;
    const [kind, colour] = step.style ?? ['quake', '#d9c08a'];
    for (const id of step.targets) {
      const to = table.pos[id], u = unit(home, to);
      const k = seg(r, .6, h);
      if (k > 0 && k < 1) {
        const p = [lerp(home.x, to.x, k), kind === 'light' ? 1.1 : kind === 'stones' ? .25 + .45 * Math.abs(Math.sin(Math.PI * 3 * k)) : .2, lerp(home.z, to.z, k)];
        effects.push({type:kind === 'quake' ? 'ring' : 'bolt', p, s:kind === 'quake' ? .8 : .6, o:1, c:colour, kind});
        if (kind !== 'stones') effects.push({type:'glow', p:[lerp(home.x, to.x, k * .85), p[1], lerp(home.z, to.z, k * .85)], s:.55, o:.5, c:colour});
      }
      void u;
    }
    const wave = seg(r, .6, 1.1);
    if (wave > 0 && wave < 1) effects.push({type:'ring', p:[home.x, .03, home.z], s:.5 + 2.6 * out(wave), o:.85 * (1 - wave), c:colour});
    if (kind === 'light') world.flash = Math.max(world.flash, .35 * bump(r, .58, .64, .9));
    camera.shake = Math.max(camera.shake, kind === 'quake' ? .08 * Math.exp(-(r - .6) * 8) * (r >= .6 ? 1 : 0) : 0);
  }

  function self(step, r, h, fig, home, effects) {
    fig.y = .35 * Math.sin(Math.PI * seg(r, .08, .45));
    fig.squash = 1 - .12 * bump(r, .42, .48, .65);
    void home; void effects; void h;
  }

  function storm(step, r, h, len, figs, table, effects, world, camera) {
    const gather = ease(seg(r, 0, .8)) * (1 - ease(seg(r, len - .6, len)));
    world.darken = .55 * gather;
    for (let i = 0; i < 5; i++) effects.push({type:'cloud', p:[-4.5 + i * 2.25 + Math.sin(r * .8 + i) * .4, 4.1 + (i % 2) * .4, -.6 + (i % 3) * .5], s:3.2 + (i % 2) * .6, o:.9 * gather});
    for (const id of step.targets) {
      const p = table.pos[id];
      const z = bump(r, h - .03, h, h + .25);
      if (z > 0 && !(step.before.find(s => s.id === id)?.eliminated)) effects.push({type:'zap', p:[p.x, 2.4, p.z], s:2.6, o:z});
    }
    world.flash = Math.max(world.flash, .3 * bump(r, h - .02, h + .02, h + .2));
    camera.shake = Math.max(camera.shake, .06 * Math.exp(-(r - h) * 6) * (r >= h ? 1 : 0));
  }

  /** One player's reaction to what the play really did to them. */
  function react(step, r, h, fig, pos, from, e, effects, camera, world) {
    const u = from ? unit(from, pos) : {x:0, z:-1, d:1};
    const before = step.before.find(s => s.id === fig.id) ?? {};
    const out_ = step.event.eliminatedIds?.includes(fig.id);
    const d = r - h;
    const hitAt = step.arch === 'chains' ? h : h;
    // Steal and break: the shield first.
    if (e.shieldLost && step.arch === 'chains') {
      const b = h - .35;
      const show = bump(r, b - .3, b - .1, b + .02);
      if (show > 0) effects.push({type:'bubble', p:[pos.x, .95, pos.z], s:1.1, o:show});
      const k = seg(r, b, b + .55);
      if (k > 0 && k < 1) for (let i = 0; i < 9; i++) {
        const a = i * .7;
        effects.push({type:'shard', p:[pos.x + Math.cos(a) * (.9 + 1.4 * out(k)), .95 + Math.sin(a * 1.7) * .9 + (-1.6 * k * k), pos.z + Math.sin(a) * (.5 + .9 * out(k))], s:.16, o:1 - k, rot:r * 8 + i});
      }
    }
    if (e.shieldLost && step.arch === 'steal') {
      const show = bump(r, h - .25, h - .05, h + .15);
      if (show > 0) effects.push({type:'bubble', p:[pos.x, .95, pos.z], s:1.05, o:show * .8});
    }
    if (e.guarded) {
      if (fig.hero === 'ghost') {
        // Whoops slips aside: the game's guard, shown as a dodge.
        const k = bump(r, h - .38, h - .1, h + .55);
        // Slip to the side away from the attacker.
        let side = {x:-u.z, z:u.x};
        if (from && side.x * (pos.x - from.x) < 0) side = {x:u.z, z:-u.x};
        const slip = {x:side.x * .75 + u.x * .65, z:side.z * .75 + u.z * .65};
        fig.x += slip.x * .9 * k; fig.z += slip.z * .9 * k;
        fig.alpha = 1 - .62 * k;
        fig.y += .15 * k;
        fig.dir = side; fig.turn = .7 * k; fig.lean = -.15 * k; fig.leanDir = {x:u.x, z:u.z};
      } else {
        const k = bump(r, h - .38, h - .15, h + .7);
        const style = fig.hero === 'moth' ? 'lamp' : 'trellis';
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
      const push = (heavy ? .75 : .16 + .07 * e.damage) * out(seg(r, hitAt, hitAt + .14)) * (1 - ease(seg(r, hitAt + (heavy ? .7 : .3), hitAt + (heavy ? 1.2 : .7))));
      fig.x += u.x * push; fig.z += u.z * push;
      fig.lean += -(.34 + .05 * e.damage) * bump(r, hitAt, hitAt + .07, hitAt + (heavy ? .7 : .45));
      fig.leanDir = {x:u.x, z:u.z};
      if (heavy) fig.y += .35 * Math.sin(Math.PI * seg(r, hitAt, hitAt + .4));
      fig.flash = Math.max(fig.flash, 1 - seg(r, hitAt, hitAt + .28)) * (r >= hitAt ? 1 : 0);
      const b = seg(r, hitAt, hitAt + .38);
      if (b > 0 && b < 1 && from) effects.push({type:'burst', p:[pos.x - u.x * .45 + .25, 1.35, pos.z - u.z * .45], s:(heavy ? .6 : .4) + (heavy ? 1.0 : .6) * out(b), o:.9 * (1 - b * b), c:'#ffd6a8'});
      if (b > 0 && b < 1 && !from) effects.push({type:'burst', p:[pos.x, 1.4, pos.z], s:.5 + .7 * out(b), o:1 - b, c:'#d9d2ff'});
      if (heavy) {
        camera.shake = Math.max(camera.shake, .16 * Math.exp(-(r - hitAt) * 6) * (r >= hitAt ? 1 : 0));
        world.flash = Math.max(world.flash, .22 * bump(r, hitAt - .01, hitAt + .02, hitAt + .15));
        const ring = seg(r, hitAt, hitAt + .45);
        if (ring > 0 && ring < 1) effects.push({type:'ring', p:[pos.x, .03, pos.z], s:.6 + 2 * out(ring), o:.7 * (1 - ring), c:'#ffd6a8'});
      }
    } else if (e.hit !== undefined && !e.guarded && from) {
      // Fully soaked by shield or the first-lap limit: a nudge, no flash.
      fig.lean += -.12 * bump(r, h, h + .06, h + .35); fig.leanDir = {x:u.x, z:u.z};
    }
    if (e.discarded) {
      const vanish = step.event.card?.key === 'vanish';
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
    if (e.shieldGained && step.arch !== 'steal') {
      const k = seg(r, h, h + .7);
      if (k > 0 && k < 1) effects.push({type:'token', p:[fig.x, 2.0 + .3 * out(k), fig.z + .1], s:.36 * bump(k, 0, .2, 1) + .05, o:1 - seg(k, .7, 1), rot:r * 5});
    }
    if (e.shieldGained && step.arch === 'steal') {
      const k = seg(r, h + .5, h + 1.1);
      if (k > 0 && k < 1) effects.push({type:'glow', p:[fig.x, 1.0, fig.z], s:1.6, o:.6 * (1 - k), c:'#9fd3f0'});
    }
    if (e.guardGained) {
      const k = bump(r, h - .1, h + .2, h + .75);
      if (k > 0) effects.push({type:'wall', p:[pos.x, -1.7 + 1.7 * ease(seg(r, h - .1, h + .2)) - 1.7 * ease(seg(r, h + .55, h + .75)), pos.z + .55], s:1, o:k, face:{x:0, z:1}});
    }
    if (e.drawn && step.arch !== 'pinch' && !e.healed) {
      const k = seg(r, h + .2, h + .7);
      if (k > 0 && k < 1) effects.push({type:'card', p:[fig.x, .4 + 1.2 * ease(k), fig.z + .15], s:.42, o:1 - seg(k, .75, 1), rot:.15, spin:0});
    }
    if (out_) {
      // Knocked out: the standee topples over away from the blow and greys out.
      const k = seg(r, h + .32, h + .82);
      const fall = k * k;
      fig.lean = lerp(fig.lean, 1.78, fall);
      // Falls over sideways, so the portrait stays readable lying on the floor.
      fig.leanDir = koDir(pos, from);
      fig.z += .75 * ease(k);
      fig.grey = ease(seg(r, h + .6, h + 1.0));
      if (k >= 1) dust(effects, pos.x + fig.leanDir.x * 1.1, pos.z, r, h + .82);
      const stars = seg(r, h + .1, h + .9);
      if (stars > 0 && stars < 1) for (let i = 0; i < 3; i++) {
        const a = r * 5 + i * 2.1;
        effects.push({type:'burst', p:[pos.x + Math.cos(a) * .45, 2.05 - .2 * stars, pos.z + Math.sin(a) * .3], s:.32, o:1 - stars, c:'#fff0a4'});
      }
    }
    void d;
  }
  /** The TV camera for a frame (shared by the 3D arena, the flat fallback and the HTML labels). */
  RRF.cameraPose = function (F) {
    const c = F.camera, T = F.T;
    const d = Math.max(7.6, 2.05 * (F.table.rx + 1.3)) / c.zoom;
    const look = [c.fx + Math.sin(T * 53) * c.shake, .95 + Math.sin(T * 61 + 1) * c.shake * .6, -.55 + c.fz];
    return {pos:[look[0] * .5, look[1] + .44 * d, look[2] + .9 * d], look, fov:36};
  };
  /** Perspective projection to stage pixels, the same maths as three.js's PerspectiveCamera with a vertical fov. */
  RRF.makeProjector = function (pose, width, height) {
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
  };
})();
