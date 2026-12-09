// Short, silent cels for plays which have already resolved on the server. The
// persistent card and result stamps still tell the story after a cel leaves.
const motifs = {
  rattle: '<path d="M9 23q-6 8 1 17m5-14q-5 5 0 11m31-20q8 9 3 20" fill="none" stroke="#f2be80" stroke-width="2.4"/><path d="m18 48 8-15 7 3-10 16z" fill="#aa7051"/><path d="m20 24 12-12 11 6 1 13-12 8-12-5z" fill="#e1bc70"/><path d="m22 24 10-8 7 4-9 7z" fill="#fff2bd"/><path d="m30 27 10-7 1 9-10 6z" fill="#aa7865"/><circle cx="26" cy="29" r="2" fill="#55416a"/>',
  jab: '<path d="m4 44 18-12M10 47l12-8M6 35l9-5" fill="none" stroke="#faad78" stroke-width="2.5"/><path d="m16 37 10-16 2 7 23-17-14 23-4-6z" fill="#ffca72"/><path d="m29 28 19-15-12 15z" fill="#fff0c4"/>',
  lantern: '<path d="M2 37q16-2 32-15M5 42q18-4 32-17" fill="none" stroke="#e6a95b" stroke-width="2.4"/><path d="m21 27 17-5 7-15 2 13 10 3-14 5-5 12-2-11z" fill="#fff0a4"/><path d="m34 24 9-5 1 7-6 4z" fill="#fffbe5"/><circle cx="13" cy="31" r="2" fill="#ffb667"/>',
  brass: '<path d="M6 43q16-12 25-16" fill="none" stroke="#c1d79a" stroke-width="2.2"/><path d="m19 44 16-22 5 4-16 22z" fill="#bc8659"/><path d="m25 17 12-7 17 13-12 12z" fill="#bfa06d"/><path d="m27 17 10-5 14 11-10 4z" fill="#e7c88a"/><path d="M33 18Q18 18 18 7q13 1 15 11m5 2Q39 7 47 8q0 9-9 12" fill="#8fcb8b"/>',
  cloud: '<path d="M5 39c14 1 20-5 33-10M4 45q13 1 23-4" fill="none" stroke="#a9cee7" stroke-width="2.4"/><path d="M14 29q1-6 7-6 0-10 10-10 8 0 10 7 11-3 13 7-1 9-10 10H25q-10 0-11-8" fill="#c6d9ec"/><path d="M20 30q5-7 12-4 7 5 15-1" fill="none" stroke="#7da3c7" stroke-width="3"/>',
  spore: '<path d="m4 35 12-4m-9 12 11-5" fill="none" stroke="#e9a0af" stroke-width="2.3"/><path d="m19 21 18-9 15 9-3 19-20 8-13-12z" fill="#d99888"/><path d="m19 21 18 9 15-9-15-9z" fill="#f1c9a0"/><path d="m37 30-2 15 6-3 2-15-16-9-5 2z" fill="#9c5e79"/><path d="m25 32 6 2-1 6-7-2z" fill="#fff2c1"/>',
  ward: '<path d="M30 7q8 6 18 7v13q0 16-18 25-17-10-17-25V14q10-1 17-7z" fill="#528e87" stroke="#c9e5b3"/><path d="M30 43V21m0 11q-10 0-10-10 9 1 10 10m1-6q1-9 9-9 0 7-9 9" fill="#c6deb1" stroke="#c6deb1" stroke-width="2.2"/>',
  heal: '<path d="M13 36q15 5 35-6-3 16-16 18-13 0-19-12z" fill="#bd8e75"/><path d="M14 34q12-6 31-4l3 2-17 7z" fill="#f9ce8e"/><path d="M23 29q-6-6 1-12m5 10q7-5 5-12" fill="none" stroke="#e9dba8" stroke-width="2.4"/><path d="M30 20q-3-11 8-13-1 10-8 13" fill="#b7df96"/>',
  draw: '<path d="m11 20 20-8 12 27-20 9z" fill="#8f769e"/><path d="m21 17 23-4 5 29-22 4z" fill="#d4bfd9"/><path d="m30 31 4-3 2-6 3 5 5 2-5 3-2 6-2-6z" fill="#685675"/>',
  chain: '<g fill="none" stroke-width="5"><path d="m15 37 7-8q4-4 8 0l3 3q3 4-1 8l-7 7q-4 4-8 0l-2-2" stroke="#d5b6e6"/><path d="m26 27 7-9q4-5 8-1l4 4q4 4-1 9l-7 7" stroke="#ffe0a1"/></g>',
  impact: '<path d="m8 31 13-4-1-12 10 8 8-14 1 15 13-1-11 10 7 9-15-3-9 9 2-11z" fill="#ffd6a8"/><path d="m26 30 8-5-2 10z" fill="#d4887b"/>',
  storm: '<path d="M8 27c1-6 6-9 11-9 4-9 14-10 20-2 8-1 14 4 14 10-1 7-6 9-15 9H19q-11-1-11-8z" fill="#a69abb"/><path d="m30 27-7 15 6-1-3 10 14-18-7 2 3-8z" fill="#e9d2e8"/>',
  fallen: '<path d="m15 14 8 9-6 8 9 1-4 9Q7 32 15 14Zm28 0-9 12 6 6-10 2 1 8q18-10 12-28z" fill="#c4b09b"/><path d="m28 37-6 9m11-27 4-5" stroke="#ead8b3" stroke-width="2.2"/>',
};

