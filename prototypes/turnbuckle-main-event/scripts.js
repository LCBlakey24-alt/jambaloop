// Turnbuckle Tussle · Main Event look test, version 2: the scenes. Each builds a stage (timeline.js) from named
// moves (moves.js). In the real game the server would decide every outcome, roll and pack, and store it; the TV would
// only animate the stored result. Here the outcomes are written by hand.
(function () {
  'use strict';
  const TT = window.TT;
  const TAU = Math.PI * 2, ZERO = {dx:0, dy:0, dz:0};

  // Cards drop into the ring one after another, bounce and pose.
  function dropIn(B, list, start = .7) {
    list.forEach((i, n) => {
      const c = B.S.cards[i], base = c.base, land = start + n * .3;
      c.keys[0] = {...c.keys[0], cy:7.5, ry:base.ry + TAU, cut:false};
      B.key(i, land, {...base}, 'in', true);
      B.key(i, land + .09, {s:.8}, 'out');
      B.key(i, land + .3, {s:1.04}, 'out');
      B.key(i, land + .42, {s:1}, 'inout', true);
      B.dust(land, base.x, base.z, .8 * B.sc);
      B.shake(land, .05, .25);
      const pose = 2.05 + n * .12;
      if (B.last(i) < pose) {
        B.key(i, pose, {cy:base.cy + .3 * B.sc, lean:.1 * Math.sign(base.x || 1)}, 'out');
        B.key(i, pose + .35, {cy:base.cy, lean:0}, 'in', true);
      }
    });
  }
  const sweepIn = B => { B.cam(0, {dx:-6.8, dy:-.2, dz:-2.6}, {dx:0, dy:.2}, 'lin'); B.cam(3.0, ZERO, ZERO, 'inout'); };

  // ---------- Bout 1: two Showstoppers, turn by turn ----------
  function bout() {
    const B = TT.createStage('duo', {sc:1, plates:'duo', title:'Main Event'});
    const DOT = B.wrestler('dot-dynamo', 'standard', {base:{x:-1.5, z:.25, ry:.3}, plate:0});
    const YETI = B.wrestler('polite-yeti', 'standard', {base:{x:1.5, z:.25, ry:-.3}, plate:1});
    sweepIn(B);
    dropIn(B, [DOT, YETI]);
    B.caption(.3, 2.6, 'title', 'Main Event', 'Dot Dynamo vs The Polite Yeti · one fall');
    B.bell(2.75, 3);
    B.announce(2.9, 4.7, 'In the pink corner, the wheelchair high-flyer… Dot Dynamo!');
    B.announce(4.7, 6.4, 'And across the ring, terribly sorry in advance… The Polite Yeti!');
    B.roll(6.5, 9.9, [{card:DOT, value:83, settle:7.6}, {card:YETI, value:41, settle:8.2}]);
    B.mark(9.2, 'rolloff');
    B.announce(8.6, 10.2, 'Dot Dynamo rolls 83. She goes first, all match long.');
    B.order(9.9, 1e9, [DOT, YETI], 'Turn order');
    let t = 10.6;
    t = TT.perform(B, DOT, YETI, t, {move:'Dropkick', turn:1}) + .45;
    t = TT.perform(B, YETI, DOT, t, {move:'Big Boot', turn:2}) + .45;
    t = TT.perform(B, DOT, YETI, t, {move:'Rail Ride Crossbody', turn:3}) + .45;
    t = TT.perform(B, YETI, DOT, t, {move:'Snowdrift Splash', turn:4}) + .45;
    // Turns 5 to 8 in one line.
    B.caption(t, t + 2.4, 'round', 'Turns 5 to 8', 'Trading blows · both wrestlers build full momentum');
    B.hp(YETI, t + .4, 36); B.hp(DOT, t + .8, 16); B.mom(DOT, t + 1.0, 5); B.mom(YETI, t + 1.1, 5);
    B.key(YETI, t + .6, {lean:.1}, 'inout'); B.key(YETI, t + 1.0, {lean:-.08}, 'inout'); B.key(YETI, t + 1.4, {lean:0}, 'inout');
    t += 2.6;
    t = TT.perform(B, YETI, DOT, t, {move:'Excuse Me Express', turn:9}) + .45;
    B.announce(t - .2, t + 1.6, 'Full momentum, and the Yeti is wobbling. Here comes the Finisher!');
    const fin = TT.perform(B, DOT, YETI, t + .3, {move:'Ramp Rocket', turn:10, ko:true});
    B.big(fin - .4, 1.4, 'KNOCKOUT!', 'ko');
    t = TT.pin(B, DOT, YETI, fin + .1);
    B.S.turnsEnd = t;
    B.announce(t - .2, t + 1.9, 'Your winner, by pinfall… Dot Dynamo!');
    B.big(t + 2.0, 4.2, 'WINNER', 'win');
    B.caption(t + .1, t + 4.6, 'win', 'Dot Dynamo wins the Main Event!', 'Pinned after the Ramp Rocket Finisher · 24 hit points left');
    t = TT.celebrate(B, DOT, t + .1);
    B.end(t + .4);
    return B.finish();
  }

  // ---------- Bout 2: tag team, two against two ----------
  function tagBout() {
    const B = TT.createStage('tag', {sc:.82, plates:'tag', title:'Tag Team'});
    const L = {x:-1.35, z:.35, ry:.3}, R = {x:1.35, z:.35, ry:-.3};
    const LA = {x:-3.42, z:-2.1, ry:.55}, RA = {x:3.42, z:-2.1, ry:-.55};
    const ROSA = B.wrestler('rosa-valdera', 'standard', {base:L, plate:0, team:0});
    const GRAN = B.wrestler('granite-gran', 'standard', {base:R, plate:1, team:1});
    const DAYO = B.wrestler('dayo-adeyemi', 'standard', {base:LA, plate:2, team:0});
    const WOOL = B.wrestler('thunderwool', 'standard', {base:RA, plate:3, team:1});
    [[ROSA, true], [GRAN, true], [DAYO, false], [WOOL, false]].forEach(([i, legal]) => B.legal(0, i, legal));
    sweepIn(B);
    dropIn(B, [ROSA, GRAN, DAYO, WOOL]);
    B.caption(.3, 2.7, 'title', 'Tag Team Main Event', 'Team Contenders (Rosa Valdera, Dayo Adeyemi) vs Team Showstoppers (Granite Gran, Thunderwool)');
    B.bell(2.8, 3);
    B.announce(3.0, 5.6, 'One wrestler from each team in the ring. On your turn, attack or tag your partner.');
    B.roll(5.8, 9.4, [{card:ROSA, value:72, settle:6.8}, {card:GRAN, value:64, settle:7.1}, {card:DAYO, value:18, settle:7.4}, {card:WOOL, value:91, settle:7.8}]);
    B.mark(8.9, 'rolloff');
    B.announce(8.3, 10.0, 'Thunderwool rolls 91, so Team Showstoppers start. The teams take turns.');
    B.order(9.4, 13.4, [GRAN, ROSA], 'Teams take turns');
    let t = 10.2;
    t = TT.perform(B, GRAN, ROSA, t, {move:'Forearm Smash', turn:1}) + .4;
    t = TT.perform(B, ROSA, GRAN, t, {move:'Skylark Moonsault', turn:2}) + .4;
    // Turn 3: Gran tags out.
    B.turn(t - .5, GRAN, 3);
    let r = TT.tag(B, GRAN, WOOL, t);
    B.caption(t - .35, r.end + .4, 'tag', 'Tag!', 'Granite Gran tags out · Thunderwool comes in fresh (+1 momentum)', {kicker:'Turn 3 · Team Showstoppers · uses the turn', colour:'#2ec4b6'});
    B.mom(WOOL, r.impact + .6, 1);
    B.announce(r.impact, r.impact + 2.2, 'Granite Gran tags in Thunderwool!');
    B.order(t - .5, 1e9, [WOOL, ROSA], 'Teams take turns');
    t = r.end + .5;
    // Turn 4: Rosa tags out too.
    B.turn(t - .5, ROSA, 4);
    r = TT.tag(B, ROSA, DAYO, t);
    B.caption(t - .35, r.end + .4, 'tag', 'Tag!', 'Rosa Valdera tags out · Dayo Adeyemi steps in (+1 momentum)', {kicker:'Turn 4 · Team Contenders · uses the turn', colour:'#2ec4b6'});
    B.mom(DAYO, r.impact + .6, 1);
    B.announce(r.impact, r.impact + 2.2, 'And here comes the Anchor, Dayo Adeyemi!');
    B.order(t - .5, 1e9, [WOOL, DAYO], 'Teams take turns');
    t = r.end + .5;
    // Turn 5: Thunderwool attacks; Dayo braces (the optional defender reaction). Gran recovers on the apron.
    B.hp(GRAN, t - .2, -3);
    B.announce(t - .3, t + 1.6, 'Granite Gran gets her breath back on the apron: plus 3.');
    t = TT.perform(B, WOOL, DAYO, t, {move:'Clothesline', turn:5, braced:true}) + .4;
    B.caption(t, t + 2.4, 'round', 'Turns 6 to 9', 'Thunderwool takes the worst of it · partners on the apron get their breath back');
    B.hp(WOOL, t + .4, 70); B.hp(DAYO, t + .7, 31); B.hp(ROSA, t + .9, -6); B.hp(GRAN, t + 1.0, -6);
    B.mom(DAYO, t + 1.1, 5); B.mom(WOOL, t + 1.2, 4);
    t += 2.6;
    B.announce(t - .2, t + 1.8, 'Thunderwool is down to 30. The Anchor has full momentum!');
    const fin = TT.perform(B, DAYO, WOOL, t + .2, {move:'Anchor Drop', turn:10, ko:true});
    t = TT.pin(B, DAYO, WOOL, fin + .1);
    B.S.turnsEnd = t;
    B.big(t + .1, 1.6, 'OUT!', 'ko');
    B.caption(t + .2, t + 5.4, 'win', 'Thunderwool is out!', 'A team loses when all its wrestlers are out · Granite Gran carries on alone');
    B.announce(t + .3, t + 3.4, 'Thunderwool is out. Granite Gran must carry on alone!');
    // Gran climbs in over the top rope and takes her place.
    const G = B.home(GRAN);
    TT.arc(B, GRAN, t + 1.2, t + 1.85, {x:G.x, z:G.z, cy:B.H / 2}, {x:2.4, z:G.z + .45, cy:B.H / 2}, 1.55, {ry:[G.ry, -.3]}, 5, 5);
    B.legal(t + 1.5, GRAN, true);
    B.walk(GRAN, t + 2.0, t + 2.8, {x:R.x + .6, z:R.z, ry:R.ry});
    B.walk(DAYO, t + 1.0, t + 1.7, {...L, x:L.x - .2, cy:B.H / 2, spinX:0, spinZ:0});
    B.cam(t + 1.0, {dx:.6, dy:.2, dz:.4}, {dx:.6, dy:0}, 'inout');
    B.end(t + 6);
    return B.finish();
  }

  // ---------- Move gallery: every named animation, one after another ----------
  function exampleFor(anim, preferId) {
    const own = TT.WRESTLERS[preferId].moves.find(m => m.anim === anim && m.tier !== 'basic');
    if (own) return {move:own, owner:TT.WRESTLERS[preferId].name};
    for (const w of Object.values(TT.WRESTLERS)) {
      const m = w.moves.find(x => x.anim === anim && x.tier !== 'basic');
      if (m) return {move:m, owner:w.name};
    }
    const w = TT.WRESTLERS[preferId];
    return {move:w.moves.find(x => x.anim === anim) || w.moves[0], owner:w.name};
  }
  function gallery(only) {
    const B = TT.createStage('duo', {sc:1, plates:false, title:only ? 'Move loop' : 'Move gallery'});
    const DOT = B.wrestler('dot-dynamo', 'standard', {base:{x:-1.5, z:.25, ry:.3}});
    const DAYO = B.wrestler('dayo-adeyemi', 'standard', {base:{x:1.5, z:.25, ry:-.3}});
    const list = only ? [only] : Object.keys(TT.ANIMS);
    let t = .8;
    list.forEach((anim, n) => {
      const info = TT.ANIMS[anim], grapple = info.cls === 'grapple';
      const [a, b] = grapple ? [DAYO, DOT] : [DOT, DAYO];
      const ex = exampleFor(anim, B.S.cards[a].id);
      const fin = anim.startsWith('fin-');
      const m = {...ex.move, name:info.label, anim, cls:info.cls, tier:fin ? 'finisher' : 'special'};
      const where = `For example “${ex.move.name}” · ${ex.owner}`;
      t = TT.perform(B, a, b, t, {moveObj:m, gallery:true, noDamage:true, lead:where, result:where,
        kicker:only ? `Move loop · ${TT.CLASSES[info.cls].label}` : `Move gallery · ${n + 1} of ${list.length} · ${TT.CLASSES[info.cls].label}`}) + .7;
    });
    B.end(t);
    return B.finish();
  }

  // ---------- Card close-ups ----------
  function showcase({who = 'dot-dynamo', rarity = 'standard', side = 'front'}) {
    const B = TT.createStage('showcase', {sc:1, plates:false, title:'Card'});
    const back = side === 'back' ? Math.PI : 0;
    const C = B.wrestler(who, rarity, {base:{x:0, z:0, cy:1.07, ry:back - .32}, shadow:false});
    B.key(C, 2.6, {ry:back + .32}, 'inout', true);
    B.key(C, 5.2, {ry:back - .2}, 'inout');
    B.key(C, 6.2, {ry:back + Math.PI - .2}, 'inout', true); // turn over
    B.key(C, 8.4, {ry:back + Math.PI + .25}, 'inout');
    B.key(C, 9.4, {ry:back + TAU - .32}, 'inout', true); // and back again
    B.sweep(.9, C, 1.3); B.sweep(3.8, C, 1.3);
    B.end(9.6);
    return B.finish();
  }
  function compare({who = 'dot-dynamo'}) {
    const B = TT.createStage('compare', {sc:1, plates:false, title:'Rarity'});
    const list = ['standard', 'foil', 'prism'].map((r, n) => B.wrestler(who, r, {base:{x:(n - 1) * 1.62, z:0, cy:1.07, ry:-.3}, shadow:false}));
    list.forEach((c, n) => {
      B.key(c, 3, {ry:.3}, 'inout', true); B.key(c, 6, {ry:-.3}, 'inout', true);
      B.sweep(1.2 + n * .25, c, 1.2); B.sweep(4.2 + n * .25, c, 1.2);
    });
    B.caption(.2, 6, 'info', 'Standard · Foil · Prism', 'Same wrestler, same moves · Foil +5 hit points · Prism +10 (proposal, untested)');
    B.end(6);
    return B.finish();
  }

  // ---------- Pack wheel ----------
  // The server deals every pack's contents from the room seed before anyone spins; the spin only animates which
  // sealed pack comes forward, and the TV draws the stored result. Packs leave the wheel once opened (no duplicates).
  function packs() {
    const B = TT.createStage('packs', {sc:1, plates:false, title:'Pack wheel'});
    const N = 10, RAD = 2.35, C = {x:0, y:1.55, z:-.75};
    const PW = 1.2, PH = 1.8, topH = PH * 140 / 768, bodyH = PH - topH;
    const idle = .22;
    const spins = [{t0:2.0, t1:5.6, pick:3}, {t0:13.6, t1:17.2, pick:7}];
    // Where the wheel has turned to at each spin's end, so the picked pack stops at the front (angle π/2).
    let r = spins[0].t0 * idle;
    for (const s of spins) {
      s.from = r;
      let end = Math.PI / 2 - TAU * s.pick / N;
      while (end < r + 2.6 * Math.PI) end += TAU;
      s.to = end; r = end;
    }
    const rot = (T, reduced) => {
      if (T < spins[0].t0) return reduced ? spins[0].from : T * idle;
      for (let n = 0; n < spins.length; n++) {
        const s = spins[n], next = spins[n + 1];
        if (T < s.t1) return reduced ? s.to : s.from + (s.to - s.from) * TT.EASE.cubicOut((T - s.t0) / (s.t1 - s.t0));
        if (!next || T < next.t0) return s.to;
      }
      return spins[spins.length - 1].to;
    };
    const wheelPose = (k, T, reduced) => {
      const a = TAU * k / N + rot(T, reduced), bob = reduced ? 0 : .06 * Math.sin(T * 2.1 + k);
      return {...TT.REST, x:C.x + RAD * Math.cos(a), cy:C.y + bob, z:C.z + RAD * Math.sin(a), ry:Math.PI / 2 - a};
    };
    const reveal = {x:0, cy:1.5, z:3.2};
    const packParts = [];
    for (let k = 0; k < N; k++) {
      const colour = k % 3;
      const spin = spins.find(s => s.pick === k);
      const leave = spin ? spin.t1 + .25 : Infinity;
      const mk = (part, h, dy) => {
        const i = B.add({tex:`${part}:${colour}`, back:`${part}:${colour}`, mask:'mask:solid', backMask:'mask:solid', w:PW, h, scale:1, shadow:false, edge:0xc3ccda,
          fn:null, base:{cy:C.y}});
        const card = B.S.cards[i];
        card.fn = (T, reduced) => {
          if (T < leave) { const p = wheelPose(k, T, reduced); p.cy += dy; return p; }
          return TT.poseAt({keys:card.keys}, T, reduced);
        };
        return i;
      };
      const body = mk('packBody', bodyH, -topH / 2), top = mk('packTop', topH, bodyH / 2);
      packParts.push({k, body, top, spin, leave});
    }
    const cards = [];
    function open(part, who, rarity, rare) {
      const {body, top, leave} = part;
      const front = wheelPose(part.k, leave, false);
      for (const [i, dy] of [[body, -topH / 2], [top, bodyH / 2]]) {
        B.S.cards[i].keys = [{...front, cy:front.cy + dy, t:0, e:'lin', cut:true}];
        B.key(i, leave, {...front, cy:front.cy + dy}, 'lin', true);
        B.key(i, leave + .8, {...reveal, cy:reveal.cy + dy, ry:0}, 'inout', true);
        [[.95, .07], [1.1, -.07], [1.25, .05], [1.4, 0]].forEach(([dt, w]) => B.key(i, leave + dt, {ry:w}, 'inout'));
      }
      const tear = leave + 1.55;
      B.key(top, tear, {}, 'lin');
      B.key(top, tear + .55, {x:1.1, cy:reveal.cy + bodyH / 2 + 1.5, z:3.0, spinZ:-1.7, ry:.7}, 'out', true);
      B.key(top, tear + .62, {show:0}, 'lin', true);
      B.flash(tear + .05, .2, reveal.cy + bodyH / 2, reveal.z + .2, 'RIP!', '#ffd23f', .55);
      B.mark(tear, `tear-${rarity}`);
      // The card rises out of the pack, then the empty wrapper drops away.
      const c = B.wrestler(who, rarity, {base:{x:0, cy:reveal.cy - .45, z:reveal.z - .06, ry:0, show:0}, shadow:false});
      cards.push(c);
      B.key(c, tear, {show:0}, 'lin', true);
      B.key(c, tear + .01, {show:1}, 'lin');
      B.key(c, tear + .85, {cy:reveal.cy + 1.0}, 'out');
      B.key(body, tear + .45, {}, 'lin');
      B.key(body, tear + 1.15, {cy:-1.4, ry:.2}, 'in');
      B.key(body, tear + 1.2, {show:0}, 'lin', true);
      B.key(c, tear + 1.45, {cy:reveal.cy + .3, z:reveal.z - .1, s:1}, 'inout', true);
      B.key(c, tear + 2.6, {ry:.32}, 'inout');
      B.key(c, tear + 3.8, {ry:-.28}, 'inout');
      B.key(c, tear + 4.6, {ry:0}, 'inout', true);
      B.mark(tear + 1.6, `reveal-${rarity}`);
      if (rare) {
        B.flash(tear + .9, 0, reveal.cy + 1.1, reveal.z + .5, 'PRISM!', '#ff6ad5', 1.15);
        B.shake(tear + .9, .12, .5);
        B.spot(tear + .7, tear + 5.2, c);
        B.dim(tear + .6, tear + 3.2, .5);
        B.sweep(tear + 1.2, c, 1.3); B.sweep(tear + 3.0, c, 1.3);
        B.confetti(tear + 1.0, 0, reveal.z - .6);
        B.big(tear + .9, 1.5, 'RARE PULL!', 'rare');
      } else B.sweep(tear + 2.2, c, 1.3);
      return {c, tear};
    }
    B.caption(.2, 1.9, 'title', 'Pack wheel', 'One sealed pack each · no duplicates · nothing to buy');
    // Player 1: a standard card.
    B.caption(spins[0].t0 - .1, spins[0].t1 + .9, 'move', 'Spinning the wheel…', 'The server sealed every pack from the room seed before the spin',
      {kicker:'Player 1 spins from their phone', colour:'#4cc9f0'});
    B.announce(spins[0].t0, spins[0].t0 + 2.2, 'Player 1, spin the wheel!');
    let o = open(packParts[3], 'turbo-tortoise', 'standard', false);
    B.caption(o.tear + .2, o.tear + 5.6, 'move', 'Turbo Tortoise', '100 hit points · a standard card · added to the house collection', {kicker:'Player 1 · standard card', colour:'#d9dde6'});
    B.announce(o.tear + 1.2, o.tear + 3.4, 'Turbo Tortoise! Slow, steady and very hard to move.');
    const out1 = o.tear + 5.0;
    B.key(o.c, out1 + .7, {x:-5.2, cy:2.4, z:1.2, ry:.9}, 'in', true);
    B.key(o.c, out1 + .75, {show:0}, 'lin', true);
    // Player 2: a Prism card.
    B.caption(spins[1].t0 - .1, spins[1].t1 + .9, 'move', 'Spinning the wheel…', 'Opened packs leave the wheel: nobody can draw the same wrestler',
      {kicker:'Player 2 spins from their phone', colour:'#4cc9f0'});
    B.announce(spins[1].t0, spins[1].t0 + 2.2, 'Player 2, your turn to spin!');
    o = open(packParts[7], 'dot-dynamo', 'prism', true);
    B.caption(o.tear + .2, o.tear + 6.4, 'rare', 'Prism · Dot Dynamo', '110 hit points: +10, about one basic hit · same moves as the standard card',
      {kicker:'Player 2 · rare card', colour:'#ff6ad5', badge:'Prism'});
    B.announce(o.tear + 1.2, o.tear + 3.8, 'A Prism card! Dot Dynamo, shining bright.');
    B.cam(spins[1].t1 + .5, null, null);
    B.cam(o.tear + 1.6, {dx:0, dy:0, dz:-.2}, {dx:0, dy:0}, 'inout');
    B.cam(o.tear + 5.8, null, null);
    B.end(o.tear + 6.6);
    return B.finish();
  }

  /** Builds the scene the query string asks for. */
  function buildScene(params) {
    const move = params.get('move');
    if (move && TT.ANIMS[move]) return gallery(move);
    const scene = params.get('scene') || (params.get('cards') === '4' ? 'tag' : params.has('gallery') ? 'gallery' : 'bout');
    const who = params.get('who') && TT.WRESTLERS[params.get('who')] ? params.get('who') : undefined;
    const rarity = ['standard', 'foil', 'prism'].includes(params.get('rarity')) ? params.get('rarity') : undefined;
    if (scene === 'tag') return tagBout();
    if (scene === 'gallery') return gallery(null);
    if (scene === 'card') return showcase({who, rarity, side:params.get('side') === 'back' ? 'back' : 'front'});
    if (scene === 'compare') return compare({who});
    if (scene === 'packs') return packs();
    return bout();
  }

  Object.assign(TT, {buildScene});
})();
