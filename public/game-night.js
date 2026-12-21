import {assetUrl} from './asset-url.js';
import {modes, questionCounts} from './game-config.js';
import {
  cupMaxGames, cupModes, cupModeName, cupPresets, nightEntryCapacity, nightEntryIssue, nightEntryMode, nightPaces, nightPaceHelp,
  nightSettingsSummary, playlistLimit, queuedSettings,
} from './night-settings.js';
export {cupMaxGames, playlistLimit, queuedSettings} from './night-settings.js';

export const gameNightPresets = {
  15: ['rare', 'samepage', 'potato'],
  30: ['classic', 'spotlight', 'topanswers', 'samepage', 'brain'],
  60: ['classic', 'rare', 'spotlight', 'board', 'samepage', 'brain', 'topanswers', 'punchline', 'tracks', 'potato', 'quizrace', 'showdown'],
};

const modesById = new Map(modes.map(mode => [mode[0], mode]));
const unavailableName = 'Unavailable game';
const presetNames = {15: 'Quick mix', 30: 'Variety mix', 60: 'Full lineup'};
const presetAlternatives = ['soclose', 'moreless', 'classic', 'quizrace', 'dontlook', 'wheel', 'catchup', 'knockout', 'dice'];

export const capacityLabel = nightEntryCapacity;
export const queuedGameIssue = nightEntryIssue;

export function presetLineup(preset, players = 0) {
  const preferred = gameNightPresets[preset];
  if (!preferred) return [];
  const candidates = new Set([...preferred, ...presetAlternatives, ...modes.map(([id]) => id)]);
  return [...candidates].filter(id => !queuedGameIssue(id, players)).slice(0, preferred.length);
}

// Draw without replacement. Prefer unplayed shows, then older picks. Leave the
// current game for the explicit replay action, even in a small eligible pool.
export function surpriseLineup(players, currentMode, recent = [], random = Math.random) {
  const candidates = modes.map(([id]) => id).filter(id => id !== currentMode && !queuedGameIssue(id, players));
  const history = recent.map(nightEntryMode);
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  return candidates.sort((a,b) => history.lastIndexOf(a) - history.lastIndexOf(b)).slice(0,5);
}

export const playlistGroupSize = state => (state?.playerCount ?? 0) + (state?.waitingCount ?? 0);

/**
 * Settings for a game chosen in a party: the quick-switch defaults, but quiz
 * games start on the standard bank with every question type and ten rounds.
 */
export function partySettings(mode, theme) {
  const quick = queuedSettings(mode, theme);
  if (!['classic', 'dice', 'knockout', 'wheel', 'board'].includes(mode)) return quick;
  const counts = questionCounts(mode, 'mixed', quick.category);
  return { ...quick, format: 'mixed', difficulty: 'standard', count: counts.includes(10) ? 10 : quick.count };
}

export function replayButtons(state, icons) {
  if (state.cup?.status === 'active') return '';
  return `${state.night.queue.length ? '' : `<button class="button primary" data-action="quick-replay">${icons('rotate-ccw')} Replay this game</button>`}
    <button class="button ${state.night.queue.length ? 'primary' : 'outline'}" data-action="choose-game">${icons('layout-grid')} Choose another game</button>
    <button class="button outline" data-action="again">Change settings</button>`;
}

// A podium can have several first places. Keep the server’s ranking (including
// its wins tie-break), even when the compact footer only lists five people.
export function nightLeaders(standings = []) {
  const first = standings.filter(person => person.rank === 1 && person.stars > 0);
  if (!first.length) return null;
  const {stars, wins} = first[0];
  return {
    shared: first.length > 1,
    title: first.length > 2 ? `${first.length} players tied` : first.map(person => person.name).join(' & '),
    detail: `${stars} ${stars === 1 ? 'star' : 'stars'} · ${wins} ${wins === 1 ? 'win' : 'wins'}${first.length > 1 ? ' each' : ''}`,
  };
}

