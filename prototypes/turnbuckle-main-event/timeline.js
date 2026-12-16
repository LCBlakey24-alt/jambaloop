// Turnbuckle Tussle · Main Event look test, version 2 (16 December 2026). Not wired into the game.
// The shared core for the 3D ring (ring3d.js) and the flat fallback (flat.js): a stage builder that turns a script
// into keyframes and timed events, the evaluators that read them at any clock time T, and the HTML overlay.
// Everything on screen is a pure function of T, so any frame can be drawn again exactly (the real game would
// animate the server's stored outcome the same way). Classic script, so the flat version runs from file://.
(function () {
  'use strict';
  const TT = window.TT = window.TT || {};

  const CARD = {w:1.4, h:2.1, d:.05};
  const EASE = {
    lin: t => t,
    in: t => t * t,
    out: t => 1 - (1 - t) * (1 - t),
    inout: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    back: t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    cubicOut: t => 1 - Math.pow(1 - t, 3),
  };
  const FIELDS = ['x', 'cy', 'z', 'ry', 'lean', 'spinX', 'spinZ', 's', 'hit', 'ko', 'show'];
  const REST = {x:0, cy:0, z:0, ry:0, lean:0, spinX:0, spinZ:0, s:1, hit:0, ko:0, show:1};
  // The resting camera for each scene (the script adds offsets on top).
  const HOMES = {
    duo: {pos:[0, 3.3, 8.7], look:[0, 1.2, 0]},
    tag: {pos:[0, 3.75, 10.6], look:[0, .95, -.5]},
    showcase: {pos:[0, 1.15, 3.8], look:[0, 1.12, 0]},
    compare: {pos:[0, 1.3, 5.6], look:[0, 1.12, 0]},
    packs: {pos:[0, 2.45, 8.3], look:[0, 1.5, 0]},
  };
  const cameraHome = mode => HOMES[mode] || HOMES.duo;
  const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const TAU = Math.PI * 2;
  const lerp = (a, b, f) => a + (b - a) * f;
  const clamp01 = v => Math.max(0, Math.min(1, v));

  // ---------- Stage builder ----------
  function createStage(mode, {sc = 1, plates = 'duo', title = 'Main Event'} = {}) {
    const H = CARD.h * sc, W = CARD.w * sc;
    const S = {mode, sc, H, W, title, plates, cards:[], flashes:[], shakes:[], dust:[], ropes:[], hp:[], mom:[], captions:[],
      announce:[], order:[], turns:[], big:[], camera:[], confetti:[], spots:[], dims:[], bell:[], rolls:[], marks:[], sweeps:[],
      legal:[], duration:0};
    const B = {S, H, W, sc};

    /** Adds a card (or pack) to the stage and returns its index. */
    B.add = o => {
      const base = {...REST, cy:H / 2, ...(o.base || {})};
      const card = {id:o.id || null, name:o.name || (o.id && TT.WRESTLERS[o.id] ? TT.WRESTLERS[o.id].name : ''), rarity:o.rarity || 'standard',
        tex:o.tex, back:o.back || 'back', mask:o.mask === undefined ? null : o.mask, backMask:o.backMask === undefined ? null : o.backMask,
        w:o.w || CARD.w, h:o.h || CARD.h, scale:o.scale ?? sc, keys:[{t:0, ...base, e:'lin', cut:true}], base:{...base}, fn:o.fn || null,
        hp0:o.hp0 ?? 100, hpNow:o.hp0 ?? 100, momNow:0, plate:o.plate ?? null, team:o.team ?? null, shadow:o.shadow !== false, edge:o.edge || 0xe7ad2c};
      S.cards.push(card);
      return S.cards.length - 1;
    };
    /** A wrestler card with the textures the boot code draws for it. */
    B.wrestler = (id, rarity, extra = {}) => B.add({id, rarity, tex:`face:${id}:${rarity}`, mask:`mask:${rarity}`, backMask:'mask:back',
      hp0:100 + (TT.RARITY ? TT.RARITY[rarity].hp : 0), ...extra});

    const key = B.key = (i, t, pose = {}, e = 'inout', cut = false) => {
      const card = S.cards[i], prev = card.keys[card.keys.length - 1];
      if (t < prev.t - 1e-6) throw new Error(`keys out of order for ${card.id || i} at ${t.toFixed(3)} (last ${prev.t.toFixed(3)})`);
      const k = {...prev, ...pose, t, e, cut};
      card.keys.push(k);
      return k;
    };
    B.now = i => { const k = S.cards[i].keys[S.cards[i].keys.length - 1]; const out = {}; for (const f of FIELDS) out[f] = k[f]; return out; };
    B.last = i => S.cards[i].keys[S.cards[i].keys.length - 1].t;
    B.home = i => ({...S.cards[i].base});
    B.setHome = (i, pose) => Object.assign(S.cards[i].base, pose);
    B.dirTo = (a, b) => Math.sign(B.now(b).x - B.now(a).x) || 1;
    /** Brings an angle to the copy nearest a target (an instant, invisible key) so the next tween takes the short way. */
    B.wrap = (i, t, field, target) => {
      const v = B.now(i)[field], n = v - TAU * Math.round((v - target) / TAU);
      if (Math.abs(n - v) > 1e-6) key(i, Math.max(t, B.last(i)) + .0005, {[field]:n}, 'lin');
    };
    B.walk = (i, t0, t1, pose, e = 'inout', cut = true) => {
      if (pose.ry != null) B.wrap(i, t0, 'ry', pose.ry);
      key(i, Math.max(t0, B.last(i)), {}, 'lin');
      return key(i, t1, pose, e, cut);
    };
    B.cam = (t, pos, look, e = 'inout') => S.camera.push({t, pos, look, e});
    B.hp = (i, t, amount) => {
      const c = S.cards[i];
      c.hpNow = Math.max(0, Math.min(c.hp0, c.hpNow - amount));
      S.hp.push({t, card:i, to:c.hpNow});
      return c.hpNow;
    };
    B.hpSet = (i, t, to) => { S.cards[i].hpNow = to; S.hp.push({t, card:i, to}); };
    B.mom = (i, t, n) => { const c = S.cards[i]; c.momNow = Math.max(0, Math.min(5, n)); S.mom.push({t, card:i, n:c.momNow}); return c.momNow; };
    B.caption = (t0, t1, kind, title, sub = '', opts = {}) => S.captions.push({t0, t1, kind, title, sub, kicker:opts.kicker || '', colour:opts.colour || '', badge:opts.badge || ''});
    B.announce = (t0, t1, text) => S.announce.push({t0, t1, text});
    B.flash = (t, x, y, z, word, colour, size = 1) => S.flashes.push({t, x, y, z, word, colour, size});
    B.shake = (t, amp, dur = .4) => S.shakes.push({t, amp, dur});
    B.dust = (t, x, z, size = 1) => S.dust.push({t, x, z, size});
    B.rope = (t, side, z, amp = .36, dur = .9) => S.ropes.push({t, side, z, amp, dur});
    B.big = (t, dur, text, kind) => S.big.push({t, dur, text, kind});
    B.bell = (t, rings = 1) => S.bell.push({t, rings});
    B.spot = (t0, t1, card) => S.spots.push({t0, t1, card});
    B.dim = (t0, t1, amount = .7) => S.dims.push({t0, t1, amount});
    B.mark = (t, name) => S.marks.push({t, name});
    B.sweep = (t, card, dur = 1.1) => S.sweeps.push({t, card, dur});
    B.confetti = (t, x, z) => S.confetti.push({t, x, z});
    B.turn = (t, card, n) => S.turns.push({t, card, n});
    B.order = (t0, t1, list, label = '') => S.order.push({t0, t1, list, label});
    B.roll = (t0, t1, rolls) => S.rolls.push({t0, t1, rolls});
    B.legal = (t, card, legal) => S.legal.push({t, card, legal});

    /** Falls onto the back from wherever the card stands (pivoting on its bottom edge). Returns the landing time. */
    B.fall = (i, t0, dur = .5, at = null) => {
      const b = {...B.now(i), ...(at || {})};
      key(i, t0, at ? {...at} : {}, 'out');
      [[.35, .5], [.62, 1], [.85, 1.35]].forEach(([f, a]) => {
        const ang = a * (Math.PI / 2) / 1.6;
        key(i, t0 + dur * f, {x:b.x, z:b.z - Math.sin(ang) * H / 2, cy:Math.cos(ang) * H / 2, spinX:-ang, spinZ:0, lean:0, ry:b.ry}, 'in');
      });
      key(i, t0 + dur, {x:b.x, z:b.z - H / 2, cy:.04, spinX:-Math.PI / 2, spinZ:0, lean:0, ry:b.ry}, 'in', true);
      key(i, t0 + dur + .1, {cy:.18, spinX:-Math.PI / 2 + .08}, 'out');
      key(i, t0 + dur + .24, {cy:.04, spinX:-Math.PI / 2}, 'in', true);
      return t0 + dur;
    };
    /** Rolls a card that is lying anywhere (face up or face down, any spin) back to its feet, then walks it home. */
    B.rise = (i, t0, {dur = .7, to = null, walk = true} = {}) => {
      let p = B.now(i);
      key(i, Math.max(t0, B.last(i)), {}, 'lin');
      // First turn on the mat so the card lies straight (top away from the camera if face up, towards it if face down).
      const zTarget = TAU * Math.round(p.spinZ / TAU), yTarget = TAU * Math.round(p.ry / TAU);
      if (Math.abs(p.spinZ - zTarget) > .02 || Math.abs(p.ry - yTarget) > .02) key(i, B.last(i) + .3, {spinZ:zTarget, ry:yTarget}, 'inout');
      key(i, B.last(i) + .0005, {spinZ:0, ry:0}, 'lin');
      p = B.now(i);
      // Face up (spinX ≈ -π/2) or face down (≈ +π/2), whichever copy of the angle the card has.
      const sx = Math.atan2(Math.sin(p.spinX), Math.cos(p.spinX));
      key(i, B.last(i) + .0005, {spinX:sx}, 'lin');
      const down = sx > 0 ? 1 : -1, spotX = p.x, spotZ = p.z + (down < 0 ? H / 2 : -H / 2), t = B.last(i);
      [[.4, 1.05], [.75, .5]].forEach(([f, ang]) => key(i, t + dur * f, {x:spotX, z:spotZ + down * Math.sin(ang) * H / 2,
        cy:Math.cos(ang) * H / 2, spinX:down * ang, hit:0, ko:0}, 'out'));
      key(i, t + dur, {x:spotX, z:spotZ, cy:H / 2, spinX:0, lean:0, s:1}, 'back', true);
      if (!walk) return t + dur;
      const target = to || B.home(i);
      const len = Math.hypot(target.x - spotX, target.z - spotZ) * .25 + .3;
      B.walk(i, t + dur, t + dur + len, target);
      return t + dur + len;
    };
    B.end = t => { S.duration = Math.max(S.duration, t); return t; };
    B.finish = () => {
      S.camera.sort((p, q) => p.t - q.t);
      S.captions.sort((p, q) => p.t0 - q.t0);
      for (const c of S.cards) S.duration = Math.max(S.duration, c.keys[c.keys.length - 1].t);
      return S;
    };
    return B;
  }

  // ---------- Evaluating the stage at time T ----------
  function poseAt(card, T, reduced) {
    if (card.fn) return card.fn(T, reduced);
    const keys = card.keys;
    if (reduced) {
      // Cuts between held poses: the latest "cut" key that has started.
      let pose = keys[0];
      for (const k of keys) { if (k.t > T) break; if (k.cut) pose = k; }
      return pose;
    }
    if (T <= keys[0].t) return keys[0];
    let lo = 0, hi = keys.length - 1;
    if (T >= keys[hi].t) return keys[hi];
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (keys[mid].t <= T) lo = mid; else hi = mid; }
    const p = keys[lo], k = keys[hi];
    const f = EASE[k.e || 'inout'](clamp01((T - p.t) / Math.max(1e-6, k.t - p.t)));
    const out = {};
    for (const name of FIELDS) out[name] = lerp(p[name], k[name], f);
    return out;
  }
  function hpAt(S, i, T, reduced = false) {
    let hp = S.cards[i].hp0;
    for (const h of S.hp) {
      if (h.card !== i || h.t > T) continue;
      const f = reduced ? 1 : Math.min(1, (T - h.t) / .45);
      if (f < 1) return lerp(hp, h.to, EASE.out(f));
      hp = h.to;
    }
    return hp;
  }
  function momAt(S, i, T) { let n = 0; for (const m of S.mom) if (m.card === i && m.t <= T) n = m.n; return n; }
  function cameraAt(S, T, reduced) {
    const zero = {pos:{dx:0, dy:0, dz:0}, look:{dx:0, dy:0, dz:0}};
    if (reduced) return zero;
    if (!S._cam) { // resolve the "hold" (null) keys once
      let last = zero;
      S._cam = S.camera.map(k => {
        const v = k.pos ? {pos:{dx:0, dy:0, dz:0, ...k.pos}, look:{dx:0, dy:0, dz:0, ...k.look}} : last;
        last = v; return {t:k.t, v, e:k.e};
      });
    }
    const keys = S._cam;
    if (!keys.length || T <= keys[0].t) return keys[0]?.v || zero;
    for (let i = 1; i < keys.length; i++) {
      if (T < keys[i].t) {
        const a = keys[i - 1], b = keys[i], f = EASE[b.e || 'inout'](clamp01((T - a.t) / Math.max(1e-6, b.t - a.t)));
        const mix = (p, q) => ({dx:lerp(p.dx, q.dx, f), dy:lerp(p.dy, q.dy, f), dz:lerp(p.dz || 0, q.dz || 0, f)});
        return {pos:mix(a.v.pos, b.v.pos), look:mix(a.v.look, b.v.look)};
      }
    }
    return keys[keys.length - 1].v;
  }
  function shakeAt(S, T, reduced) {
    if (reduced) return {x:0, y:0};
    let x = 0, y = 0;
    for (const s of S.shakes) {
      const age = T - s.t;
      if (age < 0 || age > s.dur) continue;
      const fall = 1 - age / s.dur;
      x += Math.sin(age * 71) * s.amp * fall; y += Math.cos(age * 53) * s.amp * fall * .7;
    }
    return {x, y};
  }
  const ramp = (T, t0, t1, edge = .35) => T < t0 || T > t1 ? 0 : Math.min(1, (T - t0) / edge, (t1 - T) / edge);
  /** The spotlight: which card it follows and how bright it is. */
  function spotAt(S, T) {
    let best = null;
    for (const s of S.spots) { const a = ramp(T, s.t0, s.t1); if (a > 0 && (!best || a > best.amount)) best = {card:s.card, amount:a}; }
    return best;
  }
  function dimAt(S, T, reduced) { let d = 0; for (const s of S.dims) d = Math.max(d, s.amount * (reduced ? (T >= s.t0 && T <= s.t1 ? 1 : 0) : ramp(T, s.t0, s.t1, .45))); return d; }
  /** A bright sweep of light across a card's foil (0..1 while it runs, otherwise -1). */
  function sweepAt(S, i, T) { for (const s of S.sweeps) if (s.card === i && T >= s.t && T < s.t + s.dur) return (T - s.t) / s.dur; return -1; }

  // ---------- HTML overlay ----------
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
  const initials = name => name.replace(/^The /, '').split(/\s+/).map(p => p[0]).join('').slice(0, 2);
  const shortName = name => name.replace(/^The /, '');
  const BELL_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a1.5 1.5 0 0 1 1.5 1.5v.6A6.5 6.5 0 0 1 18.5 10.5v4l2 3H3.5l2-3v-4A6.5 6.5 0 0 1 10.5 4.1v-.6A1.5 1.5 0 0 1 12 2Zm-2.6 17h5.2a2.6 2.6 0 0 1-5.2 0Z" fill="currentColor"/></svg>';
  const MIC_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a3.5 3.5 0 0 1 3.5 3.5v6a3.5 3.5 0 0 1-7 0v-6A3.5 3.5 0 0 1 12 2Zm-6.5 9.5h2a4.5 4.5 0 0 0 9 0h2a6.5 6.5 0 0 1-5.5 6.4V21h3v2h-8v-2h3v-3.1a6.5 6.5 0 0 1-5.5-6.4Z" fill="currentColor"/></svg>';

  function buildOverlay(root, S, artById = {}) {
    root.innerHTML = '';
    root.className = `tt-overlay tt-mode-${S.mode} tt-plates-${S.plates || 'none'}`;
    const plates = el('div', 'tt-plates');
    S.plateUi = [];
    if (S.plates) {
      S.cards.forEach((c, i) => {
        if (c.plate == null) return;
        const w = TT.WRESTLERS[c.id];
        const plate = el('div', `tt-plate tt-plate-${c.plate}`);
        plate.style.setProperty('--plate', w.plate);
        const art = artById[c.id];
        plate.innerHTML = `<div class="tt-mini${art ? '' : ' is-plain'}"${art ? ` style="background-image:url('${art}')"` : ''}>${art ? '' : initials(w.name)}</div>
          <div class="tt-plate-body"><div class="tt-plate-top"><b class="tt-name">${esc(w.name)}</b><em class="tt-legal"></em></div>
            <div class="tt-hp" role="meter" aria-label="${esc(w.name)} hit points" aria-valuemin="0" aria-valuemax="${c.hp0}"><i class="tt-ghost"></i><i class="tt-fill"></i><span class="tt-hp-num">${c.hp0} HP</span></div>
            <div class="tt-mom" aria-label="Momentum"><span></span><span></span><span></span><span></span><span></span><em>Momentum</em></div></div>`;
        plates.append(plate);
        S.plateUi.push({i, plate, fill:plate.querySelector('.tt-fill'), ghost:plate.querySelector('.tt-ghost'), num:plate.querySelector('.tt-hp-num'),
          meter:plate.querySelector('.tt-hp'), pips:[...plate.querySelectorAll('.tt-mom span')], legal:plate.querySelector('.tt-legal'),
          last:{hp:-1, mom:-1, legal:null, turn:null}});
      });
    }
    const emblem = el('div', 'tt-emblem', `<span class="tt-emblem-kicker">Turnbuckle Tussle</span><b>${esc(S.title)}</b><div class="tt-order"></div>`);
    const announce = el('div', 'tt-announce', `<i>${MIC_SVG}</i><span></span>`);
    announce.setAttribute('aria-live', 'polite');
    const bell = el('div', 'tt-bell', `<i>${BELL_SVG}</i><span>Ding ding ding</span>`);
    const roll = el('div', 'tt-roll', '<b class="tt-roll-title">Roll for order · D100</b><div class="tt-roll-dice"></div><span class="tt-roll-note">Highest goes first · ties roll again</span>');
    const caption = el('div', 'tt-caption', '<em class="tt-cap-badge"></em><small class="tt-cap-kicker"></small><b></b><span></span>');
    caption.setAttribute('aria-live', 'polite');
    const big = el('div', 'tt-big');
    root.append(plates, emblem, announce, bell, roll, caption, big);
    S.ui = {emblem, order:emblem.querySelector('.tt-order'), announce, announceText:announce.querySelector('span'), bell, roll,
      rollDice:roll.querySelector('.tt-roll-dice'), caption, capBadge:caption.querySelector('.tt-cap-badge'), capKicker:caption.querySelector('.tt-cap-kicker'),
      capTitle:caption.querySelector('b'), capSub:caption.querySelector('span'), big, last:{caption:null, order:null, big:null, announce:null, roll:null, turn:null}};
  }

  function currentTurn(S, T) { let cur = null; for (const t of S.turns) if (t.t <= T) cur = t; return cur; }
  function legalAt(S, i, T) { let v = null; for (const l of S.legal) if (l.card === i && l.t <= T) v = l.legal; return v; }

  function updateOverlay(S, T, reduced) {
    const ui = S.ui, L = ui.last;
    const intro = reduced ? (T >= .8 ? 1 : 0) : clamp01((T - .8) / .6);
    const turn = currentTurn(S, T);
    for (const p of S.plateUi) {
      const i = p.i, c = S.cards[i];
      const hp = hpAt(S, i, T, reduced), ghost = reduced ? hp : hpAt(S, i, Math.max(0, T - .55));
      const pct = v => `${(v / c.hp0) * 100}%`;
      p.fill.style.width = pct(hp); p.ghost.style.width = pct(Math.max(hp, ghost));
      const shown = Math.round(hp);
      if (shown !== p.last.hp) {
        p.num.textContent = `${shown} HP`; p.meter.setAttribute('aria-valuenow', shown); p.last.hp = shown;
        p.plate.classList.toggle('is-low', shown <= 35 && shown > 0);
        p.plate.classList.toggle('is-out', shown === 0);
      }
      const mom = momAt(S, i, T);
      if (mom !== p.last.mom) { p.pips.forEach((s, n) => s.classList.toggle('on', n < mom)); p.plate.classList.toggle('is-full', mom >= 5); p.last.mom = mom; }
      const legal = legalAt(S, i, T);
      if (legal !== p.last.legal) { p.legal.textContent = legal == null ? '' : legal ? 'In the ring' : 'On the apron'; p.plate.classList.toggle('is-apron', legal === false); p.last.legal = legal; }
      const isTurn = !!turn && turn.card === i && T < (S.turnsEnd || Infinity);
      if (isTurn !== p.last.turn) { p.plate.classList.toggle('is-turn', isTurn); p.last.turn = isTurn; }
      p.plate.style.opacity = intro;
      p.plate.style.transform = reduced ? '' : `translateY(${(1 - intro) * -30}px)`;
    }
    // Order chips, with the wrestler whose turn it is lit up.
    const order = S.order.filter(o => T >= o.t0 && T < o.t1).pop() || null;
    const turnKey = order ? `${S.order.indexOf(order)}:${turn ? turn.card : '-'}` : null;
    if (turnKey !== L.order) {
      L.order = turnKey;
      ui.order.innerHTML = order ? (order.label ? `<i>${esc(order.label)}</i>` : '') + order.list.map((ci, n) => {
        const w = TT.WRESTLERS[S.cards[ci].id];
        return `<span class="${turn && turn.card === ci ? 'is-now' : ''}" style="--plate:${w.plate}"><em>${n + 1}</em>${esc(shortName(w.name))}</span>`;
      }).join('') : '';
    }
    // Announcer line (captioned whether or not the device voice is on).
    const ann = S.announce.filter(a => T >= a.t0 && T < a.t1).pop() || null;
    if (ann !== L.announce) { L.announce = ann; ui.announce.classList.toggle('is-on', !!ann); if (ann) ui.announceText.textContent = ann.text; }
    // Ring bell indicator (the sound itself is optional; this caption always shows).
    const ringing = S.bell.some(b => T >= b.t && T < b.t + .5 + b.rings * .42);
    ui.bell.classList.toggle('is-on', ringing);
    if (ringing && !reduced) ui.bell.style.setProperty('--swing', `${Math.sin(T * 26) * 16}deg`);
    // D100 roll-off panel.
    const roll = S.rolls.find(r => T >= r.t0 && T < r.t1) || null;
    if (roll !== L.roll) {
      L.roll = roll;
      ui.roll.classList.toggle('is-on', !!roll);
      ui.rollDice.innerHTML = roll ? roll.rolls.map(r => {
        const w = TT.WRESTLERS[S.cards[r.card].id];
        return `<div class="tt-die-row" style="--plate:${w.plate}"><b class="tt-die">00</b><span>${esc(shortName(w.name))}</span><em></em></div>`;
      }).join('') : '';
      if (roll) roll.nodes = [...ui.rollDice.querySelectorAll('.tt-die-row')];
    }
    if (roll) {
      const ranked = [...roll.rolls].sort((p, q) => q.value - p.value);
      roll.rolls.forEach((r, n) => {
        const row = roll.nodes[n], settled = reduced || T >= r.settle;
        const v = settled ? r.value : 1 + Math.floor(hash(Math.floor(T * 18) * 31 + n * 7) * 100);
        row.firstChild.textContent = String(v).padStart(2, '0');
        row.classList.toggle('is-set', settled);
        const allSet = roll.rolls.every(q => reduced || T >= q.settle + .25);
        row.lastChild.textContent = allSet ? ['1st', '2nd', '3rd', '4th'][ranked.indexOf(r)] || '' : '';
        row.classList.toggle('is-first', allSet && ranked[0] === r);
      });
    }
    // Caption bar: move name big, with the tier badge and a result line.
    const cap = S.captions.filter(c => T >= c.t0 && T < c.t1).pop() || null;
    if (cap !== L.caption) {
      L.caption = cap;
      ui.caption.className = `tt-caption ${cap ? 'is-on tt-cap-' + cap.kind : ''}`;
      ui.caption.style.setProperty('--move', cap?.colour || '#ffd23f');
      if (cap) { ui.capTitle.textContent = cap.title; ui.capSub.textContent = cap.sub; ui.capKicker.textContent = cap.kicker; ui.capBadge.textContent = cap.badge; }
    }
    const big = S.big.filter(b => T >= b.t && T < b.t + b.dur).pop() || null;
    if (big !== L.big) {
      L.big = big;
      ui.big.className = `tt-big ${big ? 'is-on tt-big-' + big.kind : ''}`;
      ui.big.textContent = big ? big.text : '';
    }
    if (big) {
      const age = (T - big.t) / big.dur;
      const pop = reduced ? 1 : (age < .15 ? EASE.back(age / .15) : 1);
      const fade = age > .8 ? 1 - (age - .8) / .2 : 1;
      ui.big.style.transform = `translate(-50%, -50%) scale(${(.4 + .6 * pop).toFixed(3)})`;
      ui.big.style.opacity = big.kind === 'win' ? 1 : fade.toFixed(3);
    }
  }

  Object.assign(TT, {CARD, EASE, FIELDS, REST, HOMES, cameraHome, hash, createStage, poseAt, hpAt, momAt, cameraAt, shakeAt, spotAt, dimAt, sweepAt,
    buildOverlay, updateOverlay});
})();
