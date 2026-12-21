import {randomUUID} from 'node:crypto';
import {modes, maximumPlayers} from './public/game-config.js';
import {
  applyNightPace, nightEntryIssue, nightPaces, playlistLimit, publicNightSettingFields,
  publicNightSettings, queuedSettings,
} from './public/night-settings.js';
import {readOfferRules} from './public/offer-rules.js';

const knownModes = new Set(modes.map(([id]) => id));
const allowedPaces = new Set(nightPaces.map(([id]) => id));
const allowedSettings = new Set([...publicNightSettingFields, 'customQuiz', 'useRoomQuiz']);
const booleans = new Set(['autoReveal', 'includeChristmas', 'privateQuestions', 'raceLeague', 'afterDark', 'bluffDiscussion', 'classicRules', 'useRoomQuiz', 'relicFights']);
const numbers = new Set(['count', 'seconds', 'teamCount', 'boardLength', 'boardSpeed', 'scoreInterval', 'potatoRounds', 'potatoSeconds', 'bankTarget', 'bankJokerCount', 'raceQuestionSeconds', 'strikeFrames', 'strikeTeams', 'strikeTarget']);
const own = (value, key) => Object.prototype.hasOwnProperty.call(value ?? {}, key);
const plain = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
  && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const fail = (error, status = 400) => ({status, error});
const sameScores = (a, b) => a && b && ['base', 'bonus', 'doubles'].every(key => a[key] === b[key]);

function validRequestSettings(settings) {
  if (!plain(settings)) return false;
  return Object.entries(settings).every(([key, value]) => {
    if (!allowedSettings.has(key)) return false;
    if (value === undefined) return true;
    if (key === 'customQuiz') return value === null || plain(value);
    if (key === 'phaseTimers') return plain(value) && Object.values(value).every(Number.isInteger);
    if (key === 'scoring') return plain(value) && Object.keys(value).every(key => ['base', 'bonus', 'doubles'].includes(key));
    if (key === 'offerRules') return plain(value) && readOfferRules(value) !== undefined;
    if (booleans.has(key)) return typeof value === 'boolean';
    if (numbers.has(key)) return Number.isInteger(value);
    return typeof value === 'string';
  });
}

function copyRequest(settings) {
  const result = publicNightSettings(settings);
  if (own(settings, 'customQuiz') && settings.customQuiz !== undefined) result.customQuiz = structuredClone(settings.customQuiz);
  return result;
}

function currentRequest(room) {
  const current = room.settings ?? room;
  const result = copyRequest({...current, mode: room.mode ?? current.mode});
  if (current.legacyScoring) delete result.scoring;
  if (result.mode === 'potato') {
    result.potatoRounds = room.count ?? current.count ?? 1;
    // Hot Potato's request count is the question-pool choice, not the number
    // of potatoes which readSettings normalizes into room.count.
    result.count = queuedSettings('potato', room.theme).count;
  }
  if (room.customQuiz) result.customQuiz = structuredClone(room.customQuiz);
  return result;
}

function internalEntries(room) {
  const queue = Array.isArray(room.night?.queue) ? room.night.queue : [];
  const stored = Array.isArray(room.night?.entries) ? room.night.entries : [];
  return queue.map((mode, index) => stored[index]?.mode === mode ? stored[index] : {mode, settings: queuedSettings(mode, room.theme)});
}

function sizeOf(room, groupSize) {
  return groupSize ? groupSize(room) : (room.players?.size ?? 0) + (room.waiting?.size ?? 0);
}

function tooMany(settings, players, capacityError) {
  if (capacityError) return capacityError(settings.mode, settings.playStyle, players);
  const max = maximumPlayers(settings.mode, settings.playStyle);
  return players > max ? `Up to ${max} players can play this game.` : undefined;
}

