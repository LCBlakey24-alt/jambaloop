// Hot Potato on the TV: everyone sits in a circle (their mascot, or an initial)
// and a pulsing, ticking potato sits in front of whoever holds it. When the
// holder answers correctly the server picks the next holder; the potato then
// arcs across the circle to them. Presentation only: the server decides who
// holds the potato, and only the holder's phone ever receives the question.

import { tileLabel, tileMarkup, tileName } from './race-symbols.js';

/**
 * How the circle is laid out at each size. `reach` is how far the seats stand above and below the middle (percent of
 * the ring's height): bigger seats stand closer in, so the name at the foot stays off the stage floor.
 */
const reach = { large: 34.5, medium: 37, small: 39, crowd: 39 };
export const ringSize = count => count > 20 ? 'crowd' : count <= 6 ? 'large' : count <= 12 ? 'medium' : 'small';

/** Seat centres (percent of the ring box), clockwise from the top. */
export function seatPositions(count, radiusX = 43, radiusY = 39) {
  return Array.from({ length: count }, (_, index) => {
    const angle = -Math.PI / 2 + index * 2 * Math.PI / Math.max(1, count);
    return { x: 50 + radiusX * Math.cos(angle), y: 50 + radiusY * Math.sin(angle), angle };
  });
}

/**
 * Where the potato rests, as CSS lengths: beside the holder's face, on the side nearer the middle, so it covers no
 * name. Round a fuller circle (eleven or more, with a smaller potato) the seats at the sides stand too close for
 * that, and it rests in front of the holder instead, towards the middle.
 */
export function potatoSpot(seat, count) {
  if (count > 10 && Math.abs(seat.x - 50) > 22) return { x: percent(50 + (seat.x - 50) * .6), y: percent(50 + (seat.y - 50) * (seat.y > 50 ? .62 : .5)) };
  const side = seat.x > 50.01 ? '-' : '+';
  const away = count > 12 ? 14 : count > 10 ? 16.5 : count > 6 ? 20.5 : 24.5;
  return { x: `calc(${percent(seat.x)} ${side} ${away}cqh)`, y: `calc(${percent(seat.y)} - ${count > 12 ? 5 : 2.6}cqh)` };
}

const percent = value => value.toFixed(2) + '%';

/**
 * Where a player stands in a potato match: fewest catches is first, and everyone on the same total shares the
 * place. Returns { place, shared, of } for the seat with this id, or undefined if they have no seat. A seat that
 * is only watching this match (away when it started) has no standing and is not counted against anyone.
 */
export function potatoStanding(seats, id) {
  seats = seats?.filter(entry => !entry.watching);
  const seat = seats?.find(entry => entry.id === id);
  if (!seat) return undefined;
  return { place: 1 + seats.filter(other => other.catches < seat.catches).length,
    shared: seats.some(other => other !== seat && other.catches === seat.catches), of: seats.length };
}

function ordinal(n) {
  if (n % 100 >= 11 && n % 100 <= 13) return n + 'th';
  return n + ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th');
}
/** "You’re joint 1st of 8": the phone's one line about the match so far. */
export function standingLine(standing) {
  if (!standing) return '';
  return `You’re ${standing.shared ? 'joint ' : ''}${ordinal(standing.place)} of ${standing.of}`;
}

// The illustrated film prop is decorative. Holder and countdown are live text.
export const potatoArt = '<img class="hot-potato-art" src="/live-art/spud-in-flight.webp" width="320" height="153" alt="" draggable="false">';

