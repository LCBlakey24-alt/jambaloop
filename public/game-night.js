import { defaultPlayStyle, defaultTeamCount, requiredPlayers } from './team-play.js';
import { defaultBankJokerCount, defaultBankTarget, defaultScoreInterval, fixedQuestionModes, isEstimateShow, maximumPlayers, minimumPlayers, modes, questionCounts, roomCapacity, supportsScoreCheckpoints } from './game-config.js';

export const playlistLimit = 12;

export const gameNightPresets = {
  15: ['rare', 'samepage', 'potato'],
  30: ['classic', 'spotlight', 'topanswers', 'samepage', 'brain'],
  60: ['classic', 'rare', 'spotlight', 'board', 'samepage', 'brain', 'topanswers', 'punchline', 'tracks', 'potato', 'quizrace', 'showdown'],
};

const modesById = new Map(modes.map(mode => [mode[0], mode]));
const unavailableName = 'Unavailable game';
const presetNames = {15: 'Quick mix', 30: 'Variety mix', 60: 'Full lineup'};
const presetAlternatives = ['soclose', 'moreless', 'classic', 'quizrace', 'dontlook', 'wheel', 'catchup', 'knockout', 'dice'];

function queuedLimits(mode) {
  const settings = queuedSettings(mode);
  return {
    min: requiredPlayers(mode, settings.playStyle, settings.teamCount, minimumPlayers(mode)),
    max: maximumPlayers(mode, settings.playStyle),
    teams: settings.playStyle === 'teams' ? settings.teamCount : 0,
  };
}

function minimumLabel({min, teams}) {
  return `Needs ${min} ${min === 1 ? 'player' : 'players'}${teams ? ' for ' + teams + ' teams' : ''}`;
}

export function capacityLabel(mode) {
  const {min, max, teams} = queuedLimits(mode);
  const range = max === roomCapacity ? `${min}+` : `${min}–${max}`;
  return `${range} players${teams ? ' · ' + teams + ' teams' : ''}`;
}

export function queuedGameIssue(mode, players) {
  if (!modesById.has(mode)) return unavailableName;
  const limits = queuedLimits(mode);
  if (players > 0 && players < limits.min) return minimumLabel(limits);
  if (players > limits.max) return `Up to ${limits.max} players`;
  return '';
}

export function presetLineup(preset, players = 0) {
  const preferred = gameNightPresets[preset];
  if (!preferred) return [];
  const candidates = new Set([...preferred, ...presetAlternatives, ...modes.map(([id]) => id)]);
  return [...candidates].filter(id => !queuedGameIssue(id, players)).slice(0, preferred.length);
}

export const playlistGroupSize = state => (state?.playerCount ?? 0) + (state?.waitingCount ?? 0);

export function queuedSettings(mode, theme) {
  const category = 'mixed';
  const estimate = isEstimateShow(mode);
  const format = estimate ? 'estimate' : 'choice';
  const counts = questionCounts(mode, format, category);
  const preferred = mode === 'rare' || mode === 'topanswers' ? 3 : 5;
  return {
    mode, theme, category, format, count: counts.includes(preferred) ? preferred : counts[0],
    questionDifficulty: estimate ? 'easy' : 'mixed',
    seconds: estimate || ['bank', 'gridgambit'].includes(mode) ? 0 : 20, autoReveal: !['bank', 'gridgambit'].includes(mode),
    playStyle: defaultPlayStyle(mode), teamCount: defaultTeamCount(mode),
    ...(mode === 'rare' ? { rareScoring: 'panel' } : {}),
    ...(mode === 'moreless' ? {moreLessDifficulty:'easy'} : {}),
    ...(mode === 'gridgambit' ? {phoneView:'full'} : {}),
    ...(mode === 'bank' ? {bankTarget:defaultBankTarget, bankJokerCount:defaultBankJokerCount, phoneView:'full'} : {}),
    scoreInterval: supportsScoreCheckpoints(mode) ? defaultScoreInterval : undefined,
    privateQuestions: mode === 'showdown',
    difficulty: fixedQuestionModes.includes(mode) && mode !== 'showdown' && !estimate ? 'family' : 'standard',
  };
}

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
  return `${state.night.queue.length ? '' : `<button class="button primary" data-action="quick-replay">${icons('rotate-ccw')} Replay this game</button>`}
    <button class="button ${state.night.queue.length ? 'primary' : 'outline'}" data-action="choose-game">${icons('layout-grid')} Choose another game</button>
    <button class="button outline" data-action="again">Change settings</button>`;
}