function glyph(name) {
  return '<svg viewBox="0 0 60 60" aria-hidden="true" focusable="false"><g stroke="#443a47" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">' + motifs[name] + '</g></svg>';
}

function recentEvents(previous, next) {
  const lastId = previous.latestEvent?.id;
  const events = next.log ?? [];
  const cut = lastId ? events.findIndex(event => event.id === lastId) : -1;
  if (cut !== -1) return events.slice(cut + 1);
  const event = next.latestEvent;
  return event?.id && event.id !== lastId ? [event] : [];
}

function makeStage(arena) {
  const doc = arena.ownerDocument;
  const layer = doc.createElement('div');
  layer.className = 'rr-action-layer';
  layer.setAttribute('aria-hidden', 'true');
  arena.append(layer);
  const bounds = layer.getBoundingClientRect();
  if (!bounds.width || !bounds.height) { layer.remove(); return; }
  // The shell can be scaled by TV overscan. Convert viewport points back to
  // local coordinates before moving cels inside the arena.
  const sx = layer.clientWidth / bounds.width;
  const sy = layer.clientHeight / bounds.height;
  const seats = new Map();
  for (const seat of arena.querySelectorAll('[data-seat-id]')) {
    const portrait = seat.querySelector('.rr-portrait');
    if (!portrait) continue;
    const rect = portrait.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    seats.set(seat.dataset.seatId, {
      portrait,
      x:(rect.left + rect.width / 2 - bounds.left) * sx,
      y:(rect.top + rect.height / 2 - bounds.top) * sy,
    });
  }

  function cel(name, frames, duration, delay = 0, wakeAngle) {
    const sprite = doc.createElement('span');
    sprite.className = wakeAngle === undefined ? 'rr-action-cel' : 'rr-action-cel rr-action-projectile';
    sprite.dataset.move = name;
    sprite.innerHTML = glyph(name);
    if (wakeAngle !== undefined) {
      const wake = doc.createElement('i');
      wake.className = 'rr-action-wake';
      wake.style.transform = 'rotate('+wakeAngle+'deg)';
      wake.innerHTML = '<svg viewBox="0 0 88 26" aria-hidden="true" focusable="false"><path d="M1 17C28 15 48 4 81 10 58 8 39 19 1 17Z" fill="currentColor"/><path d="M25 23c23-2 37-9 56-8-13 1-33 12-56 8Z" fill="currentColor" opacity=".55"/><path d="m44 5 11-2-4 3Z" fill="currentColor"/></svg>';
      sprite.append(wake);
    }
    layer.append(sprite);
    const movement = sprite.animate(frames, {duration, delay, fill:'backwards', easing:'linear'});
    const dispose = () => {
      sprite.remove();
      if (!layer.childElementCount) layer.remove();
    };
    movement.onfinish = dispose;
    movement.oncancel = dispose;
  }
  // A rotated wake at the crest of the arc is the widest cel. Keep every
  // visible sample inside this padding, including on tightly packed top seats.
  const vh = doc.documentElement.clientHeight;
  const wake = Math.max(36, Math.min(100, .088*vh));
  return {layer, seats, cel, width:layer.clientWidth, height:layer.clientHeight, margin:Math.ceil(wake*1.12)};
}