/** The circle of players with the potato in front of the current holder. */
export function potatoCircleView(party, escape, avatarView) {
  const seats = party.seats?.length ? party.seats : [party.holder];
  const crowded = seats.length > 20;
  const size = ringSize(seats.length);
  const positions = seatPositions(seats.length, 43, reach[size]);
  const holderIndex = Math.max(0, seats.findIndex(seat => seat.id === party.holder.id));
  const spot = potatoSpot(positions[holderIndex], seats.length);
  return `<div class="potato-ring" data-seats="${size}" style="--seat-count:${seats.length}">
    ${seats.map((seat, index) => `<div class="potato-seat${seat.id === party.holder.id ? ' is-holder' : ''}${seat.connected === false ? ' is-away' : ''}${seat.watching ? ' is-watching' : ''}" style="--x:${percent(positions[index].x)};--y:${percent(positions[index].y)}">
      ${!crowded || seat.id === party.holder.id ? avatarView(seat, escape) : ''}<span class="potato-seat-name">${escape(seat.name)}</span>${
        // In a match each seat carries its catches so far, so the standings stay on screen during play.
        party.match && !crowded && seat.catches ? `<b class="potato-seat-catches" aria-label="${seat.catches === 1 ? '1 catch' : seat.catches + ' catches'}">${seat.catches}</b>` : ''}</div>`).join('')}
    <div class="potato-centre">
      ${party.practice ? '' : '<div class="potato-stage-clock" aria-label="Time remaining"><span class="timer potato-timer" id="timer"></span></div>'}
      <h1>${escape(party.holder.name)} has the potato</h1>
      <p>${party.passes} successful ${party.passes === 1 ? 'pass' : 'passes'}${crowded ? ` · ${seats.length} players` : ''}${party.match ? ' · fewest catches wins' : ''}</p>
    </div>
    <div class="hot-potato"${seats.length > 10 ? ' data-small' : ''} data-potato-holder="${escape(party.holder.id)}" style="--x:${spot.x};--y:${spot.y}"><div class="hot-potato-pulse">${potatoArt}</div></div>
  </div>`;
}

/**
 * Find the symbol, on the holder's phone only: the symbol to look for, named and drawn, above a grid that has it once.
 * After a wrong tap the new grid stays covered until the server takes taps again (`frozenFor`, in milliseconds).
 */
export function potatoSymbolsView(party, escape) {
  const { target, tiles } = party.symbols;
  const frozen = party.frozenFor > 0;
  return `<div class="potato-question potato-find"${frozen ? ' data-frozen' : ''}>
    <h2 class="potato-find-target" aria-label="Find the ${escape(tileName(target))}"><span aria-hidden="true">Find the ${escape(tileLabel(target))}</span>${tileMarkup(target)}</h2>
    <div class="potato-find-board">
      <div class="potato-find-grid" data-size="${tiles.length}">${tiles.map((tile, index) =>
        `<button type="button" class="potato-tile" data-action="potato-answer" data-option="${index}" aria-label="${escape(tileName(tile))}"${frozen ? ' disabled' : ''}>${tileMarkup(tile)}</button>`).join('')}</div>
      ${frozen ? '<p class="potato-find-frozen" role="status"><strong>Wrong symbol!</strong> You still have the potato.</p>' : ''}
    </div></div>`;
}

/** Uncover the grid when the freeze ends. A keyboard player carries on from its first square. */
export function thawPotato(root, wait) {
  const find = root?.querySelector('.potato-find[data-frozen]');
  if (!find) return;
  setTimeout(() => {
    if (!find.isConnected) return;
    delete find.dataset.frozen;
    find.querySelector('.potato-find-frozen')?.remove();
    const tiles = [...find.querySelectorAll('.potato-tile')];
    for (const tile of tiles) tile.disabled = false;
    if (document.activeElement === document.body) tiles[0]?.focus({ preventScroll: true });
  }, Math.max(0, wait) + 60);
}

let last;
/**
 * After each render: if the holder changed, fly the potato from the old seat to
 * the new one in a high arc. Reduced motion simply shows it in its new place.
 */
export function animatePotato(root, key, reducedMotion) {
  const potato = root?.querySelector('.hot-potato');
  if (!potato) { last = undefined; return false; }
  const now = { key, id: potato.dataset.potatoHolder, x: potato.style.getPropertyValue('--x'), y: potato.style.getPropertyValue('--y') };
  const jumped = last && last.key === key && last.id !== now.id;
  if (jumped && !reducedMotion && potato.animate) {
    potato.animate([
      { left: last.x, top: last.y, transform: 'translate(-50%,-50%) scale(1) rotate(0deg)' },
      { offset: .5, transform: 'translate(-50%,-50%) translateY(-16cqh) scale(1.55) rotate(200deg)' },
      { left: now.x, top: now.y, transform: 'translate(-50%,-50%) scale(1) rotate(360deg)' },
    ], { duration: 720, easing: 'cubic-bezier(.33,.72,.38,1)' });
  }
  last = now;
  return Boolean(jumped);
}

/** Faster, redder pulsing as the shared countdown runs down (1 = full time). */
export function potatoHeat(root, fraction) {
  const ring = root?.querySelector('.potato-ring');
  if (!ring) return;
  const beat = .32 + .68 * Math.max(0, Math.min(1, fraction));
  ring.style.setProperty('--potato-beat', beat.toFixed(2) + 's');
  ring.style.setProperty('--potato-heat', (1 - fraction).toFixed(2));
}
