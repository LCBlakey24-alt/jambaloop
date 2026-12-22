// Optional single-channel Jambaloop narrator. Pre-recorded MP3 where available;
// otherwise speechSynthesis reads the exact transcript locally (no AI calls or charges).
import { narration, narratorAsset } from './narration-scripts.js';
import { sharedSeats } from './game-config.js';
import { duoIntros, sharedIntros, hosts, spoken, welcomeScript, castNames } from './duo-intros.js';
import { duoTake } from './duo-recordings.js';
import { outdatedTakes, playableTake } from './outdated-recordings.js';
import { duckMusic } from './sfx.js';
import { assetUrl } from './asset-url.js';
import { onSubtitles, subtitlesOn } from './device.js';

let currentMode = null;
let currentAudio = null;
let currentSpeech = null;
let generation = 0;

function presentation(mode, playing, message = '') {
  if (!mode) return;
  const btn = document.querySelector(`[data-action="narrator-toggle"][data-mode="${mode}"]`);
  if (!btn) return;
  btn.setAttribute('aria-pressed', String(playing));
  const label = btn.querySelector('[data-narrator-label]');
  if (label) label.textContent = playing ? 'Stop narration' : 'Listen to intro';
  const symbol = btn.querySelector('[data-narrator-symbol]');
  if (symbol) symbol.textContent = playing ? '■' : '▶';
  const status = btn.closest('.narrator-controls')?.querySelector('[data-narrator-status]');
  if (status) status.textContent = message || (playing ? 'Playing introduction' : 'Ready to listen');
}

export function stopNarration() {
  stopReading();
  stopHost();
}
function stopHost() {
  generation += 1;
  const previous = currentMode;
  const audio = currentAudio;
  const speech = currentSpeech;
  currentMode = null;
  currentAudio = null;
  currentSpeech = null;
  if (audio) {
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  }
  if (speech && 'speechSynthesis' in window) speechSynthesis.cancel();
  hideCaption();
  presentation(previous, false);
}

function finished(mode, token, message = '') {
  if (token !== generation || currentMode !== mode) return;
  stopHost();
  if (message) presentation(mode, false, message);
}

function browserSpeech(mode, token) {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    finished(mode, token, 'Voice playback is unavailable on this device. Read the introduction below.');
    return;
  }
  const utterance = new SpeechSynthesisUtterance(narration[mode]);
  utterance.lang = 'en-GB';
  utterance.rate = 1.06;
  utterance.pitch = 1.0;
  utterance.volume = 0.82;
  const voices = speechSynthesis.getVoices();
  utterance.voice = voices.find(voice => voice.lang.toLowerCase() === 'en-gb' && voice.localService) ||
    voices.find(voice => voice.lang.toLowerCase() === 'en-gb') || null;
  utterance.onend = () => finished(mode, token);
  utterance.onerror = () => finished(mode, token, 'Speech could not start. You can still read the introduction below.');
  currentSpeech = utterance;
  presentation(mode, true, 'Reading aloud using this device');
  try { speechSynthesis.speak(utterance); }
  catch { finished(mode, token, 'Speech is not supported here. Read the introduction below.'); }
}

/* ------------------------------------------------------- double act -- */
// Two hosts take turns. Recorded clips play where they exist; otherwise the device's British voices read the
// lines. The words are written on screen when subtitles are on, and always when no voice can say them.
let caption;
let line;

function showCaption(host, text, { heard = true } = {}) {
  if (typeof document === 'undefined') return;
  duckMusic(true);
  line = { host, text, heard };
  drawCaption();
}
/** The device voice starts, or fails, after its line was put up. */
function heardLine(host, text, heard) {
  if (line?.host !== host || line.text !== text || line.heard === heard) return;
  line.heard = heard;
  drawCaption();
}

