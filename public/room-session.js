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

export function clearRoomSession() {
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
    const code = new URL(value.trim()).searchParams.get('join');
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
