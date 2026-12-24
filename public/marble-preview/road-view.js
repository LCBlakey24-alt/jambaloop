// Marble Race drawn flat (24 December 2026). The owner asked for every 3D view but bowling to go, so the race is
// shown as a rolling road seen from above. The course is straightened out: distance along it runs across a wide
// screen (down a tall one) and the road's width runs the other way, both to the physics' own scale. Every peg,
// divider, spinner, gate and wall is drawn where the physics has it, and a marble is drawn at its true size, so
// what the room sees is what decided the race. Nothing here decides anything: it draws the rows every screen is sent.
import {courseModel} from './heat.js';

const ink = '#140f33', bed = '#5157b8', bedDark = '#474ca9', wall = '#3a2f7d', curb = '#ffc244', cream = '#fff2ce', orange = '#ff8a3c';
const ground = '#2a2160', groundBand = '#31276d', shut = '#ff5d6c';
const arrow = '#6d74da', arrowEvery = 2, boardEvery = 4;   // how a bend is dressed, in metres of course
const marbleRadius = .17;                 // metres, as dynamics.js has it
/** The widest the camera may be asked to show, in metres of course: any wider and marbles are specks on a TV. */
export const widestShot = 13;
const lookAhead = 3.2, lookBehind = 1.2;
/** The share of the room's race panel, along the bottom, that the caption and the plan of the course stand on. */
export const tvClear = .2;
/** A name tag holds this many letters; a longer name ends in an ellipsis, as it does in the race order. */
export const tagLetters = 14;

/**
 * The stretch of course to show and its scale (pixels a metre). The road fills the window. A racing phone stays
 * with its own marble; every other screen stays with the leaders and pulls back to keep the pack in, but never
 * so far that a marble is too small to tell apart across a room.
 */
export function frame(rows, {length, focus = null, along, across, widthAt}) {
  if (!rows.length) return {scale:across * .9 / 3, from:-lookBehind};
  const racing = rows.filter(row => !row.finished), field = racing.length ? racing : rows;
  const lead = Math.max(...field.map(row => row.stationMeters)), tail = Math.min(...field.map(row => row.stationMeters));
  const own = focus == null ? null : rows.find(row => row.id === focus);
  const centre = own ? own.stationMeters : lead;
  // The widest the road gets near the camera, with its walls, sets how close the camera may come.
  let widest = 0;
  for (let s = centre - 6; s <= centre + 6; s += .5) widest = Math.max(widest, widthAt(Math.min(length, Math.max(0, s))));
  const closest = across * .9 / (widest + .8);
  if (own) {
    const scale = Math.min(closest, along / 5.2);       // close, with enough road ahead to see what is coming
    return {scale, from:own.stationMeters - along * .3 / scale};
  }
  const farthest = Math.min(closest, along / widestShot);
  const scale = Math.max(farthest, Math.min(closest, along / (lead + lookAhead - (tail - lookBehind))));
  const from = Math.max(tail - lookBehind, lead + lookAhead - along / scale);
  return {scale, from:Math.min(from, length + 2.6 - along / scale)};
}

// The road's width and bend at every tenth of a metre, measured once per course.
const tables = new Map();
function tableFor(model) {
  if (tables.has(model.id)) return tables.get(model.id);
  const length = model.profile.courseLength, count = Math.ceil(length * 10) + 1;
  const width = new Float32Array(count), bend = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const p = model.profile.roadProfile(Math.min(1, i / 10 / length));
    width[i] = p.width; bend[i] = p.curvature;
  }
  const at = (list, s) => list[Math.min(count - 1, Math.max(0, Math.round(s * 10)))];
  const table = {length, widthAt:s => at(width, s), bendAt:s => at(bend, s)};
  tables.set(model.id, table);
  return table;
}

