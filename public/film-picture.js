import {filmPictures} from './film-picture-manifest.js';
import { assetUrl } from './asset-url.js';
import {onSubtitles, setSubtitles, subtitlesOn} from './device.js';

const controllers = new WeakMap();

/** Small pixel samples catch blank output even when a decoder counts frames. */
export function blankPicture(data) {
  if (!data?.length || data.length % 4) return false;
  const sum = [0,0,0], squares = [0,0,0];
  let max = 0;
  const count = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    for (let channel=0;channel<3;channel++) {
      const value = data[i+channel];
      sum[channel] += value;
      squares[channel] += value * value;
      max = Math.max(max, value);
    }
  }
  const variance = sum.reduce((total, value, channel) => total + Math.max(0, squares[channel]/count - (value/count)**2), 0) / 3;
  return max < 12 || Math.sqrt(variance) < 1.5;
}

/** A seek, pause, initial fade or stalled clock cannot count as a blank run. */
export function createPictureCheck() {
  let began, previous, failures = 0;
  return {
    reset() { began = previous = undefined; failures = 0; },
    sample(time, blank) {
      if (!Number.isFinite(time)) return false;
      if (previous === undefined || time <= previous || time - previous > 2.5) {
        began = previous = time;
        failures = 0;
        return false;
      }
      previous = time;
      if (time - began < 1.5) return false;
      failures = blank ? failures + 1 : 0;
      return failures >= 3;
    },
  };
}

export function pictureAt(frames, time) {
  let index = 0;
  while (index + 1 < frames.length && time >= frames[index + 1][0]) index++;
  return frames[index];
}

/** WebVTT voice/format tags are metadata, not words to print on the picture. */
export function captionText(cue) {
  if (typeof cue?.getCueAsHTML === 'function') return cue.getCueAsHTML().textContent || '';
  const entities = {amp:'&',lt:'<',gt:'>',nbsp:'\u00a0',lrm:'\u200e',rlm:'\u200f'};
  return String(cue?.text || '').replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|nbsp|lrm|rlm);/g, (_, name) => entities[name]);
}

const clock = seconds => Number.isFinite(seconds)
  ? `${Math.floor(Math.max(0, seconds) / 60)}:${String(Math.floor(Math.max(0, seconds)) % 60).padStart(2, '0')}` : '0:00';

/** Enhance only our own film wrapper. One media element remains the clock and
 * soundtrack in both presentations. Stills load only when actually needed. */
