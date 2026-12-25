import { isComputerKey } from './computer-players.js';

export const reconnectWindow = 18_000;

export function liveConnection(room, key) {
  const response = room.liveConnections?.get(key);
  return response && !response.destroyed && !response.writableEnded ? response : undefined;
}

// Computer players are always here: presence grace, "away", host passes and free misses never apply to them.
export function isConnected(room, key, now = Date.now()) {
  if (isComputerKey(key)) return true;
  return Boolean(liveConnection(room, key)) || (room.lastSeen.get(key) ?? 0) + reconnectWindow > now;
}

// Spot the Bluff and Sketch Sprint need three players connected to start a round (party audit, 30 November
// 2026). A phone asleep for a moment used to end the whole match. Now the first Next while short holds the
// game and says why; players who reconnect let it carry on; a deliberate second press (not a double tap)
// ends the match, so the room is never stuck. Returns true while the game should hold.
export const SHORT_HANDED_CONFIRM_MS = 3000;
export function holdWhileShortHanded(room, party, needed, now = Date.now()) {
  return holdUnlessReady(party, connectedPlayers(room).length >= needed, now);
}

// The same hold for a game whose own test of "enough here" is not a head count (Shade: the next clue-giver and
// one guesser). `ready` is that test, made by the caller.
export function holdUnlessReady(party, ready, now = Date.now()) {
  if (ready) { party.shortSince = undefined; return false; }
  if (party.shortSince === undefined) { party.shortSince = now; return true; }
  return now - party.shortSince < SHORT_HANDED_CONFIRM_MS;
}

// What the hold tells the screens: how many are connected, and only while that is still too few. Once the
// phones are back the notice goes, rather than saying "only 3 players are connected" to a full room.
export function shortHandedCount(room, party, needed) {
  if (party?.shortSince === undefined) return undefined;
  const count = connectedPlayers(room).length;
  return count < needed ? count : undefined;
}

export function connectedPlayers(room) {
  const now = Date.now();
  return [...room.players.keys()].filter(key => isConnected(room, key, now));
}

export function responseTarget(room, submissions = room.answers) {
  let total = 0;
  for (const [key, player] of room.players) {
    if (submissions.has(key) || (player.lives !== 0 && isConnected(room, key))) total++;
  }
  return total;
}

export function touchPlayer(room, key) {
  // The TV is touched too, so the room knows how long it has been away (tvGone below).
  if (room.players.has(key) || room.waiting.has(key) || (key !== undefined && key === room.host)) room.lastSeen.set(key, Date.now());
  noteQuestionPresence(room, key);
}

// Stuck rooms (owner, 5 December 2026). The TV counts as gone once its live stream has been closed for longer
// than the same reconnect grace a phone gets. Only then may the captain cover the steps that are normally the
// TV's alone (captain-cover.js); a TV that comes back is in charge again at once.
export function tvGone(room, now = Date.now()) {
  return !liveConnection(room, room.host) && (room.lastSeen?.get(room.host) ?? 0) + reconnectWindow <= now;
}

/** The captain's own key, only while the TV is gone: the key that may cover a TV step. */
export function captainCovers(room, key, now = Date.now()) {
  return key !== undefined && key === room.captain && room.players.has(key) && tvGone(room, now);
}

// A phone that dies, goes out of range or falls asleep can leave its live stream looking open for minutes. So each phone
// also says "here" every three or four seconds (/here; its stream opens with a promise to, x-says-here), and one that
// has then been silent for this long has gone, whatever its stream says: a missed one is allowed for. A phone that never
// promised (a page from before 23 December 2026) is judged by its stream alone. `room.heard` belongs to this server
// only. It is not a sign of taking part, so it changes nothing about answers, free misses or how long a room is kept.
export const quietPhoneMs = 7500;
// Its last word came a little before it went: about this long.
const lastWordMs = 2000;
export function noteHere(room, key, now = Date.now()) {
  if (room.players.has(key) || room.waiting.has(key)) (room.heard ??= new Map()).set(key, now);
}

const quietFor = (room, key, now) => now - Math.max(room.lastSeen?.get(key) ?? 0, room.heard?.get(key) ?? 0);

/** True once a phone has been gone for `ms`: no live stream, or an open one gone silent. Never a computer player. */
export function phoneGone(room, key, ms, now = Date.now()) {
  if (isComputerKey(key)) return false;
  if (liveConnection(room, key)) return Boolean(room.heard?.has(key)) && quietFor(room, key, now) >= Math.max(ms + lastWordMs, quietPhoneMs);
  return quietFor(room, key, now) >= ms;
}

/** True as soon as a phone may have gone: its stream is closed, or it has missed saying "here". */
export function phoneInDoubt(room, key, now = Date.now()) {
  return !isComputerKey(key) && (!liveConnection(room, key) || Boolean(room.heard?.has(key)) && quietFor(room, key, now) >= 4500);
}

