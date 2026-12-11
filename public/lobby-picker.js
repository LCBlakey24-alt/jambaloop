// Lobby-first hosting: the room opens on a carousel of every game. The
// captain swipes through it on their phone; the TV shows the same 3D shelf
// gliding in step and re-themes to the game in front. Playing a game closes
// the carousel and the TV introduces it.
import { marbleRaceCapacity } from './marble-preview/layout.js';
import { afterHoursModes, maximumPlayers } from './game-config.js';
import { capacityLabel, playlistGroupSize, queuedGameIssue } from './game-night.js';
import { carouselOffsets, wrapIndex, CAROUSEL_REACH } from './game-carousel.js';
import { homeLauncherModes, tileArt, launcherCopy, launcherTheme, launcherVariables } from './home-launcher.js';
import { modeStyle, modeVariables } from './mode-style.js';
import { avatarView, wallColumns } from './party-views.js';

const pickerModes = homeLauncherModes();
const ids = pickerModes.map(([id]) => id);
const info = id => pickerModes.find(([key]) => key === id);
const indexOf = id => Math.max(0, ids.indexOf(id));

const groupLabel = (mode, count) => mode === 'marble'
  ? count > marbleRaceCapacity ? `${marbleRaceCapacity} racing spots · other players watch` : `2–${marbleRaceCapacity} racers · TV + phones`
  : queuedGameIssue(mode, count) || capacityLabel(mode);
const tooMany = (mode, count) => mode !== 'marble' && count > maximumPlayers(mode);
const settingsLabel = mode => mode === 'marble' ? 'Race setup' : 'Game settings';

function chooseButton(mode, count) {
  return `<button type="button" class="button primary" data-action="picker-play" ${tooMany(mode, count) ? 'disabled' : ''}>Choose this game</button>`;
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
  const on = Boolean(state.afterHoursNight);
  if (!canDrive) return on ? '<p class="picker-night-on" role="note">After Hours 18+ is on tonight</p>' : '';
  return `<button type="button" class="button outline picker-night" data-action="after-hours-night" aria-pressed="${on}">
    <strong>After Hours 18+</strong><span>${on ? 'On · adults only' : 'Off · family prompts'}</span></button>`;
}

function centreInfo(id, escape, count, night) {
  const [, name, description] = info(id);
  return `<div class="picker-info" style="${launcherVariables(id)}">
    <p class="picker-kind">${launcherCopy(id).kind} · ${groupLabel(id, count)} · ${escape(launcherTheme(id).title)}</p>
    <h2 class="picker-name">${escape(name)}</h2><p class="picker-description">${escape(description)}</p>${nightNote(id, night)}</div>`;
}

/** The 3D shelf of game tiles, centred on `mode` (the TV and phones share it). */
function shelf(mode, count) {
  const centre = indexOf(mode);
  const offsets = carouselOffsets(ids.length, centre);
  return `<div class="carousel-track" data-centre="${mode}" data-players="${count}" aria-hidden="true">${ids.map((id, i) => {
    const distance = Math.abs(offsets[i]);
    return `<div class="carousel-card" data-mode="${id}" style="${launcherVariables(id)};--offset:${offsets[i]};--distance:${distance}"${i === centre ? ' aria-current="true"' : ''}${distance > CAROUSEL_REACH ? ' aria-hidden="true"' : ''}>${tileArt(id)}</div>`;
  }).join('')}</div>`;
}

/** The TV: a 3D shelf of tiles, the centred game's details, and how to join. */
export function pickerTv(state, { escape, canDrive }) {
  const captain = state.captainName ? escape(state.captainName) : 'The captain';
  const count = playlistGroupSize(state);
  return `<section class="lobby-picker" data-picker-tv data-night="${state.afterHoursNight ? 'on' : 'off'}">
    <div class="game-carousel picker-carousel"><div class="carousel-stage">
      ${canDrive ? '<button type="button" class="carousel-arrow" data-action="picker-step" data-direction="-1" aria-label="Previous game">‹</button>' : '<span></span>'}
      ${shelf(state.picker.mode, count)}
      ${canDrive ? '<button type="button" class="carousel-arrow" data-action="picker-step" data-direction="1" aria-label="Next game">›</button>' : '<span></span>'}
    </div></div>
    <div class="picker-footer">
      <div class="game-panel picker-join"><div class="eyebrow">JOIN ON YOUR PHONE</div><div class="room-code">${escape(state.code)}</div>
        ${state.qr ? `<img class="qr" src="${state.qr}" alt="QR code to join room ${escape(state.code)}">` : ''}</div>
      <div class="picker-centre" aria-live="polite">${centreInfo(state.picker.mode, escape, count, state.afterHoursNight)}</div>
      <div class="game-panel picker-room"><div class="eyebrow">IN THE ROOM · ${state.players.length || state.playerCount || 0}</div>
        <ul class="players face-wall is-strip" style="--cols:${Math.max(3, Math.min(9, (state.players ?? []).length))}">${(state.players ?? []).slice(0, 18).map(player => `<li>${avatarView(player, escape)}<span>${escape(player.name)}</span></li>`).join('')}${(state.players?.length ?? 0) > 18 ? `<li class="players-more">+${state.players.length - 18} more</li>` : ''}</ul>
        <p class="picker-hint">${state.playerCount ? `${captain} is choosing on their phone` : 'Waiting for players to join'}</p>
        ${canDrive ? `${chooseButton(state.picker.mode, count)}
        <span class="picker-room-actions"><button type="button" class="button outline" data-action="picker-settings">${settingsLabel(state.picker.mode)}</button>
        <button type="button" class="button outline" data-action="welcome-play">▶ Play the welcome</button></span>` : ''}
        ${nightSwitch(state, canDrive)}</div>
    </div></section>`;
}