// Original flat enamel cup. The geometry is fixed and can be repeated without IDs.
export const nightCup = `<svg class="night-cup" viewBox="0 0 72 72" aria-hidden="true" focusable="false">
  <g stroke="#291847" stroke-width="2.5" stroke-linejoin="round">
    <path fill="#ee9b26" fill-rule="evenodd" d="M20 14H5Q5 38 25 38L23 32Q13 32 12 20H21ZM52 14H67Q67 38 47 38L49 32Q59 32 60 20H51Z"/>
    <path fill="#ef9e24" d="M32 40Q34 52 24 54V59H48V54Q38 52 40 40Z"/>
    <path fill="#ffcf50" d="M17 12H55C55 54 17 54 17 12Z"/>
    <path fill="#ef9922" stroke="none" d="M48 14H53C53 37 42 43 34 42Q47 37 48 14Z"/>
    <path fill="#fff3ac" stroke="none" d="M20 14H26Q25 28 31 37Q21 33 20 14Z"/>
    <rect x="14" y="8" width="44" height="7" rx="3" fill="#ffe582"/>
    <path fill="#7e54e9" d="M20 57H52L55 66H17Z"/>
    <path fill="#34224f" stroke="none" d="M36 17L39 23L46 24L41 29L42 36L36 33L30 36L31 29L26 24L33 23Z"/>
    <path stroke="#65f3db" stroke-linecap="round" d="M26 62H46"/>
  </g>
</svg>`;

export function gameNightView(state, { canControl, escape, icons, host = false }) {
  const { queue, played, standings = [], entries = [], pace = 'game' } = state.night;
  const hasRecap = Boolean(state.night.completed || state.night.results?.length);
  if (!queue.length && !played && !hasRecap && !canControl) return '';
  const finished = state.phase === 'finished';
  const nameOf = mode => modesById.get(mode)?.[1] ?? unavailableName;
  const upcoming = entries[0]?.mode === queue[0] ? entries[0] : queue[0];
  const upcomingMode = nightEntryMode(upcoming);
  const complete = finished && !queue.length && played > 0;
  const leaders = host && complete && state.night.completed > 1 ? nightLeaders(standings) : null;
  const title = queue.length ? escape(nameOf(upcomingMode)) : leaders ? escape(leaders.title)
    : complete ? 'Your lineup is complete' : played ? 'No more games queued' : 'Plan the next game';
  const upcomingIssue = queue.length ? queuedGameIssue(upcoming, playlistGroupSize(state)) : '';
  let help = played ? `${played} queued ${played === 1 ? 'game' : 'games'} loaded in this room` : 'Queue games and keep everyone in this room.';
  if (leaders) help = escape(leaders.detail);
  if (queue.length) {
    if (!modesById.has(upcomingMode)) help = 'Remove this game from the lineup to continue.';
    else help = upcomingIssue ? `${upcomingIssue} · Edit the lineup or change the group size.` : `${capacityLabel(upcoming)} · Same room and phones`;
  }
  const icon = modesById.get(upcomingMode)?.[3] ?? 'list-start';
  const poster = host && modesById.has(upcomingMode) ? assetUrl(`/covers/${upcomingMode}-small.webp`) : '';
  const badge = leaders ? nightCup : poster
    ? `<img class="night-cover" alt="" decoding="async" src="${escape(poster)}">` : icons(icon);
  const label = queue.length ? 'UP NEXT' : leaders ? (leaders.shared ? 'GAME NIGHT · JOINT FIRST' : 'GAME NIGHT WINNER') : 'GAME NIGHT';
  return `<section class="game-panel night-panel"${leaders ? ' data-night-champions' : ''}>
    <div class="night-main"><span class="night-icon">${badge}</span><div>
      <div class="eyebrow">${label}</div><h2>${title}</h2><p>${help}</p>
      ${queue.length && modesById.has(upcomingMode) ? `<small class="night-settings-summary">${escape(nightSettingsSummary(upcoming, pace))}</small>` : ''}
    </div></div>
    ${queue.length > 1 ? `<ol class="night-preview" aria-label="Later games">${queue.slice(1).map(id => `<li>${escape(nameOf(id))}</li>`).join('')}</ol>` : ''}
    ${standings.length ? `<div class="night-standings"><div><span class="eyebrow">GAME NIGHT STANDINGS</span><small>3 / 2 / 1 stars for a podium place · ties share stars</small></div>
      <ol>${standings.slice(0, 5).map((player, index) => `<li${player.rank === 1 && player.stars > 0 ? ' data-night-first' : ''}><b>${player.rank ?? index + 1}</b><span>${escape(player.name)}</span><strong>${player.stars} ★</strong><small>${player.wins} ${player.wins === 1 ? 'win' : 'wins'}</small></li>`).join('')}</ol></div>` : ''}
    ${canControl || hasRecap ? `<div class="actions">
      ${canControl && finished && queue.length ? `<button class="button primary" data-action="night-next" ${upcomingIssue ? 'disabled' : ''}>Load next game ${icons('arrow-right')}</button>` : ''}
      ${canControl ? `<button class="button outline small" data-action="night">${icons('list-ordered')} ${queue.length ? 'Edit playlist' : 'Build a playlist'}</button>` : ''}
      ${hasRecap ? `<button class="button outline small" data-action="night-recap">${icons('trophy')} View recap</button>` : ''}
    </div>` : ''}</section>`;
}

