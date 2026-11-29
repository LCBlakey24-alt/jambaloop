import { hasFilm } from './game-media.js';
export { hasFilm } from './game-media.js';

// Only trusted catalogue IDs and titles are passed in by the guide and game setup.
export function filmPlayer(mode, title) {
  if (!hasFilm(mode)) return '';
  return `<video aria-label="How to play ${title}" controls playsinline preload="none" poster="/videos/${mode}.jpg">
    <source src="/videos/${mode}.mp4" type="video/mp4">
    <track kind="captions" src="/videos/${mode}.vtt" srclang="en" label="English" default>
  </video>`;
}

/** A room briefing owns exactly one TV player; the captain still controls skipping. */
export function openFilmGuide(root, mode, title, { onSkip, onEnd, onFallback, onMusic, scoreSetting }) {
  if (!hasFilm(mode)) return onFallback?.() ?? { close() {} };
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
  const skip = overlay.querySelector('.guide-skip');
  const toggle = overlay.querySelector('.guide-film-toggle');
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