export function attachFilmPicture(player, {samplePixels} = {}) {
  if (controllers.has(player)) return controllers.get(player);
  const entry = filmPictures[player?.dataset.film];
  const video = player?.querySelector('video');
  if (!entry || !video) return null;
  const doc = player.ownerDocument;
  const view = doc.defaultView;
  const image = player.querySelector('[data-film-still]');
  const caption = player.querySelector('[data-film-caption]');
  const controls = player.querySelector('[data-film-controls]');
  const switcher = player.querySelector('[data-film-picture]');
  const play = player.querySelector('[data-film-play]');
  const mute = player.querySelector('[data-film-mute]');
  const seek = player.querySelector('[data-film-seek]');
  const timeLabel = player.querySelector('[data-film-time]');
  const captions = player.querySelector('[data-film-captions]');
  const status = player.querySelector('[data-film-status]');
  if (![image, caption, controls, switcher, play, mute, seek, timeLabel, captions, status].every(Boolean)) return null;
  const dialog = player.closest('dialog');
  dialog?.classList.add('film-dialog');
  const events = new view.AbortController();
  const listen = (element, type, action) => element?.addEventListener(type, action, {signal:events.signal});
  const check = createPictureCheck();
  let active = true, illustrated = false, timer, canvas, unreadable = false;
  let imageToken = 0, requested = '', loading, showCaptions = subtitlesOn();
  const captionElement = video.querySelector('track');
  const captionsTrack = () => captionElement?.track ?? video.textTracks[0];
  // The welcome MP4 also carries an in-band track marked default. Keep in-band
  // tracks from switching themselves on; the selectable English WebVTT stays available.
  const disableInBand = track => {
    if (track && captionElement && track !== captionElement.track && track.mode !== 'disabled') track.mode = 'disabled';
  };
  for (const track of video.textTracks) disableInBand(track);
  if (showCaptions && captionsTrack()) captionsTrack().mode = 'showing';
  const forgetSubtitles = onSubtitles(on => {
    showCaptions = on;
    captions.setAttribute('aria-pressed', String(on));
    captions.setAttribute('aria-label', on ? 'Turn captions off' : 'Turn captions on');
    if (illustrated) followCaption();
    else if (captionsTrack()) captionsTrack().mode = on ? 'showing' : 'disabled';
  });
  listen(video.textTracks, 'addtrack', event => disableInBand(event.track));
  const removal = new view.MutationObserver(() => {
    if (!player.isConnected) { video.pause(); destroy(); }
  });
  removal.observe(doc.body, {childList:true, subtree:true});

  function clearWatch() { view.clearTimeout(timer); timer = undefined; }
  function resetWatch() { clearWatch(); check.reset(); }
  function readPixels() {
    if (samplePixels) return samplePixels(video);
    canvas ??= doc.createElement('canvas');
    if (canvas.width !== 64) { canvas.width = 64; canvas.height = 36; }
    const context = canvas.getContext('2d', {willReadFrequently:true});
    if (!context) throw new Error('Picture readback unavailable');
    context.drawImage(video, 0, 0, 64, 36);
    return context.getImageData(0, 0, 64, 36).data;
  }
  function watch() {
    clearWatch();
    if (!active || illustrated || unreadable || video.paused || video.ended || doc.hidden) return;
    if (!player.isConnected) { video.pause(); destroy(); return; }
    if (!video.seeking && video.readyState >= 2 && video.videoWidth > 0) {
      try {
        if (check.sample(video.currentTime, blankPicture(readPixels()))) {
          setIllustrated(true, true);
          return;
        }
      } catch {
        // Cross-origin/readback restrictions are not evidence of a bad movie.
        // The explicit picture switch remains available on these browsers.
        unreadable = true;
        return;
      }
    } else check.reset();
    timer = view.setTimeout(watch, 750);
  }
  function loadPicture() {
    if (!active || !illustrated) return;
    const wanted = pictureAt(entry.frames, video.currentTime)[1];
    if (wanted === requested) return;
    requested = wanted;
    const token = ++imageToken;
    if (loading) { loading.onload = loading.onerror = null; loading.removeAttribute('src'); }
    loading = new view.Image();
    loading.decoding = 'async';
    loading.onload = () => {
      if (!active || !illustrated || token !== imageToken) return;
      image.src = assetUrl(wanted);
      image.dataset.scene = wanted;
      loading = undefined;
    };
    loading.onerror = () => {
      if (!active || token !== imageToken) return;
      loading = undefined;
      // The poster keeps the game visible while its exact captions continue.
      status.textContent = 'Illustrated guide · narration continues.';
    };
    loading.src = assetUrl(wanted);
  }
  function followCaption() {
    if (!active || !illustrated) return;
    const track = captionsTrack();
    const mode = showCaptions ? 'hidden' : 'disabled';
    if (track && track.mode !== mode) track.mode = mode;
    caption.textContent = showCaptions && track?.activeCues
      ? [...track.activeCues].map(captionText).join('\n') : '';
    caption.hidden = !showCaptions || !caption.textContent;
  }
  function update() {
    if (!active) return;
    play.textContent = video.paused ? 'Play' : 'Pause';
    mute.textContent = video.muted ? 'Unmute' : 'Mute';
    mute.setAttribute('aria-pressed', String(video.muted));
    seek.max = String(Number.isFinite(video.duration) ? video.duration : entry.duration);
    if (doc.activeElement !== seek) seek.value = String(video.currentTime || 0);
    timeLabel.textContent = `${clock(video.currentTime)} / ${clock(video.duration || entry.duration)}`;
    if (illustrated) { loadPicture(); followCaption(); }
  }
  function setIllustrated(value, automatic = false) {
    if (!active || illustrated === value) return;
    illustrated = value;
    resetWatch();
    player.classList.toggle('is-illustrated', value);
    controls.hidden = !value;
    image.hidden = !value;
    caption.hidden = true;
    switcher.textContent = value ? 'Try video again' : 'Picture not showing?';
    switcher.setAttribute('aria-pressed', String(value));
    const track = captionsTrack();
    if (value) {
      showCaptions = track?.mode === 'showing';
      captions.setAttribute('aria-pressed', String(showCaptions));
      captions.setAttribute('aria-label', showCaptions ? 'Turn captions off' : 'Turn captions on');
      // One currently displayed image and one pending replacement at most.
      image.src = video.poster || assetUrl(`/videos/${player.dataset.film}.jpg`);
      requested = '';
      status.textContent = automatic ? 'Showing the illustrated guide. Narration continues.' : 'Illustrated guide · narration continues.';
    } else {
      imageToken++;
      requested = '';
      if (loading) { loading.onload = loading.onerror = null; loading.removeAttribute('src'); loading = undefined; }
      image.removeAttribute('src');
      if (track) track.mode = showCaptions ? 'showing' : 'disabled';
      status.textContent = 'Showing the film.';
      unreadable = false;
    }
    update();
    if (!value) watch();
  }
  function toggle() { setIllustrated(!illustrated); }
  function destroy() {
    if (!active) return;
    active = false;
    forgetSubtitles();
    clearWatch();
    imageToken++;
    if (loading) { loading.onload = loading.onerror = null; loading.removeAttribute('src'); }
    removal.disconnect();
    events.abort();
    if (illustrated && captionsTrack()) captionsTrack().mode = showCaptions ? 'showing' : 'disabled';
    player.classList.remove('is-illustrated');
    controls.hidden = image.hidden = caption.hidden = true;
    image.removeAttribute('src');
    switcher.textContent = 'Picture not showing?';
    switcher.setAttribute('aria-pressed', 'false');
    status.textContent = '';
    canvas = loading = undefined;
    controllers.delete(player);
    if (dialog && ![...dialog.querySelectorAll('.film-player')].some(other => controllers.has(other))) dialog.classList.remove('film-dialog');
  }
  function playPause() {
    if (!video.paused) { video.pause(); return; }
    video.play().catch(() => {
      if (active) status.textContent = 'Press Play to continue, or use the written rules below.';
    });
  }
  listen(switcher, 'click', toggle);
  listen(play, 'click', playPause);
  listen(mute, 'click', () => { video.muted = !video.muted; });
  listen(seek, 'input', () => { video.currentTime = Number(seek.value); update(); });
  listen(seek, 'blur', update);
  listen(captions, 'click', () => {
    setSubtitles(!showCaptions);
  });
  for (const type of ['timeupdate','durationchange','loadedmetadata','volumechange','play','pause','seeked','ended']) listen(video, type, update);
  listen(video, 'playing', () => { resetWatch(); watch(); });
  listen(video, 'pause', resetWatch);
  listen(video, 'ended', resetWatch);
  listen(video, 'error', resetWatch);
  listen(video, 'seeking', resetWatch);
  listen(video, 'seeked', () => { resetWatch(); watch(); });
  listen(video.textTracks, 'change', followCaption);
  listen(captionsTrack(), 'cuechange', followCaption);
  listen(captionElement, 'load', followCaption);
  listen(doc, 'visibilitychange', () => { resetWatch(); watch(); });
  // Preview dialogs can be reused. Reattach lazily on the next Play rather
  // than holding timers or listeners on content replaced by another preview.
  listen(dialog, 'close', () => { video.pause(); destroy(); });
  listen(player.closest('details'), 'toggle', event => { if (!event.currentTarget.open) video.pause(); });
  const controller = {destroy, toggle, setIllustrated, get illustrated() { return illustrated; }};
  controllers.set(player, controller);
  update();
  watch();
  return controller;
}

/** Only known Jambaloop film wrappers can activate this delegated enhancer. */
export function enhanceFilmPlayers(root = document) {
  const players = [...root.querySelectorAll('.film-player[data-film]')];
  if (root.matches?.('.film-player[data-film]')) players.unshift(root);
  return players.map(player => attachFilmPicture(player)).filter(Boolean);
}

if (typeof document !== 'undefined') {
  document.addEventListener('play', event => {
    if (event.target instanceof HTMLVideoElement) {
      const player = event.target.closest('.film-player[data-film]');
      if (player) attachFilmPicture(player);
    }
  }, true);
  document.addEventListener('click', event => {
    const button = event.target.closest?.('[data-film-picture]');
    const player = button?.closest('.film-player[data-film]');
    if (!player || controllers.has(player)) return;
    // An unopened preview can switch pictures before starting its soundtrack.
    attachFilmPicture(player)?.toggle();
  });
}