// How long the captain's phone must have been gone before somebody else is made captain (owner, 23 December 2026).
// With presence checked every 3 seconds, that is 10 to 15 seconds. CAPTAIN_AWAY_MS is for tests only.
export const captainAwayMs = /^\d+$/.test(process.env.CAPTAIN_AWAY_MS ?? '') ? Number(process.env.CAPTAIN_AWAY_MS) : 10_000;

// "Away for a while": a phone that has been disconnected this long can have its seat removed in the lobby.
// LONG_AWAY_MS is for tests only.
export const longAwayMs = /^\d+$/.test(process.env.LONG_AWAY_MS ?? '') ? Number(process.env.LONG_AWAY_MS) : 120_000;
export function longAway(room, key, now = Date.now()) {
  // A modern phone may stop sending heartbeats before its transport closes. Use the same
  // presence signal as rejoining and captain transfer, without shortening the reconnect grace.
  return phoneGone(room, key, Math.max(longAwayMs, reconnectWindow), now);
}

export function trackConnection(room, key, response) {
  // When this phone's present spell of being connected began: kept across a reconnect inside the grace.
  room.connectedSince ??= new Map();
  if (!room.connectedSince.has(key) || !isConnected(room, key)) room.connectedSince.set(key, Date.now());
  room.liveConnections.set(key, response);
  // A new stream, perhaps on another phone: what the last one said is nothing to do with it.
  room.heard?.delete(key);
  noteQuestionPresence(room, key);
  response.once('close', () => {
    // A delayed close from an old transport must not clear its replacement.
    if (room.liveConnections.get(key) !== response) return;
    room.liveConnections.delete(key);
    touchPlayer(room, key);
  });
}

// ---- Fair to a sleeping phone (owner, 5 December 2026) ----
// Who was here at any point while a question was open. A phone counts from the moment the question opens if its
// live stream is open, and otherwise from its first request or stream during the question. The reconnect grace is
// deliberately not counted: a phone whose stream closed just before the question, and that never came back, was
// away for all of it. Plain data (a Set of player keys), so it travels in the TV's sealed copy mid-question.
//
// A phone asleep with its stream still open (owner, 8 December 2026). A sleeping phone can leave its stream
// half-open for minutes, so an open stream alone used to count as here however long the phone had done nothing.
// `room.questionActivity` records who made a request or opened a stream since the question opened (an answer is a
// request). When the next question opens, a player missing from it has sat through one more whole silent question
// (`player.quietQuestions`); any sign of life sets the count back to 0. A phone is treated as away, despite its open
// stream, only once it has sat through `dozingQuestions` whole silent questions, has not been heard from for
// `dozingMs`, and has done nothing during this question either. Being wrongly thought away can only help a
// player (a free miss, or not counting in a team's average). It never decides when a question closes:
// responseTarget still waits for every connected phone, so a slow player is never locked out.
export const dozingQuestions = 2;
// DOZING_MS is for tests only; the live rule is a minute.
export const dozingMs = /^\d+$/.test(process.env.DOZING_MS ?? '') ? Number(process.env.DOZING_MS) : 60_000;

export function watchQuestionPresence(room) {
  if (room.questionActivity instanceof Set) {
    for (const [key, player] of room.players) player.quietQuestions = room.questionActivity.has(key) ? 0 : (player.quietQuestions ?? 0) + 1;
  }
  room.questionPresence = new Set([...room.players.keys()].filter(key => liveConnection(room, key)));
  room.questionActivity = new Set();
}

export function noteQuestionPresence(room, key) {
  if (!room.players.has(key)) return;
  if (room.questionPresence instanceof Set) room.questionPresence.add(key);
  if (room.questionActivity instanceof Set) room.questionActivity.add(key);
}

function dozing(room, key, now) {
  if (!(room.questionActivity instanceof Set) || room.questionActivity.has(key)) return false;
  return (room.players.get(key)?.quietQuestions ?? 0) >= dozingQuestions && now - (room.lastSeen?.get(key) ?? 0) >= dozingMs;
}

// With no record (a copy from an older server), everyone counts as present: nobody is given a free miss on a guess.
export function presentDuringQuestion(room, key, now = Date.now()) {
  if (!(room.questionPresence instanceof Set) || isComputerKey(key)) return true;
  if (!liveConnection(room, key) && !room.questionPresence.has(key)) return false;
  return !dozing(room, key, now);
}

// One free miss per game for a player whose phone was away for the whole question and who did not answer, in the
// games where a miss costs a heart or a life or puts you out (Knockout, Brain Ladder, Way Off, More or Less
// elimination). The first time it is spent and recorded against this step; after that the usual rules apply, so
// leaving never makes anyone immune. Callers ask only for players who would otherwise lose something.
export function spendFreeMiss(room, key, step = room.index) {
  const player = room.players.get(key);
  if (!player || player.freeMissUsed || presentDuringQuestion(room, key)) return false;
  player.freeMissUsed = true;
  player.freeMissAt = step;
  return true;
}
