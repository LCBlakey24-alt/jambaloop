// Rooms survive a server restart or a deploy (issue #41).
//
// Rooms live only in this server's memory, and Render's free plan has no disk that outlasts a deploy. So
// the server keeps no copy of its own. Every few seconds the TV is handed an encrypted copy of its room
// (a "keep"). When a new server takes over, the TV gives that copy back and the game carries on from
// where it was: the same players, scores, round, answers and clock.
//
// The copy holds everything the room holds, private parts included (player keys, roles, answers), so it
// is sealed with AES-256-GCM under ROOM_SEAL_KEY, a secret only the server knows. The TV can store it and
// pass it back but cannot read it or change it. Without ROOM_SEAL_KEY nothing is kept or restored.
//
// Players' selfies are large and change rarely, so they travel in a second sealed "faces" copy that the
// TV is sent only when they change.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';

const VERSION = 'k1';
// How old a kept copy may be when it comes back. A deploy takes a minute or two; this allows for a slow
// one and for a TV that was briefly off, without bringing back a game from a different evening.
export const KEEP_MAX_AGE_MS = 20 * 60 * 1000;

// Room fields that belong to this server process only: timers, open connections and caches. They are
// rebuilt after a restore (see resumeRoom in server.js).
const TRANSIENT = new Set(['clients', 'liveConnections', 'deadline', 'timer', 'autoTimer', 'hostUpdate', 'briefingTimer',
  'welcomeTimer', 'forkTimer', 'edgeTimer', 'wheelTimer', 'estimateTimers', 'heartsTimer', 'strikeTimer', 'strikeIdle', 'offerTimer', 'slamTimer', 'mainEventTimer', 'qr', 'marbleInvite', 'kept', 'keptFaces', 'keepWarned', 'computerTimer', 'computerTimerDue']);

/** The 32-byte key from ROOM_SEAL_KEY, or undefined when rooms are not kept. */
export function sealingKey(secret = process.env.ROOM_SEAL_KEY) {
  if (typeof secret !== 'string' || secret.length < 16) return undefined;
  return createHash('sha256').update('jambaloop room keep\0' + secret).digest();
}

const isPlain = value => {
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};
const isImage = value => typeof value === 'string' && value.startsWith('data:image/') && value.length > 256;

/**
 * Turn a room into plain JSON. Maps, Sets, shared and circular references, undefined and non-finite
 * numbers all come back exactly. Every container is written as [tag, id, ...] so it can be referred to
 * again by id. Selfies are swapped for ['i', n] and returned separately. Anything else that is not plain
 * data (timers, sockets) is left out and listed in `skipped`.
 */
export function encodeRoom(room) {
  const ids = new Map();
  const images = [];
  const imageIndex = new Map();
  const skipped = [];
  const encode = (value, path) => {
    if (value === undefined) return ['u'];
    if (value === null || typeof value === 'boolean') return value;
    if (typeof value === 'number') return Number.isFinite(value) ? value : ['n', String(value)];
    if (typeof value === 'string') {
      if (!isImage(value)) return value;
      if (!imageIndex.has(value)) { imageIndex.set(value, images.length); images.push(value); }
      return ['i', imageIndex.get(value)];
    }
    if (typeof value !== 'object') { skipped.push(path); return ['u']; }
    if (ids.has(value)) return ['r', ids.get(value)];
    if (value instanceof Date) return ['d', value.getTime()];
    // Selfies are held as JPEG bytes (room.avatars).
    if (Buffer.isBuffer(value)) {
      const text = 'bytes:' + value.toString('base64');
      if (!imageIndex.has(text)) { imageIndex.set(text, images.length); images.push(text); }
      return ['b', imageIndex.get(text)];
    }
    const id = ids.size;
    if (Array.isArray(value)) {
      ids.set(value, id);
      return ['a', id, value.map((item, index) => encode(item, path + '[' + index + ']'))];
    }
    if (value instanceof Map) {
      ids.set(value, id);
      return ['m', id, [...value].map(([key, item]) => [encode(key, path + '.key'), encode(item, path + '.' + String(key))])];
    }
    if (value instanceof Set) {
      ids.set(value, id);
      return ['s', id, [...value].map(item => encode(item, path + '{}'))];
    }
    if (!isPlain(value)) { skipped.push(path); return ['u']; }
    ids.set(value, id);
    const out = {};
    for (const [key, item] of Object.entries(value)) {
      if (path === 'room' && TRANSIENT.has(key)) continue;
      if (typeof item === 'function') continue;
      out[key] = encode(item, path + '.' + key);
    }
    return ['o', id, out];
  };
  const data = encode(room, 'room');
  return { data, images, skipped };
}

