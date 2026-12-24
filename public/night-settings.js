import {
  cardTableModes, defaultBankJokerCount, defaultBankTarget, defaultScoreInterval, fixedQuestionModes,
  isEstimateShow, maximumPlayers, minimumPlayers, modes, questionCounts, roomCapacity,
  edgeIndividualLimit, strikeLimits, strikeStartProblem, defaultStrikeMode,
  supportsScoreCheckpoints, defaultStrikeFrames, strikeNightParts, DEFAULT_OFFER_RULES, offerSummary, readOfferRules,
} from './game-config.js';
import {defaultPlayStyle, defaultTeamCount, requiredPlayers} from './team-play.js';
import {defaultMoreLessDifficulty} from './more-less-settings.js';
import {STANDARD_QUESTION_SECONDS, defaultPotatoSeconds, clockWords, defaultCommonAnswerSeconds, defaultRaceAnswerSeconds, gradedModes, offeredRaceSettings, offeredRaceStyle, phaseSeconds, questionTime, timerFieldsFor} from './play-controls.js';

export const playlistLimit = 12;
export const nightPaces = Object.freeze([
  ['game', 'Use each game’s timers'], ['relaxed', 'No rush'], ['brisk', 'Brisk'],
]);
export const nightPaceHelp = 'Applied when queued games load. No rush removes answer and optional round timers. Brisk uses 30-second quiz answers, 60-second writing and 30-second optional stages. Under Brisk, Symbol Dash gives 4 seconds a symbol. Chosen turn clocks and Hot Potato’s catch timer stay as set.';

