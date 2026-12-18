// Turnbuckle Tussle · Main Event: the TV show's shared core (stage 2, 17 December 2026).
// Ported from the look test on claude/turnbuckle-main-event (prototypes/turnbuckle-main-event: timeline.js, cards.js,
// moves.js, flat.js, audio.js), turned into one ES module. Nothing here decides anything: main-event-view.js builds a
// stage for each update from the server's stored events (who hit whom, with which named move, for how much), and the
// 3D ring (main-event-ring.js) or the flat canvas (createFlat, below) draws that stage at any clock time.
// Changes from the look test: the wrestler data comes from the cleared roster (public/main-event-roster.js, the 20
// Showstoppers only), card faces use the code-drawn portraits from public/slam-deck-art.js (the look test's Canva
// illustrations are not used), and the flat renderer can take a new stage without being rebuilt.
// Sound (TT.audio) is opt-in and TV only: a Web Audio bell and the device's own speech voice, never a recording.
import {SHOWSTOPPERS, CLASSES as ROSTER_CLASSES, damageFor} from './main-event-roster.js';

const TT = {};
export default TT;

// ---- roster, in the look test's shape ----
const CLASS_COLOURS = {strike:'#ff4d3a', grapple:'#3d7bff', aerial:'#c13bff'};
TT.CLASSES = Object.fromEntries(Object.entries(ROSTER_CLASSES).map(([id, item]) => [id, {...item, colour:CLASS_COLOURS[id]}]));
const WORD = {punch:'POW!', chop:'CHOP!', clothesline:'WHAM!', dropkick:'BAM!', rebound:'CRASH!', bodyslam:'SLAM!', suplex:'THUD!',
  backbreaker:'OOF!', elbow:'BOOM!', splash:'SPLASH!', crossbody:'CRASH!', missile:'BAM!', moonsault:'BOOM!', 'fin-rocket':'KA-BOOM!', 'fin-lift':'KA-BOOM!'};
TT.RULE = {grapple:'Target at 85 HP or less', aerial:'Not two turns running', signature:'Costs 3 momentum',
  finisher:'Full momentum · target at 35 HP or less', basic:'Always ready'};
TT.WORD = WORD;
TT.WRESTLERS = {};
for (const w of SHOWSTOPPERS) {
  TT.WRESTLERS[w.id] = {id:w.id, name:w.name, tag:w.gimmick, set:'showstoppers', stats:w.stats, plate:w.colours[0], accent:w.colours[1] ?? '#ffffff',
    no:w.no, art:true, moves:w.moves.map(m => ({...m, word:WORD[m.anim], rule:m.tier === 'special' ? (m.cls === 'strike' ? TT.RULE.basic : TT.RULE[m.cls]) : TT.RULE[m.tier]}))};
}
TT.SETS = {showstoppers:{label:'Showstoppers', count:SHOWSTOPPERS.length}};
TT.damage = (wrestler, move) => damageFor(wrestler, move);