const joinHost = state => { try { return new URL(state.joinUrl).host; } catch { return location.host; } };

/** The TV before the party starts: how to join, who is here, and the start button. */
export function gatherTv(state, { escape }) {
  const count = state.players?.length || state.playerCount || 0;
  const captain = state.captainName ? escape(state.captainName) : '';
  return `<section class="party-gather" data-gather-tv>
    <div class="gather-join"><div class="eyebrow">JOIN THE PARTY</div>
      <p class="gather-how">Scan with your phone camera, or go to <strong>${escape(joinHost(state))}</strong> and enter</p>
      <div class="room-code">${escape(state.code)}</div>
      ${state.qr ? `<img class="qr" src="${state.qr}" alt="QR code to join room ${escape(state.code)}">` : ''}</div>
    <div class="gather-room"><div class="eyebrow">IN THE ROOM · ${count}</div>
      <ul class="players gather-players face-wall" style="--cols:${wallColumns(Math.min((state.players ?? []).length, 48))}">${(state.players ?? []).slice(0, 48).map(player => `<li>${avatarView(player, escape)}<span>${escape(player.name)}</span></li>`).join('')}${(state.players?.length ?? 0) > 48 ? `<li class="players-more">+${state.players.length - 48} more</li>` : ''}</ul>
      ${count ? '' : '<p class="gather-empty">Waiting for the first player…</p>'}
      <div class="gather-actions"><button type="button" class="button primary gather-start" data-action="party-start" ${count ? '' : 'disabled'}>Everyone’s in · Start the party</button>
        <p class="picker-hint">${count ? `${captain || 'The captain'} can also start it from their phone` : 'The first player to join is the captain'}</p>
        <button type="button" class="gather-skip" data-action="party-skip">Skip the intro and go to the games</button></div>
    </div></section>`;
}

/** A phone before the party starts: you are in; the captain starts it. */
export function gatherPhone(state, { escape, canDrive }) {
  const captain = state.captainName ? escape(state.captainName) : 'The captain';
  const count = state.playerCount || state.players?.length || 1;
  return `<section class="game-panel gather-phone" data-gather-phone>
    <div class="lobby-eyebrow"><span class="eyebrow">ROOM ${escape(state.code)}</span>${canDrive ? '<span class="captain-tag">★ Captain</span>' : ''}</div>
    <h2 class="phone-welcome">${avatarView(state.player, escape)}<span>You’re in, ${escape(state.player?.name ?? '')}!</span></h2>
    <p class="gather-count" role="status">${count === 1 ? 'You are the first one here.' : `${count} players in the room.`}</p>
    ${canDrive ? `<p>You are the captain. When everyone has joined, start the party.</p>
      <div class="actions"><button type="button" class="button primary" data-action="party-start" style="grid-column:1 / -1">Everyone’s in · Start the party</button></div>
      <button type="button" class="gather-skip" data-action="party-skip">Skip the intro</button>`
      : `<p>Waiting for ${captain} to start the party. Watch the TV.</p>`}
    <div class="room-install-offer" data-install-slot hidden></div>
  </section>`;
}

