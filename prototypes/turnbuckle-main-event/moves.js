// Turnbuckle Tussle · Main Event look test, version 2: the named move animations.
// Each animation is a function (B, a, b, t0, o) that writes keyframes for attacker a and target b from time t0 and
// returns {impact, end}. o carries the impact word, colour, damage and whether the target stays down (o.ko).
// Lean convention: lean = -k·d tips the top of a card towards +d. spinZ turns a card in its own plane; spinX tips it
// back (negative, face up) or forward (positive, face down). Keys marked "cut" are the held poses that reduced
// motion shows instead of the tween.
(function () {
  'use strict';
  const TT = window.TT;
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
      if (o.ko) { B.key(b, t + 1.6, {ko:1, hit:0}, 'lin'); return t + 1.2; }
      return B.rise(b, t + 1.35);
    }
    B.key(b, t + .36, {x:p.x + .6 * d * B.sc * k, lean:-.4 * d * k, ry:p.ry + .45 * d * k, hit:.2}, 'out');
    B.key(b, t + .62, {lean:-.1 * d, hit:0}, 'inout');
    B.key(b, t + 1.0, {...p, hit:0}, 'inout', true);
    return t + 1.0;
  }
  // A target already lying down either stays (o.ko) or gets up and goes home.
  const afterDown = (B, b, t, o) => {
    if (o.ko) { B.key(b, Math.max(t, B.last(b)) + .2, {ko:1, hit:0}, 'lin'); return t; }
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
    hold(B, b, tb);
    [[.05, .34], [.14, -.2], [.24, .13], [.36, -.06], [.5, 0]].forEach(([dt, w], n) => // the target shudders
      B.key(b, tb + dt, {ry:P.ry + w * d, lean:-.18 * d * (1 - n / 4), hit:n < 2 ? 1 : .2, x:P.x + .14 * d}, 'out', n === 0));
    B.key(b, tb + .9, {...P, hit:0}, 'inout', true);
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
        B.key(b, tb + 1.2, {ko:1}, 'lin');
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
    if (o.ko) { B.key(b, tb + 1.2, {ko:1}, 'lin'); end = B.walk(a, tb + 1.2, tb + 1.7, {...A, x:landX - d * 2.0 * sc}).t; }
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
    B.spot(t0 + .5, t0 + 30, a);
    B.cam(t0 + .3, null, null);
    B.cam(t0 + 1.4, {dx:spot.x * .3, dy:-.35, dz:-.5}, {dx:spot.x * .3, dy:.05}, 'inout');
    return t0 + 4.4;
  }

  // ---------- A whole turn: caption, tier treatment, damage and momentum ----------
  const TIER = {basic:'Basic', special:'Special', signature:'Signature', finisher:'Finisher'};
  /** Plays wrestler a's named move on b. opts: {move (name or anim), turn, ko, braced, dmg, gallery, note}. */
  function perform(B, a, b, t0, opts) {
    const S = B.S, ca = S.cards[a], cb = S.cards[b];
    const w = TT.WRESTLERS[ca.id], target = TT.WRESTLERS[cb.id];
    const m = opts.moveObj || w.moves.find(x => x.name === opts.move) || w.moves.find(x => x.anim === opts.move);
    if (!m) throw new Error(`${w.name} has no move ${opts.move}`);
    const cls = TT.CLASSES[m.cls];
    let dmg = opts.dmg ?? TT.damage(w, m);
    if (opts.braced) dmg = Math.round(dmg * .75);
    if (opts.noDamage) dmg = 0;
    const o = {anim:m.anim, word:m.word, colour:cls.colour, dmg, ko:!!opts.ko, size:m.tier === 'finisher' ? 1.45 : m.tier === 'signature' ? 1.2 : 1,
      heavy:m.tier === 'finisher'};
    if (opts.turn != null) B.turn(t0 - .5, a, opts.turn);
    B.mark(t0, `start:${m.anim}`);
    const kind = m.tier === 'signature' ? 'signature' : m.tier === 'finisher' ? 'finisher' : 'move';
    const kicker = opts.kicker || [opts.turn != null ? `Turn ${opts.turn}` : '', w.name, TIER[m.tier], cls.label].filter(Boolean).join(' · ');
    if (m.tier === 'finisher') B.big(t0 - .1, 1.25, 'FINISHER!', 'fin');
    if (m.tier === 'signature') B.big(t0 - .1, 1.1, 'SIGNATURE!', 'sig');
    if (opts.braced) B.flash(t0 + .1, cb.base.x, B.H * 1.05, cb.base.z + .4, 'BRACE!', '#4cc9f0', .6 * B.sc);
    const r = ANIM[m.anim](B, a, b, t0, o);
    const tHit = r.impact;
    const badge = m.tier === 'finisher' ? 'Finisher' : m.tier === 'signature' ? 'Signature' : '';
    B.caption(t0 - .35, tHit, kind, m.name, opts.lead || `${w.name} → ${target.name}`, {kicker, colour:cls.colour, badge});
    const result = opts.result || (opts.ko ? `${target.name} is down!` : `Hits! ${target.name} −${dmg} HP${opts.braced ? ' (braced: −25%)' : ''}`);
    B.caption(tHit, Math.min(r.end + .2, tHit + 2.6), kind, m.name, result, {kicker, colour:cls.colour, badge});
    // Signature and Finisher get the stage treatment: spotlight on the attacker; a Finisher also takes the lights down.
    if (m.tier === 'signature') { B.spot(t0, tHit + .7, a); B.dim(t0 + .1, tHit + .6, .35); }
    if (m.tier === 'finisher') { B.spot(t0 + .2, tHit + .3, a); B.dim(t0 + .2, tHit + .9, .78); B.sweep(tHit - .4, a, 1.2); }
    // Momentum (proposal): +1 for landing a basic or special, +1 for being hit; a Signature spends 3, a Finisher all 5.
    if (!opts.gallery) {
      if (m.tier === 'signature') B.mom(a, t0 + .1, ca.momNow - 3);
      else if (m.tier === 'finisher') B.mom(a, t0 + .1, 0);
      else B.mom(a, tHit + .1, ca.momNow + 1);
      B.mom(b, tHit + .15, cb.momNow + 1);
    }
    return r.end;
  }

  Object.assign(TT, {ANIM, perform, tag, pin, celebrate, arc});
})();
