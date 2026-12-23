// Tumble Tray: the flat, top-down tray (no WebGL, reduced motion, and the phone thumbnail's big sibling).
// Pure drawing: it shows whatever tray it is given and never decides anything.
import {CHUTES, TRAY, radiusOf, shelfFace} from './pusher.js';

export const palette = Object.freeze({
  night: '#071a29', bed: '#8a5a33', bedGrain: '#7a4d2a', brass: '#d6a24a', brassDark: '#9c6f27', copper: '#c46a3c',
  lip: '#ffd37a', gutter: '#03111b', rail: '#5d3b20',
  enamel: Object.freeze(['#f4ead2', '#3fb8a7', '#e8574a', '#6f8cf0', '#f2b33d']), lighthouse: '#f6c945',
});
export const enamelOf = id => palette.enamel[id % palette.enamel.length];

/**
 * Draw a tray into a 2D canvas context of size w×h. `extra` may hold {falling:[{x,y,kind,id,t}], chute, ghost:{x,y}}.
 */
/** Draw the tray. A box too small to hold it (the page behind a question) is left alone. */
export function drawFlatTray(ctx, w, h, tray, extra = {}) {
  const margin = 0.04 * w;
  const scale = Math.min((w - 2 * margin) / (TRAY.width + 16), (h - 2 * margin) / (TRAY.front + 22));
  if (!(scale > 0)) return; // no room yet: the page is still being laid out
  const ox = (w - (TRAY.width + 16) * scale) / 2 + 8 * scale;
  const oy = (h - (TRAY.front + 22) * scale) / 2 + 12 * scale;
  const X = x => ox + x * scale, Y = y => oy + y * scale;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = palette.night;
  ctx.fillRect(0, 0, w, h);
  // Gutters either side of the open front part of the bed.
  ctx.fillStyle = palette.gutter;
  ctx.fillRect(X(-8), Y(TRAY.railEnd), 8 * scale, (TRAY.front - TRAY.railEnd + 6) * scale);
  ctx.fillRect(X(TRAY.width), Y(TRAY.railEnd), 8 * scale, (TRAY.front - TRAY.railEnd + 6) * scale);
  // The wooden bed.
  ctx.fillStyle = palette.bed;
  ctx.fillRect(X(0), Y(0), TRAY.width * scale, TRAY.front * scale);
  ctx.strokeStyle = palette.bedGrain;
  ctx.lineWidth = Math.max(1, scale * 0.4);
  for (let y = 6; y < TRAY.front; y += 6) { ctx.beginPath(); ctx.moveTo(X(0), Y(y)); ctx.lineTo(X(TRAY.width), Y(y)); ctx.stroke(); }
  // Side rails, back to railEnd.
  ctx.fillStyle = palette.rail;
  ctx.fillRect(X(-2.5), Y(0), 2.5 * scale, TRAY.railEnd * scale);
  ctx.fillRect(X(TRAY.width), Y(0), 2.5 * scale, TRAY.railEnd * scale);
  // The lit front lip.
  ctx.fillStyle = palette.lip;
  ctx.fillRect(X(0), Y(TRAY.front), TRAY.width * scale, 1.6 * scale);
  // The brass shelf, from the back wall to its face.
  const face = shelfFace(tray.tick);
  const shelf = ctx.createLinearGradient(0, Y(0), 0, Y(face));
  shelf.addColorStop(0, palette.brassDark);
  shelf.addColorStop(1, palette.brass);
  ctx.fillStyle = shelf;
  ctx.fillRect(X(0), Y(0), TRAY.width * scale, face * scale);
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.fillRect(X(0), Y(face), TRAY.width * scale, 1.4 * scale);
  // Chutes along the back wall: shape, colour and number.
  for (const chute of CHUTES) {
    const lit = extra.chute === chute.id;
    ctx.fillStyle = lit ? chute.colour : 'rgba(0,0,0,.35)';
    ctx.strokeStyle = chute.colour;
    ctx.lineWidth = Math.max(1.5, scale * 0.8);
    const cx = X(chute.x), cy = Y(-6);
    ctx.beginPath(); ctx.roundRect(cx - 6 * scale, cy - 4 * scale, 12 * scale, 8 * scale, 2 * scale); ctx.fill(); ctx.stroke();
    ctx.fillStyle = lit ? '#081621' : chute.colour;
    ctx.font = `700 ${Math.round(5.5 * scale)}px "House Sans", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(chute.symbol + ' ' + chute.id, cx, cy + 0.3 * scale);
  }
  const disc = (d, alpha = 1) => {
    const r = radiusOf(d) * scale;
    const raised = d.tier === 0 ? 0.9 * scale : 0;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.beginPath(); ctx.arc(X(d.x) + 0.6 * scale, Y(d.y) + 0.9 * scale, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.kind === 'lighthouse' ? palette.lighthouse : enamelOf(d.id);
    ctx.beginPath(); ctx.arc(X(d.x), Y(d.y) - raised, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = d.kind === 'lighthouse' ? '#fff3b8' : 'rgba(255,255,255,.55)';
    ctx.lineWidth = Math.max(1, scale * 0.5);
    ctx.beginPath(); ctx.arc(X(d.x), Y(d.y) - raised, r * 0.62, 0, Math.PI * 2); ctx.stroke();
    if (d.kind === 'lighthouse') {
      ctx.fillStyle = '#7a4b0c';
      ctx.beginPath(); ctx.moveTo(X(d.x), Y(d.y) - raised - r * 0.5); ctx.lineTo(X(d.x) + r * 0.28, Y(d.y) - raised + r * 0.45); ctx.lineTo(X(d.x) - r * 0.28, Y(d.y) - raised + r * 0.45); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  const rising = extra.rising;
  const alphaOf = d => rising?.ids.has(d.id) ? Math.max(0.15, rising.k) : 1;
  for (const d of tray.discs) if (d.tier === 1) disc(d, alphaOf(d));
  for (const d of tray.discs) if (d.tier === 0) disc(d, alphaOf(d));
  // Counters a missed pot put back: a brass ring while they settle.
  if (rising) for (const d of tray.discs) if (rising.ids.has(d.id)) {
    ctx.strokeStyle = palette.lip; ctx.lineWidth = Math.max(1.5, scale * 0.7);
    ctx.beginPath(); ctx.arc(X(d.x), Y(d.y), radiusOf(d) * scale + 1.5, 0, Math.PI * 2); ctx.stroke();
  }
  for (const d of extra.falling ?? []) disc({...d, tier: 1}, Math.max(0, 1 - d.t));
  if (extra.ghost) disc({id: extra.ghost.id ?? 0, kind: 'counter', tier: 0, x: extra.ghost.x, y: extra.ghost.y}, extra.ghost.alpha ?? 1);
  ctx.restore();
}

/** The phone's static thumbnail: an inline SVG from the rounded public picture. */
export function traySvg(picture, {label = 'The tray as it stands now'} = {}) {
  const face = TRAY.shelfFront;
  const circles = (picture ?? []).map(([lighthouse, tier, x, y], index) => {
    const r = lighthouse ? TRAY.lighthouseRadius : TRAY.radius;
    const fill = lighthouse ? palette.lighthouse : palette.enamel[index % palette.enamel.length];
    return `<circle cx="${x}" cy="${y - (tier === 0 ? 0.8 : 0)}" r="${r}" fill="${fill}" stroke="${lighthouse ? '#fff3b8' : 'rgba(0,0,0,.35)'}" stroke-width="${lighthouse ? 1 : 0.6}"/>`;
  }).join('');
  return `<svg class="edge-thumb" viewBox="-10 -12 120 100" role="img" aria-label="${label}">
    <rect x="-10" y="-12" width="120" height="100" fill="${palette.night}"/>
    <rect x="-8" y="${TRAY.railEnd}" width="8" height="${TRAY.front - TRAY.railEnd + 4}" fill="${palette.gutter}"/><rect x="100" y="${TRAY.railEnd}" width="8" height="${TRAY.front - TRAY.railEnd + 4}" fill="${palette.gutter}"/>
    <rect x="0" y="0" width="100" height="${TRAY.front}" fill="${palette.bed}"/>
    <rect x="0" y="0" width="100" height="${face}" fill="${palette.brass}" opacity=".9"/>
    <rect x="0" y="${TRAY.front}" width="100" height="1.6" fill="${palette.lip}"/>
    ${CHUTES.map(chute => `<g><rect x="${chute.x - 6}" y="-10" width="12" height="8" rx="2" fill="${chute.colour}"/><text x="${chute.x}" y="-4.3" text-anchor="middle" font-size="5.5" font-weight="700" fill="#081621">${chute.id}</text></g>`).join('')}
    ${circles}</svg>`;
}
