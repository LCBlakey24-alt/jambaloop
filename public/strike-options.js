// Bowling setup options and lobby text (13 December 2026): the ways to play, frames, teams and targets, their
// player limits and the few words the lobby shows. No imports, so the home screen and lobby can load it without
// the lane simulation (public/strike-modes.js re-exports all of it for the server and the game views).

/** Classic's match length. */
export const strikeFrameOptions = Object.freeze([3, 5, 10]);
export const defaultStrikeFrames = 5;

/**
 * The modes. `min`/`max` are individual player counts; with Teams on, every mode that allows teams takes up to 16.
 * `tv` is the one-line explanation the TV shows; `phone` the one the phone shows while waiting.
 */
export const strikeModes = Object.freeze([
  Object.freeze({id: 'classic', name: 'Classic', min: 1, max: 8, teams: true,
    tv: 'Ten pins, frames, strikes and spares. Highest score wins.',
    phone: 'Two taps a ball: stop the arrow, then the power bar.'}),
  Object.freeze({id: 'storm', name: 'Pin Storm', min: 2, max: 8, teams: true,
    tv: 'About a hundred pins. Everyone throws at once. Most pins over three throws wins.',
    phone: 'Everyone throws at once. Knock down as many pins as you can.'}),
  Object.freeze({id: 'lastpin', name: 'Last Pin Standing', min: 2, max: 8, teams: true,
    tv: 'One pin, bumpers up. Every ball rolls at once and they crash into each other. First to touch the pin wins the round.',
    phone: 'Everyone throws at once. First ball to touch the pin wins.'}),
  Object.freeze({id: 'finalpin', name: 'Final Pin', min: 2, max: 16, teams: true,
    tv: 'About a hundred pins that never reset. Take turns. Whoever knocks down the last pin wins the rack.',
    phone: 'Take turns at one big rack. Knock down the last pin to win.'}),
]);
export const strikeModeIds = Object.freeze(strikeModes.map(mode => mode.id));
export const defaultStrikeMode = 'classic';
export const strikeModeOf = id => strikeModes.find(mode => mode.id === id) ?? strikeModes[0];
export const isStrikeMode = id => strikeModeIds.includes(id);

/** Teams: 0 is everyone for themselves; 2–4 teams are picked automatically and fairly at the start. */
export const strikeTeamOptions = Object.freeze([0, 2, 3, 4]);
export const TEAM_MAX_PLAYERS = 16;
export const strikeTeamPalette = Object.freeze([
  Object.freeze({name: 'Tangerine', colour: '#ff8a4c'}),
  Object.freeze({name: 'Cyan', colour: '#5fe0ff'}),
  Object.freeze({name: 'Gold', colour: '#ffd23f'}),
  Object.freeze({name: 'Violet', colour: '#c77dff'}),
]);

/** First to this many round wins (Last Pin Standing) or rack wins (Final Pin). */
export const strikeTargetOptions = Object.freeze([1, 3, 5]);
export const defaultStrikeTarget = 3;
export const STORM_THROWS = 3;
/** Final Pin plays heats and a final from this many individual players (owner's brief: 6+). */
export const HEATS_FROM = 6;
export const FINAL_PIN_MARKS = 3;

/** Player-count limits for a mode with or without teams, and a reason when a room cannot start. */
export function strikeLimits(modeId, teams = 0) {
  const mode = strikeModeOf(modeId);
  if (teams) return {min: Math.max(2, teams), max: TEAM_MAX_PLAYERS};
  return {min: mode.min, max: mode.max};
}
export function strikeStartProblem(modeId, teams, players) {
  const mode = strikeModeOf(modeId);
  if (teams && !mode.teams) return `${mode.name} has no Teams option.`;
  const {min, max} = strikeLimits(modeId, teams);
  if (players < min) return teams ? `Teams needs at least ${min} players, one for each team.` : `${mode.name} needs at least ${min} players.`;
  if (players > max) return teams ? `Teams takes up to ${max} players.` : `${mode.name} takes up to ${max} players. Turn on Teams for a bigger group.`;
  return '';
}

// ---------------------------------------------------------------------------------------------------------------
// Lobby lines (game-views.js, night-settings.js): what the chosen setup is, in a few words.
const counted = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
export function strikeSetupSummary({strikeMode, strikeFrames = 5, strikeTarget = defaultStrikeTarget, strikeTeams = 0} = {}) {
  const mode = strikeModeOf(strikeMode);
  const teams = strikeTeams ? ` · ${strikeTeams} teams` : '';
  if (mode.id === 'storm') return `Pin Storm · ${STORM_THROWS} throws at about 100 pins · everyone throws at once${teams}`;
  if (mode.id === 'lastpin') return `Last Pin Standing · first to ${counted(strikeTarget, 'round')} · bumpers up${teams}`;
  if (mode.id === 'finalpin') return `Final Pin · first to ${counted(strikeTarget, 'rack')} (heats and a final for 6+) · pins never reset${teams}`;
  return `${counted(strikeFrames, 'frame')} · standard ten-pin scoring · same start spot for everyone${strikeTeams ? ` · ${strikeTeams} teams take turns by frame` : ''}`;
}
export function strikeGroupingLine({strikeMode, strikeTeams = 0} = {}) {
  const mode = strikeModeOf(strikeMode);
  if (strikeTeams) return `${strikeTeams} teams, picked automatically · up to ${TEAM_MAX_PLAYERS} bowlers`;
  const range = `${mode.min}–${mode.max} bowlers`;
  if (mode.id === 'storm' || mode.id === 'lastpin') return `${range} · everyone aims on their own phone at the same time`;
  if (mode.id === 'finalpin') return `${range} · turns in a random order`;
  return `${range} · the bowler whose turn it is aims on their phone`;
}
export function strikeNightParts({strikeMode, strikeFrames = 5, strikeTarget = defaultStrikeTarget, strikeTeams = 0} = {}) {
  const mode = strikeModeOf(strikeMode);
  const main = mode.id === 'classic' ? `${strikeFrames} frames` : mode.id === 'storm' ? `Pin Storm` : `${mode.name}, first to ${strikeTarget}`;
  return [main, ...(strikeTeams ? [`${strikeTeams} teams`] : []), 'No turn timer'];
}
