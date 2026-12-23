// Recorded sound effects and music for the TV (original ElevenLabs Sound
// Effects and Music, public/audio). Only when the host turns Sound on;
// phones stay silent. Effects are decoded once and played through Web Audio;
// music plays from an <audio> element so it can loop and dip under the hosts.
import { assetUrl } from './asset-url.js';
import { createLimit, soundOut } from './sound-out.js';
const effects = new Map();
const limit = createLimit();

function load(context, name) {
  if (!effects.has(name)) {
    effects.set(name, fetch(assetUrl(`/audio/sfx/${name}.mp3`)).then(response => response.arrayBuffer())
      .then(data => context.decodeAudioData(data)).catch(() => null));
  }
  return effects.get(name);
}

/** Warm the cache so the first reveal isn't late. */
export function preloadSfx(context, names) {
  if (context) names.forEach(name => load(context, name));
}

/** Play one effect `at` seconds from now. Resolves to its `fade(seconds)`, for a sound that must end early. */
export async function playSfx(context, name, { volume = 0.55, at = 0 } = {}) {
  if (context?.state !== 'running') return;
  const buffer = await load(context, name);
  if (!buffer || context.state !== 'running') return;
  const start = context.currentTime + at;
  // A few of the same effect may overlap; a whole room answering at once does not become a roar.
  if (!limit.allows(name, context.currentTime, start, start + (buffer.duration || 0.5))) return;
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = buffer;
  gain.gain.value = Math.min(1, volume * effectLift);
  source.connect(gain).connect(soundOut(context));
  source.start(start);
  return {fade(seconds = .1) {
    const now = context.currentTime;
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + seconds);
    source.stop(now + seconds);
  }};
}

let music;
let musicName;
// Loud enough to hear across a room of people (owner, 22 December 2026: "it's too quiet"), and louder again on the
// 23rd now that no voice has to be heard over it. In play it was 0.12, then 0.52.
const musicLevel = { lobby: 0.62, finale: 0.8, decider: 0.75 };
const themeLevel = 0.7; // the game on show in the lobby
const playingLevel = 0.92; // of that, once the game is under way
const speechLevel = 0.1; // while the hosts are talking: still well under the voice
const dippedLevel = 0.45; // of its usual level, under a drum-roll or an answer
const effectLift = 1.3; // effects rise with the music, so a correct answer still cuts through
// These four tracks were recorded about 4 dB quieter than the rest.
const quietTracks = new Set(['game-offer', 'game-slamdeck', 'game-edge', 'game-strike']);

/** Start (or keep) a music bed; looping tracks repeat until stopped. */
let musicQuiet = false;
let musicDucked = false;
let filmPlaying = false;

// The film carries its own musical score. Returning to the room restores the
// current room track, including a track changed while the film was playing.
export function muteMusicForFilm(playing) {
  filmPlaying = playing;
  if (music) music.muted = playing;
}
const levelNow = () => Math.min(1, (musicDucked ? speechLevel : (musicLevel[musicName] ?? themeLevel) * (musicQuiet ? playingLevel : 1))
  * (quietTracks.has(musicName) ? 1.52 : 1)) * musicDip;

/** The music steps back for a drum-roll or an answer, then comes up again by itself: `seconds` at the lower level. */
let musicDip = 1;
let dipEnds = 0;
let dipStep;
export function dipMusic(seconds = 1.5) {
  dipEnds = Math.max(dipEnds, Date.now() + seconds * 1000);
  if (dipStep) return;
  const step = () => {
    const target = Date.now() < dipEnds ? dippedLevel : 1;
    // Down in an eighth of a second, back up over about half a second.
    musicDip = target < musicDip ? Math.max(target, musicDip - 0.2) : Math.min(target, musicDip + 0.05);
    if (music) music.volume = levelNow();
    dipStep = musicDip === 1 ? undefined : setTimeout(step, 40);
  };
  step();
}
/** `then` names the track that follows one that does not loop, so the room never falls silent. */
export function playMusic(name, { loop = true, quiet = false, fallback, then } = {}) {
  if (musicName === name && music && !music.paused) {
    // Same tune, different moment: glide between browsing and in-game volume.
    if (musicQuiet !== quiet) { musicQuiet = quiet; music.volume = levelNow(); }
    return;
  }
  stopMusic();
  const track = new Audio(assetUrl(`/audio/music/${name}.mp3`));
  music = track;
  musicName = name;
  musicQuiet = quiet;
  musicPace = 1; // a new track always starts at its own speed
  track.loop = loop;
  track.muted = filmPlaying;
  track.volume = levelNow();
  // A game without its own theme yet falls back to the house music.
  if (fallback) track.addEventListener('error', () => { if (music === track) { music = undefined; musicName = undefined; playMusic(fallback, { loop, quiet }); } }, { once: true });
  if (then) track.addEventListener('ended', () => { if (music === track) playMusic(then, { quiet: true }); }, { once: true });
  track.play()?.catch(() => { if (music === track) musicName = undefined; });
}

export function stopMusic() {
  if (!music) return;
  const fading = music;
  music = undefined;
  musicName = undefined;
  const step = () => {
    fading.volume = Math.max(0, fading.volume - 0.04);
    if (fading.volume > 0) setTimeout(step, 40); else fading.pause();
  };
  step();
}

/**
 * Play the current track faster and higher (or back at 1, as recorded). The pitch climbs with the speed because the
 * browser's pitch correction is off. It belongs to the track that is playing: the next one starts at 1.
 */
let musicPace = 1;
export function paceMusic(rate = 1) {
  const pace = Math.min(2, Math.max(0.5, Number(rate) || 1));
  // Steps under half a percent cannot be heard, so they are left until they add up.
  if (!music || pace === musicPace || (pace !== 1 && Math.abs(pace - musicPace) < 0.004)) return;
  for (const key of ['preservesPitch', 'webkitPreservesPitch', 'mozPreservesPitch']) if (key in music) music[key] = false;
  music.playbackRate = musicPace = pace;
}

/** The speed for a clock that is `spent` (0 to 1) of the way through: slow to build, then most of the rise in the last third. */
export const tensionRate = (spent, top = 1.6) => 1 + (top - 1) * Math.min(1, Math.max(0, spent)) ** 3;

/**
 * A heartbeat that quickens as a clock runs out: one a second at `span` seconds left, about three a second at the end.
 * Returns the seconds left at each beat from `from` down to just before `to`. Asking again from that `to` never
 * repeats or misses one, so a caller can ask a little ahead of time.
 */
export function heartbeats(from, to, span = 30) {
  const slowest = 1, quickest = 0.3, fall = slowest - quickest;
  const beatAt = left => -span / fall * Math.log(quickest + fall * left / span);
  const beats = [];
  for (let beat = Math.max(0, Math.floor(beatAt(Math.min(from, span)))); ; beat++) {
    const left = span * (Math.exp(-fall * beat / span) - quickest) / fall;
    if (left <= Math.max(0, to)) return beats;
    if (left <= from) beats.push(left);
  }
}

/** True while a host is talking over the music. */
export const musicIsDucked = () => musicDucked;

/** Dip the music while Max and Poppy are talking. */
export function duckMusic(down) {
  musicDucked = down;
  if (music) music.volume = levelNow();
}