function marbleFace(ctx, row, x, y, r, {leader = false, own = false, flash = false} = {}) {
  const lift = Math.max(0, row.height ?? 0), fall = Math.max(.45, 1 + Math.min(0, row.height ?? 0) * .5);
  const size = r * fall * (1 + Math.min(.35, lift * .5));
  ctx.save();
  if (row.recovering) ctx.globalAlpha = .55;
  ctx.fillStyle = 'rgba(11,8,36,.45)';
  ctx.beginPath(); ctx.ellipse(x + lift * r * 1.2, y + r * .28 + lift * r * 1.6, r * fall * (1 - Math.min(.3, lift * .3)), r * fall * .82, 0, 0, 7); ctx.fill();
  const shade = ctx.createRadialGradient(x - size * .35, y - size * .4, size * .1, x, y, size);
  shade.addColorStop(0, '#ffffff'); shade.addColorStop(.3, row.color); shade.addColorStop(1, row.color);
  ctx.fillStyle = shade; ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.5, size * .12);
  ctx.beginPath(); ctx.arc(x, y, size, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = ink; ctx.font = `700 ${size * 1.05}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(row.mark ?? '', x, y + size * .06);
  if (leader || own) {
    ctx.strokeStyle = own ? '#ffffff' : curb; ctx.lineWidth = Math.max(2, size * .16);
    ctx.beginPath(); ctx.arc(x, y, size * 1.32, 0, 7); ctx.stroke();
  }
  if (flash) {
    ctx.strokeStyle = '#ffd277'; ctx.lineWidth = Math.max(1.5, size * .1);
    ctx.beginPath(); ctx.arc(x, y, size * 1.7, 0, 7); ctx.stroke();
  }
  ctx.restore();
}

function tag(ctx, text, x, y, size) {
  ctx.font = `800 ${size}px 'Marble Display', system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + size * .9, h = size * 1.5;
  ctx.fillStyle = ink; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
  ctx.fillStyle = cream; ctx.fillText(text, x, y + size * .05);
}

/**
 * One frame. `rows` are the standings rows every screen is sent; `shot` is {scale, from} from frame(), smoothed by
 * the caller; `down` turns the road to run down a tall screen. Returns nothing: it only draws.
 */
