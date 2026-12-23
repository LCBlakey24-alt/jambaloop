// Lobby-first hosting: the room opens on a choice of every game. The TV and the captain's phone show all the games at
// once; tapping one lights it on both. Choosing a game closes it.
import { isComingSoon, marbleRaceCapacity, afterHoursModes, maximumPlayers, sharedSeats, DEFAULT_OFFER_RULES, resolvedOfferFormat } from './game-config.js';
import { capacityLabel, playlistGroupSize, queuedGameIssue, queuedSettings } from './game-night.js';
import { homeLauncherModes, tileArt, launcherCopy, launcherTheme, launcherVariables } from './home-launcher.js';
import { loopSays } from './loop.js';
import { modeStyle, modeVariables } from './mode-style.js';
import { avatarView, wallColumns } from './party-views.js';

const pickerModes = homeLauncherModes();
const ids = pickerModes.map(([id]) => id);
const info = id => pickerModes.find(([key]) => key === id);

// Describe what choosing the centred game will actually do for the people here.
export function groupLabel(mode, count) {
  if (isComingSoon(mode)) return 'Coming Soon';
  if (mode === 'marble') return count > marbleRaceCapacity
    ? `${marbleRaceCapacity} racing spots · other players watch` : `2–${marbleRaceCapacity} racers · TV + phones`;
  const issue = queuedGameIssue(mode, count);
  if (issue) return issue;
  const seats = sharedSeats(mode, count);
  if (seats) return `${count} players · ${seats} ${mode === 'slamdeck' ? 'stables' : 'crews'}`;
  if (mode === 'offer' && resolvedOfferFormat(DEFAULT_OFFER_RULES, count) === 'teams') {
    return `${count} players · ${DEFAULT_OFFER_RULES.teams} teams`;
  }
  if (mode === 'strike' && queuedSettings(mode, undefined, count).strikeMode === 'storm') {
    return `${count} players · Pin Storm`;
  }
  return capacityLabel(mode, count);
}

/** Why this group cannot play it as it stands ("Needs 3 players", "Coming Soon"), or nothing. */
const groupIssue = (mode, count) => mode === 'marble' ? '' : queuedGameIssue(mode, count) || '';
const tooMany = (mode, count) => mode !== 'marble' && count > maximumPlayers(mode);
const isUnselectable = (mode, count) => isComingSoon(mode) || tooMany(mode, count);
const chooseLabel = mode => isComingSoon(mode) ? 'Coming Soon' : 'Choose this game';

// Choosing a game opens its settings page, so a second "Game settings" button would only repeat it. Marble Race has
// its own room to set up in.
const settingsButton = mode => `<button type="button" class="button outline" data-action="picker-settings"${mode === 'marble' ? '' : ' hidden'}${isComingSoon(mode) ? ' disabled' : ''}>Race setup</button>`;

/** The line under the shelf: who is choosing, or that they are now on a game's settings. */
function pickerHint(state, usual, me, escape) {
  const setting = settingUpLine(state, me);
  return `<p class="picker-hint${setting ? ' is-setting-up' : ''}" data-setting-up data-usual="${usual}" role="status">${setting ? escape(setting) : usual}</p>`;
}

function chooseButton(mode, count) {
  return `<button type="button" class="button primary" data-action="picker-play" ${isUnselectable(mode, count) ? 'disabled' : ''}>${chooseLabel(mode)}</button>`;
}

/**
 * With After Hours on for the night, what the centred game will do: its grown-up prompts, or (for quizzes,
 * Bloodmoon and the rest) play exactly as normal.
 */
export function nightNote(mode, night) {
  if (!night) return '';
  return afterHoursModes.includes(mode)
    ? '<small class="picker-night-note is-adult" data-night-note>Plays with After Hours 18+ prompts</small>'
    : '<small class="picker-night-note" data-night-note>No After Hours version · plays as normal</small>';
}

/** The night's After Hours switch (adults only). The TV and the captain flip it; everyone else sees whether it is on. */
function nightSwitch(state, canDrive) {
  // Nothing to switch on while every game with After Hours prompts is Coming Soon.
  if (afterHoursModes.every(isComingSoon)) return '';
  const on = Boolean(state.afterHoursNight);
  if (!canDrive) return on ? '<p class="picker-night-on" role="note">After Hours 18+ is on tonight</p>' : '';
  return `<button type="button" class="button outline picker-night" data-action="after-hours-night" aria-pressed="${on}">
    <strong>After Hours 18+</strong><span>${on ? 'On · adults only' : 'Off · family prompts'}</span></button>`;
}