/** Validate a whole replacement without changing the live room or its draft. */
export function prepareNightPlaylist(room, body, {readSettings, groupSize, capacityError} = {}) {
  const pace = body?.pace ?? room.night?.pace ?? 'game';
  if (!allowedPaces.has(pace)) return fail('Choose a Game Night pace.');
  const modern = own(body, 'entries');
  const source = modern ? body.entries : body?.queue;
  if (!Array.isArray(source) || source.length > playlistLimit) return fail(`Choose up to ${playlistLimit} games for the playlist.`);
  const saved = new Map(internalEntries(room).filter(entry => entry.id).map(entry => [entry.id, entry]));
  const seen = new Set();
  const entries = [];
  for (const supplied of source) {
    const entry = typeof supplied === 'string' ? {mode: supplied} : supplied;
    if (!plain(entry) || !knownModes.has(entry.mode)) return fail(`Choose up to ${playlistLimit} games for the playlist.`);
    if (!modern && typeof supplied !== 'string') return fail('Use playlist entries when saving game settings.');
    if (entry.id !== undefined && (typeof entry.id !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(entry.id))) return fail('This queued game has an invalid reference.');
    const id = entry.id ?? randomUUID();
    if (seen.has(id)) return fail('Each queued game needs its own reference.');
    seen.add(id);
    const previous = saved.get(id);
    if (previous && previous.mode !== entry.mode) return fail('Choose settings for the same queued game.');
    if (entry.source !== undefined && entry.source !== 'current') return fail('Choose an available game source.');
    if (entry.source === 'current' && entry.mode !== room.mode) return fail('The current game changed. Open the playlist again.', 409);
    if (entry.sourceLobbyVersion !== undefined && !Number.isInteger(entry.sourceLobbyVersion)) return fail('This game setup has an invalid version.');
    if (entry.source === 'current' && entry.sourceLobbyVersion !== undefined && entry.sourceLobbyVersion !== room.lobbyVersion) return fail('The current game settings changed. Add the current game again.', 409);
    if (entry.clearQuiz !== undefined && typeof entry.clearQuiz !== 'boolean') return fail('Choose whether to keep this saved quiz.');
    if (entry.inheritAfterHours !== undefined && typeof entry.inheritAfterHours !== 'boolean') return fail('Choose whether this game follows After Hours for the night.');
    if (entry.hasQuiz !== undefined && typeof entry.hasQuiz !== 'boolean') return fail('Choose an available saved quiz.');
    const requested = entry.settings ?? {};
    if (!validRequestSettings(requested) || (requested.mode !== undefined && requested.mode !== entry.mode)) return fail('These queued game settings are not valid.');
    const baseline = entry.source === 'current' ? currentRequest(room)
      : previous ? copyRequest(previous.settings) : queuedSettings(entry.mode, room.theme,
        entry.settings === undefined ? sizeOf(room, groupSize) : 0);
    const raw = {...baseline, ...Object.fromEntries(Object.entries(requested).filter(([, value]) => value !== undefined)), mode: entry.mode};
    // Copying the current public settings should not silently change an older
    // game's estimation scoring convention merely because its normalized
    // score fields are visible on the setup screen.
    if (entry.source === 'current' && room.settings?.legacyScoring && sameScores(raw.scoring, room.settings.scoring)) delete raw.scoring;
    if (entry.clearQuiz) delete raw.customQuiz;
    else if (requested.useRoomQuiz === true) {
      if (!room.customQuiz) return fail('The room no longer has that saved quiz. Choose a question source.', 409);
      raw.customQuiz = structuredClone(room.customQuiz);
    }
    if ((requested.customQuiz || requested.useRoomQuiz === true) && !entry.clearQuiz) {
      raw.difficulty = requested.difficulty ?? 'standard';
      raw.questionDifficulty = requested.questionDifficulty ?? 'mixed';
    }
    delete raw.useRoomQuiz;
    if (entry.inheritAfterHours) delete raw.afterDark;
    if (entry.hasQuiz && !entry.clearQuiz && !raw.customQuiz) return fail('This saved quiz is no longer available. Choose a question source.', 409);
    const validated = readSettings?.(raw);
    if (!validated || validated.mode !== entry.mode) return fail('These queued game settings are not valid.');
    const effective = readSettings(applyNightPace(raw, pace));
    if (!effective || effective.mode !== entry.mode) return fail('This game cannot use the selected night pace.');
    const unfit = tooMany(effective, sizeOf(room, groupSize), capacityError);
    if (unfit) return fail(unfit, 409);
    if (effective.mode === 'strike' && sizeOf(room, groupSize) > 0) {
      const issue = nightEntryIssue({mode: entry.mode, settings: effective}, sizeOf(room, groupSize));
      if (issue) return fail(issue, 409);
    }
    const settings = copyRequest(raw);
    // Only the authoritative validator's normalized quiz enters a sealed room.
    if (validated.customQuiz) settings.customQuiz = structuredClone(validated.customQuiz);
    else delete settings.customQuiz;
    entries.push({id, mode: entry.mode, settings});
  }
  const queue = entries.map(entry => entry.mode);
  if (modern && own(body, 'queue') && (!Array.isArray(body.queue) || body.queue.length !== queue.length || body.queue.some((mode, index) => mode !== queue[index]))) {
    return fail('The playlist order changed. Open it again to see the latest games.', 409);
  }
  return {entries, queue, pace};
}

/** Revalidate after the room roster, content supply or night defaults changed. */
export function prepareNightNext(room, {readSettings, withAfterHoursNight, groupSize, capacityError} = {}) {
  const entry = internalEntries(room)[0];
  const pace = room.night?.pace ?? 'game';
  if (!entry || !knownModes.has(entry.mode) || !allowedPaces.has(pace)) return fail('This queued game cannot be loaded with its current settings. Edit the playlist to continue.', 409);
  const raw = applyNightPace({...entry.settings, mode: entry.mode}, pace);
  const settings = readSettings?.(withAfterHoursNight ? withAfterHoursNight(room, raw) : raw);
  if (!settings || settings.mode !== entry.mode) return fail('This queued game cannot be loaded with its current settings. Edit the playlist to continue.', 409);
  const players = sizeOf(room, groupSize);
  const unfit = tooMany(settings, players, capacityError);
  if (unfit) return fail(`${unfit} Edit the playlist to continue.`, 409);
  const issue = nightEntryIssue({mode: entry.mode, settings}, players);
  if (issue) return fail(`${issue}. Invite more players or edit the playlist.`, 409);
  return {entry, settings, pace};
}

/** Every audience receives configuration only, never the private quiz body. */
export function publicNight(room) {
  const night = room.night ?? {};
  const entries = internalEntries(room).map(entry => ({
    ...(typeof entry.id === 'string' ? {id: entry.id} : {}),
    mode: entry.mode,
    settings: publicNightSettings({...entry.settings, mode: entry.mode}),
    hasQuiz: Boolean(entry.settings?.customQuiz),
    ...(typeof entry.settings?.customQuiz?.title === 'string' ? {quizTitle: entry.settings.customQuiz.title} : {}),
  }));
  return {
    queue: entries.map(entry => entry.mode), entries,
    pace: allowedPaces.has(night.pace) ? night.pace : 'game',
    played: night.played ?? 0, version: night.version ?? 0,
  };
}