function drawCaption() {
  if (!line) return;
  if (line.heard && !subtitlesOn()) { watchControls(false); caption?.remove(); return; }
  const { host, text } = line;
  caption ??= Object.assign(document.createElement('div'), { className: 'duo-caption' });
  caption.setAttribute('role', 'status');
  caption.dataset.host = host;
  caption.innerHTML = '';
  const name = document.createElement('b');
  name.textContent = hosts[host].name;
  const words = document.createElement('span');
  words.textContent = text;
  caption.append(name, words);
  if (!caption.isConnected) document.body.append(caption);
  placeCaption();
  watchControls(true);
}

function hideCaption() { line = undefined; watchControls(false); caption?.remove(); duckMusic(false); }
// Turning subtitles on part-way through a line shows that line at once.
onSubtitles(() => drawCaption());

// A caption never covers a control the host needs (13 December 2026: on a 1280 × 720 TV So Close's
// Reveal answer sat half under it). It keeps to the bottom of the screen unless a visible control is
// underneath; then it moves to the top, and back again once the bottom is clear. The caption itself
// ignores the pointer, so this is about what can be seen and read, not what can be tapped.
const CONTROLS = 'button, a[href], input, select, textarea, [role="button"]';
const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
function coveredControls() {
  const area = caption.getBoundingClientRect();
  let count = 0;
  for (const control of document.querySelectorAll(CONTROLS)) {
    if (caption.contains(control)) continue;
    const box = control.getBoundingClientRect();
    if (!box.width || !box.height || !overlaps(box, area)) continue;
    if (getComputedStyle(control).visibility === 'hidden') continue;
    // A control under a full-screen show (the welcome, a guide) cannot be seen, so it does not move the caption.
    const top = document.elementFromPoint?.((Math.max(box.left, 0) + Math.min(box.right, innerWidth)) / 2,
      (Math.max(box.top, 0) + Math.min(box.bottom, innerHeight)) / 2);
    if (top && !control.contains(top) && !top.contains(control)) continue;
    count += 1;
  }
  return count;
}
export function placeCaption() {
  if (!caption?.isConnected || typeof caption.getBoundingClientRect !== 'function' || typeof document.querySelectorAll !== 'function') return;
  caption.dataset.place = 'bottom';
  const below = coveredControls();
  if (!below) return;
  caption.dataset.place = 'top';
  const above = coveredControls();
  // Both cover something: the top is chosen only when it covers less.
  caption.dataset.place = above < below ? 'top' : 'bottom';
}
// The screen behind a caption can change while it is up (the host advances, a button appears), so the place is
// checked again then, at most once a frame, and only while a caption is showing.
let controlWatch;
let placing = 0;
const placeSoon = () => {
  if (placing || typeof requestAnimationFrame !== 'function') return;
  placing = requestAnimationFrame(() => { placing = 0; placeCaption(); });
};
function watchControls(on) {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  if (!on) {
    controlWatch?.disconnect();
    controlWatch = undefined;
    window.removeEventListener?.('resize', placeSoon);
    return;
  }
  if (controlWatch || typeof MutationObserver !== 'function') return;
  controlWatch = new MutationObserver(records => {
    if (records.some(record => !caption?.contains(record.target))) placeSoon();
  });
  controlWatch.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  window.addEventListener('resize', placeSoon);
}

const lowerVoices = new Set(['max', 'baz', 'clive', 'vince', 'vesper']);
// How long a recorded take may make no progress before it is treated as lost.
const TAKE_STALL_MS = 8000;
// How long the device voice may take to start a line before its words are shown instead.
const SILENT_MS = 1500;

function hostVoice(host) {
  const voices = 'speechSynthesis' in window ? speechSynthesis.getVoices().filter(voice => /^en-GB/i.test(voice.lang)) : [];
  const male = /male|daniel|george|arthur|ryan|oliver|thomas|brian/i;
  const female = /female|serena|kate|martha|libby|sonia|hazel|susan|amy|emma|lily/i;
  const lowerVoice = lowerVoices.has(host);
  const pick = lowerVoice ? voices.find(voice => male.test(voice.name) && !/female/i.test(voice.name)) : voices.find(voice => female.test(voice.name));
  return pick ?? voices[lowerVoice ? 0 : Math.min(1, voices.length - 1)] ?? null;
}