// Without a roster the host can plan ahead. Once phones join, every control
// uses the start requirements for the actual queued game settings.
export function playlistEditor(queue, escape, icons, players = 0, {pace = 'game', currentMode, canAddCurrent = false} = {}) {
  const issues = new Map(modes.map(([id]) => [id, queuedGameIssue(id, players)]));
  const anyAvailable = [...issues.values()].some(issue => !issue);
  const unfitQueue = queue.some(entry => queuedGameIssue(entry, players));
  const ordered = queue.map((entry, index) => {
    const id = nightEntryMode(entry);
    const name = modesById.get(id)?.[1] ?? unavailableName;
    const issue = queuedGameIssue(entry, players);
    return `<li ${issue ? 'class="playlist-unfit"' : ''}><span class="playlist-number">${index + 1}</span><strong>${escape(name)}<small class="night-settings-summary">${escape(nightSettingsSummary(entry, pace))}</small>${issue ? `<small>${escape(issue)} · change settings or remove to save</small>` : ''}</strong><div class="playlist-buttons">
      <button type="button" class="button outline small" data-night-edit="settings" data-index="${index}" ${modesById.has(id) ? '' : 'disabled'} aria-label="Settings for ${escape(name)}">${icons('settings-2')} Settings</button>
      <button type="button" class="button outline small" data-night-edit="up" data-index="${index}" ${index ? '' : 'disabled'} aria-label="Move ${escape(name)} up">${icons('arrow-up')}</button>
      <button type="button" class="button outline small" data-night-edit="down" data-index="${index}" ${index < queue.length - 1 ? '' : 'disabled'} aria-label="Move ${escape(name)} down">${icons('arrow-down')}</button>
      <button type="button" class="button outline small" data-night-edit="remove" data-index="${index}" aria-label="${index ? 'Remove' : 'Skip'} ${escape(name)}">${icons('x')}</button>
    </div></li>`;
  }).join('');
  return `<div class="eyebrow">GAME NIGHT</div><h2 id="dialog-title">Build your lineup</h2>
    <p>${players ? `Choose games for ${players} ${players === 1 ? 'player' : 'players'}.` : 'Plan your games before the phones join.'} Your lineup follows the current game.</p>
    <div class="playlist-presets" aria-label="Playlist presets">${Object.keys(gameNightPresets).map(preset => {
      const size = presetLineup(preset, players).length;
      return `<button type="button" class="button outline small" data-night-edit="preset" data-minutes="${preset}" ${size ? '' : 'disabled'}>${presetNames[preset]} · ${size} ${size === 1 ? 'game' : 'games'}</button>`;
    }).join('')}
      <button type="button" class="button outline small" data-night-edit="surprise" aria-describedby="surprise-help" ${[...issues].some(([id,issue]) => id !== currentMode && !issue) ? '' : 'disabled'}>${icons('dices')} Surprise me</button>
    </div>
    <small id="surprise-help">Replace this draft with up to five different games. Edit before saving.</small>
    <span role="status" class="sr-only" data-night-status></span>
    ${queue.length ? `<ol class="playlist-editor">${ordered}</ol>` : '<p class="playlist-empty">Your playlist is empty.</p>'}
    <form id="night-form"><div class="playlist-add"><label>Add a game<select name="queuedMode" ${anyAvailable ? '' : 'disabled'}>
      ${modes.map(([id, name]) => `<option value="${id}" ${issues.get(id) ? 'disabled' : ''}>${escape(name)} · ${issues.get(id) || capacityLabel(id)}</option>`).join('')}</select></label>
      <button type="button" class="button outline small" data-night-edit="add" ${queue.length >= playlistLimit || !anyAvailable ? 'disabled' : ''}>Add ${icons('plus')}</button></div>
      ${modesById.has(currentMode) ? `<button type="button" class="button outline small playlist-current" data-night-edit="current" ${queue.length >= playlistLimit || !canAddCurrent ? 'disabled' : ''}>${icons('copy-plus')} Add current game with these settings</button>` : ''}
      <label class="night-pace">Pace for queued games<select name="nightPace">${nightPaces.map(([id, name]) => `<option value="${id}" ${id === pace ? 'selected' : ''}>${escape(name)}</option>`).join('')}</select><small>${escape(nightPaceHelp)} Your saved game timers are kept if you switch back.</small></label>
      <p class="error" role="alert"></p>
      <button class="button primary" type="submit" ${unfitQueue ? 'disabled' : ''}>Save playlist ${icons('check')}</button></form>`;
}