/** The room encodeRoom wrote, with its selfies put back (a missing selfie becomes undefined). */
export function decodeRoom(data, images = []) {
  const ids = new Map();
  const decode = node => {
    if (!Array.isArray(node)) return node;
    const [tag, id, body] = node;
    switch (tag) {
      case 'u': return undefined;
      case 'n': return Number(id);
      case 'd': return new Date(id);
      case 'i': return images[id];
      case 'b': return typeof images[id] === 'string' && images[id].startsWith('bytes:') ? Buffer.from(images[id].slice(6), 'base64') : undefined;
      case 'r':
        if (!ids.has(id)) throw new Error('Kept room refers to a missing part.');
        return ids.get(id);
      case 'a': { const out = []; ids.set(id, out); for (const item of body) out.push(decode(item)); return out; }
      case 'm': { const out = new Map(); ids.set(id, out); for (const [key, item] of body) out.set(decode(key), decode(item)); return out; }
      case 's': { const out = new Set(); ids.set(id, out); for (const item of body) out.add(decode(item)); return out; }
      case 'o': {
        const out = {};
        ids.set(id, out);
        for (const [key, item] of Object.entries(body)) {
          if (key === '__proto__') continue;
          const value = decode(item);
          // An undefined property is restored as absent, just as it was in practice before.
          if (value !== undefined || Array.isArray(item) && item[0] === 'u') out[key] = value;
        }
        return out;
      }
      default: throw new Error('Kept room has an unknown part.');
    }
  };
  return decode(data);
}

function seal(key, payload) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(VERSION));
  const body = Buffer.concat([cipher.update(gzipSync(Buffer.from(JSON.stringify(payload)), { level: 6 })), cipher.final()]);
  return VERSION + '.' + Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}

function unseal(key, sealed) {
  if (typeof sealed !== 'string' || !sealed.startsWith(VERSION + '.')) throw new Error('This is not a kept room.');
  const raw = Buffer.from(sealed.slice(VERSION.length + 1), 'base64url');
  if (raw.length < 29) throw new Error('This is not a kept room.');
  const decipher = createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12));
  decipher.setAAD(Buffer.from(VERSION));
  decipher.setAuthTag(raw.subarray(12, 28));
  const body = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]);
  return JSON.parse(gunzipSync(body, { maxOutputLength: 16 * 1024 * 1024 }).toString());
}

const digestOf = images => createHash('sha256').update(images.join('\n')).digest('base64url').slice(0, 22);

/**
 * The sealed copies of a room for its TV. `faces` is only sealed again when the selfies have changed
 * since `previousFaces` (a digest); otherwise it is left out and the TV keeps the one it has.
 */
export function keepRoom(key, room, { now = Date.now(), previousFaces } = {}) {
  const { data, images, skipped } = encodeRoom(room);
  const faces = digestOf(images);
  const sealedRoom = seal(key, { kind: 'room', code: room.code, host: room.host, sealedAt: now, faces, data });
  const sealedFaces = faces === previousFaces ? undefined : seal(key, { kind: 'faces', code: room.code, faces, images });
  return { room: sealedRoom, faces: sealedFaces, digest: faces, skipped };
}

/**
 * Open a kept room. Refused when it was not sealed by this server's key, has been altered, belongs to
 * another room, or is older than KEEP_MAX_AGE_MS. A faces copy that does not match is ignored, so the
 * room comes back without selfies rather than not at all.
 */
export function openKept(key, sealedRoom, sealedFaces, { now = Date.now(), maxAge = KEEP_MAX_AGE_MS } = {}) {
  let kept;
  try { kept = unseal(key, sealedRoom); } catch { throw Object.assign(new Error('This room copy cannot be used.'), { status: 400 }); }
  if (kept?.kind !== 'room' || typeof kept.code !== 'string' || typeof kept.host !== 'string')
    throw Object.assign(new Error('This room copy cannot be used.'), { status: 400 });
  if (!(now - kept.sealedAt <= maxAge)) throw Object.assign(new Error('This room copy has expired and is too old to bring back.'), { status: 410 });
  let images = [];
  if (sealedFaces) {
    try {
      const faces = unseal(key, sealedFaces);
      if (faces?.kind === 'faces' && faces.code === kept.code && faces.faces === kept.faces && Array.isArray(faces.images)) images = faces.images;
    } catch { /* the room still comes back, without selfies */ }
  }
  const room = decodeRoom(kept.data, images);
  return { room, sealedAt: kept.sealedAt, code: kept.code, host: kept.host };
}
