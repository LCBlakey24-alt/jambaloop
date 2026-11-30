// Room-local safety controls. These help a private group handle inappropriate
// submissions; they are not an image classifier or independent age verification.
import {randomUUID} from 'node:crypto';

export const reportReasons = Object.freeze(['language', 'image', 'bullying', 'personal-info', 'other']);
export const reportTargets = Object.freeze(['room', 'player', 'drawing', 'custom-quiz']);
export const reportActions = Object.freeze(['dismiss', 'remove-photo', 'clear-game', 'remove-player']);
export const maxOpenReports = 20;
const maxStoredReports = 40;
const reportWindowMs = 5 * 60_000;

// A deliberately small baseline: whole words avoid blocking ordinary names or
// factual answers such as Scunthorpe, assistant and therapist. Context, invented
// spellings, other languages and images still need human reporting/removal.
const alwaysBlocked = /(?:^|[^\p{L}\p{N}])(?:nigg(?:er|a)s?|faggots?|motherfuckers?|child\s*porn|pornhub)(?=$|[^\p{L}\p{N}])/u;
const familyBlocked = /(?:^|[^\p{L}\p{N}])(?:fuck(?:ing|ed|ers?|s)?|shit(?:ty|ting|head|heads|s)?|bullshit|cunts?|blowjobs?|handjobs?)(?=$|[^\p{L}\p{N}])/u;
const controls = /[\p{Cc}\p{Bidi_Control}]/u;

export function textSafetyIssue(value, {family = true} = {}) {
  if (typeof value !== 'string') return undefined; // Existing field validation owns types/lengths.
  if (controls.test(value)) return {code: 'unsafe_text', message: 'Use plain text without control characters.'};
  const normal = value.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{Cf}]/gu, '')
    .replace(/[@$013457]/g, value => ({'@':'a', '$':'s', '0':'o', '1':'i', '3':'e', '4':'a', '5':'s', '7':'t'}[value]));
  if (alwaysBlocked.test(normal) || family && familyBlocked.test(normal)) {
    return {code: 'unsafe_text', message: family
      ? 'Please choose different wording for this family game.'
      : 'Please choose different wording. Abusive content is not allowed.'};
  }
  return undefined;
}

export function customQuizSafetyIssue(quiz) {
  if (!quiz || typeof quiz !== 'object') return undefined;
  const fields = [quiz.title];
  for (const question of Array.isArray(quiz.questions) ? quiz.questions : []) {
    fields.push(question?.prompt, question?.unit);
    if (Array.isArray(question?.options)) fields.push(...question.options);
  }
  return fields.map(value => textSafetyIssue(value)).find(Boolean);
}

export function ensureContentSafety(room) {
  room.contentSafetyState ??= {adultConfirmed: false, reports: []};
  room.contentSafetyState.reports ??= [];
  return room.contentSafetyState;
}

function member(room, key) {
  if (typeof key !== 'string' || !key) return undefined;
  if (key === room.host) return {id: 'tv-host'};
  return room.players.get(key) ?? room.waiting.get(key);
}

export function canManageContent(room, key) {
  return Boolean(member(room, key)) && (key === room.host || key === room.captain);
}

const fail = (status, error) => ({status, error});
const findPlayer = (room, id) => [...room.players.values(), ...room.waiting.values()].find(player => player.id === id);
const reportView = ({id, target, playerId, reason, game, round, createdAt}) => ({id, target, ...(playerId ? {playerId} : {}), reason, game, round, createdAt});

export function publicContentSafety(room, key, {details = false} = {}) {
  const participant = member(room, key);
  if (!participant) return undefined;
  const safety = room.contentSafetyState;
  const reports = safety?.reports ?? [];
  const open = reports.filter(report => report.resolvedAt === undefined);
  const canManage = canManageContent(room, key);
  return {
    canManage,
    adultConfirmed: safety?.adultConfirmed === true,
    ownReports: open.filter(report => report.reporterId === participant.id).length,
    ...(canManage ? {openReports: open.length} : {}),
    ...(details && canManage ? {reports: open.map(reportView)} : {}),
  };
}