export function cupSetup(escape, players) {
  const option = (mode, selected) => {
    const issue = nightEntryIssue(mode, players);
    return `<option value="${mode}" ${selected === mode && !issue ? 'selected' : ''} ${issue ? 'disabled' : ''}>${escape(cupModeName(mode) + (issue ? ' · ' + issue : ''))}</option>`;
  };
  const presets = cupPresets.map(preset => {
    const issue = preset.modes.map(mode => nightEntryIssue(mode,players)).find(Boolean);
    return `<p><b>${escape(preset.name)}</b> · ${preset.modes.length} games<br>${escape(preset.modes.map(cupModeName).join(' → '))}</p>
      <button class="button outline" type="submit" name="preset" value="${preset.id}" ${players < 2 || issue ? 'disabled' : ''}>Start ${escape(preset.name)}${issue ? ' · ' + escape(issue) : ''}</button>`;
  }).join('');
  return `<div class="eyebrow">JAMBALOOP CUPS</div><h2>Pick a tournament</h2>
    <p>Same room, fresh standings. The top three places earn 3, 2 and 1 stars in each game. Equal stars and wins share the trophy.</p>
    ${players < 2 ? '<p>Connect at least two players first.</p>' : ''}
    <form id="cup-form">${presets}<h3>Custom Cup</h3><p>Pick two to six games in order. You can play the same game twice.</p>
    ${Array.from({length:cupMaxGames}, (_, i) => `<div><label for="cup-mode-${i}">Game ${i+1}</label><select id="cup-mode-${i}" name="cupMode${i}"><option value="">${i < 2 ? 'Choose a game' : 'No game'}</option>${cupModes.map(mode => option(mode, ['classic','soclose'][i])).join('')}</select></div>`).join('')}
    <p class="error" role="alert"></p>
    <button class="button primary" name="preset" value="custom" type="submit" ${players < 2 ? 'disabled' : ''}>Start Custom Cup</button></form>`;
}

export function cupView(state, {canControl, escape}) {
  const cup = state.cup;
  if (!cup) return '';
  const finished = cup.status === 'complete';
  const winners = finished && nightLeaders(cup.standings);
  const slot = cup.slots[cup.current];
  const between = state.phase === 'finished';
  return `<section class="game-panel night-panel" data-cup-standings>
    <div class="night-main"><span class="night-icon">${nightCup}</span><div>
      <div class="eyebrow">${finished ? (winners?.shared ? 'JOINT CUP WINNERS' : 'CUP FINAL RESULTS') : 'GAME ' + (cup.current+1) + ' OF ' + cup.slots.length}</div>
      <h2>${escape(winners ? winners.title : cup.name)}</h2>
      <p>${escape(finished ? cup.name + (winners ? ' · ' + winners.detail : '') : cup.name + ' · ' + cupModeName(slot.mode))}</p></div></div>
    <ol class="night-preview" aria-label="Cup lineup">${cup.slots.map(({mode,complete},i) => `<li${i===cup.current ? ' aria-current="step"' : ''}>${complete?'✓ ':''}${escape(cupModeName(mode))}</li>`).join('')}</ol>
    <div class="night-standings"><small>3 / 2 / 1 stars per game. Ties share stars.</small><ol>${cup.standings.map(p => `<li><b>${p.stars ? p.rank : '–'}</b><span>${escape(p.name)}</span><strong>${p.stars} ★</strong><small>${p.wins} ${p.wins===1?'win':'wins'}</small></li>`).join('')}</ol></div>
    ${canControl ? `<div class="actions">
    ${!finished && between && slot.complete ? '<button class="button primary" data-action="cup-next">Load next Cup game</button>' : ''}
    ${finished ? '<button class="button outline" data-action="cup-setup">Start another Cup</button>' : ['lobby','finished'].includes(state.phase) ? '<button class="button outline small" data-action="cup-leave-ask">Leave Cup</button>' : ''}
    </div>` : ''}</section>`;
}
