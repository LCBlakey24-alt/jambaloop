// The lobby's computer players control (phase 1, owner approval 13 December 2026), for the TV host and the
// captain's phone. `state.computers` comes from the server only for those two screens, in the lobby, and the
// server checks every add and remove again (computer-room.js). Plain buttons, so the Fire TV D-pad reaches them.
import { COMPUTER_AVATAR } from './room-avatars.js';

const levelName = level => ({ easy: 'Easy', medium: 'Medium', hard: 'Hard' })[level] ?? 'Medium';
// The games that seat computer players come from the server (computer-players.js computerModes).
const supportedNames = (info, modeName) => {
  const names = (info.modes ?? []).map(mode => modeName(mode) || mode);
  return names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0] ?? 'the games that support them';
};

const fillButton = info => info.canFill ? '<button type="button" class="button outline small" data-action="computer-fill">Fill with bots</button>' : '';

/** A robot face that room-avatars.js swaps for the robot picture. */
export const robotFace = (name, escape) => `<span class="player-avatar avatar-initial" aria-hidden="true" data-room-avatar="${COMPUTER_AVATAR}">${escape(Array.from(name)[0] ?? '?')}</span>`;

/**
 * The add buttons, and (on the phone, where there is no roster wall) each bot with Remove. Empty for a game
 * without bot support unless bots are waiting on the bench, when it says why they sit out.
 */
export function computerPlayersView(state, { escape, modeName = mode => mode, list = true, compact = false }) {
  const info = state?.phase === 'lobby' && !state.picker ? state.computers : undefined;
  if (!info) return '';
  if (compact) return compactView(info, escape);
  if (!info.supported) {
    return info.benched ? `<p class="computer-players-note" role="status">${info.benched === 1 ? 'The computer player sits' : `The ${info.benched} computer players sit`} out ${escape(modeName(state.mode) || 'this game')}. They come back for ${escape(supportedNames(info, modeName))}.</p>` : '';
  }
  const total = info.players.length + info.benched;
  const rows = list && info.players.length ? `<ul class="computer-players-list">${info.players.map(bot => `<li>${robotFace(bot.name, escape)}<span>${escape(bot.name)} <small class="computer-tag">Computer<span class="sr-only"> player</span> · ${levelName(bot.level)}</small></span>
    <button type="button" class="button outline small" data-action="computer-remove" data-player="${escape(bot.id)}" aria-label="Remove ${escape(bot.name)}, computer player">Remove</button></li>`).join('')}</ul>` : '';
  const add = info.canAdd ? `<div class="computer-add" role="group" aria-label="Add a computer player">${info.levels.map(level =>
    `<button type="button" class="button outline small" data-action="computer-add" data-level="${escape(level.id)}" aria-label="Add a computer player, ${escape(level.name)}">+ ${escape(level.name)}</button>`).join('')}${fillButton(info)}</div>`
    : `<p class="computer-full">${total >= info.limit ? `The room has its ${info.limit} computer players.` : 'No free seats for a computer player in this game.'}</p>`;
  return `<section class="computer-players" role="region" aria-label="Computer players">
    <p><strong>Computer players</strong> <span>${total ? `${total} of ${info.limit}` : 'Make up the numbers'} · never earn Game Night stars</span></p>
    ${rows}${add}</section>`;
}

/**
 * The TV's version: one line beside the "Players" heading, so it adds no height to a lobby that must fit the
 * screen without scrolling (scripts/host-lobby-fit-browser.mjs). Each bot's Remove is on its roster card.
 */
function compactView(info, escape) {
  if (!info.supported) {
    return info.benched ? `<p class="computer-players compact computer-players-note" role="status">${info.benched === 1 ? 'The computer player sits' : `${info.benched} computer players sit`} out this game</p>` : '';
  }
  const total = info.players.length + info.benched;
  if (!info.canAdd) return `<p class="computer-players compact computer-full">${total >= info.limit ? `${info.limit} of ${info.limit} computer players` : 'No seat for a computer player'}</p>`;
  return `<div class="computer-players compact computer-add" role="group" aria-label="Add a computer player. Computer players never earn Game Night stars.">
    <span class="computer-compact-label" aria-hidden="true">Add computer</span>${info.levels.map(level =>
    `<button type="button" class="button outline small" data-action="computer-add" data-level="${escape(level.id)}" aria-label="Add a computer player, ${escape(level.name)}" title="Computer players never earn Game Night stars">+ ${escape(level.name)}</button>`).join('')}${fillButton(info)}</div>`;
}

/** The Remove button in the corner of a bot's tile on the TV's roster wall (a × with a spoken label). */
export function computerRemoveButton(player, state, escape) {
  if (!player?.computer || !state?.computers?.supported) return '';
  return `<button type="button" class="computer-remove" data-action="computer-remove" data-player="${escape(player.id)}" aria-label="Remove ${escape(player.name)}, computer player" title="Remove"><span aria-hidden="true">×</span></button>`;
}
