// "Were you already playing?" (owner, 23 December 2026). Somebody who dropped out types the room code again, or scans
// it, and is shown who is away: one tap on their own name gives them their seat back, with its score and everything
// else. The server decides who is listed and who gets the seat (seat-rejoin.js); this only draws the choice.
import { assetUrl } from './asset-url.js';
import { isMascot, mascotUrl } from './mascots.js';

/** Names to a page, so the whole choice fits a small phone without scrolling. */
export const seatsPerPage = 8;

const words = {
  // Straight after the code: people whose phones have gone.
  away: ({ seats }) => seats.length ? ['Were you already playing?', 'Tap your name to carry on.', 'I’m new here'] : ['Join as a new player', '', 'Join as new'],
  // They typed the name of somebody whose phone has gone.
  name: ({ seats }) => [`Is this you, ${seats[0]?.name}?`, 'You can carry on where you left off.', 'No, pick another name'],
  // This phone's own seat was carried on from another one.
  moved: ({ seats }) => ['You carried on from another phone', seats.length ? 'To play on this phone too, pick somebody who dropped out or join as new.' : 'To play on this phone too, join as new.', 'Join as new'],
};

/**
 * @param {{seats: Array<{id: string, name: string, mascot?: string}>, reason?: 'away'|'name'|'moved', page?: number, error?: string}} choice
 */
export function rejoinView({ seats = [], reason = 'away', page = 0, error = '' }, { escape }) {
  const [title, lead, fresh] = (words[reason] ?? words.away)({ seats });
  const pages = Math.max(1, Math.ceil(seats.length / seatsPerPage));
  const shown = seats.slice((page % pages) * seatsPerPage, (page % pages + 1) * seatsPerPage);
  return `<div class="rejoin" data-reason="${escape(reason)}"><h2 id="dialog-title" tabindex="-1">${escape(title)}</h2>
    ${lead ? `<p>${lead}</p>` : ''}
    ${shown.length ? `<div class="rejoin-seats${shown.length > 3 ? ' is-many' : ''}">${shown.map(seat => `<button type="button" class="button outline rejoin-seat" data-action="rejoin-pick" data-player="${escape(seat.id)}">
      ${isMascot(seat.mascot) ? `<img src="${assetUrl(mascotUrl(seat.mascot))}" alt="" width="52" height="52">` : ''}<strong${seat.name.length > 9 ? ' class="is-long"' : ''}>${escape(seat.name)}</strong></button>`).join('')}</div>` : ''}
    <p class="error" role="alert">${escape(error)}</p>
    <div class="rejoin-other">${pages > 1 ? '<button type="button" class="button outline" data-action="rejoin-more">More names</button>' : ''}
      <button type="button" class="button ${shown.length ? 'outline' : 'primary'}" data-action="rejoin-new">${fresh}</button></div></div>`;
}