export function contentSafetyDetails(room, key) {
  const contentSafety = publicContentSafety(room, key, {details: true});
  if (!contentSafety) return undefined;
  return {
    game: room.game,
    contentSafety,
    players: [...room.players.values(), ...room.waiting.values()].map(player => ({
      id: player.id, name: player.name, hasPhoto: Boolean(room.avatars?.has(player.id)),
    })),
    targets: {drawing: room.mode === 'sketch' && Boolean(room.party?.strokes), customQuiz: Boolean(room.customQuiz)},
  };
}

export function submitContentReport(room, key, data, now = Date.now()) {
  const participant = member(room, key);
  if (!participant) return fail(403, 'Join the room to report content.');
  if (data?.game !== room.game) return fail(409, 'The game has changed. Open room safety again.');
  if (!reportTargets.includes(data?.target) || !reportReasons.includes(data?.reason)) return fail(400, 'Choose what to report and a reason.');
  if (data.target === 'player' && !findPlayer(room, data.playerId)) return fail(400, 'Choose a player who is still in the room.');
  if (data.target !== 'player' && data.playerId !== undefined) return fail(400, 'Only a player report can include a player.');
  if (data.target === 'drawing' && !(room.mode === 'sketch' && room.party?.strokes)) return fail(409, 'There is no drawing in the current game.');
  if (data.target === 'custom-quiz' && !room.customQuiz) return fail(409, 'There is no custom quiz in the current game.');
  const safety = ensureContentSafety(room);
  const existing = safety.reports.find(report => report.resolvedAt === undefined && report.reporterId === participant.id
    && report.game === room.game && report.round === room.index && report.target === data.target
    && report.playerId === data.playerId && report.reason === data.reason);
  if (existing) return {status: 200, reportId: existing.id};
  if (safety.reports.filter(report => report.reporterId === participant.id && now - report.createdAt < reportWindowMs).length >= 5) {
    return fail(429, 'You have sent several reports. Please wait five minutes before sending another.');
  }
  if (safety.reports.filter(report => report.resolvedAt === undefined).length >= maxOpenReports) return fail(429, 'The host needs to review the existing reports first.');
  const report = {id: randomUUID(), reporterId: participant.id, target: data.target,
    ...(data.target === 'player' ? {playerId: data.playerId} : {}), reason: data.reason,
    game: room.game, round: room.index, createdAt: now};
  // Remove oldest resolved metadata first; never silently discard an open report.
  while (safety.reports.length >= maxStoredReports) {
    const index = safety.reports.findIndex(entry => entry.resolvedAt !== undefined);
    if (index < 0) return fail(429, 'The host needs to review the existing reports first.');
    safety.reports.splice(index, 1);
  }
  safety.reports.push(report);
  return {status: 201, reportId: report.id};
}

/** Removal is owned by server.js, which also stops game clocks and publishes. */
export function resolveContentReport(room, key, data, applyAction, now = Date.now()) {
  if (!canManageContent(room, key)) return fail(403, 'Only the TV host or captain can review reports.');
  if (data?.game !== room.game) return fail(409, 'The game has changed. Open room safety again.');
  if (!reportActions.includes(data?.action)) return fail(400, 'Choose a report action.');
  const report = room.contentSafetyState?.reports.find(entry => entry.id === data.reportId && entry.resolvedAt === undefined);
  if (!report) return fail(409, 'This report has already been reviewed or is no longer available.');
  if (['remove-photo', 'remove-player'].includes(data.action) && (report.target !== 'player' || !findPlayer(room, report.playerId))) {
    return fail(409, 'This report does not identify a player who is still in the room.');
  }
  if (data.action !== 'dismiss') {
    if (typeof applyAction !== 'function') return fail(503, 'This report action is unavailable.');
    const result = applyAction({...reportView(report), action: data.action});
    if (result?.error) return result;
    if (result !== true) return fail(409, 'This content is no longer available.');
  }
  report.resolvedAt = now;
  report.action = data.action;
  return {status: 204};
}