function playDuo(mode, token, { lines = duoIntros[mode], onLine, onDone, recordedOnly = false } = {}) {
  const live = () => token === generation && currentMode === mode;
  const done = () => { if (!live()) return; hideCaption(); finished(mode, token); onDone?.(); };
  // An outdated take (its words are no longer true) is treated as unrecorded: the device voice reads the script.
  const timings = playableTake(mode);
  // Recorded: one take of the whole exchange; subtitles follow its line timings.
  if (timings && timings.length === lines.length) {
    const audio = new Audio(assetUrl(duoTake(mode)));
    currentAudio = audio;
    audio.volume = 0.9;
    let shown = -1;
    const follow = () => {
      if (!live()) return;
      let index = 0;
      while (index + 1 < timings.length && audio.currentTime >= timings[index + 1][0]) index++;
      if (index === shown) return;
      shown = index;
      const [host, text] = lines[index];
      showCaption(host, spoken(text));
      onLine?.(index, lines[index]);
    };
    const fallback = () => {
      // Some browsers both reject play() and fire an error for the same failure.
      if (!live() || currentAudio !== audio) return;
      currentAudio = null;
      audio.onerror = null;
      audio.onended = null;
      audio.pause();
      if (recordedOnly) done();
      else speakLines(mode, token, lines, { onLine, onDone });
    };
    // A take that stops arriving (a poor connection) fires neither ended nor error. Without this watch the
    // hosts would stay "talking" for good: no later line could start and the music would stay turned down.
    // A take that never began is handed to the device voice, like a refused one; one cut off part-way ends.
    let heard = Date.now();
    const progress = () => { heard = Date.now(); follow(); };
    const watch = setInterval(() => {
      if (!live() || currentAudio !== audio) { clearInterval(watch); return; }
      if (Date.now() - heard < TAKE_STALL_MS) return;
      clearInterval(watch);
      if (shown < 0) fallback();
      else { audio.onended = null; audio.onerror = null; audio.pause(); done(); }
    }, 1000);
    watch.unref?.();
    audio.ontimeupdate = progress;
    audio.onplaying = progress;
    audio.onended = done;
    audio.onerror = fallback;
    presentation(mode, true, 'Playing ' + castNames(lines));
    // If the browser refuses to play, the device voice (or timed captions) carries on.
    try { audio.play()?.catch(fallback); } catch { fallback(); }
    return;
  }
  if (recordedOnly) done();
  else speakLines(mode, token, lines, { onLine, onDone });
}

/** Not recorded yet: the device's British voices read the lines in turn. */
function speakLines(mode, token, lines, { onLine, onDone }) {
  let index = 0;
  const next = () => {
    if (token !== generation || currentMode !== mode) return;
    if (index >= lines.length) { hideCaption(); finished(mode, token); onDone?.(); return; }
    const [host, raw] = lines[index];
    const text = spoken(raw);
    onLine?.(index, lines[index]);
    index += 1;
    // A device with no voices installed accepts the line and says nothing, so its words are shown.
    showCaption(host, text, { heard: canReadAloud() && speechSynthesis.getVoices().length > 0 });
    if (!('speechSynthesis' in window)) { setTimeout(next, 450 + text.length * 55); return; }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-GB';
    utterance.voice = hostVoice(host);
    // Two hosts, two sounds, even when a device has only one British voice.
    utterance.pitch = lowerVoices.has(host) ? 0.88 : 1.18;
    utterance.rate = 1.04;
    utterance.volume = 0.86;
    // No voice on this device: the caption still stays up for reading time.
    const readingTime = 700 + text.length * 50;
    // Each line moves on exactly once. Some TV browsers accept speech and then report neither its end nor
    // an error, so a generous guard moves on for them; a voice that does report is never hurried.
    let moved = false;
    const move = delay => { if (moved) return; moved = true; clearTimeout(guard); clearTimeout(silent); setTimeout(next, delay); };
    const guard = setTimeout(() => move(0), readingTime * 2.5 + 5000);
    guard.unref?.();
    // The same browsers never say the voice has started either: after a moment, show what it should be saying.
    const silent = setTimeout(() => heardLine(host, text, false), SILENT_MS);
    silent.unref?.();
    utterance.onstart = () => { clearTimeout(silent); heardLine(host, text, true); };
    utterance.onend = () => move(160);
    utterance.onerror = () => { if (!moved) heardLine(host, text, false); move(readingTime); };
    currentSpeech = utterance;
    try { speechSynthesis.speak(utterance); } catch { heardLine(host, text, false); move(readingTime); }
  };
  presentation(mode, true, castNames(lines) + ', read aloud by this device');
  next();
}

