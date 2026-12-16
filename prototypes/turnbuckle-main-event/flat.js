// Turnbuckle Tussle · Main Event look test: the fallback for a device without WebGL (or a page opened from disk).
// Plain canvas 2D, no libraries: the same scripted poses and camera as the 3D ring, projected with a simple pinhole
// camera, and each card drawn as an affine-mapped image of its canvas face. Classic script so it runs from file://.
(function () {
  'use strict';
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
    const TT = window.TT, C = TT.CARD;
    const ctx = canvas.getContext('2d');
    const HOME = TT.cameraHome(S.mode);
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

    function drawCard(card, p) {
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
        ctx.lineWidth = 7; ctx.strokeStyle = '#1a1033'; ctx.strokeText(f.word, 0, 4); ctx.fillStyle = f.colour; ctx.fillText(f.word, 0, 4);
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
      const poses = S.cards.map(card => ({card, p:TT.poseAt(card, T, reduced)})).filter(q => q.p.show > .01);
      for (const {card, p} of poses) if (card.shadow) drawShadow(card, p);
      poses.sort((a, b) => project([b.p.x, b.p.cy, b.p.z]).z - project([a.p.x, a.p.cy, a.p.z]).z);
      for (const {card, p} of poses) drawCard(card, p);
      drawPost(-RING, RING, '#f4f1ff'); drawPost(RING, RING, '#f4f1ff');
      drawEffects(T);
    }
    return {draw, dispose() {}};
  }

  window.TTFlat = {create};
})();