// Only configuration belongs in a playlist. Room state, answer keys, player
// submissions and role information are never part of a public entry.
export const publicNightSettingFields = Object.freeze([
  'mode', 'theme', 'format', 'category', 'count', 'seconds', 'autoReveal', 'includeChristmas',
  'teamCount', 'boardLength', 'playStyle', 'privateQuestions', 'phoneView', 'difficulty',
  'scoring', 'boardSpeed', 'scoreInterval', 'raceLength', 'raceTrack', 'raceDifficulty',
  'raceLeague', 'raceStyle', 'afterDark', 'bluffDiscussion', 'classicRules', 'potatoRounds', 'potatoSeconds', 'potatoStyle',
  'moreLessStyle', 'moreLessDifficulty', 'rareScoring', 'edgeStyle', 'bankTarget', 'bankJokerCount', 'relicBattle', 'relicFights', 'slamMatch', 'slamBell',
  'phaseTimers', 'questionDifficulty', 'sketchDifficulty', 'raceQuestionSeconds', 'strikeFrames', 'offerRules',
  'strikeMode', 'strikeTeams', 'strikeTarget', 'strikeAlley',
]);
const knownModes = new Set(modes.map(([id]) => id));
const own = (value, key) => Object.prototype.hasOwnProperty.call(value ?? {}, key);
const plain = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const newEntryId = () => globalThis.crypto?.randomUUID?.()
  ?? `night-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export const nightEntryMode = entry => typeof entry === 'string' ? entry : entry?.mode;

// Only fresh choices adapt to the group. Saved rules are explicit and must survive roster changes.
export function queuedSettings(mode, theme, players = 0) {
  const category = 'mixed';
  const estimate = isEstimateShow(mode);
  const format = estimate ? 'estimate' : 'choice';
  const counts = questionCounts(mode, format, category);
  const preferred = mode === 'rare' || mode === 'topanswers' ? 3 : mode === 'edge' ? 10 : 5;
  return {
    mode, theme, category, format, count: counts.includes(preferred) ? preferred : counts[0],
    questionDifficulty: estimate ? 'easy' : 'mixed',
    seconds: defaultCommonAnswerSeconds(mode), autoReveal: ![...cardTableModes, 'bank', 'offer', 'gridgambit', 'strike', 'slamdeck'].includes(mode),
    playStyle: mode === 'edge' && players > edgeIndividualLimit ? 'teams' : defaultPlayStyle(mode, players), teamCount: defaultTeamCount(mode, players),
    ...(mode === 'rare' ? {rareScoring: 'panel'} : {}),
    ...(mode === 'moreless' ? {moreLessDifficulty: defaultMoreLessDifficulty} : {}),
    ...(mode === 'gridgambit' ? {phoneView: 'full'} : {}),
    ...(cardTableModes.includes(mode) ? {phoneView: 'full'} : {}),
    ...(mode === 'relicriot' ? {relicBattle: 'ffa', relicFights: true} : {}),
    ...(mode === 'bank' ? {bankTarget: defaultBankTarget, bankJokerCount: defaultBankJokerCount, phoneView: 'full'} : {}),
    ...(mode === 'strike' ? {
      strikeFrames: defaultStrikeFrames, phoneView: 'full',
      ...(players > strikeLimits(defaultStrikeMode).max ? {strikeMode: 'storm'} : {}),
    } : {}),
    ...(mode === 'offer' ? {offerRules: {...DEFAULT_OFFER_RULES}, phoneView: 'full'} : {}),
    ...(mode === 'slamdeck' ? {slamMatch: 'timed', slamBell: 'standard', phoneView: 'full'} : {}),
    scoreInterval: supportsScoreCheckpoints(mode) ? defaultScoreInterval : undefined,
    privateQuestions: mode === 'showdown',
    difficulty: fixedQuestionModes.includes(mode) && mode !== 'showdown' && !estimate ? 'family' : 'standard',
  };
}

export function publicNightSettings(settings = {}) {
  const safe = {};
  for (const field of publicNightSettingFields) {
    const value = settings[field];
    if (value === undefined) continue;
    if (field === 'scoring') {
      if (!plain(value)) continue;
      safe.scoring = Object.fromEntries(['base', 'bonus', 'doubles']
        .filter(key => ['string', 'number'].includes(typeof value[key]))
        .map(key => [key, value[key]]));
    } else if (field === 'phaseTimers') {
      if (!plain(value)) continue;
      const allowed = new Set(timerFieldsFor(settings.mode).map(({id}) => id));
      safe.phaseTimers = Object.fromEntries(Object.entries(value)
        .filter(([id, seconds]) => allowed.has(id) && Number.isInteger(seconds)));
    } else if (field === 'offerRules') {
      // The Night Broker's host rules: only a valid, normalised rules object travels.
      const rules = readOfferRules(value);
      if (rules) safe.offerRules = rules;
    } else if (['string', 'number', 'boolean'].includes(typeof value)) safe[field] = value;
  }
  return safe;
}

// Form defaults are presentation only. The server preserves an existing
// entry's original request, including omitted scoring and After Hours choices.
// A playlist saved when racing asked questions reads, and plays, as Symbol Dash.
export function settingsForNightEntry(entry, theme) {
  const mode = nightEntryMode(entry);
  const settings = {
    boardLength: 24, phoneView: 'full',
    ...queuedSettings(mode, theme),
    ...(plain(entry?.settings) ? entry.settings : {}),
    mode,
  };
  // A playlist saved before the 30-second minimum may still say 15 or 20.
  return offeredRaceSettings({...settings, seconds: questionTime(settings.seconds)});
}

export function cloneNightEntry(entry, theme, players = 0) {
  const mode = nightEntryMode(entry);
  const settings = typeof entry === 'string' || !plain(entry?.settings)
    ? publicNightSettings(queuedSettings(mode, theme, players))
    : publicNightSettings({...entry.settings, mode});
  // A quiz chosen from this browser's library is already the author's data.
  // Keep it in the unsaved draft; the server never echoes it in public state.
  if (own(entry?.settings, 'customQuiz')) settings.customQuiz = structuredClone(entry.settings.customQuiz);
  if (own(entry?.settings, 'useRoomQuiz')) settings.useRoomQuiz = entry.settings.useRoomQuiz;
  return {
    id: typeof entry?.id === 'string' ? entry.id : newEntryId(), mode, settings,
    ...(entry?.source === 'current' ? {source: 'current'} : {}),
    ...(Number.isInteger(entry?.sourceLobbyVersion) ? {sourceLobbyVersion: entry.sourceLobbyVersion} : {}),
    ...(entry?.hasQuiz ? {hasQuiz: true, quizTitle: entry.quizTitle} : {}),
    ...(entry?.clearQuiz ? {clearQuiz: true} : {}),
    ...(entry?.inheritAfterHours ? {inheritAfterHours: true} : {}),
  };
}

export const cloneNightEntries = (entries = [], theme, players = 0) => entries.map(entry => cloneNightEntry(entry, theme, players));

export function currentNightEntry(state) {
  const settings = publicNightSettings(state);
  settings.count = state.mode === 'potato' ? queuedSettings('potato', state.theme).count : state.total ?? state.count;
  if (state.mode === 'potato') settings.potatoRounds = state.total ?? state.count ?? 1;
  // Public state omits a false After Hours flag; copying the current game is an
  // explicit choice of the game's actual prompts rather than night inheritance.
  settings.afterDark = Boolean(state.afterDark);
  return cloneNightEntry({mode: state.mode, source: 'current', sourceLobbyVersion: state.lobbyVersion, settings,
    hasQuiz: Boolean(state.quizTitle), quizTitle: state.quizTitle}, state.theme);
}

export function applyNightPace(settings, pace = 'game') {
  const next = {...settings};
  if (settings.phaseTimers) next.phaseTimers = {...settings.phaseTimers};
  // Turnbuckle Tussle's bell is its only clock: a relaxed night gives it the relaxed bell.
  if (settings.mode === 'slamdeck') {
    if (pace === 'relaxed') next.slamBell = 'relaxed';
    return next;
  }
  if (!['relaxed', 'brisk'].includes(pace) || [...cardTableModes, 'bank', 'offer', 'potato', 'strike'].includes(settings.mode)) return next;
  if (settings.mode === 'quizrace') {
    next.raceQuestionSeconds = pace === 'relaxed' ? 0 : defaultRaceAnswerSeconds(offeredRaceStyle);
    return next;
  }
  const fields = timerFieldsFor(settings.mode);
  if (!fields.length) next.seconds = pace === 'relaxed' ? 0 : STANDARD_QUESTION_SECONDS;
  const optional = fields.filter(field => field.optional);
  if (optional.length) {
    next.phaseTimers = {...next.phaseTimers};
    for (const field of optional) next.phaseTimers[field.id] = pace === 'relaxed' ? 0 : !field.question && field.id === 'write' ? 60 : 30;
  }
  return next;
}

export function nightEntryLimits(entry, players = 0) {
  const mode = nightEntryMode(entry);
  const settings = typeof entry === 'string' ? queuedSettings(mode, undefined, players) : settingsForNightEntry(entry);
  if (mode === 'strike') {
    const teams = settings.strikeTeams ?? 0;
    const {min, max} = strikeLimits(settings.strikeMode, teams);
    const frames = settings.strikeFrames ?? defaultStrikeFrames;
    const classic = (settings.strikeMode ?? defaultStrikeMode) === 'classic';
    return {min, max: teams && classic ? Math.min(max, teams * frames) : max, teams};
  }
  return {
    min: requiredPlayers(mode, settings.playStyle, settings.teamCount, minimumPlayers(mode)),
    max: maximumPlayers(mode, settings.playStyle),
    teams: settings.playStyle === 'teams' ? settings.teamCount : 0,
  };
}

export function nightEntryCapacity(entry, players = 0) {
  const {min, max, teams} = nightEntryLimits(entry, players);
  const range = max === roomCapacity ? `${min}+` : `${min}–${max}`;
  return `${range} players${teams ? ' · ' + teams + ' teams' : ''}`;
}

export function nightEntryIssue(entry, players) {
  if (!knownModes.has(nightEntryMode(entry))) return 'Unavailable game';
  if (players > 0 && entry?.mode === 'strike') {
    const rules = settingsForNightEntry(entry);
    return strikeStartProblem(rules.strikeMode, rules.strikeTeams, players, rules.strikeFrames ?? defaultStrikeFrames);
  }
  const {min, max, teams} = nightEntryLimits(entry, players);
  if (players > 0 && players < min) return `Needs ${min} ${min === 1 ? 'player' : 'players'}${teams ? ' for ' + teams + ' teams' : ''}`;
  if (players > max) return `Up to ${max} players`;
  return '';
}

export function nightSettingsSummary(entry, pace = 'game') {
  const mode = nightEntryMode(entry);
  if (!knownModes.has(mode)) return '';
  const settings = applyNightPace(settingsForNightEntry(entry), pace);
  const parts = [];
  if (cardTableModes.includes(mode)) parts.push(...(mode === 'relicriot' ? [settings.relicBattle === 'teams' ? 'Heroes v Monsters' : 'Free-for-all', ...(settings.relicFights === false ? ['Fights off'] : [])] : []), 'Private hands', 'No turn timer');
  else if (mode === 'strike') parts.push(...strikeNightParts({...settings, strikeFrames: settings.strikeFrames ?? defaultStrikeFrames}));
  else if (mode === 'offer') parts.push(offerSummary(settings.offerRules).split(' · ').slice(0, 3).join(' · '));
  else if (mode === 'bank') parts.push(`Target ${settings.bankTarget}`, `${settings.bankJokerCount} ${settings.bankJokerCount === 1 ? 'Joker' : 'Jokers'}`);
  else if (mode === 'slamdeck') parts.push(settings.slamMatch === 'title' ? 'Title match' : 'Timed match · 15 bouts', settings.slamBell === 'relaxed' ? 'Relaxed 45s bell' : '30s bell');
  else if (mode === 'potato') parts.push(`${settings.potatoRounds ?? 1} ${settings.potatoRounds === 1 || !settings.potatoRounds ? 'potato' : 'potatoes'}`, settings.potatoSeconds === 0 ? 'Untimed practice' : `${clockWords(settings.potatoSeconds ?? defaultPotatoSeconds)} each`, ...(settings.potatoStyle === 'symbols' ? ['Find the symbol'] : []));
  else if (mode === 'quizrace') parts.push(`${settings.raceLength ?? 'medium'} race`, settings.raceLeague ? '3-race league' : 'Single race');
  else if (entry?.hasQuiz || settings.customQuiz) parts.push(entry.quizTitle || settings.customQuiz?.title || 'Saved quiz');
  else if (settings.count) parts.push(mode === 'board' ? `${settings.count} turns max` : mode === 'brain' ? `${settings.count} levels` : mode === 'spotlight' ? `${settings.count} turns each` : `${settings.count} rounds`);
  if (gradedModes.includes(mode) && !entry?.hasQuiz && !settings.customQuiz && !(mode === 'potato' && settings.potatoStyle === 'symbols')) {
    const band = settings.questionDifficulty ?? 'mixed';
    parts.push(`${band[0].toUpperCase() + band.slice(1)} difficulty`);
  }
  if (![...cardTableModes, 'bank', 'offer', 'gridgambit', 'potato', 'strike', 'slamdeck'].includes(mode)) {
    const fields = timerFieldsFor(mode);
    if (mode === 'quizrace') parts.push(settings.raceQuestionSeconds === 0 ? 'No answer timer' : `${settings.raceQuestionSeconds ?? defaultRaceAnswerSeconds(offeredRaceStyle)}s a symbol`);
    else if (!fields.length) parts.push(settings.seconds ? `${settings.seconds}s answers` : 'No answer timer');
    else {
      const timed = fields.filter(field => phaseSeconds(settings, field.id) > 0);
      parts.push(timed.length ? timed.map(field => `${field.id === 'write' ? 'writing' : field.id} ${phaseSeconds(settings, field.id)}s`).join(' / ') : 'No round timers');
    }
  }
  parts.push(settings.playStyle === 'teams' ? `${settings.teamCount} teams` : 'Individual');
  if (settings.afterDark) parts.push('After Hours 18+');
  return parts.join(' · ');
}

// Only individually ranked games, with family-safe default settings. The presets use games that are open to play.
export const cupModes = Object.freeze(['classic', 'rare', 'soclose', 'wayoff', 'moreless', 'brain', 'knockout', 'potato',
  'punchline', 'samepage', 'cards', 'bluff']);
export const cupPresets = Object.freeze([
  {id:'party', name:'Party Cup', modes:['classic', 'rare', 'soclose']},
  {id:'quickfire', name:'Quickfire Cup', modes:['classic', 'moreless', 'soclose']},
  {id:'estimation', name:'Estimation Cup', modes:['soclose', 'moreless', 'wayoff']},
  {id:'variety', name:'Variety Cup', modes:['classic', 'rare', 'moreless', 'soclose']},
  {id:'main-event', name:'Main Event Cup', modes:['classic', 'potato', 'moreless', 'knockout', 'soclose']},
  {id:'ultimate', name:'Ultimate Cup', modes:['classic', 'rare', 'moreless', 'potato', 'brain', 'wayoff', 'knockout', 'soclose']},
]);
export const cupMaxGames = 6;
export const cupModeName = id => modes.find(([mode]) => mode === id)?.[1] ?? 'Unavailable game';
