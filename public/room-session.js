const storageKey = 'quiz-club-room-history';
const sessionKey = 'quizmas-session';
const maxAge = 24 * 60 * 60 * 1000;

// The Jambaloop Fire TV app (fire-tv-app/). When Fire OS stops its page engine, or closes the app in the
// background, the app opens a brand-new page, and a new page starts with empty session storage. In that
// app only, the room this TV was showing is also kept in local storage for up to 12 hours (a long games night), so the new page
// can go straight back to it and the phones are not left waiting. It is cleared when the TV leaves the
// room. Ordinary browsers keep the tab-only session storage, as before.
const tvAppKey = 'jambaloop-tv-app-room';
export const tvAppRoomMaxAge = 12 * 60 * 60 * 1000;
const inTvApp = () => /\bJambaloopTV\//.test(globalThis.navigator?.userAgent ?? '');
const valid = saved => typeof saved?.code === 'string' && /^\d{6}$/.test(saved.code) &&
  typeof saved.key === 'string' && saved.key && typeof saved.host === 'boolean';

function restoreTvAppRoom() {
  if (!inTvApp()) return;
  try {
    const kept = JSON.parse(localStorage.getItem(tvAppKey) ?? 'null');
    if (valid(kept?.session) && Number.isFinite(kept.saved) && Date.now() - kept.saved < tvAppRoomMaxAge) {
      sessionStorage.setItem(sessionKey, JSON.stringify(kept.session));
      return kept.session;
    }
    localStorage.removeItem(tvAppKey);
  } catch {
    // Without storage the TV app opens its home screen, as a browser would.
  }
}

export function restoreRoomSession() {
  try {
    const raw = sessionStorage.getItem(sessionKey);
    if (raw === null) return restoreTvAppRoom();
    const saved = JSON.parse(raw);
    if (valid(saved)) return saved;
  } catch {
    // Unavailable storage or a malformed value does not prevent opening the app.
  }
  clearRoomSession();
}

export function saveRoomSession(session) {
  try { sessionStorage.setItem(sessionKey, JSON.stringify(session)); } catch {
    // The active game remains playable without browser storage.
  }
  if (inTvApp() && valid(session)) {
    try { localStorage.setItem(tvAppKey, JSON.stringify({ session, saved: Date.now() })); } catch {
      // The TV app still plays; it simply cannot rejoin by itself after its page engine is stopped.
    }
  }
}

// The sealed copy of the TV's room that the server hands it (room-handover.js on the server). The TV
// cannot read it; it only gives it back if the server restarts, so the game carries on. Kept with the
// session, and in the TV app's local storage too, so a reloaded page still has it.
const keepKey = 'jambaloop-room-keep';
const validKeep = kept => typeof kept?.code === 'string' && /^\d{6}$/.test(kept.code) && typeof kept.room === 'string' && kept.room.length > 0;

export function saveRoomKeep(kept) {
  if (!validKeep(kept)) return;
  const text = JSON.stringify(kept);
  try { sessionStorage.setItem(keepKey, text); } catch {
    // Too large or no storage: the copy held in memory still works while the page stays open.
  }
  if (inTvApp()) {
    try { localStorage.setItem(keepKey, text); } catch {
      // As above.
    }
  }
}

export function roomKeep(code) {
  for (const read of [() => sessionStorage.getItem(keepKey), () => inTvApp() ? localStorage.getItem(keepKey) : null]) {
    try {
      const kept = JSON.parse(read() ?? 'null');
      if (validKeep(kept) && kept.code === code) return kept;
    } catch {
      // Unavailable storage: nothing kept.
    }
  }
}

export function clearRoomKeep() {
  try { sessionStorage.removeItem(keepKey); } catch {
    // Nothing kept.
  }
  try { localStorage.removeItem(keepKey); } catch {
    // Nothing kept.
  }
}

export function clearRoomSession() {
  clearRoomKeep();
  try { sessionStorage.removeItem(sessionKey); } catch {
    // The in-memory session is managed by the app.
  }
  try { localStorage.removeItem(tvAppKey); } catch {
    // Nothing kept for the TV app.
  }
}

export function recentRooms() {
  try {
    const records = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    return Array.isArray(records) ? records.filter(item =>
      item?.expires > Date.now() && parseRoomCode(item.code) === item.code && typeof item.key === 'string' && !item.host) : [];
  } catch {
    return [];
  }
}

export function parseRoomCode(value) {
  if (typeof value !== 'string') return '';
  const compact = value.trim().replace(/[\s-]/g, '');
  if (/^\d{6}$/.test(compact)) return compact;
  try {
    const url = new URL(value.trim());
    const marbleInvite = (url.protocol === 'https:' || url.protocol === 'http:') && url.pathname === '/marble-preview/room.html';
    const code = url.searchParams.get('join') ?? (marbleInvite ? url.searchParams.get('room') : null);
    return /^\d{6}$/.test(code ?? '') ? code : '';
  } catch {
    return '';
  }
}

export function rememberedPlayer(code) {
  return recentRooms().find(item => item.code === code);
}

function write(records) {
  try { localStorage.setItem(storageKey, JSON.stringify(records)); } catch {
    // The current room can still be played when the browser blocks local storage.
  }
}

export function rememberPlayer(session) {
  if (session.host) return;
  const recent = recentRooms();
  const previous = recent.find(item => item.code === session.code && item.key === session.key);
  const records = recent.filter(item => item.code !== session.code);
  records.unshift({ ...previous, ...session, expires: Date.now() + maxAge });
  write(records.slice(0, 12));
}

export function forgetPlayer(code) {
  write(recentRooms().filter(item => item.code !== code));
}

// A phone told "room not found" keeps its saved seat for 20 minutes (owner, 5 December 2026), the same time a
// TV's sealed copy can bring the room back after a restart (KEEP_MAX_AGE_MS in room-handover.js). Scanning the
// code again or "Resume a recent room" then returns to the same seat once the TV has restored the room, instead
// of finding the nickname taken. The 20 minutes count from the first "not found"; a later one does not extend it.
export const missingRoomSeatMs = 20 * 60 * 1000;
export function keepPlayerAfterMissing(code, now = Date.now()) {
  const records = recentRooms();
  const record = records.find(item => item.code === code);
  if (!record) return;
  record.missingSince ??= now;
  record.expires = Math.min(record.expires, record.missingSince + missingRoomSeatMs);
  write(records);
}

// A join can reach the room while its reply is lost on the way back (a phone between Wi-Fi and mobile data).
// Each join carries a random id, the same one while this page keeps trying the same name in the same room,
// so the room sees a second try as the same join and gives back the seat it already made, instead of
// "That nickname is taken" and an empty seat nobody can use. Held in memory only.
let joinAttempt;
export function joinAttemptId(code, name) {
  const who = String(name).normalize('NFC').trim();
  if (joinAttempt?.code !== code || joinAttempt.name !== who) {
    let id;
    try {
      const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
      id = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    } catch {
      // Without a random source the join is sent with no id, exactly as before.
    }
    joinAttempt = { code, name: who, id };
  }
  return joinAttempt.id;
}
