import { hasFilm } from './game-media.js';
import {attachFilmPicture} from './film-picture.js';
import { assetUrl } from './asset-url.js';
export { hasFilm } from './game-media.js';
export {enhanceFilmPlayers} from './film-picture.js';

// Only trusted catalogue IDs and titles are passed in by the guide and game setup.
export function filmPlayer(mode, title) {
  if (!hasFilm(mode) && mode !== 'welcome') return '';
  return `<div class="film-player" data-film="${mode}"><div class="film-screen">
  <video aria-label="How to play ${title}" controls playsinline preload="none" poster="${assetUrl(`/videos/${mode}.jpg`)}">
    <source src="${assetUrl(`/videos/${mode}.mp4`)}" type="video/mp4">
    <track kind="captions" src="${assetUrl(`/videos/${mode}.vtt`)}" srclang="en" label="English" default>
  </video><img class="film-still" data-film-still alt="Illustrated scenes from the ${title} guide" hidden>
  <p class="film-caption" data-film-caption hidden></p></div>
  <div class="film-controls" data-film-controls hidden>
    <button type="button" data-film-play>Play</button>
    <label><input type="range" data-film-seek min="0" max="1" step="0.1" value="0" aria-label="Guide playback position"><span data-film-time>0:00</span></label>
    <button type="button" data-film-mute aria-pressed="false">Mute</button>
    <button type="button" data-film-captions aria-pressed="true" aria-label="Turn captions off">Captions</button>
  </div><div class="film-help"><button type="button" data-film-picture aria-pressed="false">Picture not showing?</button>
    <span data-film-status role="status"></span></div></div>`;
}

/** A room briefing owns exactly one TV player; the captain still controls skipping. */
export function openFilmGuide(root, mode, title, { onSkip, onEnd, onFallback, onMusic, scoreSetting, room }) {
  if (!hasFilm(mode) && !(mode === 'welcome' && room)) return onFallback?.() ?? { close() {} };
  const overlay = document.createElement('dialog');
  overlay.className = 'guide-show guide-cinema';
  overlay.dataset.mode = mode;
  overlay.setAttribute('aria-label', 'How to play ' + title);
  overlay.innerHTML = `<header class="guide-head"><strong>${title}</strong>
    ${scoreSetting ? `<span>${scoreSetting}</span>` : ''}
    <button type="button" class="button outline guide-film-toggle">Play</button>
    <button type="button" class="button outline guide-skip">Skip · we know this one</button></header>
    ${filmPlayer(mode, title)}`;
  root.append(overlay);
  if (overlay.showModal) overlay.showModal();
  else overlay.setAttribute('open', '');
  overlay.addEventListener('cancel', event => { event.preventDefault(); onSkip(); });

  const video = overlay.querySelector('video');
  const source = video.querySelector('source');
  if (mode === 'welcome') addRoomJoinFrame(video, room);
  const skip = overlay.querySelector('.guide-skip');
  const toggle = overlay.querySelector('.guide-film-toggle');
  const picture = attachFilmPicture(overlay.querySelector('.film-player'));
  let active = true;
  let timer;
  function clearTimer() { clearTimeout(timer); }
  function watchLoading() {
    clearTimer();
    timer = setTimeout(fallback, 8000);
  }
  function watchBuffering() {
    if (!video.paused) watchLoading();
  }
  function play() {
    watchLoading();
    video.play().catch(error => {
      if (!active) return;
      if (error.name === 'NotAllowedError') {
        // TVs restored into a room may require Select before playing audio.
        clearTimer();
        toggle.textContent = 'Play film';
      } else if (error.name === 'AbortError') {
        // An older play request can reject after another press starts playback.
        if (video.paused) clearTimer();
      } else {
        fallback();
      }
    });
  }
  function close() {
    if (!active) return;
    active = false;
    clearTimer();
    picture?.destroy();
    video.removeEventListener('error', fallback);
    source.removeEventListener('error', fallback);
    video.removeEventListener('waiting', watchBuffering);
    video.onended = null;
    video.pause();
    source.remove();
    video.removeAttribute('src');
    video.load();
    if (overlay.open && overlay.close) overlay.close();
    overlay.remove();
    onMusic(false);
  }
  function fallback() {
    if (!active) return;
    close();
    onFallback();
  }
  video.addEventListener('playing', clearTimer);
  video.addEventListener('pause', clearTimer);
  video.addEventListener('waiting', watchBuffering);
  video.addEventListener('error', fallback);
  source.addEventListener('error', fallback);
  video.onended = () => { if (active) onEnd(); };
  toggle.addEventListener('click', () => {
    if (video.paused) play();
    else video.pause();
  });
  video.addEventListener('play', () => { toggle.textContent = 'Pause'; });
  video.addEventListener('pause', () => { toggle.textContent = 'Play'; });
  skip.addEventListener('click', onSkip);
  toggle.focus({ preventScroll: true });
  onMusic(true);
  play();
  return { close };
}

// The film's reserved frame is 1280×720. SVG's default meet alignment tracks
// the centred, contained picture through resizing and illustrated playback.
function addRoomJoinFrame(video, room) {
  const frame = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  frame.setAttribute('viewBox', '0 0 1280 720');
  frame.setAttribute('class', 'film-room-join');
  frame.setAttribute('role', 'img');
  frame.setAttribute('aria-label', 'Join this party with room code ' + room.code);
  frame.innerHTML = `<g display="none"><image x="842" y="224" width="244" height="244"/>
    <rect x="804" y="492" width="320" height="66" rx="10" fill="#131a33"/>
    <text x="964" y="540" text-anchor="middle" fill="#fff" font-family="monospace"
      font-weight="700" font-size="46" letter-spacing="4"></text></g>`;
  const plate = frame.querySelector('g');
  if (room.qr) frame.querySelector('image').setAttribute('href', room.qr);
  frame.querySelector('text').textContent = room.code;
  video.parentElement.append(frame);
  // Native fullscreen/PiP would detach this live layer from its picture.
  video.controlsList?.add('nofullscreen');
  video.disablePictureInPicture = true;
  let visible;
  function update() {
    const joining = video.currentTime >= 16.3 && video.currentTime < 22.89;
    if (visible === joining) return;
    visible = joining;
    frame.setAttribute('aria-hidden', String(!visible));
    plate.setAttribute('display', visible ? 'inline' : 'none');
  }
  update();
  for (const event of ['timeupdate', 'seeking', 'seeked']) video.addEventListener(event, update);
}
