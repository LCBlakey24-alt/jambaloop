// Relic Riot fights look test: pictures drawn in code, shared by the 3D arena and the flat fallback.
// The standee face is the character's existing Moonmoss portrait (public/card-table/<id>.webp) inside an arched
// card with Relic Riot's gold frame and the name in its own typeface. Every other picture here is drawn in code.
(function () {
  'use strict';
  const RRF = window.RRF = window.RRF || {};
  const ART = '../../public/card-table/';
  // The original four also have casting poses; the real TV uses them for the active seat.
  RRF.CAST = new Set(['lantern', 'brass', 'cloud', 'spore']);
  RRF.PRINTS = Object.freeze({rattle:'rattle', jab:'jab', ward:'ward', mend:'mend', idea:'idea', lunge:'lantern', hammer:'brass', cushion:'cloud', pounce:'spore'});
  RRF.artUrl = (id, cast) => cast ? `${ART}hero-poses/${id}-cast.webp` : `${ART}${id}.webp`;
  RRF.printUrl = key => `${ART}relic-moves/${key}-small.webp`;
  RRF.DECK_BACK = `${ART}moonmoss-deck-back.webp`;
  RRF.DISPLAY = '"Show RelicRiot", "Grandstander", "Arial Rounded MT Bold", sans-serif';
  RRF.BODY = '"House Sans", "DM Sans", system-ui, sans-serif';

  RRF.loadImage = url => new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(img); img.onerror = () => resolve(null); img.src = url;
  });

  // The standee is an arch 1.3 wide and 1.75 tall (world units); its face picture is 520 × 700 (400 px a unit).
  RRF.STANDEE = {w:1.3, h:1.75, r:.65, px:400};
  function archPath(g, inset, bottom) {
    const {w, r, px} = RRF.STANDEE;
    const W = w * px, cy = r * px;
    g.beginPath();
    g.moveTo(inset, bottom);
    g.lineTo(inset, cy);
    g.arc(W / 2, cy, r * px - inset, Math.PI, 0);
    g.lineTo(W - inset, bottom);
    g.closePath();
  }
  RRF.drawFace = function (img, hero, {plain = false} = {}) {
    const {w, h, px} = RRF.STANDEE;
    const c = document.createElement('canvas');
    c.width = w * px; c.height = h * px;
    const g = c.getContext('2d');
    const W = c.width, H = c.height;
    g.fillStyle = '#eecb85'; g.fillRect(0, 0, W, H);
    // Gold outer frame, character-colour inner frame, then the portrait in the arch.
    archPath(g, 10, H - 10); g.fillStyle = '#6b4a2a'; g.fill();
    archPath(g, 16, H - 16); g.fillStyle = hero.colour; g.fill();
    archPath(g, 26, 532); g.save(); g.clip();
    g.fillStyle = '#241f30'; g.fillRect(0, 0, W, H);
    if (img && !plain) {
      const size = 512;
      g.drawImage(img, (W - size) / 2, 22, size, size);
      // A soft vignette so the painted background recedes and the character reads first.
      const v = g.createRadialGradient(W / 2, 300, 120, W / 2, 300, 330);
      v.addColorStop(0, 'rgba(27,23,39,0)'); v.addColorStop(1, 'rgba(27,23,39,.55)');
      g.fillStyle = v; g.fillRect(0, 0, W, H);
    } else {
      g.fillStyle = hero.colour; g.globalAlpha = .35;
      g.beginPath(); g.arc(W / 2, 300, 150, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      g.fillStyle = '#f7f1e6'; g.font = `800 150px ${RRF.DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(hero.name[0], W / 2, 310);
    }
    g.restore();
    archPath(g, 26, 532); g.lineWidth = 5; g.strokeStyle = '#eecb85'; g.stroke();
    // Name plate.
    g.fillStyle = '#17141f'; g.fillRect(26, 540, W - 52, 134);
    g.fillStyle = hero.colour; g.fillRect(26, 540, W - 52, 8);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 58;
    g.font = `800 ${size}px ${RRF.DISPLAY}`;
    while (g.measureText(hero.name).width > W - 80 && size > 30) g.font = `800 ${--size}px ${RRF.DISPLAY}`;
    g.fillStyle = '#f7f1e6'; g.fillText(hero.name, W / 2, 594);
    g.font = `700 26px ${RRF.BODY}`; g.fillStyle = hero.colour;
    g.fillText(hero.title.toUpperCase(), W / 2, 645);
    return c;
  };

  // ---------- Effect sprites ----------
  const sprite = (size, draw) => { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); return c; };
  function star(g, cx, cy, R, r, n, rot = 0) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, rr = i % 2 ? r : R; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    g.closePath();
  }
  RRF.makeSprites = function () {
    return {
      // Comic impact star, white so it can be tinted.
      burst:sprite(256, (g, s) => {
        star(g, s / 2, s / 2, s * .48, s * .2, 9, .2); g.fillStyle = '#ffffff'; g.fill();
        g.lineWidth = 10; g.strokeStyle = 'rgba(255,255,255,.5)'; g.stroke();
        star(g, s / 2, s / 2, s * .26, s * .12, 7, .5); g.fillStyle = 'rgba(255,255,255,1)'; g.fill();
      }),
      glow:sprite(128, (g, s) => {
        const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
        r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = r; g.fillRect(0, 0, s, s);
      }),
      heart:sprite(128, (g, s) => {
        g.translate(s / 2, s / 2 + 6); g.scale(s / 128, s / 128);
        g.beginPath(); g.moveTo(0, 40); g.bezierCurveTo(-60, 0, -40, -50, 0, -22); g.bezierCurveTo(40, -50, 60, 0, 0, 40); g.closePath();
        g.fillStyle = '#9fe3b4'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#17141f'; g.stroke();
      }),
      chain:sprite(256, (g, s) => {
        g.translate(s / 2, s / 2); g.lineWidth = 12; g.strokeStyle = '#d5b6e6';
        for (let i = 0; i < 10; i++) { g.save(); g.rotate(i * Math.PI / 5); g.beginPath(); g.ellipse(0, -s * .36, 18, 30, 0, 0, Math.PI * 2); g.stroke(); g.restore(); }
      }),
      cloud:sprite(256, (g, s) => {
        g.fillStyle = '#5d5378';
        for (const [x, y, r] of [[.3, .58, .2], [.5, .45, .27], [.7, .58, .2], [.5, .63, .22]]) { g.beginPath(); g.arc(x * s, y * s, r * s, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = '#a69abb'; g.globalAlpha = .5;
        for (const [x, y, r] of [[.42, .4, .14], [.6, .43, .12]]) { g.beginPath(); g.arc(x * s, y * s, r * s, 0, Math.PI * 2); g.fill(); }
      }),
      zap:sprite(256, (g, s) => {
        g.beginPath(); g.moveTo(s * .55, 0); g.lineTo(s * .38, s * .45); g.lineTo(s * .52, s * .47); g.lineTo(s * .4, s); g.lineTo(s * .66, s * .4); g.lineTo(s * .52, s * .38); g.lineTo(s * .68, 0); g.closePath();
        g.shadowColor = '#b9c8ff'; g.shadowBlur = 18; g.fillStyle = '#f3f0ff'; g.fill();
      }),
      dust:sprite(128, (g, s) => {
        const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
        r.addColorStop(0, 'rgba(214,196,170,.85)'); r.addColorStop(1, 'rgba(214,196,170,0)');
        g.fillStyle = r; g.fillRect(0, 0, s, s);
      }),
      // An iron trellis (Bramble-8's guard), drawn as a lattice with a few leaves.
      trellis:(() => { const c = document.createElement('canvas'); c.width = 256; c.height = 320; const g = c.getContext('2d');
        g.strokeStyle = '#6a7a62'; g.lineWidth = 12; g.lineCap = 'round';
        for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * 48, 320); g.lineTo(i * 48 + 260, 0); g.stroke(); g.beginPath(); g.moveTo(i * 48 + 260, 320); g.lineTo(i * 48, 0); g.stroke(); }
        g.strokeStyle = '#bfa06d'; g.lineWidth = 16; g.strokeRect(8, 8, 240, 304);
        g.fillStyle = '#8fcb8b';
        for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(30 + (i * 83) % 200, 40 + (i * 61) % 240, 16, 9, i, 0, Math.PI * 2); g.fill(); }
        return c; })(),
    };
  };
})();