/** Glide the shelf (TV or phone) to a game and re-theme the screen around it. */
export function movePicker(root, mode, escape, count) {
  const track = root.querySelector('.picker-carousel .carousel-track');
  if (!track) return false;
  if (track.dataset.centre === mode && track.dataset.players === String(count)) return true;
  track.dataset.centre = mode;
  track.dataset.players = String(count);
  const centre = indexOf(mode);
  const offsets = carouselOffsets(ids.length, centre);
  track.querySelectorAll('.carousel-card').forEach((card, i) => {
    const distance = Math.abs(offsets[i]);
    card.style.setProperty('--offset', offsets[i]);
    card.style.setProperty('--distance', distance);
    if (i === centre) card.setAttribute('aria-current', 'true'); else card.removeAttribute('aria-current');
    if (distance > CAROUSEL_REACH) card.setAttribute('aria-hidden', 'true'); else card.removeAttribute('aria-hidden');
  });
  const night = root.querySelector('[data-night]')?.dataset.night === 'on';
  const slot = root.querySelector('.picker-centre');
  if (slot) slot.innerHTML = centreInfo(mode, escape, count, night);
  const note = root.querySelector('[data-picker-phone] [data-night-note]');
  if (note) note.outerHTML = nightNote(mode, night);
  const name = root.querySelector('[data-picker-name]');
  if (name) name.textContent = info(mode)?.[1] ?? '';
  const fit = root.querySelector('[data-picker-players]');
  if (fit) fit.textContent = groupLabel(mode, count);
  const choose = root.querySelector('[data-action="picker-play"]');
  if (choose) choose.disabled = tooMany(mode, count);
  const settings = root.querySelector('[data-action="picker-settings"]');
  if (settings) settings.textContent = settingsLabel(mode);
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

/** A phone: the same 3D shelf as the TV. The captain swipes; others watch. */
export function pickerPhone(state, { escape, canDrive }) {
  const [, name] = info(state.picker.mode);
  const captain = state.captainName ? escape(state.captainName) : 'The captain';
  const count = playlistGroupSize(state);
  return `<section class="game-panel picker-phone" data-picker-phone ${canDrive ? 'data-driver' : ''} data-night="${state.afterHoursNight ? 'on' : 'off'}">
    <div class="eyebrow">${canDrive ? 'CHOOSE THE NEXT GAME' : 'GAME CAROUSEL'}</div>
    <p class="picker-hint">${canDrive ? 'Swipe left or right. The TV follows you.' : `${captain} is choosing. Watch the TV.`}</p>
    ${welcomePanel(state, canDrive)}
    <div class="game-carousel picker-carousel is-phone">${shelf(state.picker.mode, count)}</div>
    <p class="picker-phone-info" aria-live="polite"><strong class="picker-name" data-picker-name>${escape(name)}</strong><small data-picker-players>${groupLabel(state.picker.mode, count)}</small>${nightNote(state.picker.mode, state.afterHoursNight)}</p>
    ${canDrive ? `<div class="picker-controls"><button type="button" class="button outline" data-action="picker-step" data-direction="-1" aria-label="Previous game">‹</button>
      ${chooseButton(state.picker.mode, count)}
      <button type="button" class="button outline" data-action="picker-step" data-direction="1" aria-label="Next game">›</button>
      <button type="button" class="button outline picker-settings" data-action="picker-settings">${settingsLabel(state.picker.mode)}</button></div>` : ''}
    ${nightSwitch(state, canDrive)}
    <div class="room-install-offer" data-install-slot hidden></div>
  </section>`;
}

/** Thumb swipes on the shelf: one game per flick. */
export function bindPickerSwipe(root, onStep) {
  const track = root.querySelector('[data-picker-phone][data-driver] .carousel-track, [data-picker-tv] .carousel-track');
  if (!track || track.dataset.swipe) return;
  track.dataset.swipe = 'on';
  let gesture;
  track.addEventListener('pointerdown', event => {
    if (gesture || event.isPrimary === false || event.button !== 0) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
    // Keep a mouse/pen flick when it ends outside the shelf. Touch browsers
    // capture implicitly, but other pointers otherwise lose their pointerup.
    track.setPointerCapture?.(event.pointerId);
  }, { passive: true });
  const cancel = event => {
    if (gesture?.id === event.pointerId) gesture = undefined;
  };
  track.addEventListener('pointerup', event => {
    if (gesture?.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    gesture = undefined;
    if (track.hasPointerCapture?.(event.pointerId)) track.releasePointerCapture(event.pointerId);
    if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)) onStep(dx < 0 ? 1 : -1);
  });
  track.addEventListener('pointercancel', cancel);
  track.addEventListener('lostpointercapture', event => {
    // A child can lose its implicit touch capture when the shelf takes over.
    if (event.target === track) cancel(event);
  });
}

/** On phones while Max and Poppy are on: the captain can skip or choose. */
function welcomePanel(state, canDrive) {
  if (!state.welcome) return '';
  const body = state.welcome === 'asking'
    ? canDrive ? `<p>Everyone here has played before. Watch the intro again?</p>
      <div class="actions"><button type="button" class="button outline" data-action="welcome-tour">▶ Play the intro</button>
      <button type="button" class="button primary" data-action="welcome-skip">Skip, let's play</button></div>`
      : '<p>The captain is deciding whether to replay the intro.</p>'
    : state.welcome === 'playing'
      ? canDrive ? `<p>Max and Poppy are saying hello on the TV.</p>
        <div class="actions"><button type="button" class="button primary" data-action="welcome-skip" style="grid-column:1 / -1">Skip intro</button></div>`
        : '<p>Watch the TV: Max and Poppy are saying hello.</p>'
      : '<p>Off we go!</p>';
  return `<div class="picker-welcome" role="status">${body}</div>`;
}

export const stepMode = (mode, direction) => ids[wrapIndex(indexOf(mode) + direction, ids.length)];