function centreInfo(id, escape, count, night) {
  const [, name, description] = info(id);
  return `<div class="picker-info" style="${launcherVariables(id)}">
    <p class="picker-kind">${launcherCopy(id).kind} · ${groupLabel(id, count)} · ${escape(launcherTheme(id).title)}</p>
    <h2 class="picker-name">${escape(name)}</h2><p class="picker-description">${escape(description)}</p>
    ${groupIssue(id, count) ? `<p class="picker-issue">${escape(groupIssue(id, count))}</p>` : ''}${nightNote(id, night)}</div>`;
}

// The picker has space for one row. Keep the captain visible and reserve the last cell for overflow.
function roomFaces(state, escape, strip = false) {
  const players = state.players ?? [];
  const max = strip ? 5 : 48;
  const total = Math.max(state.playerCount ?? 0, players.length);
  const shown = players.slice(0, total > max ? max - 1 : max);
  const captain = players.find(p => p.id && p.id === state.captainId);
  if (captain && !shown.includes(captain)) shown[0] = captain;
  const rest = total - shown.length;
  const cols = strip ? Math.min(max, Math.max(3, total)) : wallColumns(Math.min(max, total));
  return `<ul class="players face-wall ${strip ? 'is-strip' : 'gather-players'}" data-density="${strip ? 'strip' : total > 36 ? 'full' : total > 12 ? 'crowd' : 'room'}" style="--cols:${cols}">${shown.map(player => {
    const leader = player === captain;
    const away = player.connected === false;
    return `<li data-connected="${!away}"${leader ? ' data-room-captain' : ''}>
      ${avatarView(player, escape)}<span>${escape(player.name)}</span>
      ${leader || away ? `<i aria-label="${away ? 'Reconnecting' : 'Captain'}" role="img">${away ? '…' : '★'}</i>` : ''}
    </li>`;
  }).join('')}${rest > 0 ? `<li class="players-more" aria-label="${rest} more players">+${rest}</li>` : ''}</ul>`;
}

const playable = ids.filter(id => !isComingSoon(id)), waiting = ids.length - playable.length;
const tileLabel = (mode, count) => `${info(mode)[1]}. ${groupLabel(mode, count)}. Choose this game.`;

/**
 * Every game that can be played, as tiles in `cols` columns, with the rest counted in what is left of the last row.
 * A phone held sideways has little height, so there the wall takes a column more and a row less.
 */
function pickerWall(chosen, count, canDrive, escape, cols) {
  const spare = (cols - playable.length % cols) % cols, wide = cols + 1, spareWide = (wide - playable.length % wide) % wide;
  return `<div class="picker-wall" data-centre="${chosen}" data-players="${count}" data-cols="${cols}" style="--cols:${cols};--rows:${Math.ceil(playable.length / cols)};--cols-wide:${wide};--rows-wide:${Math.ceil(playable.length / wide)}" role="group" aria-label="Choose a game">
      ${playable.map(id => `<button type="button" class="picker-tile" data-action="picker-tile" data-mode="${id}" style="${launcherVariables(id)}"
        aria-current="${id === chosen}" aria-label="${escape(tileLabel(id, count))}"${groupIssue(id, count) ? ' data-short' : ''}${canDrive ? '' : ' disabled'}>${tileArt(id)}</button>`).join('')}
      ${waiting && (spare || spareWide) ? `<p class="picker-soon" data-spare="${spare}" data-spare-wide="${spareWide}" style="--spare:${spare || 1};--spare-wide:${spareWide || 1}"><strong>${waiting}</strong> more games coming soon</p>` : ''}
    </div>`;
}

/**
 * The TV: every game that can be played, on one screen with nothing to page through (owner, 23 December 2026). The
 * highlighted one is described underneath, beside who is here and how to join. Choosing a tile opens its settings.
 */
export function pickerTv(state, { escape, canDrive }) {
  const captain = state.captainName ? escape(state.captainName) : 'The captain';
  const count = playlistGroupSize(state), chosen = state.picker.mode;
  return `<section class="lobby-picker" data-picker-tv data-night="${state.afterHoursNight ? 'on' : 'off'}">
    ${pickerWall(chosen, count, canDrive, escape, playable.length > 18 ? 9 : 6)}
    <div class="picker-footer">
      <div class="picker-centre" aria-live="polite">${centreInfo(chosen, escape, count, state.afterHoursNight)}</div>
      <div class="picker-act">${canDrive ? `${chooseButton(chosen, count)}${settingsButton(chosen)}` : ''}${nightSwitch(state, canDrive)}</div>
      ${pickerHint(state, state.playerCount ? `${captain} can choose on their phone` : 'Waiting for players to join', 'tv', escape)}
      <div class="picker-room" role="group" aria-label="In the room">${roomFaces(state, escape, true)}</div>
      <div class="picker-join"><div><div class="eyebrow">ROOM CODE</div><div class="room-code">${escape(state.code)}</div></div>
        ${state.qr ? `<img class="qr" src="${state.qr}" alt="QR code to join room ${escape(state.code)}">` : ''}</div>
    </div></section>`;
}

