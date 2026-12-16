// Turnbuckle Tussle · Main Event look test, version 2: the card face, card back, foil masks and sealed pack,
// all drawn in code on canvases. Faces are 768 × 1152 so a card stays crisp when it fills a third of a 1080p
// screen. Rarity: standard, foil and prism (the owner's "rarer card with a more detailed design and a sheeny foil
// surface"). Classic script so the flat fallback works from file://.
(function () {
  'use strict';
  const TT = window.TT = window.TT || {};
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
})();