/**
 * Max and Poppy's welcome to Jambaloop. onLine(index, [host, text, scene])
 * fires as each line starts so the TV can change scene; onDone when it ends
 * (not when it is stopped early).
 */
export function playWelcome({ onLine, onDone } = {}) {
  playScript('welcome', welcomeScript, { onLine, onDone });
}

/** Any short Max and Poppy exchange (skip quips, welcome back). */
export function playScript(key, lines, options = {}) {
  stopNarration();
  const token = generation;
  currentMode = key;
  playDuo(key, token, { ...options, lines });
}

// A single cancellable channel for the optional TV question reader. A recorded
// fragment may fail independently; its device-voice fallback reads that fragment.
let reading;
export const canReadAloud = () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
export function stopReading() {
  const job = reading;
  if (!job) return;
  reading = undefined;
  clearTimeout(job.timer);
  if (job.audio) {
    job.audio.onended = job.audio.onerror = null;
    job.audio.pause();
  }
  if (job.speech && canReadAloud()) speechSynthesis.cancel();
  if (job.started && !currentMode) duckMusic(false);
}
export function readAloud(text, clips, { allowed = () => true, onStart, delay = 700 } = {}) {
  stopReading();
  if (!text || (!clips?.length && !canReadAloud())) return;
  const job = { parts: clips?.length ? clips : [{ text }], index: 0 };
  reading = job;
  const begin = () => {
    if (!allowed() || document.hidden) { stopReading(); return; }
    if (!job.started) { job.started = true; onStart?.(); duckMusic(true); }
  };
  function next() {
    if (reading !== job) return;
    if (!allowed() || document.hidden || job.index >= job.parts.length) { stopReading(); return; }
    if (currentMode) { job.timer = setTimeout(next, 200); return; }
    const part = job.parts[job.index++];
    function device() {
      if (reading !== job) return;
      if (!canReadAloud() || !allowed()) { stopReading(); return; }
      const utterance = new SpeechSynthesisUtterance(part.text);
      job.speech = utterance;
      utterance.lang = 'en-GB';
      utterance.voice = hostVoice(part.speaker ?? 'poppy');
      utterance.rate = 1.04;
      utterance.volume = 0.9;
      utterance.onstart = () => { if (reading === job) begin(); };
      utterance.onend = utterance.onerror = () => {
        if (reading !== job || job.speech !== utterance) return;
        job.speech = undefined;
        next();
      };
      try { speechSynthesis.speak(utterance); } catch { stopReading(); }
    }
    if (!part.url) { device(); return; }
    const audio = new Audio(assetUrl(part.url));
    job.audio = audio;
    audio.volume = 0.9;
    audio.onplaying = () => { if (reading === job && job.audio === audio) begin(); };
    const finish = fallback => {
      if (reading !== job || job.audio !== audio) return;
      job.audio = undefined;
      audio.onplaying = audio.onended = audio.onerror = null;
      if (fallback) { audio.pause(); device(); } else next();
    };
    audio.onended = () => finish(false);
    audio.onerror = () => finish(true);
    try { audio.play()?.catch(() => finish(true)); } catch { finish(true); }
  }
  job.timer = setTimeout(next, delay);
}