const joinHost = state => { try { return new URL(state.joinUrl).host; } catch { return location.host; } };

// Loop greets the first person to look at the TV and tells them how to get in.
const waitingLines = [{ text: 'Hi, I’m Loop!', mood: 'hello' }, { text: 'Point your phone’s camera at the code to join.', mood: 'hello' }, { text: 'First one in is the captain!', mood: 'happy' }];

/** The TV before the party starts: how to join, who is here, and the start button. */
export function gatherTv(state, { escape }) {
  const count = state.players?.length || state.playerCount || 0;
  const captain = state.captainName ? escape(state.captainName) : '';
  return `<section class="party-gather" data-gather-tv>
    <div class="gather-join">
      <div class="eyebrow">${state.qr ? 'SCAN TO JOIN' : 'JOIN ON YOUR PHONE'}</div>
      ${state.qr ? `<img class="qr" src="${state.qr}" alt="QR code to join room ${escape(state.code)}">` : ''}
      <p class="gather-how">${state.qr ? 'Or go to' : 'Go to'} <strong>${escape(joinHost(state))}</strong> and enter the room code</p>
      <div class="room-code">${escape(state.code)}</div>
    </div>
    <div class="gather-room">
      <div class="eyebrow" role="status">IN THE ROOM · ${count}</div>
      ${count ? roomFaces(state, escape) : `<div class="gather-empty">${loopSays(waitingLines, { escape })}</div>`}
      <div class="gather-actions"><button type="button" class="button primary gather-start" data-action="party-start" ${count ? '' : 'disabled'}>Everyone’s in · Start the party</button>
        <p class="picker-hint">${count ? `${captain || 'The captain'} can also start it from their phone` : 'The first player to join is the captain'}</p></div>
    </div></section>`;
}

/** A phone before the party starts: you are in; the captain starts it. */
export function gatherPhone(state, { escape, canDrive }) {
  const captain = state.captainName ? escape(state.captainName) : 'The captain';
  const count = state.playerCount || state.players?.length || 1;
  return `<section class="game-panel gather-phone" data-gather-phone>
    <div class="lobby-eyebrow"><span class="eyebrow">ROOM ${escape(state.code)}</span>${canDrive ? '<span class="captain-tag">★ Captain</span>' : ''}</div>
    <div class="gather-ticket">
      ${avatarView(state.player, escape)}
      <h2 class="phone-welcome">You’re in, ${escape(state.player?.name ?? '')}!</h2>
      <p class="gather-count" role="status">${count === 1 ? 'You’re first to join' : `${count} players in the room`}</p>
    </div>
    <p class="gather-next">${canDrive ? 'When everyone’s here, start the party. You’ll pick the game.' : `Watch the TV. ${captain} will start the party.`}</p>
    ${canDrive ? `<div class="actions"><button type="button" class="button primary" data-action="party-start">Start the party</button></div>` : ''}
    <div class="room-install-offer" data-install-slot hidden></div>
  </section>`;
}

/** Glide the shelf (TV or phone) to a game and re-theme the screen around it. */
export function movePicker(root, mode, escape, count) {
  const wall = root.querySelector('.picker-wall'), track = wall ?? root.querySelector('.picker-now');
  if (!track) return false;
  if (track.dataset.centre === mode && track.dataset.players === String(count)) return true;
  track.dataset.centre = mode;
  track.dataset.players = String(count);
  if (wall) {
    // The remote's highlight follows the game being shown, so OK always chooses the one everybody is looking at.
    const held = wall.contains(document.activeElement);
    for (const tile of wall.querySelectorAll('.picker-tile')) {
      const shown = tile.dataset.mode === mode;
      tile.setAttribute('aria-current', String(shown));
      tile.toggleAttribute('data-short', Boolean(groupIssue(tile.dataset.mode, count)));
      if (shown && held && tile !== document.activeElement) tile.focus({ preventScroll: true });
    }
  } else track.innerHTML = nowTile(mode);
  const night = root.querySelector('[data-night]')?.dataset.night === 'on';
  const slot = root.querySelector('.picker-centre');
  if (slot) slot.innerHTML = centreInfo(mode, escape, count, night);
  const choose = root.querySelector('[data-action="picker-play"]');
  if (choose) { choose.disabled = isUnselectable(mode, count); choose.textContent = chooseLabel(mode); }
  const settings = root.querySelector('[data-action="picker-settings"]');
  if (settings) { settings.disabled = isComingSoon(mode); settings.hidden = mode !== 'marble'; }
  themeTo(root, mode);
  return true;
}

