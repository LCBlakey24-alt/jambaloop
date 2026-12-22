// The site tour can be opened without a room. Game briefings and the shared
// welcome sequence have their own clocks and never depend on this player.
import {filmPlayer} from './game-film.js';
import {attachFilmPicture} from './film-picture.js';
import {assetUrl} from './asset-url.js';
import {setSubtitles, subtitlesButton, subtitlesOn} from './device.js';

export function siteGuideView(game) {
  // Game titles and rules are drawn from the same trusted launcher catalogue as the cover.
  const title = game?.title ?? 'Jambaloop';
  return `<section class="site-guide" aria-labelledby="dialog-title">
    <header><h2 id="dialog-title">How to play ${title}</h2>
      ${game ? '' : '<p>Host on the big screen. Play along on your phone.</p>'}</header>
    ${filmPlayer(game?.mode ?? 'welcome', title)}
    <div class="site-guide-actions${game ? '' : ' site-guide-home'}">
      <button class="button primary site-guide-play guide-film-toggle" type="button">${game ? 'Play the film' : 'Play guide'}</button>
      ${game ? '' : `<button type="button" class="site-trailer-open" aria-haspopup="dialog">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 2a1 1 0 0 1 1.5-.85l10 6a1 1 0 0 1 0 1.7l-10 6A1 1 0 0 1 3 14Z" fill="currentColor"/></svg>Watch trailer</button>`}
      <details class="site-guide-steps"><summary>Read the steps</summary><ol>
        ${game ? game.steps.map(step => `<li>${step}</li>`).join('') : `<li><strong>Start on the TV.</strong> Open Jambaloop on the big screen and choose <b>Host a party</b>. A laptop connected to the TV works too.</li>
        <li><strong>Join on a phone.</strong> Scan the TV’s QR code or enter its six-digit room code on the Jambaloop homepage. Add your name and join.</li>
        <li><strong>Pick a game.</strong> The captain can browse the shelf from their phone. Pick a game, check its rules and choose the settings for your group.</li>
        <li><strong>Follow your phone.</strong> It tells you when to answer, vote or take your turn. Watch the TV for reveals. At the end, keep the room open to play again.</li>`}
      </ol></details></div>
    ${game ? '' : '<footer><button class="text-button" type="button" data-action="practice">Practice quiz answers</button>' + subtitlesButton('text-button') + '<a href="/support">Help and support</a><button class="text-button" type="button" data-action="report-problem">Report a problem</button><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/licences">Licences</a></footer>'}
  </section>`;
}

export function bindSiteGuide(dialog, {onSound, reducedMotion}) {
  const player = dialog.querySelector('.film-player');
  const video = player.querySelector('video');
  const source = video.querySelector('source');
  const play = dialog.querySelector('.site-guide-play');
  const steps = dialog.querySelector('.site-guide-steps');
  const trailer = dialog.querySelector('.site-trailer-open');
  let closeTrailer;
  const status = player.querySelector('[data-film-status]');
  const picture = attachFilmPicture(player);
  const listeners = new AbortController();
  const listen = (element, event, handler) => element.addEventListener(event, handler, {signal:listeners.signal});
  let hasSound = false;
  const update = () => {
    play.textContent = (video.ended ? 'Replay' : video.paused ? 'Play' : 'Pause') + (trailer ? ' guide' : ' the film');
    const playing = !video.paused && !video.ended && !video.muted;
    if (playing !== hasSound) { hasSound = playing; onSound(playing); }
  };
  function unavailable() {
    if (listeners.signal.aborted) return;
    video.pause();
    steps.open = true;
    status.textContent = 'The film could not play. You can read the steps below.';
  }
  if (trailer) listen(trailer, 'click', () => {
    if (closeTrailer) return;
    // Keep the guide's place and release its soundtrack before the trailer starts.
    video.pause();
    update();
    closeTrailer = openTrailer(onSound, () => {
      closeTrailer = undefined;
      if (dialog.open && !listeners.signal.aborted) trailer.focus({preventScroll:true});
    });
  });
  listen(play, 'click', () => {
    if (!video.paused && !video.ended) return video.pause();
    video.play().catch(error => {
      if (error.name !== 'AbortError') unavailable();
    });
  });
  for (const event of ['play','pause','ended','volumechange']) listen(video, event, update);
  listen(video, 'error', unavailable);
  listen(source, 'error', unavailable);
  if (reducedMotion) picture?.setIllustrated(true);
  else player.querySelector('[data-film-picture]').textContent = 'Use still pictures';
  play.focus({preventScroll:true});

  return () => {
    listeners.abort();
    closeTrailer?.();
    picture?.destroy();
    video.pause();
    source.remove();
    video.querySelector('track')?.remove();
    video.removeAttribute('src');
    video.load();
    if (hasSound) onSound(false);
  };
}

// Construct the player only on an explicit request. Native Back and MediaPlayPause
// already target the topmost dialog, leaving the underlying guide untouched.
function openTrailer(onSound, onClose) {
  const modal = document.createElement('dialog');
  modal.className = 'site-trailer film-dialog';
  modal.setAttribute('aria-labelledby', 'trailer-title');
  modal.innerHTML = `<video controls playsinline preload="none" aria-label="Jambaloop game night trailer"
      poster="${assetUrl('/videos/game-night-trailer.jpg')}">
      <track kind="captions" srclang="en" label="English" src="${assetUrl('/videos/game-night-trailer.vtt')}">
    </video>
    <div class="site-trailer-bar">
      <h2 id="trailer-title">Game night trailer</h2>
      <button type="button" class="button primary guide-film-toggle">Play</button>
      <button type="button" class="trailer-cc" aria-pressed="${subtitlesOn()}" aria-label="English captions">CC</button>
      <button type="button" class="trailer-back">Back to guide</button>
    </div>
    <p role="status"></p>`;
  document.body.append(modal);
  const video = modal.querySelector('video');
  const toggle = modal.querySelector('.guide-film-toggle');
  const captions = modal.querySelector('.trailer-cc');
  const track = modal.querySelector('track');
  const status = modal.querySelector('[role="status"]');
  const listeners = new AbortController();
  const listen = (target, type, handler) => target.addEventListener(type, handler, {signal:listeners.signal});
  function update() {
    toggle.textContent = video.ended ? 'Replay' : video.paused ? 'Play' : 'Pause';
    onSound(!video.paused && !video.ended && !video.muted);
  }
  function unavailable() {
    if (listeners.signal.aborted) return;
    status.textContent = 'The trailer could not load. Go back to watch the guide or read the steps.';
    video.pause();
    toggle.hidden = captions.hidden = true;
    modal.querySelector('.trailer-back').focus();
  }
  function play() {
    video.play().catch(error => {
      if (error.name === 'NotAllowedError') update();
      else if (error.name !== 'AbortError') unavailable();
    });
  }
  function close() {
    listeners.abort();
    video.pause();
    video.removeAttribute('src');
    track.remove();
    video.load();
    onSound(false);
    modal.close();
    modal.remove();
    onClose();
  }
  listen(modal, 'close', close);
  listen(modal, 'cancel', event => { event.preventDefault(); close(); });
  listen(modal.querySelector('.trailer-back'), 'click', close);
  listen(toggle, 'click', () => video.paused ? play() : video.pause());
  listen(captions, 'click', () => {
    track.track.mode = track.track.mode === 'showing' ? 'disabled' : 'showing';
    setSubtitles(track.track.mode === 'showing');
  });
  listen(video.textTracks, 'change', () => captions.setAttribute('aria-pressed', String(track.track.mode === 'showing')));
  listen(track, 'error', () => {
    if (toggle.hidden) return;
    captions.hidden = true;
    status.textContent = 'English captions could not load.';
  });
  listen(video, 'error', unavailable);
  for (const event of ['play','pause','ended','volumechange']) listen(video, event, update);
  modal.showModal();
  toggle.focus({preventScroll:true});
  video.src = assetUrl('/videos/game-night-trailer.mp4');
  track.track.mode = subtitlesOn() ? 'showing' : 'disabled';
  play();
  return close;
}