// ---- from the look test: timeline.js ----
// Turnbuckle Tussle · Main Event look test, version 2 (16 December 2026). Not wired into the game.
// The shared core for the 3D ring (ring3d.js) and the flat fallback (flat.js): a stage builder that turns a script
// into keyframes and timed events, the evaluators that read them at any clock time T, and the HTML overlay.
// Everything on screen is a pure function of T, so any frame can be drawn again exactly (the real game would
// animate the server's stored outcome the same way). Classic script, so the flat version runs from file://.
{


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
  // Hold the two colliding cards for a few frames, then ease back onto their
  // original timeline. The sparks, camera, HP and server clock keep moving.
  if (card.contacts) for (const contact of card.contacts) {
    const age = T - contact.t;
    if (age < 0 || age >= contact.hold + .32) continue;
    if (age < contact.hold) T = contact.t;
    else T -= contact.hold * (1 - EASE.inout((age - contact.hold) / .32));
    break;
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
    // The zero-time key is the previous snapshot (or a reconnect), never a heal.
    const f = reduced || h.t === 0 ? 1 : Math.min(1, (T - h.t) / .45);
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
}

// ---- from the look test: cards.js ----
// Turnbuckle Tussle · Main Event look test, version 2: the card face, card back, foil masks and sealed pack,
// all drawn in code on canvases. Faces are 768 × 1152 so a card stays crisp when it fills a third of a 1080p
// screen. Rarity: standard, foil and prism (the owner's "rarer card with a more detailed design and a sheeny foil
// surface"). Classic script so the flat fallback works from file://.
{

const W = 768, H = 1152, INK = '#14092b';
const NAME_FONT = '"Lilita One", "Arial Black", system-ui, sans-serif';
const CALL_FONT = 'Bungee, "Arial Black", Impact, system-ui, sans-serif';
const BODY_FONT = 'Outfit, "Segoe UI", system-ui, sans-serif';
const font = (weight, size, family) => `${weight} ${size}px ${family}`;

// Set palettes: the comedy Showstoppers wear gold and magenta; the realistic Contenders wear chrome and crimson.
const STYLE = {
  showstoppers: {frame:['#fff4b8', '#ffd23f', '#d68c0a', '#ffe684'], panel:['#fffaf0', '#f3e4c2'], text:INK, soft:'#5b4a6e',
    banner:['#ff3b30', '#ff4fa3'], bannerEdge:INK, chip:'#fffdf7', chipEdge:INK, label:'SHOWSTOPPERS'},
  contenders: {frame:['#ffffff', '#c3ccda', '#6f7a8e', '#eef2f8'], panel:['#20242f', '#0d0f15'], text:'#f4f6fb', soft:'#a9b1c4',
    banner:['#b5121b', '#5a0a10'], bannerEdge:'#e9eef6', chip:'#262b38', chipEdge:'#4a5266', label:'CONTENDERS'},
};
const RARITY = {
  standard: {label:'Standard', hp:0},
  foil: {label:'Foil', hp:5},
  prism: {label:'Prism', hp:10},
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const f = c => Math.max(0, Math.min(255, Math.round(c + (amount < 0 ? c * amount : (255 - c) * amount))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function fit(ctx, text, maxWidth, size, weight, family, min = 12) {
  let s = size;
  do { ctx.font = font(weight, s, family); s -= 1; } while (ctx.measureText(text).width > maxWidth && s > min);
  return s + 1;
}
function star(ctx, cx, cy, r, points = 5, inner = .45) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / points, q = i % 2 ? r * inner : r;
    ctx[i ? 'lineTo' : 'moveTo'](cx + q * Math.cos(a), cy + q * Math.sin(a));
  }
  ctx.closePath();
}
function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}
const rainbow = (ctx, x0, y0, x1, y1, alpha = 1) => grad(ctx, x0, y0, x1, y1,
  ['#ff6ad5', '#ffd23f', '#7cff6b', '#4cc9f0', '#9d6bff', '#ff6ad5'].map(c => alpha === 1 ? c : c + Math.round(alpha * 255).toString(16).padStart(2, '0')));

function classIcon(ctx, cls, cx, cy, r) {
  const C = TT.CLASSES[cls];
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = C.colour; ctx.fill();
  ctx.lineWidth = Math.max(2, r * .16); ctx.strokeStyle = INK; ctx.stroke();
  ctx.translate(cx, cy); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (cls === 'strike') { // a fist-like burst: lightning bolt
    ctx.beginPath(); ctx.moveTo(r * .12, -r * .7); ctx.lineTo(-r * .42, r * .1); ctx.lineTo(-r * .02, r * .1);
    ctx.lineTo(-r * .16, r * .72); ctx.lineTo(r * .46, -r * .14); ctx.lineTo(r * .06, -r * .14); ctx.closePath(); ctx.fill();
  } else if (cls === 'grapple') { // two linked rings
    ctx.lineWidth = r * .22;
    ctx.beginPath(); ctx.arc(-r * .22, 0, r * .34, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(r * .22, 0, r * .34, 0, Math.PI * 2); ctx.stroke();
  } else { // an upward chevron: off the top rope
    ctx.lineWidth = r * .24;
    ctx.beginPath(); ctx.moveTo(-r * .48, r * .28); ctx.lineTo(0, -r * .24); ctx.lineTo(r * .48, r * .28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * .48, r * .62); ctx.lineTo(0, r * .14); ctx.lineTo(r * .48, r * .62); ctx.stroke();
  }
  ctx.restore();
}

// A generic athlete's silhouette for Contenders without art yet.
function silhouette(ctx, cx, top, scale, colour) {
  ctx.save(); ctx.fillStyle = colour; ctx.translate(cx, top); ctx.scale(scale, scale);
  ctx.beginPath(); ctx.ellipse(0, 70, 52, 62, 0, 0, Math.PI * 2); ctx.fill(); // head
  ctx.beginPath(); ctx.moveTo(-34, 118); ctx.lineTo(34, 118); ctx.lineTo(40, 160); ctx.lineTo(-40, 160); ctx.closePath(); ctx.fill(); // neck
  ctx.beginPath(); // shoulders and arms
  ctx.moveTo(-60, 150); ctx.quadraticCurveTo(-190, 160, -210, 250); ctx.lineTo(-230, 430); ctx.lineTo(-150, 440); ctx.lineTo(-138, 300);
  ctx.lineTo(-120, 470); ctx.lineTo(120, 470); ctx.lineTo(138, 300); ctx.lineTo(150, 440); ctx.lineTo(230, 430); ctx.lineTo(210, 250);
  ctx.quadraticCurveTo(190, 160, 60, 150); ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** Draws a wrestler's card face. opts: {art (Image or null), rarity, look, level} */
function drawCardFace(canvas, id, {art = null, rarity = 'standard', look = 'Classic look', level = 1} = {}) {
  const w = TT.WRESTLERS[id], st = STYLE[w.set], ctx = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  const prism = rarity === 'prism', foil = rarity === 'foil';
  // Frame: ink edge, a metal band in the set's colours (rainbow foil for a prism card), inner ink line, panel.
  rr(ctx, 0, 0, W, H, 62); ctx.fillStyle = INK; ctx.fill();
  rr(ctx, 12, 12, W - 24, H - 24, 52);
  ctx.fillStyle = prism ? rainbow(ctx, 0, 0, W, H) : foil ? grad(ctx, 0, 0, W, H, ['#ffffff', '#dfe6f2', '#ffe27a', '#ffffff', '#b8c2d6', '#ffd23f', '#ffffff'])
    : grad(ctx, 0, 0, W, H, st.frame);
  ctx.fill();
  if (prism || foil) { // engraved diagonal lines and sparkles in the metal
    ctx.save(); rr(ctx, 12, 12, W - 24, H - 24, 52); ctx.clip();
    ctx.globalAlpha = .3; ctx.strokeStyle = foil ? '#b08a12' : '#fff'; ctx.lineWidth = 3;
    for (let x = -H; x < W; x += 18) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H, H); ctx.stroke(); }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 26; i++) {
      const along = i / 26, side = i % 4;
      const x = side === 0 ? 21 : side === 1 ? W - 21 : 40 + along * (W - 80), y = side < 2 ? 40 + along * (H - 80) : side === 2 ? 21 : H - 21;
      star(ctx, x, y, 9, 4, .3); ctx.fillStyle = '#fff'; ctx.fill();
    }
    ctx.restore();
  }
  rr(ctx, 30, 30, W - 60, H - 60, 40); ctx.fillStyle = INK; ctx.fill();
  rr(ctx, 35, 35, W - 70, H - 70, 36); ctx.fillStyle = grad(ctx, 0, 0, 0, H, st.panel); ctx.fill();
  if (prism) { // a faint starburst behind the move list on the top-tier card
    ctx.save(); rr(ctx, 35, 35, W - 70, H - 70, 36); ctx.clip(); ctx.globalAlpha = .13;
    for (let i = 0; i < 28; i++) {
      const a = i * Math.PI / 14; ctx.fillStyle = i % 2 ? '#ff6ad5' : '#4cc9f0';
      ctx.beginPath(); ctx.moveTo(W / 2, 900); ctx.lineTo(W / 2 + 900 * Math.cos(a), 900 + 900 * Math.sin(a));
      ctx.lineTo(W / 2 + 900 * Math.cos(a + .11), 900 + 900 * Math.sin(a + .11)); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // Portrait window.
  const PX = 50, PY = 50, PW = W - 100, PH = 612;
  ctx.save(); rr(ctx, PX, PY, PW, PH, 28); ctx.clip();
  if (art) {
    const s = Math.max(PW / art.width, PH / art.height), sw = PW / s, sh = PH / s;
    ctx.drawImage(art, (art.width - sw) / 2, (art.height - sh) * (w.artY ?? .22), sw, sh, PX, PY, PW, PH);
  } else if (w.set === 'contenders') {
    ctx.fillStyle = grad(ctx, 0, PY, 0, PY + PH, [shade(w.plate, -.15), shade(w.plate, -.72)]); ctx.fillRect(PX, PY, PW, PH);
    const cone = ctx.createRadialGradient(W / 2, PY + 120, 20, W / 2, PY + 260, 420);
    cone.addColorStop(0, 'rgba(255,255,255,.34)'); cone.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cone; ctx.fillRect(PX, PY, PW, PH);
    silhouette(ctx, W / 2, PY + 150, 1.02, 'rgba(8,10,18,.72)');
    ctx.font = font(400, 22, CALL_FONT); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.fillText('ART TO COME', W / 2, PY + 112);
  } else {
    ctx.fillStyle = grad(ctx, 0, PY, 0, PY + PH, [shade(w.plate, .25), shade(w.plate, -.45)]); ctx.fillRect(PX, PY, PW, PH);
    ctx.globalAlpha = .22; ctx.fillStyle = w.accent;
    for (let i = 0; i < 18; i++) {
      const a = i * Math.PI / 9; ctx.beginPath(); ctx.moveTo(W / 2, 330);
      ctx.lineTo(W / 2 + 620 * Math.cos(a), 330 + 620 * Math.sin(a)); ctx.lineTo(W / 2 + 620 * Math.cos(a + .17), 330 + 620 * Math.sin(a + .17)); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const initials = w.name.replace(/^The /, '').split(/\s+/).map(p => p[0]).join('').slice(0, 2);
    ctx.beginPath(); ctx.arc(W / 2, 330, 168, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.beginPath(); ctx.arc(W / 2, 330, 160, 0, Math.PI * 2); ctx.fillStyle = grad(ctx, 0, 160, 0, 500, st.frame); ctx.fill();
    ctx.beginPath(); ctx.arc(W / 2, 330, 148, 0, Math.PI * 2); ctx.fillStyle = shade(w.plate, -.2); ctx.fill();
    ctx.font = font(400, 150, NAME_FONT); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = 14; ctx.strokeStyle = INK; ctx.strokeText(initials, W / 2, 342);
    ctx.fillStyle = '#fff'; ctx.fillText(initials, W / 2, 342);
    ctx.font = font(400, 22, CALL_FONT); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillText('ART TO COME', W / 2, 545);
  }
  if (prism) { // holographic wash over the art
    ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = .5;
    ctx.fillStyle = rainbow(ctx, PX, PY, PX + PW, PY + PH); ctx.fillRect(PX, PY, PW, PH);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  const sheen = ctx.createLinearGradient(0, PY, 0, PY + 140);
  sheen.addColorStop(0, 'rgba(255,255,255,.26)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen; ctx.fillRect(PX, PY, PW, 140);
  const foot = ctx.createLinearGradient(0, PY + PH - 130, 0, PY + PH);
  foot.addColorStop(0, 'rgba(10,6,24,0)'); foot.addColorStop(1, 'rgba(10,6,24,.6)');
  ctx.fillStyle = foot; ctx.fillRect(PX, PY + PH - 130, PW, 130);
  ctx.restore();
  rr(ctx, PX, PY, PW, PH, 28); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();

  // Set badge, roster number, look and level, hit points.
  const pill = (x, y, wdt, h, fill, edge) => { rr(ctx, x, y, wdt, h, h / 2); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = edge; ctx.stroke(); };
  ctx.textBaseline = 'middle';
  ctx.font = font(400, 19, CALL_FONT);
  const setW = ctx.measureText(st.label).width + 74;
  pill(66, 66, setW, 46, 'rgba(20,9,43,.82)', grad(ctx, 0, 66, 0, 112, st.frame));
  if (w.set === 'showstoppers') { star(ctx, 92, 89, 14); ctx.fillStyle = '#ffd23f'; ctx.fill(); }
  else { ctx.beginPath(); ctx.moveTo(80, 76); ctx.lineTo(104, 76); ctx.lineTo(104, 92); ctx.quadraticCurveTo(104, 104, 92, 108); ctx.quadraticCurveTo(80, 104, 80, 92); ctx.closePath(); ctx.fillStyle = '#e9eef6'; ctx.fill(); }
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText(st.label, 114, 90);
  const total = TT.SETS[w.set].count, num = `${String(w.no).padStart(2, '0')}/${total}`;
  ctx.font = font(400, 22, CALL_FONT); const numW = ctx.measureText(num).width + 36;
  pill(W - 66 - numW, 66, numW, 46, 'rgba(20,9,43,.82)', grad(ctx, 0, 66, 0, 112, st.frame));
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(num, W - 66 - numW / 2, 90);
  // Look and level marker (for the unlock idea).
  const lookText = rarity === 'standard' ? `${look.toUpperCase()} · LV ${level}` : `${RARITY[rarity].label.toUpperCase()} · LV ${level}`;
  ctx.font = font(400, 16, CALL_FONT); const lookW = ctx.measureText(lookText).width + 30;
  pill(W - 66 - lookW, 120, lookW, 34, prism ? rainbow(ctx, W - 66 - lookW, 0, W - 66, 0) : foil ? '#ffd23f' : 'rgba(20,9,43,.7)', INK);
  ctx.fillStyle = prism || foil ? INK : '#fff'; ctx.fillText(lookText, W - 66 - lookW / 2, 138);
  // Hit points chip.
  const hp = 100 + RARITY[rarity].hp;
  pill(66, PY + PH - 92, 170, 52, '#fff', INK);
  ctx.font = font(400, 18, CALL_FONT); ctx.fillStyle = '#d61f45'; ctx.textAlign = 'left'; ctx.fillText('HP', 86, PY + PH - 65);
  ctx.font = font(400, 40, NAME_FONT); ctx.fillStyle = INK; ctx.fillText(String(hp), 128, PY + PH - 63);

  // Name banner across the foot of the portrait.
  const BY = 628, BH = 116;
  ctx.beginPath(); ctx.moveTo(20, BY + 10); ctx.lineTo(W - 20, BY); ctx.lineTo(W - 20, BY + BH - 10); ctx.lineTo(20, BY + BH); ctx.closePath();
  ctx.fillStyle = grad(ctx, 0, BY, W, BY + BH, st.banner); ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = st.bannerEdge; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(40, BY + 14, W - 80, 10);
  const nameSize = fit(ctx, w.name, W - 110, 74, 400, NAME_FONT);
  ctx.textAlign = 'center'; ctx.font = font(400, nameSize, NAME_FONT); ctx.lineJoin = 'round';
  ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.strokeText(w.name, W / 2, BY + 50); ctx.fillStyle = '#fff'; ctx.fillText(w.name, W / 2, BY + 50);
  const tagSize = fit(ctx, w.tag, W - 120, 26, 800, BODY_FONT);
  ctx.font = font(800, tagSize, BODY_FONT); ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillText(w.tag, W / 2, BY + 94);

  // Stats line.
  const s = w.stats, statText = [['POW', s.power], ['SPD', s.speed], ['AGI', s.agility], ['STA', s.stamina]];
  statText.forEach(([label, value], i) => {
    const cx = 132 + i * 168;
    ctx.font = font(400, 17, CALL_FONT); ctx.fillStyle = st.soft; ctx.textAlign = 'right'; ctx.fillText(label, cx, 772);
    ctx.font = font(400, 32, NAME_FONT); ctx.fillStyle = st.text; ctx.textAlign = 'left'; ctx.fillText(String(value), cx + 8, 773);
  });

  // The four move tiers. Numbers are the damage the move does for this wrestler (stat adjustment included).
  const hit = m => TT.damage(w, m);
  const moves = w.moves, basics = moves.filter(m => m.tier === 'basic'), specials = moves.filter(m => m.tier === 'special');
  const sig = moves.find(m => m.tier === 'signature'), fin = moves.find(m => m.tier === 'finisher');
  // Basics: one compact line.
  rr(ctx, 50, 796, W - 100, 44, 14); ctx.fillStyle = st.chip; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = st.chipEdge; ctx.stroke();
  ctx.font = font(400, 15, CALL_FONT); ctx.fillStyle = st.soft; ctx.textAlign = 'left'; ctx.fillText('BASICS', 68, 819);
  const basicText = basics.map(b => b.name).join('  ·  ');
  const bs = fit(ctx, basicText, W - 300, 24, 800, BODY_FONT);
  ctx.font = font(800, bs, BODY_FONT); ctx.fillStyle = st.text; ctx.fillText(basicText, 150, 819);
  ctx.font = font(400, 26, NAME_FONT); ctx.textAlign = 'right'; ctx.fillText(basics.map(b => hit(b)).join(' · '), W - 66, 820);
  // Specials: one row each, with class icon, name, rule and power.
  specials.forEach((m, i) => {
    const y = 848 + i * 54;
    rr(ctx, 50, y, W - 100, 48, 14); ctx.fillStyle = st.chip; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = st.chipEdge; ctx.stroke();
    classIcon(ctx, m.cls, 78, y + 24, 17);
    const ns = fit(ctx, m.name, 330, 27, 800, BODY_FONT);
    ctx.font = font(800, ns, BODY_FONT); ctx.textAlign = 'left'; ctx.fillStyle = st.text; ctx.fillText(m.name, 106, y + 25);
    ctx.font = font(600, 16, BODY_FONT); ctx.fillStyle = st.soft; ctx.textAlign = 'right'; ctx.fillText(m.rule, W - 120, y + 25);
    ctx.font = font(400, 32, NAME_FONT); ctx.fillStyle = st.text; ctx.fillText(String(hit(m)), W - 66, y + 26);
  });
  // Signature: gold bar.
  const SY = 962;
  rr(ctx, 50, SY, W - 100, 54, 16); ctx.fillStyle = grad(ctx, 0, SY, W, SY + 54, ['#fff1a8', '#ffd23f', '#e7a514']); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  star(ctx, 80, SY + 27, 15); ctx.fillStyle = INK; ctx.fill();
  ctx.font = font(400, 14, CALL_FONT); ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.fillText('SIGNATURE', 104, SY + 18);
  const ss = fit(ctx, sig.name, 400, 31, 400, NAME_FONT);
  ctx.font = font(400, ss, NAME_FONT); ctx.fillText(sig.name, 104, SY + 38);
  ctx.font = font(600, 15, BODY_FONT); ctx.textAlign = 'right'; ctx.fillText(sig.rule, W - 122, SY + 28);
  ctx.font = font(400, 34, NAME_FONT); ctx.fillText(String(hit(sig)), W - 66, SY + 29);
  // Finisher: the biggest bar, red-hot on ink.
  const FY = 1024;
  rr(ctx, 46, FY, W - 92, 72, 18); ctx.fillStyle = grad(ctx, 0, FY, W, FY + 72, ['#2a0610', '#a3001b', '#ff4d1a']); ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = '#ffd23f'; ctx.stroke();
  ctx.save(); ctx.translate(82, FY + 36); // a flame mark
  ctx.beginPath(); ctx.moveTo(0, -24); ctx.quadraticCurveTo(22, -2, 12, 18); ctx.quadraticCurveTo(0, 26, -12, 18); ctx.quadraticCurveTo(-20, 2, -4, -8);
  ctx.quadraticCurveTo(-2, 2, 4, 4); ctx.quadraticCurveTo(8, -10, 0, -24); ctx.closePath(); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.restore();
  ctx.font = font(400, 15, CALL_FONT); ctx.fillStyle = '#ffd23f'; ctx.textAlign = 'left'; ctx.fillText('FINISHER', 110, FY + 20);
  const fs = fit(ctx, fin.name, 410, 38, 400, NAME_FONT);
  ctx.font = font(400, fs, NAME_FONT); ctx.fillStyle = '#fff'; ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.strokeText(fin.name, 110, FY + 48); ctx.fillText(fin.name, 110, FY + 48);
  ctx.font = font(600, 14, BODY_FONT); ctx.textAlign = 'right'; ctx.fillStyle = '#ffe9b0'; ctx.fillText('Full momentum', W - 130, FY + 26); ctx.fillText('target ≤ 35 HP', W - 130, FY + 46);
  ctx.font = font(400, 40, NAME_FONT); ctx.fillStyle = '#fff'; ctx.fillText(String(hit(fin)), W - 66, FY + 38);
  return canvas;
}

/** The foil mask (grey levels: how strongly the sheen shows) for a set and rarity. Small, since it is soft. */
function drawFoilMask(canvas, rarity = 'standard') {
  const ctx = canvas.getContext('2d'), k = .25; canvas.width = W * k; canvas.height = H * k;
  ctx.scale(k, k);
  const prism = rarity === 'prism', foil = rarity === 'foil';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = prism ? '#fff' : foil ? '#e0e0e0' : '#9a9a9a'; // frame band
  rr(ctx, 8, 8, W - 16, H - 16, 54); ctx.fill();
  ctx.fillStyle = '#000'; rr(ctx, 30, 30, W - 60, H - 60, 40); ctx.fill();
  ctx.fillStyle = prism ? '#6a6a6a' : foil ? '#3a3a3a' : '#1c1c1c'; rr(ctx, 50, 50, W - 100, 612, 28); ctx.fill(); // art
  ctx.fillStyle = prism ? '#7a7a7a' : '#8a8a8a'; ctx.fillRect(20, 628, W - 40, 116); // banner
  ctx.fillStyle = prism ? '#ffffff' : '#bbbbbb'; rr(ctx, 50, 962, W - 100, 54, 16); ctx.fill(); // signature
  ctx.fillStyle = prism ? '#ffffff' : '#c8c8c8'; rr(ctx, 46, 1024, W - 92, 72, 18); ctx.fill(); // finisher
  if (prism) { ctx.fillStyle = '#505050'; ctx.fillRect(35, 760, W - 70, 196); }
  return canvas;
}

/** The shared card back. */
function drawCardBack(canvas) {
  const ctx = canvas.getContext('2d'); canvas.width = W; canvas.height = H;
  rr(ctx, 0, 0, W, H, 62); ctx.fillStyle = INK; ctx.fill();
  rr(ctx, 12, 12, W - 24, H - 24, 52); ctx.fillStyle = grad(ctx, 0, 0, W, H, ['#fff4b8', '#ffd23f', '#d68c0a', '#ffe684']); ctx.fill();
  rr(ctx, 30, 30, W - 60, H - 60, 40); ctx.fillStyle = INK; ctx.fill();
  ctx.save(); rr(ctx, 35, 35, W - 70, H - 70, 36); ctx.clip();
  const bg = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 760);
  bg.addColorStop(0, '#4b1fb8'); bg.addColorStop(.6, '#200b52'); bg.addColorStop(1, '#0c0522');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // Three ring ropes sweeping across the back.
  [['#ff3b30', -180], ['#f4f1ff', -110], ['#2f6bff', -40]].forEach(([c, off]) => {
    ctx.strokeStyle = c; ctx.lineWidth = 22; ctx.globalAlpha = .55;
    ctx.beginPath(); ctx.moveTo(-40, H * .72 + off); ctx.quadraticCurveTo(W / 2, H * .5 + off, W + 40, H * .3 + off); ctx.stroke();
    ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-40, H * .72 + off - 6); ctx.quadraticCurveTo(W / 2, H * .5 + off - 6, W + 40, H * .3 + off - 6); ctx.stroke();
  });
  // A faint field of small stars.
  for (let i = 0; i < 70; i++) {
    const x = (Math.sin(i * 91.7) * .5 + .5) * W, y = (Math.sin(i * 47.3 + 1) * .5 + .5) * H;
    star(ctx, x, y, 6 + (i % 4) * 2); ctx.fillStyle = 'rgba(255,210,63,.18)'; ctx.fill();
  }
  ctx.restore();
  // Central turnbuckle-pad emblem.
  ctx.save(); ctx.translate(W / 2, H / 2);
  ctx.rotate(Math.PI / 4); rr(ctx, -170, -170, 340, 340, 54); ctx.fillStyle = INK; ctx.fill();
  rr(ctx, -158, -158, 316, 316, 46); ctx.fillStyle = grad(ctx, -158, -158, 158, 158, ['#fff4b8', '#ffd23f', '#d68c0a']); ctx.fill();
  rr(ctx, -120, -120, 240, 240, 34); ctx.fillStyle = '#d61f45'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
  ctx.restore();
  ctx.font = font(400, 128, CALL_FONT); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 16; ctx.strokeStyle = INK; ctx.strokeText('TT', W / 2, H / 2 + 8); ctx.fillStyle = '#fff'; ctx.fillText('TT', W / 2, H / 2 + 8);
  ctx.font = font(400, 64, NAME_FONT); ctx.lineWidth = 10;
  ctx.strokeText('TURNBUCKLE', W / 2, 150); ctx.fillStyle = '#ffd23f'; ctx.fillText('TURNBUCKLE', W / 2, 150);
  ctx.strokeText('TUSSLE', W / 2, 222); ctx.fillText('TUSSLE', W / 2, 222);
  rr(ctx, W / 2 - 190, H - 210, 380, 76, 38); ctx.fillStyle = INK; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#ffd23f'; ctx.stroke();
  ctx.font = font(400, 38, CALL_FONT); ctx.fillStyle = '#fff'; ctx.fillText('MAIN EVENT', W / 2, H - 170);
  return canvas;
}
function drawBackMask(canvas) {
  const ctx = canvas.getContext('2d'), k = .25; canvas.width = W * k; canvas.height = H * k; ctx.scale(k, k);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#aaa'; rr(ctx, 8, 8, W - 16, H - 16, 54); ctx.fill(); ctx.fillStyle = '#000'; rr(ctx, 30, 30, W - 60, H - 60, 40); ctx.fill();
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#fff'; rr(ctx, -160, -160, 320, 320, 46); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#777'; ctx.fillRect(100, 100, W - 200, 160);
  return canvas;
}

/** A sealed foil pack (front), 512 × 768, with crimped ends. */
function drawPack(canvas, colourway = 0) {
  const ctx = canvas.getContext('2d'), PW = 512, PH = 768; canvas.width = PW; canvas.height = PH;
  const tints = [['#d9dde6', '#8f96a8', '#f4f6fb', '#6c7385'], ['#ffe9a6', '#d39b12', '#fff6cf', '#a8740a'], ['#ffc2e6', '#c13bff', '#bdf3ff', '#4c6bff']];
  const t = tints[colourway % tints.length];
  ctx.fillStyle = grad(ctx, 0, 0, PW, PH, [t[0], t[1], t[2], t[3], t[0]]); ctx.fillRect(0, 0, PW, PH);
  ctx.globalAlpha = .25; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; // foil crinkle
  for (let i = 0; i < 40; i++) { const y = (i * 53) % PH, x = (i * 97) % PW; ctx.beginPath(); ctx.moveTo(x - 60, y); ctx.lineTo(x + 30, y + 20); ctx.lineTo(x + 90, y - 8); ctx.stroke(); }
  ctx.globalAlpha = 1;
  // Crimped ends.
  for (const y0 of [0, PH - 70]) {
    ctx.fillStyle = 'rgba(20,9,43,.28)'; ctx.fillRect(0, y0, PW, 70);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let x = 0; x < PW; x += 16) ctx.fillRect(x, y0 + 6, 7, 58);
  }
  // Label.
  rr(ctx, 46, 170, PW - 92, 430, 34); ctx.fillStyle = INK; ctx.fill();
  rr(ctx, 56, 180, PW - 112, 410, 28); ctx.fillStyle = grad(ctx, 0, 180, 0, 590, ['#3a1590', '#140733']); ctx.fill();
  star(ctx, PW / 2, 360, 110, 5, .48); ctx.fillStyle = grad(ctx, 0, 250, 0, 470, ['#fff1a8', '#ffd23f', '#d68c0a']); ctx.fill();
  ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
  ctx.font = font(400, 58, CALL_FONT); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; ctx.fillText('TT', PW / 2, 372);
  ctx.font = font(400, 44, NAME_FONT); ctx.fillStyle = '#fff'; ctx.fillText('TURNBUCKLE TUSSLE', PW / 2, 228);
  ctx.font = font(400, 30, CALL_FONT); ctx.fillStyle = '#ffd23f'; ctx.fillText('MAIN EVENT', PW / 2, 510);
  ctx.font = font(700, 22, BODY_FONT); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillText('1 WRESTLER · SEALED', PW / 2, 555);
  ctx.font = font(400, 26, CALL_FONT); ctx.fillStyle = INK; ctx.fillText('TEAR HERE', PW / 2, 120);
  return canvas;
}

Object.assign(TT, {FACE_W:W, FACE_H:H, CARD_STYLE:STYLE, RARITY, drawCardFace, drawFoilMask, drawCardBack, drawBackMask, drawPack, classIcon});
}

// ---- from the look test: moves.js ----
// Turnbuckle Tussle · Main Event look test, version 2: the named move animations.
// Each animation is a function (B, a, b, t0, o) that writes keyframes for attacker a and target b from time t0 and
// returns {impact, end}. o carries the impact word, colour, damage and whether the target stays down (o.ko).
// Lean convention: lean = -k·d tips the top of a card towards +d. spinZ turns a card in its own plane; spinX tips it
// back (negative, face up) or forward (positive, face down). Keys marked "cut" are the held poses that reduced
// motion shows instead of the tween.
{

const PI = Math.PI, HALF = PI / 2;

const hold = (B, i, t) => B.key(i, Math.max(t, B.last(i)), {}, 'lin');
function impact(B, b, t, x, y, z, o, amp = .14) {
  B.flash(t, x, y, z, o.word, o.colour, (o.size || 1) * B.sc);
  B.shake(t, amp * (o.heavy ? 1.7 : 1), o.heavy ? .7 : .45);
  if (o.dmg) B.hp(b, t + .05, o.dmg);
  B.mark(t, o.anim);
  o.impactAt = t;
}
// Camera: hold where it is, push in for the impact, then ease back to the home shot.
function camBeat(B, t0, tHit, tEnd, pos, look) {
  B.cam(t0, null, null);
  B.cam(tHit, pos, look, 'inout');
  B.cam(Math.max(tHit + .5, tEnd - .7), null, null);
  B.cam(tEnd, {dx:0, dy:0, dz:0}, {dx:0, dy:0}, 'inout');
}
// A standing target is rocked back and returns to its spot, or is knocked down (o.ko keeps it there).
function takeHit(B, b, t, d, o, k = 1) {
  const p = B.now(b), H = B.H;
  hold(B, b, t);
  B.key(b, t + .06, {hit:1, x:p.x + .2 * d * B.sc * k, lean:-.3 * d * k}, 'out', true);
  if (o.ko || o.down) {
    B.key(b, t + .3, {x:p.x + .5 * d * B.sc * k, lean:-.42 * d, hit:.5, cy:H / 2 + .08}, 'out');
    B.fall(b, t + .32, .5, {x:p.x + .6 * d * B.sc * k, lean:0});
    if (o.ko) { B.key(b, t + 1.6, {ko:1, hit:0}, 'lin', true); return t + 1.2; }
    return B.rise(b, t + 1.35);
  }
  B.key(b, t + .36, {x:p.x + .6 * d * B.sc * k, lean:-.4 * d * k, ry:p.ry + .45 * d * k, hit:.2}, 'out');
  B.key(b, t + .62, {lean:-.1 * d, hit:0}, 'inout');
  B.key(b, t + 1.0, {...p, hit:0}, 'inout', true);
  return t + 1.0;
}
// A target already lying down either stays (o.ko) or gets up and goes home.
const afterDown = (B, b, t, o) => {
  if (o.ko) { B.key(b, Math.max(t, B.last(b)) + .2, {ko:1, hit:0}, 'lin', true); return t; }
  return B.rise(b, t);
};

const ANIM = {};

// ---------- Strikes ----------
ANIM.punch = (B, a, b, t0, o) => {
  const {H, sc} = B, A = B.home(a), P = B.now(b), d = B.dirTo(a, b);
  hold(B, a, t0); hold(B, b, t0);
  const stand = P.x - d * 1.5 * sc;
  B.walk(a, t0, t0 + .38, {x:stand, z:P.z + .3, lean:-.06 * d});
  [t0 + .55, t0 + .84].forEach((t, n) => { // two quick jabs
    B.key(a, t - .1, {lean:.1 * d, x:stand - .06 * d}, 'inout');
    B.key(a, t, {lean:-.26 * d, x:stand + .14 * d}, 'in', n === 0);
    B.key(a, t + .14, {lean:-.04 * d, x:stand}, 'out');
    hold(B, b, t); B.key(b, t + .06, {hit:.7, lean:-.14 * d, x:P.x + .1 * d}, 'out'); B.key(b, t + .22, {hit:0, lean:0, x:P.x}, 'inout');
    B.shake(t, .04, .2);
  });
  const tb = t0 + 1.3; // the big one
  B.key(a, tb - .24, {lean:.34 * d, x:stand - .22 * d, s:.95}, 'inout', true);
  B.key(a, tb, {lean:-.34 * d, x:P.x - d * 1.2 * sc, cy:H / 2 + .08, s:1.04}, 'in', true);
  B.key(a, tb + .22, {lean:-.1 * d, x:stand, cy:H / 2, s:1}, 'out');
  impact(B, b, tb, P.x - d * .38 * sc, H * .7, P.z + .35, o);
  const tEnd = Math.max(takeHit(B, b, tb, d, o, 1.1), B.walk(a, tb + .55, tb + 1.15, A).t);
  camBeat(B, t0, tb, tEnd, {dx:(stand + P.x) * .3, dy:-.3, dz:-1.0}, {dx:(stand + P.x) * .45, dy:.1});
  return {impact:tb, end:tEnd};
};

ANIM.chop = (B, a, b, t0, o) => {
  const {H, sc} = B, A = B.home(a), P = B.now(b), d = B.dirTo(a, b);
  hold(B, a, t0); hold(B, b, t0);
  const stand = P.x - d * 1.3 * sc;
  B.walk(a, t0, t0 + .4, {x:stand, z:P.z + .3});
  B.key(a, t0 + .78, {ry:A.ry - 1.15 * d, lean:.22 * d, s:.97, x:stand - .08 * d}, 'inout', true); // wind up: turn away
  B.key(a, t0 + .92, {ry:A.ry - 1.2 * d}, 'lin');
  const tb = t0 + 1.04;
  B.key(a, tb, {ry:A.ry + .38 * d, lean:-.32 * d, x:stand + .12 * d, s:1.02}, 'in', true); // snap round
  B.key(a, tb + .3, {ry:A.ry, lean:0, x:stand, s:1}, 'out');
  impact(B, b, tb, P.x - d * .3 * sc, H * .72, P.z + .35, o, .16);
  if (o.ko) takeHit(B, b, tb, d, o);
  else {
    hold(B, b, tb);
    [[.05, .34], [.14, -.2], [.24, .13], [.36, -.06], [.5, 0]].forEach(([dt, w], n) => // the target shudders
      B.key(b, tb + dt, {ry:P.ry + w * d, lean:-.18 * d * (1 - n / 4), hit:n < 2 ? 1 : .2, x:P.x + .14 * d}, 'out', n === 0));
    B.key(b, tb + .9, {...P, hit:0}, 'inout', true);
  }
  const tEnd = B.walk(a, tb + .5, tb + 1.1, A).t;
  camBeat(B, t0, tb - .05, tEnd + .1, {dx:(stand + P.x) * .3, dy:-.5, dz:-2.1}, {dx:(stand + P.x) * .48, dy:.25});
  return {impact:tb, end:Math.max(tEnd, tb + .9)};
};

ANIM.clothesline = (B, a, b, t0, o) => {
  const {H, W, sc} = B, A = B.home(a), P = B.now(b), d = B.dirTo(a, b);
  hold(B, a, t0); hold(B, b, t0);
  B.key(a, t0 + .3, {x:A.x - .3 * d, lean:.16 * d}, 'inout', true);
  B.key(a, t0 + .62, {x:(A.x + P.x) / 2, z:P.z + .3, spinZ:-d * HALF * .95, cy:H * .62, lean:0}, 'inout'); // arm out
  const tb = t0 + .86;
  B.key(a, tb, {x:P.x - d * .3 * sc, spinZ:-d * HALF, cy:H * .62}, 'lin', true);
  const runTo = Math.max(-2.7, Math.min(2.7, P.x + d * 1.25 * sc));
  B.key(a, tb + .3, {x:runTo, cy:H * .6}, 'out');
  B.key(a, tb + .55, {spinZ:0, cy:H / 2, x:runTo + d * .1}, 'inout', true);
  impact(B, b, tb, P.x, H * .66, P.z + .45, o, .18);
  // The target flips over the arm and lands flat on its back, lying along the ropes.
  B.key(b, tb + .16, {x:P.x + .35 * d * sc, cy:H * .62, spinZ:-d * 1.0, spinX:-.35, hit:1}, 'out');
  B.key(b, tb + .44, {x:P.x + .8 * d * sc, cy:.04, z:P.z - .1, spinZ:-d * HALF, spinX:-HALF, hit:.3}, 'in', true);
  B.key(b, tb + .56, {cy:.16}, 'out'); B.key(b, tb + .7, {cy:.04, hit:0}, 'in');
  B.dust(tb + .44, P.x + .8 * d * sc, P.z - .1, 1.1 * sc); B.shake(tb + .44, .12, .35);
  const tA = B.walk(a, tb + 1.0, tb + 1.8, A).t;
  const tB = afterDown(B, b, tb + 1.3, o);
  camBeat(B, t0, tb, Math.max(tA, tB) - .2, {dx:P.x * .3, dy:-.25, dz:-1.3}, {dx:P.x * .4, dy:-.05});
  void W;
  return {impact:tb, end:Math.max(tA, tB)};
};

ANIM.dropkick = (B, a, b, t0, o) => {
  const {H, sc} = B, A = B.home(a), P = B.now(b), d = B.dirTo(a, b);
  hold(B, a, t0); hold(B, b, t0);
  B.key(a, t0 + .28, {x:A.x - .25 * d, lean:.14 * d}, 'inout');
  B.key(a, t0 + .6, {x:P.x - d * 1.75 * sc, lean:-.25 * d}, 'in');
  B.key(a, t0 + .8, {x:P.x - d * 1.45 * sc, cy:H / 2 + .75 * sc, spinZ:d * HALF * .8, lean:0}, 'out'); // leap, feet first
  const tb = t0 + .95, cx = P.x - d * (H / 2 + .15);
  B.key(a, tb, {x:cx, cy:H * .6, spinZ:d * HALF}, 'in', true);
  B.key(a, tb + .32, {x:cx - d * .25, cy:.04, spinX:-HALF, spinZ:d * HALF}, 'in', true); // drops to the mat
  B.key(a, tb + .44, {cy:.14}, 'out'); B.key(a, tb + .56, {cy:.04}, 'in');
  B.key(a, tb + .95, {cy:H / 2 + .4, spinX:0, spinZ:0, x:cx - d * .1}, 'out'); // kip-up
  B.key(a, tb + 1.15, {cy:H / 2}, 'in', true);
  impact(B, b, tb, P.x - d * .2, H * .64, P.z + .35, o, .16);
  const tB = takeHit(B, b, tb, d, o, 1.5);
  const tA = B.walk(a, tb + 1.3, tb + 1.9, A).t;
  camBeat(B, t0, tb, Math.max(tA, tB), {dx:(A.x + P.x) * .25, dy:-.1, dz:-1.0}, {dx:P.x * .3, dy:.05});
  return {impact:tb, end:Math.max(tA, tB)};
};

// Off the ropes: run into the ropes behind, rebound, and flatten the target.
ANIM.rebound = (B, a, b, t0, o) => {
  const {H, sc} = B, A = B.home(a), P = B.now(b), d = B.dirTo(a, b), ropeX = -d * 2.98;
  hold(B, a, t0); hold(B, b, t0);
  B.key(a, t0 + .45, {x:ropeX + d * .62, z:A.z - .1, lean:.3 * d}, 'in');
  B.key(a, t0 + .62, {x:ropeX + d * .34, lean:.5 * d, s:.94}, 'out', true);
  B.rope(t0 + .45, d > 0 ? 'left' : 'right', A.z - .1, .38, .9);
  B.key(a, t0 + .86, {x:ropeX + d * 1.15, lean:-.3 * d, s:1}, 'out');
  const tb = t0 + 1.24;
  B.key(a, tb, {x:P.x - d * 1.15 * sc, z:P.z + .3, lean:-.46 * d, cy:H / 2 + .06}, 'in', true);
  B.key(a, tb + .3, {x:P.x - d * .4 * sc, lean:-.1 * d, cy:H / 2}, 'out');
  B.key(a, tb + .6, {s:1.08, lean:0}, 'out', true);
  B.key(a, tb + .85, {s:1}, 'inout');
  impact(B, b, tb, P.x - d * .4 * sc, H * .62, P.z + .35, o, .2);
  hold(B, b, tb);
  B.key(b, tb + .06, {hit:1, lean:-.35 * d, x:P.x + .3 * d * sc}, 'out', true);
  B.fall(b, tb + .1, .45, {x:P.x + .55 * d * sc, lean:0});
  B.dust(tb + .55, P.x + .55 * d * sc, P.z - H / 2, 1.1 * sc);
  const tA = B.walk(a, tb + 1.0, tb + 1.6, A).t;
  const tB = afterDown(B, b, tb + 1.25, o);
  camBeat(B, t0, tb, Math.max(tA, tB) - .1, {dx:P.x * .25, dy:-.2, dz:-1.2}, {dx:P.x * .32, dy:-.05});
  return {impact:tb, end:Math.max(tA, tB)};
};

// ---------- Grapples ----------
ANIM.bodyslam = (B, a, b, t0, o) => {
  const {H, W, sc} = B, A = B.home(a), P = B.now(b), d = B.dirTo(a, b);
  hold(B, a, t0); hold(B, b, t0);
  const grabX = P.x - d * .78 * sc;
  B.walk(a, t0, t0 + .5, {x:grabX, z:P.z + .05, lean:-.12 * d});
  B.key(a, t0 + .72, {s:.88, lean:-.2 * d}, 'inout', true);
  B.key(b, t0 + .66, {hit:.7, lean:-.12 * d}, 'out');
  const up = t0 + 1.12; // hoisted overhead, lying flat and face up
  B.key(a, up, {s:1.08, lean:.06 * d}, 'out', true);
  B.key(b, up, {x:grabX, z:P.z + .15, cy:H + .42 * sc, spinX:-.18, spinZ:HALF * d, lean:0, ry:A.ry * .5, hit:0}, 'out', true);
  B.key(b, up + .34, {cy:H + .56 * sc, spinZ:HALF * d + .08 * d}, 'inout');
  B.key(a, up + .34, {s:1.1}, 'inout');
  const tb = up + .58, slamX = grabX + d * .95 * sc, edgeZ = P.z + .05;
  B.key(b, tb, {x:slamX, cy:.04, z:edgeZ - W / 2, spinX:-HALF, spinZ:HALF * d, hit:1}, 'in', true);
  B.key(a, tb, {lean:-.42 * d, s:.92, x:grabX + d * .15}, 'in', true);
  impact(B, b, tb, slamX, .45, P.z + .4, o, .2);
  B.dust(tb, slamX, edgeZ - W / 2, 1.2 * sc);
  B.key(b, tb + .12, {cy:.24, spinX:-HALF + .08, hit:.4}, 'out');
  B.key(b, tb + .3, {cy:.04, spinX:-HALF, hit:0}, 'in');
  B.key(a, tb + .45, {lean:0, s:1, x:grabX - d * .2}, 'out');
  const tA = B.walk(a, tb + .7, tb + 1.4, A).t;
  const tB = afterDown(B, b, tb + .9, o);
  B.cam(t0 + .2, null, null);
  B.cam(up, {dx:grabX * .25, dy:.25, dz:.7}, {dx:grabX * .3, dy:.45}, 'inout');
  B.cam(tb + .1, {dx:slamX * .25, dy:-.2, dz:-.8}, {dx:slamX * .3, dy:-.2}, 'out');
  B.cam(tb + .8, null, null); B.cam(Math.max(tA, tB), {dx:0, dy:0, dz:0}, {dx:0, dy:0});
  return {impact:tb, end:Math.max(tA, tB)};
};

// Lifted straight up and over the attacker's head, then down on the back behind them.
ANIM.suplex = (B, a, b, t0, o) => {
  const {H, sc} = B, A = B.home(a), P = B.now(b), d = B.dirTo(a, b);
  hold(B, a, t0); hold(B, b, t0);
  const ax = P.x - d * .85 * sc;
  B.walk(a, t0, t0 + .5, {x:ax, z:P.z + .06, lean:-.1 * d});
  B.key(a, t0 + .72, {s:.9, lean:-.18 * d}, 'inout', true);
  B.key(b, t0 + .72, {x:ax + d * .5 * sc, lean:.12 * d, hit:.5}, 'inout');
  const top = t0 + 1.25; // held upside down, straight up in the air
  B.key(b, t0 + 1.0, {x:ax + d * .3 * sc, cy:H * .95, spinZ:d * .9, hit:0, lean:0}, 'in');
  B.key(b, top, {x:ax + d * .08, cy:H + .62 * sc, spinZ:d * PI}, 'out', true);
  B.key(a, top, {s:1.06, lean:.08 * d}, 'out', true);
  B.key(b, top + .28, {cy:H + .7 * sc, spinZ:d * (PI + .06)}, 'inout');
  const tb = top + .62, landX = ax - d * 1.05 * sc;
  B.key(b, top + .45, {x:ax - d * .45 * sc, cy:H * .75, spinZ:d * PI * 1.25, spinX:-.6}, 'in');
  B.key(b, tb, {x:landX, cy:.04, spinZ:d * PI * 1.5, spinX:-HALF, hit:1}, 'in', true);
  B.key(a, top + .4, {lean:.5 * d, s:.95}, 'in');
  B.key(a, tb, {lean:.92 * d, s:.82}, 'in', true); // bridges back with it
  impact(B, b, tb, landX, .5, P.z + .45, o, .24);
  B.dust(tb, landX, P.z, 1.3 * sc);
  B.key(b, tb + .1, {cy:.2}, 'out'); B.key(b, tb + .24, {cy:.04, hit:0}, 'in');
  B.key(a, tb + .5, {lean:.92 * d}, 'lin'); B.key(a, tb + .85, {lean:0, s:1}, 'back', true);
  const tA = B.walk(a, tb + 1.05, tb + 1.6, A).t;
  const tB = afterDown(B, b, tb + 1.0, o);
  B.cam(t0 + .2, null, null);
  B.cam(top, {dx:ax * .25, dy:-.45, dz:-.4}, {dx:ax * .3, dy:.8}, 'inout'); // low, looking up at the lift
  B.cam(tb + .1, {dx:landX * .25, dy:-.1, dz:-.9}, {dx:landX * .3, dy:-.2}, 'out');
  B.cam(tb + .8, null, null); B.cam(Math.max(tA, tB), {dx:0, dy:0, dz:0}, {dx:0, dy:0});
  return {impact:tb, end:Math.max(tA, tB)};
};

ANIM.backbreaker = (B, a, b, t0, o) => {
  const {H, sc} = B, A = B.home(a), P = B.now(b), d = B.dirTo(a, b);
  hold(B, a, t0); hold(B, b, t0);
  const ax = P.x - d * .8 * sc;
  B.walk(a, t0, t0 + .5, {x:ax, z:P.z + .05, lean:-.1 * d});
  B.key(a, t0 + .7, {s:.9}, 'inout', true);
  B.key(b, t0 + .7, {hit:.5, lean:-.1 * d}, 'out');
  const up = t0 + 1.12;
  B.key(b, up, {x:ax + d * .05, cy:H + .38 * sc, spinZ:d * HALF, spinX:-.15, hit:0, lean:0}, 'out', true);
  B.key(a, up, {s:1.06}, 'out');
  const tb = up + .34, knee = H * .62 + .06;
  B.key(a, tb, {s:.62, lean:0}, 'in', true); // drops to one knee
  B.key(b, tb, {cy:knee + W2(B), spinZ:d * HALF, spinX:-.12, hit:1}, 'in', true); // across the knee
  impact(B, b, tb, ax, knee + .3, P.z + .5, o, .2);
  B.key(b, tb + .12, {cy:knee + W2(B) + .32, spinZ:d * (HALF + .28)}, 'out');
  B.key(b, tb + .28, {cy:knee + W2(B), spinZ:d * HALF}, 'in');
  B.key(b, tb + .75, {x:ax + d * 1.05 * sc, cy:.04, spinX:-HALF, spinZ:d * HALF, hit:0}, 'in', true); // rolls off
  B.key(a, tb + .85, {s:1}, 'back', true);
  const tA = B.walk(a, tb + 1.05, tb + 1.6, A).t;
  const tB = afterDown(B, b, tb + 1.2, o);
  camBeat(B, t0 + .2, tb, Math.max(tA, tB) - .1, {dx:ax * .3, dy:-.35, dz:-1.3}, {dx:ax * .4, dy:.15});
  return {impact:tb, end:Math.max(tA, tB)};
};
function W2(B) { return B.W / 2; }

// ---------- Off the top rope ----------
// The attacker walks to the corner on their own side, climbs the turnbuckle one rope at a time (back to the camera),
// turns to face the ring, poses for the crowd, and dives. The target staggers to the dive spot first.
function climb(B, a, t0, {fast = false} = {}) {
  const H = B.H, A = B.now(a), side = Math.sign(A.x) || -1;
  const faceCorner = side * 3 * PI / 4;
  let t = B.walk(a, t0, t0 + (fast ? .45 : .7), {x:side * 2.2, z:-2.2, ry:faceCorner, lean:0, s:1}).t;
  const steps = [[2.4, .5], [2.56, .95], [2.72, 1.4]];
  if (fast) { // a smooth roll up the corner
    B.key(a, t + .45, {x:side * 2.72, z:-2.72, cy:1.4 + H / 2}, 'inout', true);
    t += .45;
  } else {
    for (const [r, y] of steps) {
      B.key(a, t + .17, {x:side * r, z:-r, cy:y + H / 2 + .22}, 'out');
      B.key(a, t + .3, {cy:y + H / 2}, 'in', true);
      t += .32;
    }
  }
  return {t, side, top:{x:side * 2.72, z:-2.72, cy:1.4 + H / 2}};
}
function poseUp(B, a, t, side, {turn = true, pose = .5} = {}) {
  if (turn) { B.key(a, t + .32, {ry:-side * PI / 4}, 'inout', true); t += .32; }
  B.key(a, t + .18, {s:1.1, cy:B.now(a).cy + .08}, 'out', true);
  B.key(a, t + .18 + pose, {s:1.12}, 'lin');
  B.key(a, t + .32 + pose, {s:.86, cy:B.now(a).cy - .12}, 'in'); // crouch
  return t + .32 + pose;
}
function stagger(B, b, t0, side, {fallDown}) {
  const P = B.now(b), spot = {x:side * .6, z:-.55};
  hold(B, b, t0);
  B.key(b, t0 + .35, {x:(P.x + spot.x) / 2, z:(P.z + spot.z) / 2, lean:.18, ry:P.ry * .5, hit:.2}, 'inout');
  B.key(b, t0 + .7, {x:spot.x, z:spot.z, lean:-.15, ry:0, hit:0}, 'inout', true);
  if (fallDown) { B.fall(b, t0 + .85, .5); return {spot, lying:{x:spot.x, z:spot.z - B.H / 2}}; }
  // Dazed, swaying on the spot until hit.
  for (let n = 1; n <= 6; n++) B.key(b, t0 + .7 + n * .36, {lean:(n % 2 ? .12 : -.12)}, 'inout');
  return {spot};
}
// A parabola of keys between two points, with extra fields blended along it.
function arc(B, i, t0, t1, from, to, peak, fields = {}, n = 6, cutAt = 3) {
  for (let k = 1; k <= n; k++) {
    const f = k / n, pose = {x:from.x + (to.x - from.x) * f, z:from.z + (to.z - from.z) * f,
      cy:from.cy + (to.cy - from.cy) * f + 4 * peak * f * (1 - f)};
    for (const [name, [v0, v1]] of Object.entries(fields)) pose[name] = v0 + (v1 - v0) * f;
    B.key(i, t0 + (t1 - t0) * f, pose, 'lin', k === cutAt || k === n);
  }
}
function topRope(style) {
  return (B, a, b, t0, o) => {
    o = {...o, size:(o.size || 1) * 1.2}; // bigger bursts for a dive from the top
    const {H, sc} = B, A = B.home(a), d = -Math.sign(B.now(a).x) || 1;
    const lyingStyle = style !== 'crossbody' && style !== 'missile';
    hold(B, a, t0); hold(B, b, t0);
    const side = Math.sign(B.now(a).x) || -1;
    const st = stagger(B, b, t0, side, {fallDown:lyingStyle});
    const c = climb(B, a, t0 + .1, {fast:style === 'fin-rocket'});
    const fin = style === 'fin-rocket';
    const turn = style !== 'moonsault';
    B.mark(c.t - .5, `climb:${style}`);
    let t = poseUp(B, a, c.t, side, {turn, pose:fin ? 1.1 : .5});
    B.mark(t - .45, `pose:${style}`);
    const from = {...c.top, cy:c.top.cy - .12};
    const ryNow = B.now(a).ry;
    let tb;
    if (style === 'elbow') {
      const land = {x:st.lying.x, z:st.lying.z + .1, cy:B.W / 2 + .12};
      tb = t + .72;
      arc(B, a, t, tb, from, land, 1.0, {spinZ:[0, side * HALF], ry:[ryNow, -side * .2], s:[1, 1]});
      B.key(a, tb + .22, {spinX:-HALF, cy:.12}, 'in', true); // flops flat across the target
      impact(B, b, tb, land.x, .55, land.z + .7, o, .22);
      B.dust(tb + .2, land.x, land.z, 1.3 * sc);
    } else if (style === 'splash' || style === 'fin-rocket') {
      const land = {x:st.lying.x, z:st.lying.z + .02, cy:.13};
      tb = t + (fin ? 1.15 : .78);
      arc(B, a, t, tb, from, land, fin ? 1.7 : 1.2, {spinX:[0, HALF], ry:[ryNow, ryNow + (fin ? -side * 4 * PI : 0) - ryNow * (fin ? 0 : 1)], s:[1, 1]}, fin ? 10 : 6, fin ? 5 : 3);
      impact(B, b, tb, land.x, .55, land.z + .8, o, fin ? .32 : .26);
      B.dust(tb, land.x, land.z, (fin ? 1.9 : 1.5) * sc);
      if (fin) B.dust(tb + .18, land.x, land.z, 2.6 * sc);
    } else if (style === 'moonsault') {
      const land = {x:st.lying.x, z:st.lying.z + .02, cy:.13};
      tb = t + .85;
      arc(B, a, t, tb, from, land, 1.25, {spinX:[0, -3 * HALF], s:[1, 1]}, 8, 4);
      impact(B, b, tb, land.x, .55, land.z + .8, o, .26);
      B.dust(tb, land.x, land.z, 1.5 * sc);
    } else if (style === 'crossbody') {
      const hit = {x:st.spot.x - d * .25, z:st.spot.z + .12, cy:H * .62};
      tb = t + .62;
      arc(B, a, t, tb, from, hit, .55, {spinZ:[0, side * HALF], spinX:[0, .25], ry:[ryNow, -side * .15], s:[1, 1]});
      impact(B, b, tb, st.spot.x, H * .65, st.spot.z + .5, o, .22);
      B.fall(b, tb + .02, .38, {hit:1});
      B.key(a, tb + .42, {x:st.spot.x, z:st.spot.z - H / 2 + .05, cy:.14, spinX:HALF}, 'in', true); // lands across the target: the cover
      B.dust(tb + .42, st.spot.x, st.spot.z - H / 2, 1.3 * sc);
    } else { // missile dropkick: feet first, from the top
      const hit = {x:st.spot.x - d * (H / 2 + .12), z:st.spot.z + .1, cy:H * .62};
      tb = t + .6;
      arc(B, a, t, tb, from, hit, .55, {spinZ:[0, -side * HALF], ry:[ryNow, -side * .1], s:[1, 1]});
      impact(B, b, tb, st.spot.x - d * .15, H * .66, st.spot.z + .5, o, .22);
      B.fall(b, tb + .04, .42, {hit:1});
      B.key(a, tb + .34, {x:hit.x - d * .2, cy:.04, spinX:-HALF}, 'in', true);
      B.key(a, tb + .46, {cy:.14}, 'out'); B.key(a, tb + .58, {cy:.04}, 'in');
    }
    if (lyingStyle) { B.key(b, tb + .05, {hit:1}, 'lin'); B.key(b, tb + .4, {hit:0}, 'lin'); }
    // Camera: frame the corner for the climb and the pose, then follow the dive down.
    const cx = side * 1.35;
    B.cam(t0 + .3, null, null);
    B.cam(c.t - .2, {dx:cx, dy:.55, dz:-.4}, {dx:side * 1.6, dy:1.05}, 'inout');
    if (fin) { B.cam(t - .1, {dx:cx * .6, dy:-.9, dz:.9}, {dx:side * 1.0, dy:1.5}, 'inout'); }
    B.cam(t, null, null);
    B.cam(tb + .05, {dx:st.spot.x * .4, dy:fin ? .1 : -.15, dz:fin ? -.2 : -.7}, {dx:st.spot.x * .45, dy:-.2}, 'out');
    if (o.ko) { // stay down for the pin
      B.key(b, tb + 1.2, {ko:1, hit:0}, 'lin', true);
      const tA = B.rise(a, tb + 1.0, {to:{...A, x:st.lying ? st.lying.x - d * 1.3 * sc : A.x}});
      B.cam(tb + .9, null, null); B.cam(tA, {dx:0, dy:0, dz:0}, {dx:0, dy:0});
      return {impact:tb, end:tA};
    }
    const tA = B.rise(a, tb + .9);
    const tB = B.rise(b, tb + 1.25);
    B.cam(tb + .9, null, null); B.cam(Math.max(tA, tB), {dx:0, dy:0, dz:0}, {dx:0, dy:0});
    void A;
    return {impact:tb, end:Math.max(tA, tB)};
  };
}
ANIM.elbow = topRope('elbow');
ANIM.splash = topRope('splash');
ANIM.moonsault = topRope('moonsault');
ANIM.crossbody = topRope('crossbody');
ANIM.missile = topRope('missile');
ANIM['fin-rocket'] = topRope('fin-rocket');

// Finisher: the target is lifted upside down high overhead, held for the crowd, and dropped flat in front.
ANIM['fin-lift'] = (B, a, b, t0, o) => {
  const {H, sc} = B, A = B.home(a), P = B.now(b), d = B.dirTo(a, b);
  hold(B, a, t0); hold(B, b, t0);
  const ax = P.x - d * .85 * sc;
  B.walk(a, t0, t0 + .55, {x:ax, z:P.z + .05, lean:-.1 * d});
  B.key(a, t0 + .8, {s:.86, lean:-.2 * d}, 'inout', true);
  B.key(b, t0 + .8, {hit:.6, lean:-.15 * d, x:ax + d * .55 * sc}, 'out');
  B.key(b, t0 + 1.25, {x:ax + d * .2, cy:H * 1.05, spinZ:d * PI * .7, hit:0, lean:0}, 'in');
  B.key(b, t0 + 1.55, {x:ax + d * .04, cy:H + .72 * sc, spinZ:d * PI}, 'out', true);
  B.key(a, t0 + 1.55, {s:1.1, lean:0}, 'out', true);
  // Held aloft: a slow press higher while the lights go down and the camera circles.
  B.key(b, t0 + 2.5, {cy:H + 1.0 * sc}, 'inout');
  B.key(a, t0 + 2.5, {s:1.14}, 'inout');
  const tb = t0 + 2.88, landX = ax + d * 1.08 * sc;
  B.key(b, t0 + 2.68, {x:ax + d * .55 * sc, cy:H + .4, spinZ:d * PI * 1.2, spinX:-.5}, 'in');
  B.key(b, tb, {x:landX, z:P.z, cy:.04, spinZ:d * PI * 1.5, spinX:-HALF, hit:1}, 'in', true);
  B.key(a, tb, {s:.72, lean:-.26 * d, x:ax + d * .2}, 'in', true); // sits out with it
  impact(B, b, tb, landX, .55, P.z + .5, {...o, heavy:true}, .3);
  B.dust(tb, landX, P.z, 1.9 * sc); B.dust(tb + .2, landX, P.z, 2.6 * sc);
  B.key(b, tb + .1, {cy:.26}, 'out'); B.key(b, tb + .26, {cy:.04, hit:0}, 'in');
  B.key(a, tb + .7, {s:.72}, 'lin'); B.key(a, tb + 1.1, {s:1, lean:0}, 'back', true);
  B.cam(t0 + .2, null, null);
  B.cam(t0 + 1.5, {dx:ax * .3 - 1.6, dy:-.55, dz:-1.0}, {dx:ax * .4, dy:.95}, 'inout');
  B.cam(t0 + 2.6, {dx:ax * .3 + 1.6, dy:-.45, dz:-1.3}, {dx:ax * .4, dy:1.05}, 'inout');
  B.cam(tb + .08, {dx:landX * .3, dy:.1, dz:.4}, {dx:landX * .35, dy:-.3}, 'out');
  let end;
  if (o.ko) { B.key(b, tb + 1.2, {ko:1, hit:0}, 'lin', true); end = B.walk(a, tb + 1.2, tb + 1.7, {...A, x:landX - d * 2.0 * sc}).t; }
  else end = Math.max(B.walk(a, tb + 1.2, tb + 1.8, A).t, B.rise(b, tb + 1.3));
  B.cam(tb + 1.0, null, null); B.cam(end, {dx:0, dy:0, dz:0}, {dx:0, dy:0});
  void o;
  return {impact:tb, end};
};

// ---------- Tag, pin and win ----------
/** The legal wrestler (out) tags the partner on the apron (inn), who climbs in while out steps out to the apron. */
function tag(B, out, inn, t0) {
  const {H} = B, O = B.home(out), I = B.home(inn), side = Math.sign(I.x);
  hold(B, out, t0); hold(B, inn, t0);
  const reach = {x:side * 2.6, z:I.z + .25, ry:side * .55};
  let t = B.walk(out, t0, t0 + .75, reach).t;
  B.key(inn, t - .2, {lean:.32 * side, ry:-side * .35}, 'inout', true); // partner reaches in over the rope
  B.key(out, t + .12, {lean:-.36 * side}, 'out', true);
  const slap = t + .16;
  B.flash(slap, side * 3.0, H * .82, I.z + .5, 'TAG!', '#2ec4b6', .75 * B.sc);
  B.shake(slap, .06, .25);
  B.mark(slap, 'tag');
  B.key(out, slap + .08, {hit:1}, 'lin'); B.key(inn, slap + .08, {hit:1}, 'lin');
  B.key(out, slap + .3, {hit:0, lean:0}, 'out'); B.key(inn, slap + .3, {hit:0, lean:0}, 'out');
  // In over the top rope, and out to the apron.
  const legalHome = {...O}, apronHome = {...I};
  arc(B, inn, slap + .35, slap + 1.0, {x:I.x, z:I.z, cy:H / 2}, {x:side * 2.4, z:I.z + .45, cy:H / 2}, 1.55, {ry:[-side * .35, -side * .3]}, 5, 5);
  arc(B, out, slap + .55, slap + 1.2, {x:reach.x, z:reach.z, cy:H / 2}, {x:I.x, z:I.z, cy:H / 2}, 1.5, {ry:[reach.ry, I.ry]}, 5, 5);
  B.dust(slap + 1.0, side * 2.4, I.z + .45, .7 * B.sc);
  B.sweep(slap + .75, inn, 1);
  const tIn = B.walk(inn, slap + 1.15, slap + 1.85, legalHome).t;
  B.setHome(inn, legalHome); B.setHome(out, apronHome);
  B.legal(slap + .6, inn, true); B.legal(slap + .6, out, false);
  B.cam(t0 + .1, null, null);
  B.cam(slap, {dx:side * 1.5, dy:-.3, dz:-1.6}, {dx:side * 2.0, dy:.2}, 'inout');
  B.cam(slap + 1.1, null, null); B.cam(tIn + .1, {dx:0, dy:0, dz:0}, {dx:0, dy:0});
  return {impact:slap, end:Math.max(tIn, slap + 1.3)};
}

function pin(B, a, b, t0) {
  const {H, W} = B, L = B.now(b), d = Math.sign(L.x - B.now(a).x) || 1;
  hold(B, a, t0); hold(B, b, t0);
  // The winner kneels beside the fallen card (not on top of it), so both stay readable for the count.
  B.walk(a, t0, t0 + .55, {x:L.x - d * (W / 2 + 1.05), z:L.z + .45 + H / 2 * .3, lean:-.05 * d, ry:d * .25, spinX:0, spinZ:0, cy:H / 2});
  B.key(a, t0 + .9, {x:L.x - d * (W / 2 + .9), cy:H / 2 - .05, lean:-.24 * d, s:.92, ry:d * .3}, 'in', true);
  B.cam(t0 + .2, null, null);
  B.cam(t0 + 1.0, {dx:L.x * .12, dy:-.3, dz:-.9}, {dx:L.x * .15, dy:-.45}, 'inout');
  const counts = [t0 + 1.3, t0 + 2.2, t0 + 3.1];
  counts.forEach((t, n) => {
    B.big(t, .8, String(n + 1), 'count'); B.shake(t, .06, .2);
    if (n < 2) { B.key(b, t + .15, {cy:.13, hit:.3}, 'out'); B.key(b, t + .4, {cy:.04, hit:0}, 'in'); }
  });
  B.mark(counts[2], 'pin');
  B.bell(counts[2] + .35, 3);
  B.key(a, counts[2] + .5, {}, 'lin');
  return counts[2] + .7;
}

function celebrate(B, a, t0, spot = {x:0, z:.95}) {
  const H = B.H;
  hold(B, a, t0);
  B.walk(a, t0, t0 + .55, {x:spot.x, z:spot.z, cy:H / 2 + .2, spinX:0, spinZ:0, lean:0, s:1, ry:0});
  B.key(a, t0 + 1.0, {cy:H / 2 + .7, ry:PI * 2, s:1.08}, 'out');
  B.key(a, t0 + 1.45, {cy:H / 2 + .05, ry:PI * 2, s:1.08}, 'in', true);
  B.key(a, t0 + 1.6, {cy:H / 2 + .2, s:1.06}, 'out');
  B.key(a, t0 + 1.601, {ry:0}, 'lin');
  B.key(a, t0 + 2.6, {cy:H / 2 + .35}, 'inout');
  B.key(a, t0 + 3.6, {cy:H / 2 + .2}, 'inout');
  B.confetti(t0 + 1.45, spot.x, spot.z);
  B.sweep(t0 + 1.55, a, 1.15);
  B.spot(t0 + .5, t0 + 30, a);
  B.cam(t0 + .3, null, null);
  B.cam(t0 + 1.4, {dx:spot.x * .3, dy:-.35, dz:-.5}, {dx:spot.x * .3, dy:.05}, 'inout');
  return t0 + 4.4;
}

// The attacker commits to the move. The defender dips, turns edge-on and
// springs back through the attack. Only the attacking card can take the fall.
function counter(B, a, b, t0, o, cls) {
  const {H, sc} = B, A = B.home(a), P = B.home(b), d = B.dirTo(a, b);
  const x = Math.max(-1.6, Math.min(1.6, (A.x + P.x) / 2));
  const z = Math.max(.2, A.z, P.z), t = t0 + .94;
  hold(B, a, t0); hold(B, b, t0);
  B.key(a, t0 + .24, {lean:.19 * d, s:.9}, 'inout');
  B.key(a, t - .2, {x:x - d * sc, z, lean:-.22 * d, s:1, cy:H * (cls === 'aerial' ? .91 : .55)}, 'out');
  B.key(a, t, {x:x - d * .49 * sc, lean:-.15 * d, cy:H * .52, spinZ:cls === 'aerial' ? d * .6 : 0}, 'in', true);
  B.key(b, t - .26, {x:x + d * .87 * sc, z:z + .15, ry:-1.05 * d, s:.78, lean:-.21 * d}, 'inout', true);
  B.key(b, t, {x:x + d * .54 * sc, ry:.15 * d, s:1.09, lean:.32 * d}, 'in', true);
  impact(B, a, t, x, H * .64, z + .35, o, .16);
  B.key(b, t + .24, {lean:.12 * d, s:1}, 'out');
  B.walk(b, t + .58, t + 1.22, P);
  const landing = x - 1.38 * d * sc;
  B.key(a, t + .1, {hit:1, x:x - d * .86 * sc, lean:.28 * d, spinZ:0, cy:H * .68}, 'out', true);
  B.key(a, t + .38, {hit:.2, x:landing, cy:H / 2, lean:0, ry:0, s:.9}, 'in');
  B.dust(t + .38, landing, z, .72 * sc);
  if (o.ko) {
    B.fall(a, t + .38, .45, {s:1, hit:0});
    B.key(a, t + 1.28, {ko:1}, 'out', true);
  } else {
    B.key(a, t + .64, {s:1, lean:-.09 * d, hit:0}, 'back');
    B.walk(a, t + .74, t + 1.28, A);
  }
  const end = t + 1.42;
  camBeat(B, t0, t, end, {dx:x * .4, dy:-.25, dz:-1.45}, {dx:x * .6, dy:0});
  return {impact:t, end};
}

// ---------- A whole turn: caption, tier treatment, damage and momentum ----------
const TIER = {basic:'Basic', special:'Special', signature:'Signature', finisher:'Finisher'};
/** Plays the server's move on b, or the counter on a. Damage and KO refer to whoever took the hit. */
function perform(B, a, b, t0, opts) {
  const S = B.S, ca = S.cards[a], cb = S.cards[b];
  const w = TT.WRESTLERS[ca.id], target = TT.WRESTLERS[cb.id];
  const m = opts.moveObj || w.moves.find(x => x.name === opts.move) || w.moves.find(x => x.anim === opts.move);
  if (!m) throw new Error(`${w.name} has no move ${opts.move}`);
  const cls = TT.CLASSES[m.cls];
  // Live damage already includes the defender's action. Never reduce it twice.
  const dmg = opts.noDamage ? 0 : opts.dmg ?? TT.damage(w, m);
  const o = {anim:m.anim, word:m.word, colour:cls.colour, dmg, ko:!!opts.ko, size:m.tier === 'finisher' ? 1.45 : m.tier === 'signature' ? 1.2 : 1,
    heavy:m.tier === 'finisher'};
  if (opts.turn != null) B.turn(t0 - .5, a, opts.turn);
  B.mark(t0, `start:${m.anim}`);
  const kind = m.tier === 'signature' ? 'signature' : m.tier === 'finisher' ? 'finisher' : 'move';
  const kicker = opts.kicker || [opts.turn != null ? `Turn ${opts.turn}` : '', w.name, TIER[m.tier], cls.label].filter(Boolean).join(' · ');
  if (m.tier === 'finisher') B.big(t0 - .1, 1.25, 'FINISHER!', 'fin');
  if (m.tier === 'signature') B.big(t0 - .1, 1.1, 'SIGNATURE!', 'sig');
  if (opts.braced) {
    B.flash(t0 + .1, cb.base.x, B.H * 1.05, cb.base.z + .4, 'BRACE!', '#4cc9f0', .6 * B.sc);
    B.sweep(t0, b, .65);
  }
  const r = opts.reversed
    ? counter(B, a, b, t0, {...o, anim:'counter', word:'COUNTER!', colour:'#26c6bc', dmg:opts.reversalDamage}, m.cls)
    : ANIM[m.anim](B, a, b, t0, o);
  const tHit = r.impact;
  const contact = {t:tHit + .035, hold:o.heavy ? .11 : m.tier === 'signature' || opts.reversed ? .085 : .055};
  for (const card of [ca, cb]) (card.contacts ??= []).push(contact);
  if (!o.heavy) B.sweep(tHit - .58, opts.reversed ? b : a, .8);
  const badge = m.tier === 'finisher' ? 'Finisher' : m.tier === 'signature' ? 'Signature' : '';
  B.caption(t0 - .35, tHit, kind, m.name, opts.lead || `${w.name} → ${target.name}`, {kicker, colour:cls.colour, badge});
  const result = opts.result || (opts.reversed ? `Reversed! ${w.name} −${opts.reversalDamage} HP`
    : opts.ko ? `${target.name} is down!` : `Hits! ${target.name} −${dmg} HP${opts.braced ? ' (braced)' : ''}`);
  B.caption(tHit, Math.min(r.end + .2, tHit + 2.6), kind, m.name, result, {kicker, colour:cls.colour, badge});
  // Signature and Finisher get the stage treatment: spotlight on the attacker; a Finisher also takes the lights down.
  if (m.tier === 'signature') { B.spot(t0, tHit + .7, a); B.dim(t0 + .1, tHit + .6, .35); }
  if (m.tier === 'finisher') { B.spot(t0 + .2, tHit + .3, a); B.dim(t0 + .2, tHit + .9, .78); B.sweep(tHit - .4, a, 1.2); }
  // Only landed hits award momentum. A knocked-out defender never earns another pip.
  if (!opts.gallery && !opts.reversed) {
    if (m.tier === 'signature') B.mom(a, t0 + .1, ca.momNow - 3);
    else if (m.tier === 'finisher') B.mom(a, t0 + .1, 0);
    else B.mom(a, tHit + .1, ca.momNow + 1);
    if (!opts.ko) B.mom(b, tHit + .15, cb.momNow + 1);
  }
  return r.end;
}

Object.assign(TT, {ANIM, perform, tag, pin, celebrate, arc});
}

// ---- from the look test: flat.js ----
// Turnbuckle Tussle · Main Event look test: the fallback for a device without WebGL (or a page opened from disk).
// Plain canvas 2D, no libraries: the same scripted poses and camera as the 3D ring, projected with a simple pinhole
// camera, and each card drawn as an affine-mapped image of its canvas face. Classic script so it runs from file://.
{

const TAU = Math.PI * 2;
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const RING = 3.1, ROPE_Y = [.5, .95, 1.4], ROPE_COLOURS = ['#2f6bff', '#f4f1ff', '#ff3b30'];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const rotX = (v, a) => [v[0], v[1] * Math.cos(a) - v[2] * Math.sin(a), v[1] * Math.sin(a) + v[2] * Math.cos(a)];
const rotY = (v, a) => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
const rotZ = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];

function starPath(ctx, cx, cy, r, points, inner, rotation = 0) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + rotation + i * Math.PI / points, rr = i % 2 ? r * inner : r;
    ctx[i ? 'lineTo' : 'moveTo'](cx + rr * Math.cos(a), cy + rr * Math.sin(a));
  }
  ctx.closePath();
}

function create(canvas, S, {textures, reduced}) {
  const C = TT.CARD;
  const ctx = canvas.getContext('2d');
  let HOME = TT.cameraHome(S.mode);
  const focal = 360 / Math.tan(17 * Math.PI / 180);
  let cam = {pos:HOME.pos, right:[1, 0, 0], up:[0, 1, 0], fwd:[0, 0, -1]};
  const setCamera = (pos, look) => {
    const fwd = norm(sub(look, pos)), right = norm(cross(fwd, [0, 1, 0])), up = cross(right, fwd);
    cam = {pos, right, up, fwd};
  };
  const project = p => {
    const d = sub(p, cam.pos), z = Math.max(.1, dot(d, cam.fwd));
    return {x:640 + dot(d, cam.right) / z * focal, y:360 - dot(d, cam.up) / z * focal, z};
  };

  // Dimmed copies of a face for knocked-out cards, made when first needed.
  const dimmed = {};
  const dimFace = key => {
    if (dimmed[key]) return dimmed[key];
    const face = textures[key], c = document.createElement('canvas'); c.width = face.width; c.height = face.height;
    const g = c.getContext('2d'); g.filter = 'grayscale(.7) brightness(.6)'; g.drawImage(face, 0, 0);
    return (dimmed[key] = c);
  };

  // The crowd behind the ring, drawn once.
  const crowd = document.createElement('canvas'); crowd.width = 1280; crowd.height = 720;
  (() => {
    const g = crowd.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, 720);
    sky.addColorStop(0, '#05020f'); sky.addColorStop(.5, '#1d0c45'); sky.addColorStop(1, '#120830');
    g.fillStyle = sky; g.fillRect(0, 0, 1280, 720);
    const tones = ['#3b2370', '#47297f', '#2f1b5e', '#5a2f86'];
    for (let row = 0; row < 8; row++) {
      const y = 60 + row * 30, size = 8 + row * 1.5, step = size * 2.4;
      for (let x = (row % 2) * step / 2; x < 1300; x += step) {
        const n = row * 999 + x;
        g.globalAlpha = .5 + row * .05; g.fillStyle = tones[Math.floor(hash(n) * 4)];
        g.beginPath(); g.ellipse(x, y + size * 1.5, size, size * .85, 0, 0, TAU); g.fill();
        g.beginPath(); g.arc(x, y, size * .6, 0, TAU); g.fill();
        if (hash(n + 3) > .94) { g.globalAlpha = .9; g.fillStyle = '#fff6c4'; g.beginPath(); g.arc(x + size, y - size, 2, 0, TAU); g.fill(); }
      }
    }
    g.globalAlpha = 1;
  })();

  const poly = (points, fill, stroke, width = 2) => {
    ctx.beginPath(); points.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p.x, p.y)); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = width; ctx.strokeStyle = stroke; ctx.stroke(); }
  };
  const P = (x, y, z) => project([x, y, z]);

  function ropeOffset(side, along, T, level) {
    if (reduced) return 0;
    const event = S.ropes.find(r => r.side === side && T >= r.t && T < r.t + r.dur + .8);
    if (!event) return 0;
    const age = T - event.t;
    const push = age < .2 ? TT.EASE.out(age / .2) : age < .38 ? 1 : Math.cos((age - .38) * 17) * Math.exp(-(age - .38) * 4.5);
    const ends = Math.max(0, 1 - (along / RING) ** 2);
    return event.amp * push * (level === 1 ? 1 : .78) * Math.exp(-(((along - event.z) / 1.35) ** 2)) * ends * (side === 'left' ? -1 : 1);
  }
  function drawRopes(sides, T, alpha) {
    ctx.globalAlpha = alpha;
    for (const side of sides) ROPE_Y.forEach((y, level) => {
      ctx.beginPath();
      for (let n = 0; n <= 16; n++) {
        const along = -RING + n * RING / 8;
        let p;
        if (side === 'back') p = P(along, y, -RING);
        else if (side === 'front') p = P(along, y, RING);
        else p = P((side === 'left' ? -RING : RING) + ropeOffset(side, along, T, level), y, along);
        ctx[n ? 'lineTo' : 'moveTo'](p.x, p.y);
      }
      ctx.lineWidth = Math.max(2, 46 / P(0, y, side === 'front' ? RING : -RING).z); ctx.strokeStyle = ROPE_COLOURS[level]; ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }
  function drawPost(x, z, colour) {
    const a = P(x, -.8, z), b = P(x, 1.72, z);
    ctx.lineWidth = Math.max(3, 80 / a.z); ctx.strokeStyle = '#3b3f58'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    for (const y of ROPE_Y) { const p = P(x, y, z), s = 150 / p.z; ctx.fillStyle = colour; ctx.fillRect(p.x - s / 2, p.y - s * .4, s, s * .8); ctx.lineWidth = 2; ctx.strokeStyle = '#1a1033'; ctx.strokeRect(p.x - s / 2, p.y - s * .4, s, s * .8); }
  }

  function drawRing(T) {
    ctx.drawImage(crowd, 0, 0);
    // Floor glow.
    const f = P(0, -.8, 0);
    const glow = ctx.createRadialGradient(f.x, f.y, 10, f.x, f.y, 620);
    glow.addColorStop(0, 'rgba(120,60,220,.5)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, 1280, 720);
    // Beams of light.
    if (!reduced) {
      ctx.globalCompositeOperation = 'lighter';
      [[-4, -4, '255,79,163'], [4, -4, '76,201,240']].forEach(([x, z, rgb], i) => {
        const top = P(x, 7.5, z), bottom = P(x * .2, 0, z * .2);
        const g = ctx.createLinearGradient(top.x, top.y, bottom.x, bottom.y);
        g.addColorStop(0, `rgba(${rgb},.0)`); g.addColorStop(1, `rgba(${rgb},${.14 + .04 * Math.sin(T * 1.3 + i)})`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(top.x - 8, top.y); ctx.lineTo(top.x + 8, top.y); ctx.lineTo(bottom.x + 120, bottom.y); ctx.lineTo(bottom.x - 120, bottom.y); ctx.closePath(); ctx.fill();
      });
      ctx.globalCompositeOperation = 'source-over';
    }
    const R = RING + .5; // the apron reaches past the ropes (tag partners stand on it)
    // Apron (front and the two visible sides).
    const apron = (x1, z1, x2, z2, fill) => poly([P(x1, 0, z1), P(x2, 0, z2), P(x2, -.82, z2), P(x1, -.82, z1)], fill, '#1a1033', 2);
    apron(-R, -R, -R, R, '#a3122e'); apron(R, -R, R, R, '#a3122e'); apron(-R, R, R, R, '#d7263d');
    const a = P(0, -.4, R);
    ctx.font = `400 ${Math.round(430 / a.z)}px Bungee, Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = '#1a1033'; ctx.strokeText('TURNBUCKLE TUSSLE', a.x, a.y); ctx.fillStyle = '#fff'; ctx.fillText('TURNBUCKLE TUSSLE', a.x, a.y);
    // Mat with its blue band and faint star.
    poly([P(-R, 0, -R), P(R, 0, -R), P(R, 0, R), P(-R, 0, R)], '#2f6bff', '#1a1033', 3);
    const m = R - .32;
    const matFill = ctx.createLinearGradient(0, P(0, 0, -m).y, 0, P(0, 0, m).y);
    matFill.addColorStop(0, '#e6d8b8'); matFill.addColorStop(1, '#fbf5e6');
    poly([P(-m, 0, -m), P(m, 0, -m), P(m, 0, m), P(-m, 0, m)], matFill, '#ffd23f', 3);
    ctx.globalAlpha = .2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const ang = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .75 : 1.5, p = P(Math.cos(ang) * r, .005, Math.sin(ang) * r); ctx[i ? 'lineTo' : 'moveTo'](p.x, p.y); }
    ctx.closePath(); ctx.fillStyle = '#ff3b30'; ctx.fill(); ctx.globalAlpha = 1;
    // Back posts and ropes (front ones are drawn after the cards).
    drawPost(-RING, -RING, '#ff3b30'); drawPost(RING, -RING, '#2f6bff');
    drawRopes(['back', 'left', 'right'], T, 1);
  }

  function cardMatrix(card, p) {
    const k = card.scale * Math.min(1, p.show);
    return v => {
      let q = rotZ(v, p.spinZ); q = rotX(q, p.spinX);
      q = [q[0], q[1] + card.h / 2, q[2]];
      q = [q[0] * (1 + (1 - p.s) * .5), q[1] * p.s, q[2]];
      q = rotZ(q, p.lean);
      q = [q[0], q[1] - card.h / 2, q[2]];
      q = [q[0] * k, q[1] * k, q[2] * k];
      q = rotY(q, p.ry);
      return [q[0] + p.x, q[1] + p.cy, q[2] + p.z];
    };
  }

  function drawCard(card, p, sweep) {
    const m = cardMatrix(card, p), w = card.w / 2, h = card.h / 2, d = C.d / 2;
    const centre = m([0, 0, 0]), normal = sub(m([0, 0, 1]), centre);
    const front = dot(normal, sub(cam.pos, centre)) > 0;
    const [tl, tr, bl] = front ? [m([-w, h, d]), m([w, h, d]), m([-w, -h, d])] : [m([w, h, -d]), m([-w, h, -d]), m([w, -h, -d])];
    const A = project(tl), B = project(tr), D = project(bl);
    const image = front ? (p.ko > .5 ? dimFace(card.tex) : textures[card.tex]) : textures[card.back];
    const W = image.width, H = image.height, radius = card.id ? W * 62 / 768 : 0;
    // Gold edge: a slightly offset copy underneath gives the card some thickness.
    ctx.save();
    ctx.setTransform((B.x - A.x) / W, (B.y - A.y) / W, (D.x - A.x) / H, (D.y - A.y) / H, A.x, A.y + 3);
    ctx.globalAlpha = .9; ctx.fillStyle = '#b8860b';
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(0, 0, W, H, radius) : ctx.rect(0, 0, W, H); ctx.fill();
    ctx.setTransform((B.x - A.x) / W, (B.y - A.y) / W, (D.x - A.x) / H, (D.y - A.y) / H, A.x, A.y);
    ctx.globalAlpha = 1; ctx.drawImage(image, 0, 0);
    if (p.hit > .02 && front) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, p.hit * .55); ctx.drawImage(image, 0, 0); }
    // The same one-pass glint as the 3D card. Keep the portrait and stats
    // readable under the reflection, with no extra textures on low-end TVs.
    if (sweep >= 0 && front && !p.ko) {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(0, 0, W, H, radius);
      else ctx.rect(0, 0, W, H);
      ctx.clip();
      const x = W * (sweep * 2 - .5);
      const band = ctx.createLinearGradient(x - W * .25, H / 2, x + W * .25, H * .62);
      band.addColorStop(0, 'transparent');
      band.addColorStop(.42, card.rarity === 'prism' ? '#77eaff' : '#ffda77');
      band.addColorStop(.5, '#fff');
      band.addColorStop(.61, card.rarity === 'prism' ? '#ff6ed2' : '#ffe9bf');
      band.addColorStop(1, 'transparent');
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = card.rarity === 'standard' ? .2 : .34;
      ctx.fillStyle = band;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  function drawShadow(card, p) {
    const flat = Math.min(1, Math.abs(Math.sin(p.spinX))), Hh = card.h * card.scale;
    const lift = Math.max(0, p.cy - (Hh / 2 + (.04 - Hh / 2) * flat));
    const c = P(p.x, .01, p.z), r = P(p.x + card.w * .7 * card.scale, .01, p.z);
    const rx = Math.abs(r.x - c.x) * (1 + lift * .12), ry = rx * (.22 + flat * .35);
    ctx.save(); ctx.globalAlpha = Math.max(.1, .55 - lift * .15); ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, ry, 0, 0, TAU); ctx.fill(); ctx.restore();
  }

  function drawEffects(T) {
    for (const d of S.dust) {
      const age = T - d.t; if (reduced || age < 0 || age > .7) continue;
      const c = P(d.x, .02, d.z), r = P(d.x + d.size * (.4 + age * 2.1), .02, d.z);
      ctx.save(); ctx.globalAlpha = Math.max(0, .7 - age); ctx.strokeStyle = '#fff6dc'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(c.x, c.y, Math.abs(r.x - c.x), Math.abs(r.x - c.x) * .3, 0, 0, TAU); ctx.stroke(); ctx.restore();
    }
    S.flashes.forEach((f, i) => {
      const age = T - f.t, life = reduced ? .95 : .62;
      if (age < 0 || age > life) return;
      const c = P(f.x, f.y + .55, f.z + .3);
      const pop = reduced ? 1 : age < .12 ? .35 + .65 * TT.EASE.back(age / .12) : 1 + (age - .12) * .12;
      const fade = reduced ? 1 : age > .42 ? Math.max(0, 1 - (age - .42) / .2) : 1;
      const r = 760 / c.z * f.size * pop;
      ctx.save(); ctx.globalAlpha = fade;
      if (!reduced) {
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r * 2.2);
        g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,200,120,0)');
        ctx.fillStyle = g; ctx.fillRect(c.x - r * 2.2, c.y - r * 2.2, r * 4.4, r * 4.4);
        ctx.globalCompositeOperation = 'source-over';
      }
      const rot = ((i * 37) % 11 - 5) * .035;
      starPath(ctx, c.x, c.y, r, 14, .62, rot); ctx.fillStyle = f.colour; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#1a1033'; ctx.stroke();
      starPath(ctx, c.x, c.y, r * .75, 12, .7, rot); ctx.fillStyle = '#fff6c4'; ctx.fill();
      ctx.translate(c.x, c.y); ctx.rotate(-.12 + rot);
      ctx.font = `400 ${Math.round(r * (f.word.length > 6 ? .32 : .46))}px Bungee, Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 7; ctx.strokeStyle = '#1a1033'; ctx.strokeText(f.word, 0, 4, r * 1.72); ctx.fillStyle = f.colour; ctx.fillText(f.word, 0, 4, r * 1.72);
      ctx.restore();
    });
    const spot = TT.spotAt(S, T);
    if (spot) {
      const sp = TT.poseAt(S.cards[spot.card], T, reduced);
      const on = spot.amount, c = P(sp.x, .01, sp.z), top = P(sp.x, 8, sp.z);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = on * .5;
      const g = ctx.createLinearGradient(top.x, top.y, c.x, c.y); g.addColorStop(0, 'rgba(255,242,176,0)'); g.addColorStop(1, 'rgba(255,242,176,.5)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(top.x - 20, top.y); ctx.lineTo(top.x + 20, top.y); ctx.lineTo(c.x + 170, c.y); ctx.lineTo(c.x - 170, c.y); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    const conf = S.confetti.filter(q => T >= q.t).pop();
    if (conf && !reduced && T > conf.t) {
      const age = T - conf.t, colours = ['#ffd23f', '#ff4fa3', '#4cc9f0', '#ff3b30', '#ffffff', '#9d4edd'];
      for (let i = 0; i < 120; i++) {
        const y = 6.8 + hash(i + 5) * 2.5 - age * (1 + hash(i + 7) * 1.1);
        const p = P(conf.x + (hash(i) - .5) * 7.5 + Math.sin(age * 2.2 + i) * .3, Math.max(.02, y), conf.z + (hash(i + 3) - .5) * 4.5 - .5);
        const s = 90 / p.z;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(age * 3 + i); ctx.fillStyle = colours[i % 6];
        ctx.fillRect(-s * .3, -s * .5 * Math.abs(Math.cos(age * 4 + i)), s * .6, s * Math.abs(Math.cos(age * 4 + i))); ctx.restore();
      }
    }
  }

  function draw(T) {
    const offset = TT.cameraAt(S, T, reduced), shake = TT.shakeAt(S, T, reduced);
    setCamera([HOME.pos[0] + offset.pos.dx + shake.x, HOME.pos[1] + offset.pos.dy + shake.y, HOME.pos[2] + offset.pos.dz],
      [HOME.look[0] + offset.look.dx + shake.x * .5, HOME.look[1] + offset.look.dy + shake.y * .5, HOME.look[2]]);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawRing(T);
    // Lights down: darken the arena behind the cards (the cards themselves stay bright).
    const dim = TT.dimAt(S, T, reduced);
    if (dim > 0) { ctx.fillStyle = `rgba(5,2,15,${(dim * .62).toFixed(3)})`; ctx.fillRect(0, 0, 1280, 720); }
    const poses = S.cards.map((card, i) => ({card, i, p:TT.poseAt(card, T, reduced)})).filter(q => q.p.show > .01);
    for (const {card, p} of poses) if (card.shadow) drawShadow(card, p);
    poses.sort((a, b) => project([b.p.x, b.p.cy, b.p.z]).z - project([a.p.x, a.p.cy, a.p.z]).z);
    for (const {card, p, i} of poses) drawCard(card, p, reduced ? -1 : TT.sweepAt(S, i, T));
    drawPost(-RING, RING, '#f4f1ff'); drawPost(RING, RING, '#f4f1ff');
    drawEffects(T);
  }
  return {draw, setStage(next) { S = next; HOME = TT.cameraHome(S.mode); }, dispose() {}};
}

TT.createFlat = create;
}

// ---- from the look test: audio.js ----
// Turnbuckle Tussle · Main Event look test, version 2: optional sound. Off by default; the captions on screen show
// every bell and announcer line whether sound is on or not, and nothing here ever holds up the clock.
// The ring bell is made in code with the Web Audio API (no sound file): a few inharmonic partials that decay like a
// struck bell. The announcer is the device's own voice (speechSynthesis) reading short original lines.
{

let ctx = null, enabled = false, lastT = null, voice = null;

function pickVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = speechSynthesis.getVoices();
  return voices.find(v => /en-GB/i.test(v.lang)) || voices.find(v => /^en/i.test(v.lang)) || null;
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => { voice = pickVoice(); };

/** One strike of the bell at audio time `when`. */
function strike(when) {
  const master = ctx.createGain();
  master.gain.setValueAtTime(.0001, when);
  master.gain.exponentialRampToValueAtTime(.32, when + .006);
  master.gain.exponentialRampToValueAtTime(.0001, when + 1.6);
  master.connect(ctx.destination);
  // Partials of a small brass bell (ratios are not whole numbers, which is what makes it sound like metal).
  [[1, 1], [2.76, .55], [5.4, .32], [8.93, .18], [13.3, .08]].forEach(([ratio, level]) => {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = 760 * ratio;
    gain.gain.setValueAtTime(level, when);
    gain.gain.exponentialRampToValueAtTime(.0001, when + 1.5 / Math.sqrt(ratio));
    osc.connect(gain); gain.connect(master);
    osc.start(when); osc.stop(when + 1.7);
  });
}
function ring(times) {
  if (!ctx) return;
  const now = ctx.currentTime + .02;
  for (let n = 0; n < times; n++) strike(now + n * .42);
}
function say(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/…/g, ', '));
  if (!voice) voice = pickVoice();
  if (voice) u.voice = voice;
  u.rate = 1.04; u.pitch = .9; u.volume = 1;
  speechSynthesis.speak(u);
}

/** Called every frame with the stage and the clock; fires anything whose start time has just passed. */
function update(S, T) {
  if (!enabled) { lastT = T; return; }
  if (lastT == null || T < lastT || T - lastT > 1) { lastT = T; return; } // a seek or a loop: do not replay the past
  for (const b of S.bell) if (b.t > lastT && b.t <= T) ring(b.rings);
  for (const a of S.announce) if (a.t0 > lastT && a.t0 <= T) say(a.text);
  lastT = T;
}
function setEnabled(on) {
  enabled = !!on;
  if (enabled && !ctx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) ctx = new Ctx();
  }
  if (ctx && enabled && ctx.state === 'suspended') ctx.resume();
  if (!enabled && 'speechSynthesis' in window) speechSynthesis.cancel();
  if (enabled) ring(1); // a single test strike so people know it is on
  return enabled;
}

TT.audio = {update, setEnabled, ring, say, get enabled() { return enabled; }};
}