/** Wear the browsed game's identity on the whole screen while picking. */
export function themeTo(root, mode) {
  const view = root.querySelector('.game');
  if (!view || view.dataset.mode === mode) return;
  view.dataset.mode = mode;
  const backdrop = view.querySelector('.scene-backdrop');
  if (backdrop) backdrop.dataset.motif = modeStyle(mode).motif;
  view.setAttribute('style', mode === 'marble' ? launcherVariables(mode) : modeVariables(mode));
}

/**
 * The phone (owner, 23 December 2026: "how would the selection look on your phone"). The captain has the TV's own wall
 * under their thumb: a tap lights a game on both screens and says what it is, and one large button chooses it. Every
 * other phone shows the game being looked at and who is choosing. Nothing scrolls.
 */
export function pickerPhone(state, { escape, canDrive }) {
  const mode = state.picker.mode, count = playlistGroupSize(state);
  const captain = state.captainName ? escape(state.captainName) : 'The captain';
  return `<section class="picker-phone" data-picker-phone ${canDrive ? 'data-driver' : ''} data-night="${state.afterHoursNight ? 'on' : 'off'}">
    ${canDrive ? pickerWall(mode, count, true, escape, playable.length > 24 ? 5 : 4)
      : `<div class="picker-now" data-centre="${mode}" data-players="${count}">${nowTile(mode)}</div>`}
    <div class="picker-foot">
      <div class="picker-centre" aria-live="polite">${centreInfo(mode, escape, count, state.afterHoursNight)}</div>
      ${pickerHint(state, canDrive ? '' : `${captain} is choosing the game`, canDrive ? 'captain' : undefined, escape)}
      ${canDrive ? `<div class="picker-act">${chooseButton(mode, count)}${settingsButton(mode)}</div>` : ''}${nightSwitch(state, canDrive)}
    </div>
    <div class="room-install-offer" data-install-slot hidden></div>
  </section>`;
}
const nowTile = mode => `<div class="picker-tile" data-mode="${mode}" aria-current="true" style="${launcherVariables(mode)}">${tileArt(mode)}</div>`;

// While a settings page is open (settings-page.js): what the other screens say, and when the page has to close.

/** The line each screen shows while someone has the page open. `me` is 'tv', 'captain' or undefined (another player). */
export function settingUpLine(state, me) {
  const by = state?.settingUp?.by;
  if (!by || by === me) return '';
  return by === 'tv' ? 'The settings are being chosen on the TV' : `${state.captainName || 'The captain'} is choosing the settings`;
}

// What the room had when the page opened. Someone joining, or a seat being freed, does not close the page.
const chosenFields = ['game', 'mode', 'category', 'total', 'seconds', 'format', 'difficulty', 'questionDifficulty', 'theme', 'playStyle',
  'teamCount', 'boardLength', 'afterDark', 'afterHoursNight', 'quizTitle', 'potatoSeconds', 'scoreInterval', 'phaseTimers', 'scoring'];
export const settingsSnapshot = state => JSON.stringify([Boolean(state.picker), ...chosenFields.map(field => state[field])]);

/** Why an open page can no longer be used, in one short line; '' while it still can. */
export function pageClosedNote(page, next, { host }) {
  if (next.phase !== 'lobby') return 'The game has started, so the settings page has closed.';
  if (!host && !next.isCaptain) return `${next.captainName || 'Someone else'} is the captain now, so your settings page has closed. Nothing was changed.`;
  if (settingsSnapshot(next) !== page.snapshot) return `The game was changed ${host ? 'by the captain' : 'on another screen'}, so this settings page has closed.`;
  return '';
}

/** A short line that stays for a few seconds over whatever screen comes next. */
export function showSettingsNote(text) {
  document.querySelector('.settings-closed-note')?.remove();
  const note = document.createElement('button');
  note.type = 'button';
  note.className = 'settings-closed-note';
  note.setAttribute('role', 'status');
  note.textContent = text;
  note.addEventListener('click', () => note.remove());
  document.body.append(note);
  setTimeout(() => note.remove(), 9000);
}

/** Write (or clear) the "Alex is choosing the settings" line on this screen without redrawing it. */
export function paintSettingUp(root, state, me) {
  const slot = root.querySelector('[data-setting-up]');
  if (!slot) return;
  const line = settingUpLine(state, me);
  const text = line || slot.dataset.usual || '';
  if (slot.textContent !== text) slot.textContent = text;
  slot.classList.toggle('is-setting-up', Boolean(line));
  slot.hidden = !text;
}