// Muting TV sound interrupts an automatic call without closing a guide that
// someone independently chose to play with its Listen control.
export function stopGameCommentary() {
  if (currentMode?.startsWith('react-')) stopNarration();
}
/**
 * Whether the room has moved on from the screen the line now playing was spoken for (13 December 2026: Spot the
 * Bluff's lobby introduction was still being said and captioned after the room had switched to Grid Gambit, and
 * then So Close). `intro` is the lobby introduction the TV started ({ code, game, mode }): it is about that lobby,
 * so it ends when the game starts, the room picks another game or reopens the carousel, or the guide takes over.
 * A host reaction ('react-…') is about its game: it ends when the room changes game or goes to or from the lobby.
 * The welcome and the how-to-play guide end with their own screens (closeWelcome and closeGuide in app.js).
 */
export function narrationOutlived(playing, { intro, before, next } = {}) {
  if (!playing || !next) return false;
  if (intro && playing === intro.mode) return next.code !== intro.code || next.game !== intro.game || next.mode !== intro.mode
    || next.phase !== 'lobby' || Boolean(next.picker) || Boolean(next.briefing);
  if (playing.startsWith('react-') && before) return next.code !== before.code || next.game !== before.game
    || next.mode !== before.mode || (before.phase === 'lobby') !== (next.phase === 'lobby');
  return false;
}
/** Ends the hosts' line, its caption and anything it still had queued, when the room has moved on from it. */
export function endOutlivedNarration(context) {
  if (!narrationOutlived(currentMode, context)) return false;
  stopHost();
  return true;
}
export const narrationPlaying = () => currentMode ?? (reading ? 'reading' : undefined);
export const isWelcomeNarration = () => ['welcome', 'welcome-back'].includes(currentMode) || /^skip-/.test(currentMode ?? '');

export const hasRecordedIntro = (mode, players = 0) => !(sharedIntros[mode] && sharedSeats(mode, players)) &&
  Boolean(playableTake(mode) || narratorAsset(mode));

export function toggleNarration(mode, players = 0) {
  if (!narration[mode] && !duoIntros[mode]) return;
  if (currentMode === mode) { stopNarration(); return; }
  stopNarration();
  const token = generation;
  currentMode = mode;
  // Keep the original mode key so changing games still cancels a shared-seat introduction.
  if (sharedIntros[mode] && sharedSeats(mode, players)) {
    speakLines(mode, token, sharedIntros[mode], {});
    return;
  }
  // The double act leads unless only the single announcer has been recorded.
  // A muted introduction (its words are no longer true, such as Dice Rally's since 6 December 2026) is read from the
  // current narration text, which is what the transcript shows, never from the outdated two-host script.
  if (duoIntros[mode] && (playableTake(mode) || (!narratorAsset(mode) && !outdatedTakes.has(mode)))) { playDuo(mode, token); return; }
  const asset = narratorAsset(mode);
  if (!asset) {
    browserSpeech(mode, token);
    return;
  }
  const audio = new Audio();
  currentAudio = audio;
  audio.preload = 'none'; // no cellular traffic until the user taps Listen
  audio.volume = 0.82;
  audio.src = assetUrl(asset);
  audio.onended = () => finished(mode, token);
  audio.onerror = () => finished(mode, token, 'Recording unavailable. Read the introduction below.');
  presentation(mode, true, 'Loading the recorded announcer');
  try {
    const result = audio.play();
    result?.then(() => {
      if (token === generation && currentMode === mode) presentation(mode, true, 'Playing the Jambaloop announcer');
    }).catch(() => finished(mode, token, 'Browser blocked audio. Tap Listen to try again.'));
  } catch {
    finished(mode, token, 'Audio is unavailable. Read the introduction below.');
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopNarration();
  });
  window.addEventListener('pagehide', stopNarration);
}