const at = (x, y, scale = 1, tilt = 0) => 'translate('+x+'px,'+y+'px) rotate('+tilt+'deg) scale('+scale+')';

function burst(stage, name, seat, delay, tilt = 0) {
  if (!seat) return;
  const rise = seat.y < stage.margin ? -1 : 1;
  stage.cel(name, [
    {transform:at(seat.x, seat.y, .55, tilt-8), opacity:0},
    {transform:at(seat.x, seat.y-5*rise, 1.05, tilt), opacity:1, offset:.25},
    {transform:at(seat.x, seat.y-10*rise, 1, tilt), opacity:1, offset:.65},
    {transform:at(seat.x, seat.y-17*rise, .94, tilt+4), opacity:0},
  ], 320, delay);
}

function send(stage, name, actor, target, delay) {
  const dx = target.x - actor.x, dy = target.y - actor.y;
  const distance = Math.hypot(dx,dy);
  if (!distance) return;
  // Bow toward the open table. In particular, two adjacent top seats cast
  // downward and the bottom pair cast upward instead of through the rail.
  const nx = -dy/distance, ny = dx/distance;
  const towardCentre = nx*(stage.width-actor.x-target.x) + ny*(stage.height-actor.y-target.y);
  const side = towardCentre < 0 || (towardCentre === 0 && ny > 0) ? -1 : 1;
  const lift = Math.min(50, distance*.115)*side;
  const inside = (p, extent) => {
    const margin = Math.min(stage.margin, extent/2);
    return Math.max(margin, Math.min(extent-margin, p));
  };
  const angle = Math.atan2(dy,dx) * 180/Math.PI;
  const tilt = ['jab','lantern','rattle'].includes(name) ? angle+31 : 0;
  const frames = [0, .055, .15, .50, .85, .945, 1].map(t => {
    const arc = Math.sin(Math.PI*t);
    const x = actor.x + dx*t + nx*lift*arc;
    const y = actor.y + dy*t + ny*lift*arc;
    const endpoint = t === 0 || t === 1;
    return {
      offset:t,
      transform:at(endpoint ? actor.x+dx*t : inside(x,stage.width), endpoint ? actor.y+dy*t : inside(y,stage.height), .77+.33*arc, tilt),
      opacity:t >= .15 && t <= .85 ? 1 : 0,
    };
  });
  stage.cel(name, frames, 350, delay, angle - tilt);
  const step = dx >= 0 ? 1 : -1;
  const windup = name === 'brass' ? 13 : name === 'cloud' ? 4 : 8;
  actor.portrait.animate([
    {transform:'none'},
    {transform:'rotate('+(-windup*step)+'deg) translateX('+(-3*step)+'px)',offset:.25},
    {transform:'translateX('+(5*step)+'px) rotate('+(4*step)+'deg)',offset:.5},
    {transform:'none'},
  ], {duration:290,delay});
}

