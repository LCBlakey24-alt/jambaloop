// Turnbuckle Tussle · Main Event: standalone look test (not wired into the game).
// Shared by the 3D scene (ring3d.js) and the flat fallback (flat.js): the wrestler data, the card face drawn on a
// canvas, the scripted bout as keyframes, and the HTML overlay. Everything is a pure function of the clock T, so a
// frame can be re-drawn exactly at any time (the same idea the real game would use to animate the server's stored
// outcome). Classic script on purpose, so the flat version still runs when index.html is opened straight from disk.
(function () {
  'use strict';

  // ---------- Wrestlers (stats from the rebalanced roster on origin/claude/new-games-integration) ----------
  // Main Event reads three stats for the three move types, Speed for order ties and Crowd for the Signature meter.
  const WRESTLERS = {
    'dot-dynamo': {name:'Dot Dynamo', tag:'Wheelchair high-flyer', stats:{power:47, speed:91, agility:91, stamina:60, crowd:61},
      plate:'#ff5d8f', accent:'#ffe66d', signature:'Ramp Rocket', no:3},
    'polite-yeti': {name:'The Polite Yeti', tag:'Terribly sorry about all of it', stats:{power:95, speed:61, agility:36, stamina:79, crowd:79},
      plate:'#4ea8de', accent:'#ffffff', signature:'After You', no:2},
    'granite-gran': {name:'Granite Gran', tag:'Still lifts the kerbstones', stats:{power:95, speed:55, agility:48, stamina:89, crowd:63},
      plate:'#8a8f98', accent:'#f2c14e', signature:'Cuppa Break', no:1},
    'thunderwool': {name:'Thunderwool', tag:'Sheep farmer with a very solid fleece', stats:{power:94, speed:89, agility:45, stamina:67, crowd:55},
      plate:'#495057', accent:'#f8f9fa', signature:'Stampede', no:16, artY:.2},
    // No illustration yet: drawn as the plain name card (?art=plain shows every card this way).
    'glitter-goliath': {name:'Glitter Goliath', tag:'Giant showman in a sequinned cape', stats:{power:94, speed:43, agility:57, stamina:62, crowd:94},
      plate:'#9d4edd', accent:'#ffd6ff', signature:'Crowd Roar', no:7},
  };
  const MOVES = {
    strike: {label:'Strike', stat:'power', colour:'#ff4d3a'},
    grapple: {label:'Grapple', stat:'stamina', colour:'#3d7bff'},
    flyer: {label:'High-flyer', stat:'agility', colour:'#ff4fa3'},
  };
  // The brief's proposed damage: 6 + stat/8, a clean hit (your move beats theirs) is half as much again,
  // and a reversed attack costs the attacker 5 Grit.
  const baseDamage = stat => Math.round(6 + stat / 8);
  const cleanDamage = stat => Math.round(baseDamage(stat) * 1.5);

  // ---------- Card face, drawn once per wrestler on a 512×768 canvas ----------
  const FACE_W = 512, FACE_H = 768, INK = '#1a1033';
  const font = (weight, size, family) => `${weight} ${size}px ${family}`;
  const NAME_FONT = '"Lilita One", "Arial Black", system-ui, sans-serif';
  const CALL_FONT = 'Bungee, "Arial Black", Impact, system-ui, sans-serif';
  const BODY_FONT = 'Outfit, "Segoe UI", system-ui, sans-serif';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function shade(hex, amount) {
    const n = parseInt(hex.slice(1), 16);
    const f = c => Math.max(0, Math.min(255, Math.round(c + (amount < 0 ? c * amount : (255 - c) * amount))));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  }
  function fitText(ctx, text, maxWidth, size, weight, family) {
    let s = size;
    do { ctx.font = font(weight, s, family); s -= 2; } while (ctx.measureText(text).width > maxWidth && s > 14);
    return s + 2;
  }
  function moveIcon(ctx, move, cx, cy, r) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = MOVES[move].colour; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
    ctx.translate(cx, cy);
    if (move === 'strike') { // a lightning bolt
      ctx.beginPath(); ctx.moveTo(3, -r * .72); ctx.lineTo(-r * .45, r * .08); ctx.lineTo(-r * .02, r * .08);
      ctx.lineTo(-r * .2, r * .72); ctx.lineTo(r * .48, -r * .16); ctx.lineTo(r * .05, -r * .16); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (move === 'grapple') { // two linked rings
      ctx.lineWidth = 6; ctx.strokeStyle = '#fff';
      ctx.beginPath(); ctx.arc(-r * .22, 0, r * .36, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(r * .22, 0, r * .36, 0, Math.PI * 2); ctx.stroke();
    } else { // a wing
      ctx.beginPath(); ctx.moveTo(-r * .6, r * .35);
      ctx.quadraticCurveTo(-r * .1, -r * .85, r * .7, -r * .55);
      ctx.quadraticCurveTo(r * .35, -r * .25, r * .5, -r * .1);
      ctx.quadraticCurveTo(r * .1, r * .02, r * .3, r * .2);
      ctx.quadraticCurveTo(-r * .05, r * .3, -r * .6, r * .35); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  function star(ctx, cx, cy, r, points = 5, inner = .45) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = -Math.PI / 2 + i * Math.PI / points, rr = i % 2 ? r * inner : r;
      ctx[i ? 'lineTo' : 'moveTo'](cx + rr * Math.cos(a), cy + rr * Math.sin(a));
    }
    ctx.closePath();
  }

  /** Draws one wrestler's card face. `art` is the loaded illustration, or null for the plain name card. */
  function drawCardFace(canvas, id, art) {
    const w = WRESTLERS[id], ctx = canvas.getContext('2d');
    canvas.width = FACE_W; canvas.height = FACE_H;
    // Frame: ink edge, gold belt rim, cream plate.
    roundRect(ctx, 0, 0, FACE_W, FACE_H, 44); ctx.fillStyle = INK; ctx.fill();
    const gold = ctx.createLinearGradient(0, 0, FACE_W, FACE_H);
    gold.addColorStop(0, '#fff1a8'); gold.addColorStop(.35, '#ffd23f'); gold.addColorStop(.7, '#d99a0c'); gold.addColorStop(1, '#ffe27a');
    roundRect(ctx, 9, 9, FACE_W - 18, FACE_H - 18, 37); ctx.fillStyle = gold; ctx.fill();
    roundRect(ctx, 22, 22, FACE_W - 44, FACE_H - 44, 28); ctx.fillStyle = INK; ctx.fill();
    const cream = ctx.createLinearGradient(0, 0, 0, FACE_H);
    cream.addColorStop(0, '#fffdf6'); cream.addColorStop(1, '#f1e2bd');
    roundRect(ctx, 27, 27, FACE_W - 54, FACE_H - 54, 24); ctx.fillStyle = cream; ctx.fill();

    // Art panel: the illustration cover-cropped, or a plain colour panel with the wrestler's initials.
    const AX = 38, AY = 38, AW = FACE_W - 76, AH = 462;
    ctx.save();
    roundRect(ctx, AX, AY, AW, AH, 20); ctx.clip();
    if (art) {
      const scale = Math.max(AW / art.width, AH / art.height);
      const sw = AW / scale, sh = AH / scale;
      const sx = (art.width - sw) / 2, sy = Math.min(art.height - sh, (art.height - sh) * (w.artY ?? .25));
      ctx.drawImage(art, sx, sy, sw, sh, AX, AY, AW, AH);
    } else {
      const panel = ctx.createLinearGradient(0, AY, 0, AY + AH);
      panel.addColorStop(0, shade(w.plate, .25)); panel.addColorStop(1, shade(w.plate, -.45));
      ctx.fillStyle = panel; ctx.fillRect(AX, AY, AW, AH);
      ctx.globalAlpha = .22; ctx.fillStyle = w.accent;
      for (let i = 0; i < 18; i++) {
        const a = i * Math.PI / 9;
        ctx.beginPath(); ctx.moveTo(256, 250);
        ctx.lineTo(256 + 460 * Math.cos(a), 250 + 460 * Math.sin(a));
        ctx.lineTo(256 + 460 * Math.cos(a + .17), 250 + 460 * Math.sin(a + .17)); ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = 1;
      const mx = 256, my = 250, mr = 132;
      ctx.beginPath(); ctx.arc(mx, my, mr + 14, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
      ctx.beginPath(); ctx.arc(mx, my, mr + 9, 0, Math.PI * 2); ctx.fillStyle = gold; ctx.fill();
      ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fillStyle = shade(w.plate, -.2); ctx.fill();
      const initials = w.name.replace(/^The /, '').split(/\s+/).map(p => p[0]).join('').slice(0, 2);
      ctx.font = font(400, 128, NAME_FONT); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.strokeText(initials, mx, my + 8);
      ctx.fillStyle = '#fff'; ctx.fillText(initials, mx, my + 8);
      ctx.font = font(400, 18, CALL_FONT); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillText('ART TO COME', mx, AY + AH - 58);
    }
    // A soft sheen across the top and a darker foot so the ribbon sits on it.
    const sheen = ctx.createLinearGradient(0, AY, 0, AY + 110);
    sheen.addColorStop(0, 'rgba(255,255,255,.28)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen; ctx.fillRect(AX, AY, AW, 110);
    const foot = ctx.createLinearGradient(0, AY + AH - 90, 0, AY + AH);
    foot.addColorStop(0, 'rgba(26,16,51,0)'); foot.addColorStop(1, 'rgba(26,16,51,.45)');
    ctx.fillStyle = foot; ctx.fillRect(AX, AY + AH - 90, AW, 90);
    ctx.restore();
    roundRect(ctx, AX, AY, AW, AH, 20); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();

    // Roster number badge in the top corner.
    ctx.beginPath(); ctx.arc(436, 78, 30, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.beginPath(); ctx.arc(436, 78, 25, 0, Math.PI * 2); ctx.fillStyle = gold; ctx.fill();
    ctx.font = font(400, 24, CALL_FONT); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = INK; ctx.fillText(String(w.no).padStart(2, '0'), 436, 80);
    star(ctx, 76, 78, 20); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();

    // Name ribbon with notched ends, overlapping the foot of the art.
    const ry = 468, rh = 74;
    ctx.beginPath();
    ctx.moveTo(14, ry); ctx.lineTo(FACE_W - 14, ry); ctx.lineTo(FACE_W - 34, ry + rh / 2); ctx.lineTo(FACE_W - 14, ry + rh);
    ctx.lineTo(14, ry + rh); ctx.lineTo(34, ry + rh / 2); ctx.closePath();
    const ribbon = ctx.createLinearGradient(0, ry, FACE_W, ry + rh);
    ribbon.addColorStop(0, '#ff3b30'); ribbon.addColorStop(1, '#ff4fa3');
    ctx.fillStyle = ribbon; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(36, ry + 6, FACE_W - 72, 11);
    const size = fitText(ctx, w.name, FACE_W - 100, 50, 400, NAME_FONT);
    ctx.font = font(400, size, NAME_FONT); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.strokeText(w.name, 256, ry + rh / 2 + 3);
    ctx.fillStyle = '#fff'; ctx.fillText(w.name, 256, ry + rh / 2 + 3);
    const tagSize = fitText(ctx, w.tag, FACE_W - 90, 21, 700, BODY_FONT);
    ctx.font = font(700, tagSize, BODY_FONT); ctx.fillStyle = shade(INK, .25); ctx.fillText(w.tag, 256, 562);

    // The three move stats as big chips: icon, number, label.
    const rows = [['strike', w.stats.power], ['grapple', w.stats.stamina], ['flyer', w.stats.agility]];
    rows.forEach(([move, value], i) => {
      const cx = 108 + i * 148, cy = 622;
      roundRect(ctx, cx - 66, cy - 36, 132, 76, 16); ctx.fillStyle = '#fffaf0'; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
      moveIcon(ctx, move, cx - 34, cy - 4, 21);
      ctx.textAlign = 'center'; ctx.font = font(400, 42, NAME_FONT); ctx.fillStyle = INK;
      ctx.fillText(String(value), cx + 24, cy - 2);
      ctx.font = font(400, 13, CALL_FONT); ctx.fillStyle = MOVES[move].colour === '#ffd23f' ? INK : shade(MOVES[move].colour, -.35);
      ctx.fillText(MOVES[move].label.toUpperCase(), cx, cy + 27);
    });

    // Signature ribbon.
    roundRect(ctx, 44, 680, FACE_W - 88, 44, 12); ctx.fillStyle = INK; ctx.fill();
    star(ctx, 70, 702, 12); ctx.fillStyle = '#ffd23f'; ctx.fill();
    ctx.textAlign = 'left'; ctx.font = font(400, 17, CALL_FONT); ctx.fillStyle = '#ffd23f';
    ctx.fillText('SIGNATURE', 90, 703);
    ctx.textAlign = 'right'; ctx.font = font(400, 26, NAME_FONT); ctx.fillStyle = '#fff';
    ctx.fillText(w.signature, FACE_W - 62, 704);
    return canvas;
  }

  /** The shared card back: a gold star on a night-purple sunburst. */
  function drawCardBack(canvas) {
    const ctx = canvas.getContext('2d');
    canvas.width = FACE_W; canvas.height = FACE_H;
    roundRect(ctx, 0, 0, FACE_W, FACE_H, 44); ctx.fillStyle = INK; ctx.fill();
    const gold = ctx.createLinearGradient(0, 0, FACE_W, FACE_H);
    gold.addColorStop(0, '#fff1a8'); gold.addColorStop(.4, '#ffd23f'); gold.addColorStop(1, '#d99a0c');
    roundRect(ctx, 9, 9, FACE_W - 18, FACE_H - 18, 37); ctx.fillStyle = gold; ctx.fill();
    ctx.save(); roundRect(ctx, 24, 24, FACE_W - 48, FACE_H - 48, 26); ctx.clip();
    const bg = ctx.createRadialGradient(256, 384, 20, 256, 384, 480);
    bg.addColorStop(0, '#5b2bd1'); bg.addColorStop(1, '#160c38');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, FACE_W, FACE_H);
    ctx.fillStyle = 'rgba(255,79,163,.18)';
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12;
      ctx.beginPath(); ctx.moveTo(256, 384); ctx.lineTo(256 + 700 * Math.cos(a), 384 + 700 * Math.sin(a));
      ctx.lineTo(256 + 700 * Math.cos(a + .13), 384 + 700 * Math.sin(a + .13)); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    star(ctx, 256, 372, 150, 5, .48); ctx.fillStyle = gold; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.stroke();
    ctx.font = font(400, 74, CALL_FONT); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = INK; ctx.fillText('TT', 256, 392);
    ctx.font = font(400, 34, NAME_FONT); ctx.fillStyle = '#fff';
    ctx.fillText('TURNBUCKLE', 256, 110); ctx.fillText('TUSSLE', 256, 150);
    ctx.font = font(400, 24, CALL_FONT); ctx.fillStyle = '#ffd23f'; ctx.fillText('MAIN EVENT', 256, 650);
    return canvas;
  }

  /** The provisional illustrations (seven so far). Resolves null when a wrestler has none or the file fails. */
  const ART = new Set(['granite-gran', 'polite-yeti', 'dot-dynamo', 'marmalade-max', 'turbo-tortoise', 'masked-librarian', 'thunderwool']);
  const artUrl = id => ART.has(id) ? `art/${id}.webp` : null;
  function loadArt(id) {
    return new Promise(resolve => {
      const url = artUrl(id);
      if (!url) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  // ---------- The scripted bout ----------
  const CARD = {w:1.4, h:2.1, d:0.05};
  const EASE = {
    lin: t => t,
    in: t => t * t,
    out: t => 1 - (1 - t) * (1 - t),
    inout: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    back: t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  };
  const FIELDS = ['x', 'cy', 'z', 'ry', 'lean', 'spinX', 'spinZ', 's', 'hit', 'ko'];
  // The resting TV shot for each ring size (the script adds camera moves on top of it).
  const cameraHome = mode => mode === 4 ? {pos:[0, 3.95, 9.7], look:[0, .88, -.1]} : {pos:[0, 3.3, 8.7], look:[0, 1.2, 0]};

  function buildScript(mode) {
    const four = mode === 4;
    const ids = four ? ['dot-dynamo', 'polite-yeti', 'granite-gran', 'thunderwool'] : ['dot-dynamo', 'polite-yeti'];
    const sc = four ? .78 : 1;
    const H = CARD.h * sc, C_W = CARD.w * sc;
    const bases = four
      ? [{x:-2.15, z:.55, ry:.42}, {x:2.15, z:.55, ry:-.42}, {x:-.72, z:-.55, ry:.16}, {x:.72, z:-.55, ry:-.16}]
      : [{x:-1.5, z:.25, ry:.3}, {x:1.5, z:.25, ry:-.3}];
    const cards = ids.map((id, i) => {
      const b = bases[i];
      const base = {x:b.x, cy:H / 2, z:b.z, ry:b.ry, lean:0, spinX:0, spinZ:0, s:1, hit:0, ko:0};
      return {id, name:WRESTLERS[id].name, base, keys:[{t:0, ...base, cy:7, ry:b.ry + Math.PI * 2, e:'lin', cut:false}], hp:100};
    });
    const S = {mode, ids, cards, sc, H, flashes:[], shakes:[], dust:[], ropes:[], hp:[], pips:[], captions:[], order:[],
      big:[], camera:[], confetti:[], spotlight:[], bell:[], duration:0};

    // Key helper: a full pose merged over the card's previous key.
    const key = (i, t, pose = {}, e = 'inout', cut = false) => {
      const card = cards[i], prev = card.keys[card.keys.length - 1];
      const k = {...prev, ...pose, t, e, cut};
      if (t < prev.t) throw new Error(`keys out of order for ${card.id} at ${t}`);
      card.keys.push(k); return k;
    };
    const home = i => ({...cards[i].base});
    const dirTo = (a, b) => Math.sign(cards[b].base.x - cards[a].base.x) || 1;
    const cam = (t, pos, look, e = 'inout') => S.camera.push({t, pos, look, e});
    const hpTo = (i, t, amount) => { cards[i].hp = Math.max(0, cards[i].hp - amount); S.hp.push({t, card:i, to:cards[i].hp}); };
    const caption = (t0, t1, kind, title, sub = '', colour = '') => S.captions.push({t0, t1, kind, title, sub, colour});
    const flash = (t, x, y, z, word, colour, size = 1) => S.flashes.push({t, x, y, z, word, colour, size});

    // A fall onto the back, pivoting on the bottom edge, as keys along the arc (accelerating, like gravity).
    const fallKeys = (i, t0, dur, at) => {
      const b = at || home(i);
      [[.35, .5], [.62, 1], [.85, 1.35], [1, Math.PI / 2]].forEach(([f, a], n) => {
        const angle = n === 3 ? Math.PI / 2 : a * (Math.PI / 2) / 1.6;
        key(i, t0 + dur * f, {x:b.x, z:b.z - Math.sin(angle) * H / 2, cy:Math.max(.04, Math.cos(angle) * H / 2) + (n === 3 ? 0 : 0),
          spinX:-angle, lean:0, spinZ:0, ry:b.ry}, 'in', n === 3);
      });
      // A small bounce on landing.
      key(i, t0 + dur + .1, {cy:.2, spinX:-Math.PI / 2 + .1}, 'out');
      key(i, t0 + dur + .24, {cy:.04, spinX:-Math.PI / 2}, 'in', true);
    };
    const getUpKeys = (i, t0, dur) => {
      const b = home(i);
      [[.4, 1.05], [.75, .5]].forEach(([f, angle]) => key(i, t0 + dur * f, {x:b.x, z:b.z - Math.sin(angle) * H / 2,
        cy:Math.cos(angle) * H / 2, spinX:-angle}, 'out'));
      key(i, t0 + dur, {...b}, 'back', true);
    };

    // ---- Primitives. Each returns the time it finished. ----
    function strike(a, b, t0, {word = 'WHAM!', dmg, sub, title, ko = false, k = 1}) {
      const A = home(a), B = home(b), dir = dirTo(a, b), gap = 1.05 * sc;
      key(a, t0, A);
      key(a, t0 + .34 * k, {x:A.x - .32 * dir * sc, lean:.24 * dir, s:.96}, 'inout');
      const contact = t0 + .56 * k;
      key(a, contact, {x:B.x - dir * gap, z:B.z, lean:-.36 * dir, cy:A.cy + .12, s:1.03}, 'in', true);
      key(a, contact + .2 * k, {x:B.x - dir * (gap + .3 * sc), lean:-.08 * dir, cy:A.cy, s:1}, 'out');
      key(b, contact, B);
      key(b, contact + .06, {hit:1, x:B.x + .22 * dir * sc, lean:.3 * dir}, 'out');
      flash(contact, B.x - dir * .45 * sc, H * .62, B.z + .35, word, MOVES.strike.colour, sc);
      S.shakes.push({t:contact, amp:.11, dur:.4});
      S.dust.push({t:contact, x:B.x, z:B.z, size:.7 * sc});
      hpTo(b, contact + .05, dmg);
      caption(t0 - .2, contact + 1.5, 'move', title || `${cards[a].name} · Strike`, sub, MOVES.strike.colour);
      cam(t0 + .05, null, null);
      cam(contact, {dx:(A.x + B.x) * .22, dy:-.15, dz:-.55}, {dx:(B.x + A.x) * .3}, 'inout');
      if (ko) {
        key(b, contact + .3, {x:B.x + .55 * dir * sc, lean:.42 * dir, hit:.5, cy:B.cy + .1}, 'out');
        fallKeys(b, contact + .32, .5, {...B, x:B.x + .6 * dir * sc});
        key(b, contact + 1.4, {ko:1, hit:0}, 'lin');
        key(a, contact + .75 * k, {...A, x:A.x + dir * .5 * sc}, 'inout', true);
        return contact + 1.3;
      }
      key(b, contact + .4 * k, {x:B.x + .78 * dir * sc, lean:.4 * dir, ry:B.ry + .55 * dir, hit:.15}, 'out', true);
      key(b, contact + .62 * k, {lean:.12 * dir, hit:0}, 'inout');
      key(b, contact + 1.05 * k, B, 'inout', true);
      key(a, contact + .95 * k, A, 'inout', true);
      return contact + 1.1 * k;
    }

    function grappleSlam(a, b, t0, {dmg, sub, title, k = 1}) {
      const A = home(a), B = home(b), dir = dirTo(a, b);
      const grabX = B.x - dir * .78 * sc;
      key(a, t0, A); key(b, t0, B);
      key(a, t0 + .5 * k, {x:grabX, z:B.z + .05, lean:-.12 * dir}, 'inout');
      key(a, t0 + .72 * k, {s:.88, lean:-.2 * dir}, 'inout', true);
      key(b, t0 + .66 * k, {hit:.7, lean:-.12 * dir}, 'out');
      // Hoisted overhead, lying flat and face up.
      const up = t0 + 1.12 * k;
      key(a, up, {s:1.08, lean:.06 * dir}, 'out', true);
      key(b, up, {x:grabX, z:B.z + .15, cy:H + .42 * sc, spinX:-.18, spinZ:Math.PI / 2 * dir, lean:0, ry:A.ry * .5, hit:0}, 'out', true);
      key(b, up + .34 * k, {cy:H + .56 * sc, spinZ:Math.PI / 2 * dir + .08 * dir}, 'inout');
      key(a, up + .34 * k, {s:1.1}, 'inout');
      // Slam down in front of the attacker.
      const slam = up + .58 * k;
      const slamX = grabX + dir * .95 * sc, edgeZ = B.z + .05;
      key(b, slam, {x:slamX, cy:.04, z:edgeZ - C_W / 2, spinX:-Math.PI / 2, spinZ:Math.PI / 2 * dir, hit:1}, 'in', true);
      key(a, slam, {lean:-.42 * dir, s:.92, x:grabX + dir * .15}, 'in', true);
      flash(slam, slamX, .45, B.z + .4, 'SLAM!', MOVES.grapple.colour, sc * 1.1);
      S.shakes.push({t:slam, amp:.2, dur:.55});
      S.dust.push({t:slam, x:slamX, z:edgeZ - C_W / 2, size:1.2 * sc});
      hpTo(b, slam + .05, dmg);
      key(b, slam + .12, {cy:.24, spinX:-Math.PI / 2 + .08, hit:.4}, 'out');
      key(b, slam + .3, {cy:.04, spinX:-Math.PI / 2, hit:0}, 'in');
      key(a, slam + .45 * k, {lean:0, s:1, x:grabX - dir * .2}, 'out');
      key(a, slam + 1.3 * k, A, 'inout', true);
      key(b, slam + .85 * k, {}, 'lin');
      // Get up from where they were slammed, then walk home.
      const upFrom = {...B, x:slamX, z:edgeZ};
      key(b, slam + .85 * k + .3, {x:slamX, z:edgeZ - H / 2, cy:.05, spinX:-Math.PI / 2, spinZ:0}, 'inout');
      [[.6, 1.05], [.8, .5]].forEach(([f, angle]) => key(b, slam + .85 * k + .7 * f, {x:upFrom.x, z:edgeZ - Math.sin(angle) * H / 2,
        cy:Math.cos(angle) * H / 2, spinX:-angle}, 'out'));
      key(b, slam + .85 * k + .95, upFrom, 'back');
      key(b, slam + 2.1 * k + .2, B, 'inout', true);
      caption(t0 - .2, slam + 1.6, 'move', title || `${cards[a].name} · Grapple`, sub, MOVES.grapple.colour);
      cam(t0 + .2, null, null);
      cam(up, {dx:grabX * .25, dy:.25, dz:.7}, {dx:grabX * .3, dy:.45}, 'inout');
      cam(slam + .1, {dx:slamX * .25, dy:-.2, dz:-.75}, {dx:slamX * .3, dy:-.2}, 'out');
      return slam + 2.15 * k + .2;
    }

    function highFlyer(a, b, t0, {dmg, sub, title, ko = false, k = 1}) {
      const A = home(a), B = home(b), dir = dirTo(a, b);
      const ropeX = -dir * 2.98;
      key(a, t0, A); key(b, t0, B);
      key(a, t0 + .45 * k, {x:ropeX + dir * .62, z:A.z - .1, lean:.3 * dir, ry:A.ry}, 'in');
      key(a, t0 + .62 * k, {x:ropeX + dir * .34, lean:.5 * dir, s:.94}, 'out', true);
      S.ropes.push({t:t0 + .45 * k, side:dir > 0 ? 'left' : 'right', z:A.z - .1, amp:.36, dur:.9});
      const launch = t0 + .86 * k;
      key(a, launch, {x:ropeX + dir * 1.05, cy:A.cy + .15, lean:-.25 * dir, s:1}, 'out');
      // The dive: a high arc with a front flip, showing the card back at the top.
      const land = launch + .78 * k, x0 = ropeX + dir * 1.05, x1 = B.x - dir * .42 * sc, peak = H / 2 + 2.05 * sc;
      for (let n = 1; n <= 6; n++) {
        const f = n / 6, x = x0 + (x1 - x0) * f, cy = A.cy + .15 + (H / 2 + .45 - A.cy - .15) * f + 4 * (peak - A.cy) * f * (1 - f);
        key(a, launch + (land - launch) * f, {x, cy, z:A.z + (B.z - A.z) * f + .15, lean:-.15 * dir * (1 - f), spinX:-Math.PI * 2 * f},
          'lin', n === 3);
      }
      key(a, land + .001, {spinX:0}, 'lin');
      flash(land, B.x - dir * .25 * sc, H * .7, B.z + .45, 'BOOM!', MOVES.flyer.colour, sc * 1.15);
      S.shakes.push({t:land, amp:.24, dur:.6});
      S.dust.push({t:land + .3, x:B.x, z:B.z - .4, size:1.3 * sc});
      hpTo(b, land + .05, dmg);
      key(b, land, B);
      key(b, land + .05, {hit:1}, 'lin');
      fallKeys(b, land + .02, .36);
      key(a, land + .22, {x:B.x - dir * 1.15 * sc, cy:H / 2 + .55, lean:.25 * dir}, 'out');
      key(a, land + .48, {x:B.x - dir * 1.35 * sc, cy:H / 2, s:.84, lean:0}, 'in', true);
      key(a, land + .62, {s:1}, 'out');
      key(a, land + 1.5 * k, A, 'inout', true);
      caption(t0 - .2, land + 1.7, 'move', title || `${cards[a].name} · High-flyer`, sub, MOVES.flyer.colour);
      cam(t0 + .1, null, null);
      cam(launch + .25, {dx:0, dy:1.0, dz:1.1}, {dx:0, dy:.75}, 'inout');
      cam(land + .15, {dx:B.x * .3, dy:-.1, dz:-.6}, {dx:B.x * .35}, 'out');
      if (ko) { key(b, land + 1.4, {ko:1, hit:0}, 'lin'); return land + 1.2; }
      key(b, land + .9, {hit:0}, 'lin');
      getUpKeys(b, land + 1.0 * k, .75);
      return land + 1.85 * k;
    }

    // a attacks b, but b's move beats it: b throws a back (a cartwheels) and a loses 5 Grit.
    function reversal(a, b, t0, {move, sub, title, k = 1}) {
      const A = home(a), B = home(b), dir = dirTo(a, b);
      key(a, t0, A); key(b, t0, B);
      const meet = t0 + .48 * k;
      key(a, meet, {x:B.x - dir * 1.1 * sc, lean:-.3 * dir, cy:A.cy + .1}, 'in', true);
      key(b, meet - .05, {lean:-.18 * dir, s:.92}, 'inout');
      key(b, meet + .12, {lean:-.38 * dir, s:1.04, x:B.x - dir * .12}, 'out', true);
      const thrownTo = A.x - dir * .15;
      key(a, meet + .1, {hit:1}, 'lin');
      key(a, meet + .62 * k, {x:(B.x + thrownTo) / 2, cy:A.cy + 1.1 * sc, spinZ:Math.PI * dir, lean:0, hit:.3}, 'out');
      key(a, meet + 1.0 * k, {x:thrownTo, cy:A.cy, spinZ:Math.PI * 2 * dir, s:.86, hit:0}, 'in', true);
      key(a, meet + 1.0 * k + .001, {spinZ:0}, 'lin');
      key(a, meet + 1.18 * k, {s:1.02, lean:.15 * dir}, 'out');
      key(a, meet + 1.6 * k, A, 'inout', true);
      key(b, meet + 1.0 * k, B, 'inout', true);
      flash(meet + .1, B.x - dir * .55 * sc, H * .55, B.z + .4, 'REVERSED!', MOVES[move].colour, sc * .9);
      S.shakes.push({t:meet + 1.0 * k, amp:.08, dur:.3});
      hpTo(a, meet + .15, 5);
      caption(t0 - .1, meet + 1.6 * k, 'reverse', title || `${cards[b].name} reverses it!`, sub, MOVES[move].colour);
      return meet + 1.65 * k;
    }

    function pin(a, b, t0) {
      const B = cards[b].keys[cards[b].keys.length - 1], dir = dirTo(a, b);
      const A = home(a);
      key(a, t0, A);
      // The winner kneels beside the fallen card (not on top of it), so both stay readable for the count.
      key(a, t0 + .55, {x:B.x - dir * (C_W / 2 + 1.05), z:B.z + .45, lean:-.05 * dir, ry:dir * .25}, 'inout');
      key(a, t0 + .9, {x:B.x - dir * (C_W / 2 + .9), z:B.z + .4, cy:H / 2 - .05, lean:-.24 * dir, s:.92, ry:dir * .3}, 'in', true);
      cam(t0 + .2, null, null);
      cam(t0 + 1.0, {dx:B.x * .12, dy:-.3, dz:-.9}, {dx:B.x * .15, dy:-.45}, 'inout');
      const counts = [t0 + 1.3, t0 + 2.2, t0 + 3.1];
      counts.forEach((t, n) => {
        S.big.push({t, dur:.8, text:String(n + 1), kind:'count'});
        S.shakes.push({t, amp:.06, dur:.2});
        if (n < 2) { key(b, t + .15, {cy:.13, hit:.3}, 'out'); key(b, t + .4, {cy:.04, hit:0}, 'in'); }
        else key(b, t + .5, {}, 'lin');
      });
      S.bell.push(counts[2] + .35);
      key(a, counts[2] + .5, {}, 'lin');
      return counts[2] + .7;
    }

    function celebrate(a, t0) {
      const A = cards[a].keys[cards[a].keys.length - 1];
      const spot = {x:0, z:.95, ry:0};
      key(a, t0 + .55, {x:spot.x, z:spot.z, cy:H / 2 + .2, spinX:0, lean:0, s:1}, 'inout', true);
      key(a, t0 + 1.0, {cy:H / 2 + 1.0, ry:Math.PI * 2, s:1.12}, 'out');
      key(a, t0 + 1.45, {cy:H / 2 + .05, ry:Math.PI * 2, s:1.12}, 'in', true);
      key(a, t0 + 1.6, {cy:H / 2 + .2, s:1.1}, 'out');
      key(a, t0 + 1.601, {ry:0}, 'lin');
      key(a, t0 + 2.6, {cy:H / 2 + .35}, 'inout');
      key(a, t0 + 3.6, {cy:H / 2 + .2}, 'inout');
      S.confetti.push({t:t0 + 1.45, x:spot.x, z:spot.z});
      S.spotlight.push({t:t0 + .5, card:a});
      cam(t0 + .3, null, null);
      cam(t0 + 1.4, {dx:0, dy:-.2, dz:-1.2}, {dx:0, dy:.3}, 'inout');
      void A;
      return t0 + 4.4;
    }

    // ---- Intro ----
    cam(0, {dx:-6.8, dy:-.2, dz:-2.6}, {dx:0, dy:.2}, 'lin');
    cam(3.1, {dx:0, dy:0, dz:0}, {dx:0, dy:0}, 'inout');
    caption(.3, 3.0, 'title', four ? 'Main Event · Four-way' : 'Main Event', four
      ? 'Dot Dynamo · The Polite Yeti · Granite Gran · Thunderwool' : 'Dot Dynamo vs The Polite Yeti');
    cards.forEach((c, i) => {
      const land = .7 + i * .32;
      key(i, land, {...c.base}, 'in');
      key(i, land + .09, {s:.8}, 'out');
      key(i, land + .3, {s:1.04}, 'out');
      key(i, land + .42, {s:1}, 'inout', true);
      S.dust.push({t:land, x:c.base.x, z:c.base.z, size:.8 * sc});
      S.shakes.push({t:land, amp:.05, dur:.25});
      // A little pose for the crowd.
      key(i, 2.05 + i * .12, {cy:c.base.cy + .3 * sc, lean:.1 * Math.sign(c.base.x)}, 'out');
      key(i, 2.4 + i * .12, {cy:c.base.cy, lean:0}, 'in', true);
    });
    S.pipsStart = cards.map(c => WRESTLERS[c.id].stats.crowd >= 80 ? 1 : 0);

    let t;
    if (!four) {
      const DOT = 0, YETI = 1;
      // Round 1: both answered; Dot was faster. Dot: Strike → Yeti. Yeti: Grapple → Dot.
      S.order.push({t0:3.2, t1:8.9, round:1, order:[DOT, YETI]});
      caption(3.2, 4.4, 'round', 'Round 1', 'Dot Dynamo answered the bell question first');
      S.pips.push({t:3.6, card:DOT, n:1});
      t = strike(DOT, YETI, 4.5, {dmg:cleanDamage(47), sub:`Strike beats the Yeti's Grapple · clean hit −${cleanDamage(47)}`});
      t = reversal(YETI, DOT, t + .25, {move:'strike', title:'Grapple reversed!', sub:'Dot’s Strike still beats it · Yeti −5'});
      S.pips.push({t:5.2, card:DOT, n:2});
      // Round 2: Yeti first. Yeti: Grapple → Dot (Dot picked High-flyer, so the Grapple catches her).
      const r2 = t + .4;
      S.order.push({t0:r2, t1:r2 + 5.4, round:2, order:[YETI, DOT]});
      caption(r2, r2 + 1.1, 'round', 'Round 2', 'The Polite Yeti answered first');
      S.pips.push({t:r2 + .4, card:YETI, n:1});
      t = grappleSlam(YETI, DOT, r2 + 1.2, {dmg:cleanDamage(79), sub:`Grapple catches Dot’s High-flyer · clean hit −${cleanDamage(79)}`});
      hpTo(DOT, t - .3, 5);
      S.pips.push({t:t - .4, card:YETI, n:2});
      caption(t - .5, t + .4, 'reverse', 'Dive reversed', 'Dot’s High-flyer met the Grapple · Dot −5', MOVES.grapple.colour);
      // Round 3: Dot first. Dot: High-flyer → Yeti (Yeti picked Strike).
      const r3 = t + .5;
      S.order.push({t0:r3, t1:r3 + 4.8, round:3, order:[DOT, YETI]});
      caption(r3, r3 + 1.1, 'round', 'Round 3', 'Dot Dynamo answered first');
      S.pips.push({t:r3 + .4, card:DOT, n:3});
      t = highFlyer(DOT, YETI, r3 + 1.2, {dmg:cleanDamage(91), sub:`High-flyer sails over the Yeti’s Strike · clean hit −${cleanDamage(91)}`});
      hpTo(YETI, t - .2, 5);
      caption(t - .3, t + .5, 'reverse', 'Strike reversed', 'The Yeti swung at thin air · Yeti −5', MOVES.flyer.colour);
      // Rounds 4 and 5 in one line, then the finish.
      const r4 = t + .6;
      caption(r4, r4 + 1.6, 'round', 'Rounds 4 and 5', 'Trading blows: both wrestlers are wobbling');
      hpTo(YETI, r4 + .3, 34); hpTo(DOT, r4 + .5, 32);
      S.pips.push({t:r4 + .6, card:YETI, n:3});
      S.pips.push({t:r4 + .7, card:DOT, n:0});
      const r6 = r4 + 1.8;
      S.order.push({t0:r6, t1:r6 + 3.4, round:6, order:[DOT, YETI]});
      caption(r6, r6 + 1.0, 'round', 'Round 6', 'Dot Dynamo answered first');
      // Wobble before the finish.
      key(YETI, r6 + .2, {lean:.12}, 'inout'); key(YETI, r6 + .55, {lean:-.1}, 'inout'); key(YETI, r6 + .9, {lean:0}, 'inout');
      t = strike(DOT, YETI, r6 + 1.1, {word:'K.O.!', dmg:99, ko:true, title:'Dot Dynamo · Strike', sub:'Clean hit · the Yeti is down before he can act'});
      S.big.push({t:t - .55, dur:1.4, text:'KNOCKOUT!', kind:'ko'});
      t = pin(DOT, YETI, t + .6);
      S.big.push({t:t + .1, dur:4.2, text:'WINNER', kind:'win', card:DOT});
      caption(t + .1, t + 4.6, 'win', 'Dot Dynamo wins the Main Event!', 'Last wrestler standing · 39 Grit left');
      t = celebrate(DOT, t + .1);
    } else {
      const DOT = 0, YETI = 1, GRAN = 2, WOOL = 3;
      S.order.push({t0:3.2, t1:16, round:1, order:[GRAN, DOT, WOOL, YETI]});
      caption(3.2, 4.4, 'round', 'Round 1', 'Order from the bell question: Gran, Dot, Thunderwool, Yeti');
      S.pips.push({t:3.6, card:GRAN, n:1}, {t:3.7, card:DOT, n:1}, {t:3.8, card:WOOL, n:1});
      t = strike(GRAN, WOOL, 4.5, {dmg:cleanDamage(95), k:.85, sub:`Strike beats Thunderwool’s Grapple · clean hit −${cleanDamage(95)}`});
      t = highFlyer(DOT, YETI, t + .15, {dmg:cleanDamage(91), k:.85, sub:`Over the ring and onto the Yeti’s Strike · clean −${cleanDamage(91)}`});
      t = grappleSlam(WOOL, DOT, t + .15, {dmg:cleanDamage(67), k:.85, sub:`Grapple catches Dot’s High-flyer · clean hit −${cleanDamage(67)}`});
      t = reversal(YETI, DOT, t + .15, {move:'flyer', k:.85, title:'Strike reversed!', sub:'Dot’s High-flyer sails over it · Yeti −5, Dot gains a pip'});
      S.pips.push({t:S.flashes[S.flashes.length - 1].t + .2, card:DOT, n:2});
      const r4 = t + .4;
      caption(r4, r4 + 1.6, 'round', 'Rounds 2 to 4', 'Thunderwool and the Yeti take the worst of it');
      hpTo(WOOL, r4 + .3, 70); hpTo(YETI, r4 + .4, 58); hpTo(GRAN, r4 + .5, 41); hpTo(DOT, r4 + .6, 30);
      const r5 = r4 + 1.8;
      S.order.push({t0:r5, t1:r5 + 6, round:5, order:[GRAN, DOT, YETI, WOOL]});
      caption(r5, r5 + 1.0, 'round', 'Round 5', 'Granite Gran answered first');
      t = strike(GRAN, WOOL, r5 + 1.1, {word:'K.O.!', dmg:99, ko:true, k:.85, title:'Granite Gran · Strike', sub:'Thunderwool is down'});
      S.big.push({t:t - .5, dur:1.2, text:'KNOCKOUT!', kind:'ko'});
      t = highFlyer(DOT, YETI, t + .2, {dmg:99, ko:true, k:.85, title:'Dot Dynamo · High-flyer', sub:'The Polite Yeti is down'});
      S.big.push({t:t - .3, dur:1.2, text:'KNOCKOUT!', kind:'ko'});
      caption(t + 1.0, t + 4.5, 'win', 'Down to two!', 'Dot Dynamo and Granite Gran fight on in Round 6');
      cam(t + .6, {dx:0, dy:.4, dz:.6}, {dx:0, dy:0}, 'inout');
      t += 4.6;
    }
    S.duration = t + .4;
    S.camera.sort((p, q) => p.t - q.t);
    return S;
  }

  // ---------- Evaluating the script at time T ----------
  function lerp(a, b, f) { return a + (b - a) * f; }

  function poseAt(card, T, reduced) {
    const keys = card.keys;
    if (reduced) {
      // Cuts between held poses: the latest "cut" key (or the first key) that has started.
      let pose = keys.find(k => k.cut) || keys[keys.length - 1];
      for (const k of keys) if (k.cut && k.t <= T) pose = k;
      return pose;
    }
    if (T <= keys[0].t) return keys[0];
    for (let i = 1; i < keys.length; i++) {
      const k = keys[i];
      if (T < k.t) {
        const p = keys[i - 1], f = EASE[k.e || 'inout'](Math.min(1, Math.max(0, (T - p.t) / Math.max(1e-6, k.t - p.t))));
        const out = {};
        for (const name of FIELDS) out[name] = lerp(p[name], k[name], f);
        return out;
      }
    }
    return keys[keys.length - 1];
  }

  function hpAt(S, i, T, reduced = false) {
    let hp = 100;
    for (const h of S.hp) {
      if (h.card !== i || h.t > T) continue;
      const f = reduced ? 1 : Math.min(1, (T - h.t) / .45);
      hp = lerp(hp, h.to, f < 1 ? EASE.out(f) : 1);
      if (f < 1) return hp;
      hp = h.to;
    }
    return hp;
  }
  function pipsAt(S, i, T) {
    let n = S.pipsStart[i];
    for (const p of S.pips) if (p.card === i && p.t <= T) n = p.n;
    return n;
  }
  function cameraAt(S, T, reduced) {
    // Camera offsets from the home shot. A null entry holds the previous offset until the next key.
    const zero = {pos:{dx:0, dy:0, dz:0}, look:{dx:0, dy:0}};
    if (reduced) return zero;
    const keys = [];
    let last = zero;
    for (const k of S.camera) {
      const v = k.pos ? {pos:{dx:0, dy:0, dz:0, ...k.pos}, look:{dx:0, dy:0, ...k.look}} : last;
      keys.push({t:k.t, v, e:k.e}); last = v;
    }
    if (!keys.length || T <= keys[0].t) return keys[0]?.v || zero;
    for (let i = 1; i < keys.length; i++) {
      if (T < keys[i].t) {
        const a = keys[i - 1], b = keys[i], f = EASE[b.e || 'inout']((T - a.t) / (b.t - a.t));
        return {pos:{dx:lerp(a.v.pos.dx, b.v.pos.dx, f), dy:lerp(a.v.pos.dy, b.v.pos.dy, f), dz:lerp(a.v.pos.dz, b.v.pos.dz, f)},
          look:{dx:lerp(a.v.look.dx, b.v.look.dx, f), dy:lerp(a.v.look.dy, b.v.look.dy, f)}};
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

  // ---------- HTML overlay (name plates, Grit bars, captions, pin count) ----------
  function el(tag, cls, html) { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }

  function buildOverlay(root, S, artById) {
    root.innerHTML = '';
    root.classList.toggle('is-four', S.mode === 4);
    const plates = el('div', 'tt-plates');
    S.plates = S.cards.map((c, i) => {
      const w = WRESTLERS[c.id];
      const plate = el('div', `tt-plate tt-plate-${i}`);
      plate.style.setProperty('--plate', w.plate);
      const art = artById[c.id];
      const initials = w.name.replace(/^The /, '').split(/\s+/).map(p => p[0]).join('').slice(0, 2);
      plate.innerHTML = `<div class="tt-mini${art ? '' : ' is-plain'}"${art ? ` style="background-image:url('${art}')"` : ''}>${art ? '' : initials}</div>
        <div class="tt-plate-body"><b class="tt-name">${w.name}</b>
          <div class="tt-grit" role="meter" aria-label="${w.name} Grit" aria-valuemin="0" aria-valuemax="100"><i class="tt-ghost"></i><i class="tt-fill"></i><span class="tt-grit-num">100</span></div>
          <div class="tt-pips" aria-label="Signature meter"><span></span><span></span><span></span><em>Signature</em></div></div>`;
      plates.append(plate);
      return {plate, fill:plate.querySelector('.tt-fill'), ghost:plate.querySelector('.tt-ghost'), num:plate.querySelector('.tt-grit-num'),
        meter:plate.querySelector('.tt-grit'), pips:[...plate.querySelectorAll('.tt-pips span')], lastHp:-1, lastPips:-1};
    });
    const emblem = el('div', 'tt-emblem', `<span class="tt-emblem-kicker">Turnbuckle Tussle</span><b>Main Event</b><span class="tt-round"></span><div class="tt-order"></div>`);
    const caption = el('div', 'tt-caption', `<b></b><span></span>`);
    caption.setAttribute('aria-live', 'polite');
    const big = el('div', 'tt-big');
    const legend = el('div', 'tt-legend', `<b>Strike</b> beats <b>Grapple</b> beats <b>High-flyer</b> beats <b>Strike</b>`);
    root.append(plates, emblem, caption, big, legend);
    S.ui = {emblem, round:emblem.querySelector('.tt-round'), order:emblem.querySelector('.tt-order'), caption,
      capTitle:caption.querySelector('b'), capSub:caption.querySelector('span'), big, lastCaption:null, lastOrder:null, lastBig:null};
  }

  function updateOverlay(S, T, reduced) {
    const intro = Math.min(1, Math.max(0, (T - 1.0) / .6));
    S.cards.forEach((c, i) => {
      const p = S.plates[i];
      const hp = hpAt(S, i, T, reduced), ghost = reduced ? hp : hpAt(S, i, Math.max(0, T - .55));
      const shown = Math.round(hp);
      p.fill.style.width = `${hp}%`;
      p.ghost.style.width = `${Math.max(hp, ghost)}%`;
      if (shown !== p.lastHp) {
        p.num.textContent = shown; p.meter.setAttribute('aria-valuenow', shown); p.lastHp = shown;
        p.plate.classList.toggle('is-low', shown <= 25 && shown > 0);
        p.plate.classList.toggle('is-out', shown === 0);
      }
      const pips = pipsAt(S, i, T);
      if (pips !== p.lastPips) { p.pips.forEach((s, n) => s.classList.toggle('on', n < pips)); p.plate.classList.toggle('is-charged', pips >= 3); p.lastPips = pips; }
      p.plate.style.opacity = reduced ? (T >= 1 ? 1 : 0) : intro;
      p.plate.style.transform = reduced ? '' : `translateY(${(1 - intro) * -30}px)`;
    });
    const cap = S.captions.filter(c => T >= c.t0 && T < c.t1).pop() || null;
    if (cap !== S.ui.lastCaption) {
      S.ui.lastCaption = cap;
      S.ui.caption.className = `tt-caption ${cap ? 'is-on tt-cap-' + cap.kind : ''}`;
      S.ui.caption.style.setProperty('--move', cap?.colour || '#ffd23f');
      if (cap) { S.ui.capTitle.textContent = cap.title; S.ui.capSub.textContent = cap.sub; }
    }
    const order = S.order.filter(o => T >= o.t0 && T < o.t1).pop() || null;
    if (order !== S.ui.lastOrder) {
      S.ui.lastOrder = order;
      S.ui.round.textContent = order ? `Round ${order.round}` : '';
      S.ui.order.innerHTML = order ? order.order.map((i, n) => `<span style="--plate:${WRESTLERS[S.cards[i].id].plate}"><em>${n + 1}</em>${WRESTLERS[S.cards[i].id].name.replace(/^The /, '')}</span>`).join('') : '';
    }
    const big = S.big.filter(b => T >= b.t && T < b.t + b.dur).pop() || null;
    if (big !== S.ui.lastBig) {
      S.ui.lastBig = big;
      S.ui.big.className = `tt-big ${big ? 'is-on tt-big-' + big.kind : ''}`;
      S.ui.big.textContent = big ? big.text : '';
    }
    if (big) {
      const age = (T - big.t) / big.dur;
      const pop = reduced ? 1 : (age < .15 ? EASE.back(age / .15) : 1);
      const fade = age > .8 ? 1 - (age - .8) / .2 : 1;
      S.ui.big.style.transform = `translate(-50%, -50%) scale(${(.4 + .6 * pop).toFixed(3)})`;
      S.ui.big.style.opacity = big.kind === 'win' ? 1 : fade.toFixed(3);
    }
  }

  window.TT = {WRESTLERS, MOVES, CARD, FACE_W, FACE_H, EASE, drawCardFace, drawCardBack, loadArt, artUrl, buildScript, poseAt, hpAt,
    cameraAt, shakeAt, cameraHome, buildOverlay, updateOverlay, baseDamage, cleanDamage};
})();