export function drawRoad(ctx, box, model, rows, shot, {clock = 0, own = null, down = false, type = 16, tags = 3, centre = .5} = {}) {
  const {layout, dynamics} = model, {length, widthAt, bendAt} = tableFor(model), {scale, from} = shot;
  const along = down ? box.h : box.w, mid = down ? box.x + box.w / 2 : box.y + box.h * centre, to = from + along / scale;
  const at = (s, x) => down ? [mid - x * scale, box.y + (s - from) * scale] : [box.x + (s - from) * scale, mid + x * scale];
  const rect = (s1, x1, s2, x2) => {
    const [a, b] = at(s1, x1), [c, d] = at(s2, x2);
    ctx.fillRect(Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b));
  };
  // Which wall is the outside of the bend here (0 on a straight). The physics measures a bend toward positive x.
  const outsideOf = s => { const turn = s < 0 || s > length ? 0 : bendAt(s); return Math.abs(turn) < .08 ? 0 : -Math.sign(turn); };
  const line = (s1, x1, s2, x2) => {
    const [a, b] = at(s1, x1), [c, d] = at(s2, x2);
    ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke();
  };
  ctx.save();
  ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();

  // The hillside, in bands that slide past so the speed can be felt.
  ctx.fillStyle = ground; ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.fillStyle = groundBand;
  for (let s = Math.floor(from / 6) * 6; s < to; s += 6) rect(s, -60, s + 3, 60);

  // The road at its true width, with its walls and yellow curbs.
  const edge = [];
  for (let s = Math.max(-3, from - 1); s <= Math.min(length + 3, to + 1); s += .2) edge.push({s, half:widthAt(Math.min(length, Math.max(0, s))) / 2});
  const outline = pad => {
    ctx.beginPath();
    edge.forEach((e, i) => { const [x, y] = at(e.s, -(e.half + pad)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    for (let i = edge.length - 1; i >= 0; i--) { const [x, y] = at(edge[i].s, edge[i].half + pad); ctx.lineTo(x, y); }
    ctx.closePath();
  };
  if (edge.length > 1) {
    outline(.34); ctx.fillStyle = ink; ctx.fill();
    outline(.26); ctx.fillStyle = wall; ctx.fill();
    outline(.1); ctx.fillStyle = curb; ctx.fill();
    outline(0); ctx.fillStyle = bed; ctx.fill();
    ctx.save(); outline(0); ctx.clip();
    ctx.fillStyle = bedDark;
    for (let s = Math.floor(from / 2) * 2; s < to; s += 2) rect(s, -8, s + 1, 8);
    // A bend is drawn straight, so it is dressed as one: big arrows painted on the road, and racing kerbs along the
    // outside wall, the one the marbles are thrown at.
    ctx.strokeStyle = arrow; ctx.lineWidth = scale * .2; ctx.lineJoin = 'miter';
    for (let s = Math.floor(from / arrowEvery) * arrowEvery; s < to + 1; s += arrowEvery) {
      const side = outsideOf(s);
      if (!side) continue;
      const reach = widthAt(s) * .3, tip = -side * reach * .35;                  // the point leans into the bend
      ctx.beginPath(); ctx.moveTo(...at(s - .32, side * reach)); ctx.lineTo(...at(s + .32, tip)); ctx.lineTo(...at(s - .32, -side * reach)); ctx.stroke();
    }
    for (let s = Math.floor(Math.max(0, from) * 2) / 2; s < Math.min(length, to); s += .5) {
      const side = outsideOf(s + .25);
      if (!side) continue;
      ctx.fillStyle = Math.round(s * 2) % 2 ? orange : cream;
      const parts = Math.abs(widthAt(s) - widthAt(s + .5)) > .02 ? 5 : 1;       // where the road flares, the kerb goes with it
      for (let i = 0; i < parts; i++) {
        const a = s + .5 * i / parts, b = a + .5 / parts, half = widthAt((a + b) / 2) / 2;
        rect(a, side * (half - .16), b, side * half);
      }
    }

    for (const h of layout.hazards) {
      const a = h.from * length, b = h.to * length;
      if (b < from - 2 || a > to + 2) continue;
      const half = widthAt(h.at * length) / 2;
      if (h.kind === 'bumps') {
        ctx.strokeStyle = '#7f86e6'; ctx.lineWidth = Math.max(2, scale * .09);
        const count = h.count ?? 4;
        for (let i = 0; i < count; i++) { const s = a + (b - a) * (i + .5) / count; line(s, -half, s, half); }
      } else if (h.kind === 'drop') {
        ctx.fillStyle = '#343190'; rect(a, -half, b + .3, half);
        ctx.strokeStyle = cream; ctx.lineWidth = Math.max(2, scale * .06); ctx.setLineDash([scale * .25, scale * .2]);
        line(a, -half, a, half); ctx.setLineDash([]);
      } else if (h.kind === 'fan') {
        const blow = dynamics.crosswind((a + b) / 2, clock), dir = blow < 0 ? -1 : 1;   // the arrows turn with the wind
        ctx.strokeStyle = 'rgba(255,242,206,.5)'; ctx.lineWidth = Math.max(2, scale * .05); ctx.lineCap = 'round';
        for (let s = a + .5; s < b; s += 1) for (const x of [-half * .5, 0, half * .5]) {
          line(s, x - dir * .3, s, x + dir * .3); line(s - .14, x + dir * .12, s, x + dir * .3); line(s + .14, x + dir * .12, s, x + dir * .3);
        }
        ctx.lineCap = 'butt';
      } else if (h.kind === 'split') {
        ctx.lineCap = 'round';
        for (const offset of h.dividers ?? [0]) {
          ctx.strokeStyle = ink; ctx.lineWidth = scale * .22; line(a, offset, b, offset);
          ctx.strokeStyle = curb; ctx.lineWidth = scale * .12; line(a, offset, b, offset);
        }
        ctx.lineCap = 'butt';
      }
    }
    for (const peg of layout.pegs) {
      const s = peg.at * length;
      if (s < from - 1 || s > to + 1) continue;
      const [x, y] = at(s, peg.x), r = (peg.r ?? layout.pegRadius) * scale;
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(x, y, r + Math.max(1.5, scale * .03), 0, 7); ctx.fill();
      ctx.fillStyle = peg.kick ? orange : cream; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    // Gates and spinners run on the race clock: the first row carries what the server's clock says of each.
    const gateStates = rows.find(row => row.gates)?.gates;
    for (const gate of dynamics.clockGates) {
      if (gate.s < from - 1 || gate.s > to + 1) continue;
      const half = widthAt(gate.s) / 2, block = gateStates?.find(state => state.id === gate.id)?.block ?? null;
      const bar = (x1, x2, closed) => {
        ctx.lineCap = 'round';
        ctx.strokeStyle = ink; ctx.lineWidth = scale * (closed ? .24 : .1); line(gate.s, x1, gate.s, x2);
        ctx.strokeStyle = closed ? shut : 'rgba(255,242,206,.35)'; ctx.lineWidth = scale * (closed ? .14 : .05); line(gate.s, x1, gate.s, x2);
        ctx.lineCap = 'butt';
      };
      if (block === 'all') bar(-half, half, true);
      else if (block === -1 || block === 1) { bar(block < 0 ? -half : 0, block < 0 ? 0 : half, true); bar(block < 0 ? 0 : -half, block < 0 ? half : 0, false); }
      else bar(-half, half, false);
    }
    for (const spinner of dynamics.spinners) {
      if (spinner.s < from - 2 || spinner.s > to + 2) continue;
      const angle = dynamics.spinnerAngle(spinner, clock), us = Math.cos(angle) * spinner.arm, ux = Math.sin(angle) * spinner.arm;
      ctx.lineCap = 'round';
      ctx.strokeStyle = ink; ctx.lineWidth = scale * .22; line(spinner.s - us, spinner.x - ux, spinner.s + us, spinner.x + ux);
      ctx.strokeStyle = orange; ctx.lineWidth = scale * .13; line(spinner.s - us, spinner.x - ux, spinner.s + us, spinner.x + ux);
      ctx.lineCap = 'butt';
      const [m, n] = at(spinner.s, spinner.x);
      ctx.fillStyle = cream; ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.5, scale * .04);
      ctx.beginPath(); ctx.arc(m, n, scale * .11, 0, 7); ctx.fill(); ctx.stroke();
    }
    if (length < to + 1) {                                 // the finish: a chequered band across the road
      const half = widthAt(length) / 2, cell = .22, cells = Math.ceil(half / cell);
      for (let i = 0; i < 3; i++) for (let j = -cells; j < cells; j++) {
        ctx.fillStyle = (i + j) % 2 ? ink : cream; rect(length + i * cell, j * cell, length + (i + 1) * cell + .01, (j + 1) * cell + .01);
      }
    }
    ctx.restore();
  }

  // The names of the stretches stand beside the road and pass like signs. A sign is only put up where it fits
  // whole between the road's wall and the edge of the picture: the page names the stretch as well.
  ctx.fillStyle = 'rgba(255,242,206,.82)'; ctx.font = `800 ${type}px 'Marble Display', system-ui, sans-serif`; ctx.textBaseline = 'middle';
  const signs = [];                                      // the stretch of road each name on the picture takes up
  for (const sector of layout.sectors) {
    const s = sector.from * length + .6, name = sector.name.toUpperCase();
    if (s < from - 8 || s > to) continue;
    let half = 0;
    for (let near = s - .6; near <= s + 3; near += .5) half = Math.max(half, widthAt(Math.min(length, Math.max(0, near))) / 2);
    if (down) {
      const [wallEdge, y] = at(s, -(half + .45)), right = box.x + box.w - type * .6;
      if (wallEdge + ctx.measureText(name).width > right) continue;
      ctx.textAlign = 'right'; ctx.fillText(name, right, y); signs.push([s, s]);
    } else {
      const [x, y] = at(s, -(half + .8));
      if (y - type * .7 < box.y) continue;
      ctx.textAlign = 'left'; ctx.fillText(name, x, y); signs.push([s, s + ctx.measureText(name).width / scale]);
    }
  }

  // Boards with an arrow stand outside a bend, as they do on a race track. A board gives way to a name.
  for (let s = Math.floor(from / boardEvery) * boardEvery; s < to + 1; s += boardEvery) {
    const side = outsideOf(s);
    if (!side || !outsideOf(s - .5) || !outsideOf(s + .5) || side < 0 && signs.some(([first, last]) => s > first - .7 && s < last + .7)) continue;
    const x = side * (widthAt(s) / 2 + .78);
    ctx.fillStyle = ink; rect(s - .42, x - .32, s + .42, x + .32);
    ctx.fillStyle = curb; rect(s - .36, x - .26, s + .36, x + .26);
    ctx.strokeStyle = ink; ctx.lineWidth = scale * .11;
    for (const step of [-.17, .13]) { ctx.beginPath(); ctx.moveTo(...at(s + step - .08, x - .17)); ctx.lineTo(...at(s + step + .1, x)); ctx.lineTo(...at(s + step - .08, x + .17)); ctx.stroke(); }
  }

  // Marbles: back markers first, so the leader is never hidden; the phone's own marble last of all.
  const racing = rows.filter(row => !row.finished), leader = racing[0] ?? rows[0], r = marbleRadius * scale;
  const order = [...rows].sort((a, b) => (a.id === own) - (b.id === own) || a.stationMeters - b.stationMeters);
  for (const row of order) {
    if (row.stationMeters < from - 1 || row.stationMeters > to + 1) continue;
    const [x, y] = at(row.stationMeters, row.lateralMeters ?? 0), contact = row.lastCollision;
    marbleFace(ctx, row, x, y, r, {leader:own == null && row.id === leader?.id, own:row.id === own,
      flash:contact?.type === 'marble' && contact.impulse >= .15 && clock - contact.timeMs < 450});
  }
  // Name tags: the phone's own marble says YOU; the big screen names the first three, stepped apart.
  const named = own == null ? racing.slice(0, tags) : rows.filter(row => row.id === own);
  const placed = [];
  for (const row of named) {
    if (row.stationMeters < from || row.stationMeters > to) continue;
    const [x, y0] = at(row.stationMeters, row.lateralMeters ?? 0), full = String(row.name ?? ''), label = own != null ? 'YOU' : full.length > tagLetters ? full.slice(0, tagLetters - 1).trimEnd() + '…' : full;
    ctx.font = `800 ${type}px 'Marble Display', system-ui, sans-serif`;
    const w = ctx.measureText(label).width + type * .9;
    let y = y0 - r * 1.5 - type;
    while (placed.some(p => Math.abs(p.x - x) < (p.w + w) / 2 + 4 && Math.abs(p.y - y) < type * 1.6)) y -= type * 1.7;
    const cx = Math.min(box.x + box.w - w / 2 - 4, Math.max(box.x + w / 2 + 4, x));
    y = Math.max(box.y + type, y);
    placed.push({x:cx, y, w});
    ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y0 - r * 1.2); ctx.lineTo(cx, y); ctx.stroke();
    tag(ctx, label, cx, y, type);
  }
  ctx.restore();
}

/**
 * Mount the view. It has the flat map's interface (draw, setCourse, setMarkerScale, dispose), so the room and the
 * practice page drive either the same way. A marker scale above one means a TV: it watches the leaders and its
 * lettering is sized for a room. `clear` is the share of the panel's height to leave free along the bottom of a
 * picture that watches the leaders.
 */
export function mountRoadView(container, courseId, {markerScale = 1, clear = 0} = {}) {
  let course = courseModel(courseId).id, tv = markerScale > 1;
  const canvas = document.createElement('canvas');
  canvas.className = 'road-view';
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  container.replaceChildren(canvas);
  const ctx = canvas.getContext('2d');
  const still = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : {matches:false};
  let latest = [], selected = null, elapsed = 0, width = 0, height = 0, ratio = 1;
  let camera = null, lastLead = null, drawnAt = 0;

  function fit() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    ratio = Math.min(2, globalThis.devicePixelRatio || 1);
    if (w === width && h === height && canvas.width === Math.round(w * ratio)) return;
    width = w; height = h;
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    camera = null;
    draw(latest, selected, elapsed);
  }
  function draw(rows, selectedId = null, elapsedMs = 0) {
    latest = rows; selected = selectedId; elapsed = elapsedMs;
    if (!ctx || !width || !height) return;
    const model = courseModel(course), table = tableFor(model), down = height >= width * 1.05;
    const mine = selectedId == null ? null : rows.find(row => row.id === selectedId);
    // A racing phone rides with its own marble. The TV, a spectator and a phone that has finished watch the leaders.
    const focus = !tv && mine && !mine.finished ? selectedId : null;
    // A screen that watches the leaders has the room's caption and the plan of the course along the bottom of its
    // panel (`clear`, a share of its height): the road keeps clear of both.
    const below = focus == null && !down ? clear : 0;
    const along = down ? height : width, across = (down ? width : height) * (1 - below);
    const wanted = frame(rows, {length:table.length, focus, along, across, widthAt:table.widthAt});
    // The camera eases to where it is wanted. It is measured from the marble it follows, so a moving pack does
    // not drag it behind; when the marble it follows changes (the leader crosses the line), the picture does not jump.
    const racing = rows.filter(row => !row.finished), field = racing.length ? racing : rows;
    const lead = focus != null ? mine.stationMeters : field.length ? Math.max(...field.map(row => row.stationMeters)) : 0;
    const now = globalThis.performance?.now() ?? 0, gap = Math.max(0, (now - drawnAt) / 1000);
    drawnAt = now;
    const target = {scale:wanted.scale, lag:wanted.from - lead};
    // It goes straight there when there is nothing to ease from: the first marbles on an empty grid, a screen that
    // was away (a hidden tab, a reconnection), another marble to ride with, or a viewer who asked for less motion.
    if (!camera || still.matches || !rows.length || camera.focus !== focus || gap > 1) camera = {...target, focus};
    else {
      if (lastLead != null && Math.abs(lead - lastLead) > 1.5) camera.lag += lastLead - lead;
      const ease = 1 - Math.exp(-gap / .35);
      camera.scale += (target.scale - camera.scale) * ease;
      camera.lag += (target.lag - camera.lag) * ease;
    }
    lastLead = lead;
    const shot = {scale:camera.scale, from:lead + camera.lag};
    if (!rows.length) camera = null;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const base = globalThis.innerHeight || height;
    drawRoad(ctx, {x:0, y:0, w:width, h:height}, model, rows, shot, {
      clock:elapsedMs, own:mine ? selectedId : null, down, centre:(1 - below) / 2,
      // Lettering a room can read: 16px on a 720p TV, 24px at 1080p; a phone holds it in the hand.
      // The big screen names the first three; a phone that is watching the leaders names the one in front.
      type:tv ? Math.max(16, Math.round(base * .0225)) : 13, tags:tv ? 3 : focus == null ? 1 : 0,
    });
    canvas.dataset.course = course;
    canvas.dataset.from = shot.from.toFixed(2);
    canvas.dataset.scale = shot.scale.toFixed(2);
    canvas.dataset.view = down ? 'down' : 'across';
  }
  fit();
  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
  if (resize) resize.observe(container);
  else globalThis.addEventListener?.('resize', fit);
  function setCourse(id) {
    const next = courseModel(id).id;
    if (next === course) return;
    course = next; camera = null; lastLead = null;
    draw(latest, selected, elapsed);
  }
  function setMarkerScale(scale) {
    const next = scale > 1;
    if (next === tv) return;
    tv = next; camera = null;
    draw(latest, selected, elapsed);
  }
  return {draw, setCourse, setMarkerScale, get course() { return course; }, dispose() {
    resize?.disconnect();
    globalThis.removeEventListener?.('resize', fit);
    canvas.remove();
  }};
}