export function gameNightView(state, { canControl, escape, icons }) {
  const { queue, played, standings = [] } = state.night;
  if (!queue.length && !played && !canControl) return '';
  const finished = state.phase === 'finished';
  const nameOf = mode => modesById.get(mode)?.[1] ?? unavailableName;
  const upcoming = queue[0];
  const title = queue.length ? escape(nameOf(upcoming)) : played ? 'Your lineup is complete' : 'Plan the next game';
  const upcomingIssue = queue.length ? queuedGameIssue(upcoming, playlistGroupSize(state)) : '';
  let help = played ? `${played} queued ${played === 1 ? 'game' : 'games'} loaded in this room` : 'Queue games and keep everyone in this room.';
  if (queue.length) {
    if (!modesById.has(upcoming)) help = 'Remove this game from the lineup to continue.';
    else help = upcomingIssue ? `${upcomingIssue} · Edit the lineup or change the group size.` : `${capacityLabel(upcoming)} · Same room and phones`;
  }
  const icon = modesById.get(upcoming)?.[3] ?? 'list-start';
  return `<section class="game-panel night-panel">
    <div class="night-main"><span class="night-icon">${icons(icon)}</span><div>
      <div class="eyebrow">${queue.length ? 'UP NEXT' : 'GAME NIGHT'}</div><h2>${title}</h2><p>${help}</p>
    </div></div>
    ${queue.length > 1 ? `<ol class="night-preview" aria-label="Later games">${queue.slice(1).map(id => `<li>${escape(nameOf(id))}</li>`).join('')}</ol>` : ''}
    ${standings.length ? `<div class="night-standings"><div><span class="eyebrow">GAME NIGHT STANDINGS</span><small>3 / 2 / 1 stars for a podium place · ties share stars</small></div>
      <ol>${standings.slice(0, 5).map((player, index) => `<li><b>${index + 1}</b><span>${escape(player.name)}</span><strong>${player.stars} ★</strong><small>${player.wins} ${player.wins === 1 ? 'win' : 'wins'}</small></li>`).join('')}</ol></div>` : ''}
    ${canControl ? `<div class="actions">
      ${finished && queue.length ? `<button class="button primary" data-action="night-next" ${upcomingIssue ? 'disabled' : ''}>Load next game ${icons('arrow-right')}</button>` : ''}
      <button class="button outline small" data-action="night">${icons('list-ordered')} ${queue.length ? 'Edit playlist' : 'Build a playlist'}</button>
    </div>` : ''}</section>`;
}

// Without a roster the host can plan ahead. Once phones join, every control
// uses the start requirements for the actual queued game settings.
export function playlistEditor(queue, escape, icons, players = 0) {
  const issues = new Map(modes.map(([id]) => [id, queuedGameIssue(id, players)]));
  const anyAvailable = [...issues.values()].some(issue => !issue);
  const unfitQueue = queue.some(id => !issues.has(id) || issues.get(id));
  const ordered = queue.map((id, index) => {
    const name = modesById.get(id)?.[1] ?? unavailableName;
    const issue = issues.get(id) ?? 'Unavailable in this version';
    return `<li ${issue ? 'class="playlist-unfit"' : ''}><span class="playlist-number">${index + 1}</span><strong>${escape(name)}${issue ? `<small>${issue} · remove to save</small>` : ''}</strong><div class="playlist-buttons">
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
    }).join('')}</div>
    ${queue.length ? `<ol class="playlist-editor">${ordered}</ol>` : '<p class="playlist-empty">Your playlist is empty.</p>'}
    <form id="night-form"><div class="playlist-add"><label>Add a game<select name="queuedMode" ${anyAvailable ? '' : 'disabled'}>
      ${modes.map(([id, name]) => `<option value="${id}" ${issues.get(id) ? 'disabled' : ''}>${escape(name)} · ${issues.get(id) || capacityLabel(id)}</option>`).join('')}</select></label>
      <button type="button" class="button outline small" data-night-edit="add" ${queue.length >= playlistLimit || !anyAvailable ? 'disabled' : ''}>Add ${icons('plus')}</button></div>
      <p class="error" role="alert"></p>
      <button class="button primary" type="submit" ${unfitQueue ? 'disabled' : ''}>Save playlist ${icons('check')}</button></form>`;
}