function react(seat, effect, eliminated, delay) {
  if (!seat || (!effect.damage && !effect.blocked && !effect.openingPrevented)) return;
  const hit = effect.damage > 0;
  const end = eliminated ? 'translateY(2px) rotate(-4deg)' : 'none';
  seat.portrait.animate([
    {transform:'none'},
    {transform:hit ? 'rotate(-8deg) translateY(3px)' : 'scale(.92)',offset:.35},
    {transform:end},
  ], {duration:eliminated ? 340 : 220,delay});
}

// The four named cards PR #209 illustrated carry their hero's own spell. Every other card that strikes a rival
// (the shared Shield Bash and Cheeky Swipe, and the named cards of the eight newer characters) uses the plain
// impact spark until it has its own drawing.
const signatureMotif = {lunge:'lantern', hammer:'brass', cushion:'cloud', pounce:'spore'};
export function motifFor(card) {
  const key = card?.key;
  if (typeof key !== 'string') return;
  if (Object.hasOwn(signatureMotif, key)) return signatureMotif[key];
  return ['rattle', 'jab'].includes(key) ? key : 'impact';
}

function showPlay(stage, event, next, delay) {
  const actor = stage.seats.get(event.playerId);
  if (!actor || !event.card) return;
  // A rival named on the play, or each side struck by a card that hits both neighbours.
  const struck = event.targetId ? [event.targetId]
    : event.card.icons?.sides ? (event.effects ?? []).filter(effect => effect.playerId !== event.playerId).map(effect => effect.playerId) : [];
  const name = motifFor(event.card);
  for (const id of struck) {
    const target = stage.seats.get(id);
    if (target && name && Object.hasOwn(motifs,name)) send(stage, name, actor, target, delay);
  }
  const after = struck.length ? delay + 250 : delay;
  for (const effect of event.effects ?? []) {
    const seat = stage.seats.get(effect.playerId);
    if (!seat) continue;
    const eliminated = event.eliminatedIds?.includes(effect.playerId);
    if (eliminated) burst(stage,'fallen',seat,after+85);
    else if (effect.damage || effect.blocked || effect.openingPrevented || effect.guarded) {
      burst(stage,effect.blocked || effect.openingPrevented || effect.guarded ? 'ward' : 'impact',seat,after);
    }
    react(seat,effect,eliminated,after);
    if (effect.shieldGained || effect.guardGained) burst(stage,'ward',seat,after);
    if (effect.healed) burst(stage,'heal',seat,after);
    if (effect.drawn) burst(stage,'draw',seat,after);
  }
  if (event.card.extraPlays && next.phase === 'playing' && next.currentPlayerId === event.playerId && next.playsRemaining > 0) {
    burst(stage,'chain',actor,after+155);
  }
}

function showStorm(stage, event, delay) {
  // A lap storm is simultaneous, even when the last survivors draw.
  for (const effect of event.effects ?? []) {
    const seat = stage.seats.get(effect.playerId);
    if (!seat || !effect.damage) continue;
    const eliminated = event.eliminatedIds?.includes(effect.playerId);
    burst(stage,'storm',seat,delay);
    if (eliminated) burst(stage,'fallen',seat,delay+170);
    react(seat,effect,eliminated,delay+60);
  }
}

/** Relic Riot's TV (public/relic-riot-view.js) calls this for an accepted revision only. */
export function animateRelicActions(stage, previous, next) {
  if (!stage.matches?.('.rr-tv')) return;
  const arena = stage.querySelector('.rr-arena, .rr-finale');
  if (!arena?.animate || arena.ownerDocument.hidden) return;
  const events = recentEvents(previous,next).filter(event => event.type === 'played' || event.type === 'storm');
  if (!events.length) return;
  const scene = makeStage(arena);
  if (!scene) return;
  events.forEach((event,i) => {
    if (event.type === 'storm') showStorm(scene,event,i*375);
    else showPlay(scene,event,next,i*375);
  });
  if (!scene.layer.childElementCount) scene.layer.remove();
}
