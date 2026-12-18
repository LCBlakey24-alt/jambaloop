// Relic Riot fights look test: the plain fallback when WebGL is missing or lost. A 2D canvas that draws the same
// frame (same camera maths, same standee faces, same timings) with simple shapes, so the TV never shows an empty stage.
(function () {
  'use strict';
  const RRF = window.RRF;
  RRF.createFlat = function (canvas, S, {faces, castFaces, sprites, deckBack}) {
    const g = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const tinted = {};
    const tint = (img, colour) => {
      const key = img === sprites.glow ? 'glow' + colour : 'burst' + colour;
      if (tinted[key]) return tinted[key];
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = colour; x.fillRect(0, 0, c.width, c.height);
      return (tinted[key] = c);
    };
    function background(project) {
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#120f1d'); sky.addColorStop(.45, '#2a2140'); sky.addColorStop(1, '#1b1727');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      // The arena floor: an ellipse of stone with a gold ring.
      g.save();
      g.beginPath();
      for (let i = 0; i <= 64; i++) {
        const a = i / 64 * Math.PI * 2, p = project(Math.cos(a) * 9.6, 0, Math.sin(a) * 9.6 * .62);
        if (p) g[i ? 'lineTo' : 'moveTo'](p.x, p.y);
      }
      g.closePath(); g.fillStyle = '#41384c'; g.fill();
      g.lineWidth = 4; g.strokeStyle = 'rgba(238,203,133,.55)'; g.stroke();
      g.restore();
      for (const r of [2.6, 5.2]) {
        g.beginPath();
        for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2, p = project(Math.cos(a) * r, 0, Math.sin(a) * r * .62); if (p) g[i ? 'lineTo' : 'moveTo'](p.x, p.y); }
        g.strokeStyle = 'rgba(31,26,39,.8)'; g.lineWidth = 3; g.stroke();
      }
    }
    function sprite(img, p, size, alpha, add) {
      if (!p || alpha <= 0) return;
      g.save(); g.globalAlpha = Math.min(1, alpha); if (add) g.globalCompositeOperation = 'lighter';
      g.drawImage(img, p.x - size / 2, p.y - size / 2, size, size); g.restore();
    }
    function effect(e, project) {
      const p = project(...e.p);
      if (!p) return;
      const px = p.scale;
      switch (e.type) {
        case 'burst': sprite(tint(sprites.burst, e.c ?? '#ffffff'), p, e.s * px, e.o); break;
        case 'glow': case 'bolt': sprite(tint(sprites.glow, e.c ?? '#ffffff'), p, e.s * px * (e.type === 'bolt' ? 1.6 : 1), e.o, true); break;
        case 'heart': sprite(sprites.heart, p, e.s * px, e.o); break;
        case 'dust': sprite(sprites.dust, p, e.s * px, e.o); break;
        case 'cloud': sprite(sprites.cloud, p, e.s * px, e.o); break;
        case 'chain': sprite(sprites.chain, p, e.s * px, e.o); break;
        case 'zap': if (e.o > 0) { g.save(); g.globalAlpha = e.o; g.drawImage(sprites.zap, p.x - e.s * px * .22, p.y - e.s * px / 2, e.s * px * .45, e.s * px); g.restore(); } break;
        case 'ring': case 'bubble': {
          g.save(); g.globalAlpha = e.o;
          g.beginPath();
          if (e.type === 'ring') g.ellipse(p.x, p.y, e.s * px, e.s * px * .38, 0, 0, Math.PI * 2);
          else g.arc(p.x, p.y, e.s * px, 0, Math.PI * 2);
          g.lineWidth = e.type === 'ring' ? 5 : 3; g.strokeStyle = e.c ?? '#c5e6f8'; g.stroke();
          if (e.type === 'bubble') { g.fillStyle = 'rgba(159,211,240,.18)'; g.fill(); }
          g.restore(); break;
        }
        case 'token': case 'shard': {
          g.save(); g.globalAlpha = e.o; g.translate(p.x, p.y); g.rotate(e.rot ?? 0);
          const s = e.s * px; g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .7, 0); g.lineTo(0, s); g.lineTo(-s * .7, 0); g.closePath();
          g.fillStyle = '#9fd3f0'; g.fill(); g.restore(); break;
        }
        case 'card': {
          g.save(); g.globalAlpha = e.o; g.translate(p.x, p.y); g.rotate(e.rot ?? 0);
          const s = e.s * px; g.drawImage(deckBack, -s * .5, -s * .68, s, s * 1.36); g.restore(); break;
        }
        case 'wall': {
          const top = project(e.p[0], e.p[1] + 1.75, e.p[2]);
          if (!top) break;
          g.save(); g.globalAlpha = e.o; const hgt = p.y - top.y, wid = hgt * .8;
          g.drawImage(sprites.trellis, p.x - wid / 2, top.y, wid, hgt); g.restore(); break;
        }
        default: break;
      }
    }
    function draw(F) {
      const project = RRF.makeProjector(RRF.cameraPose(F), W, H);
      background(project);
      const order = F.table.seats.map(seat => ({seat, fig:F.figs[seat.id]})).sort((a, b) => a.fig.z - b.fig.z);
      for (const {seat, fig} of order) {
        const base = project(fig.x, 0, fig.z);
        if (!base) continue;
        // Shadow.
        g.save(); g.globalAlpha = .45 * fig.alpha; g.fillStyle = '#000'; g.beginPath(); g.ellipse(base.x, base.y, .7 * base.scale, .22 * base.scale, 0, 0, Math.PI * 2); g.fill(); g.restore();
        const foot = project(fig.x, fig.y, fig.z);
        const img = fig.cast && castFaces[seat.heroId] ? castFaces[seat.heroId] : faces[seat.heroId];
        const hgt = RRF.STANDEE.h * foot.scale * fig.squash, wid = RRF.STANDEE.w * foot.scale * (1 + (1 - fig.squash) * .6);
        const side = fig.leanDir.x, depth = fig.leanDir.z;
        g.save();
        g.translate(foot.x, foot.y);
        g.rotate(fig.lean * side * .9);
        g.scale(1, Math.max(.12, Math.cos(fig.lean * depth)));
        g.globalAlpha = fig.alpha;
        g.beginPath(); g.moveTo(-wid / 2, 0); g.lineTo(-wid / 2, -hgt + wid / 2); g.arc(0, -hgt + wid / 2, wid / 2, Math.PI, 0); g.lineTo(wid / 2, 0); g.closePath();
        g.lineWidth = 5; g.strokeStyle = '#2a2233'; g.stroke(); g.clip();
        if (fig.grey > 0) g.filter = `grayscale(${fig.grey}) brightness(${1 - .4 * fig.grey})`;
        g.drawImage(img, -wid / 2, -hgt, wid, hgt);
        g.filter = 'none';
        if (fig.flash > 0) { g.globalAlpha = fig.flash * .6; g.fillStyle = '#ffffff'; g.fillRect(-wid / 2, -hgt, wid, hgt); }
        g.restore();
      }
      for (const e of F.effects) effect(e, project);
    }
    return {draw, info:() => ({renderer:'2d canvas'})};
  };
})();
