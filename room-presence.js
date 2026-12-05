export const reconnectWindow = 18_000;

export function liveConnection(room, key) {
  const response = room.liveConnections?.get(key);
  return response && !response.destroyed && !response.writableEnded ? response : undefined;
}

export function isConnected(room, key, now = Date.now()) {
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
  if (room.players.has(key) || room.waiting.has(key)) room.lastSeen.set(key, Date.now());
  noteQuestionPresence(room, key);
}

export function trackConnection(room, key, response) {
  room.liveConnections.set(key, response);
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
export function watchQuestionPresence(room) {
  room.questionPresence = new Set([...room.players.keys()].filter(key => liveConnection(room, key)));
}

export function noteQuestionPresence(room, key) {
  if (room.questionPresence instanceof Set && room.players.has(key)) room.questionPresence.add(key);
}

// With no record (a copy from an older server), everyone counts as present: nobody is given a free miss on a guess.
export function presentDuringQuestion(room, key) {
  return Boolean(liveConnection(room, key)) || !(room.questionPresence instanceof Set) || room.questionPresence.has(key);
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
