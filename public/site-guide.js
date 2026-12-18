// The site tour can be opened without a room. Game briefings and the shared
// welcome sequence have their own clocks and never depend on this player.
import {filmPlayer} from './game-film.js';
import {attachFilmPicture} from './film-picture.js';

export function siteGuideView(game) {
  // Game titles and rules are drawn from the same trusted launcher catalogue as the cover.
  const title = game?.title ?? 'Jambaloop';
  return `<section class="site-guide" aria-labelledby="dialog-title">
    <header><h2 id="dialog-title">How to play ${title}</h2>
      ${game ? '' : '<p>Host on the big screen. Play along on your phone.</p>'}</header>
    ${filmPlayer(game?.mode ?? 'welcome', title)}
    <div class="site-guide-actions"><button class="button primary site-guide-play guide-film-toggle" type="button">Play the film</button>
      <details class="site-guide-steps"><summary>Read the steps</summary><ol>
        ${game ? game.steps.map(step => `<li>${step}</li>`).join('') : `<li><strong>Start on the TV.</strong> Open Jambaloop on the big screen and choose <b>Host a party</b>. A laptop connected to the TV works too.</li>
        <li><strong>Join on a phone.</strong> Scan the TV’s QR code or enter its six-digit room code on the Jambaloop homepage. Add your name and join.</li>
        <li><strong>Pick a game.</strong> The captain can browse the shelf from their phone. Pick a game, check its rules and choose the settings for your group.</li>
        <li><strong>Follow your phone.</strong> It tells you when to answer, vote or take your turn. Watch the TV for reveals. At the end, keep the room open to play again.</li>`}
      </ol></details></div>
    ${game ? '' : '<footer><button class="text-button" type="button" data-action="practice">Practice quiz answers</button><a href="/support">Help and support</a><button class="text-button" type="button" data-action="report-problem">Report a problem</button><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/licences">Licences</a></footer>'}
  </section>`;
}

export function bindSiteGuide(dialog, {onSound, reducedMotion}) {
  const player = dialog.querySelector('.film-player');
  const video = player.querySelector('video');
  const source = video.querySelector('source');
  const play = dialog.querySelector('.site-guide-play');
  const steps = dialog.querySelector('.site-guide-steps');
  const status = player.querySelector('[data-film-status]');
  const picture = attachFilmPicture(player);
  const listeners = new AbortController();
  const listen = (element, event, handler) => element.addEventListener(event, handler, {signal:listeners.signal});
  let hasSound = false;
  const update = () => {
    play.textContent = video.ended ? 'Replay the film' : video.paused ? 'Play the film' : 'Pause the film';
    const playing = !video.paused && !video.ended && !video.muted;
    if (playing !== hasSound) { hasSound = playing; onSound(playing); }
  };
  function unavailable() {
    if (listeners.signal.aborted) return;
    video.pause();
    steps.open = true;
    status.textContent = 'The film could not play. You can read the steps below.';
  }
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
    picture?.destroy();
    video.pause();
    source.remove();
    video.querySelector('track')?.remove();
    video.removeAttribute('src');
    video.load();
    if (hasSound) onSound(false);
  };
}
