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
  if (connectedPlayers(room).length >= needed) { party.shortSince = undefined; return false; }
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
}

export function trackConnection(room, key, response) {
  room.liveConnections.set(key, response);
  response.once('close', () => {
    // A delayed close from an old transport must not clear its replacement.
    if (room.liveConnections.get(key) !== response) return;
    room.liveConnections.delete(key);
    touchPlayer(room, key);
  });
}
