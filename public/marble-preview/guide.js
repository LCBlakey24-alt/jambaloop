import { openFilmGuide } from '../game-film.js';
import { outdatedFilms } from '../outdated-recordings.js';
import { marbleRaceCapacity } from './layout.js';

// Gravity edition (6 December 2026): the recorded film describes boosts and jumps, so it is withdrawn until
// it is re-recorded and How to play opens the written guide instead.
const filmWithdrawn = outdatedFilms.has('marble');

// This is a local, optional guide. It never starts a race or changes room state.
const buttons = [...document.querySelectorAll('[data-marble-guide]')];
const phaseNode = document.querySelector('main[data-phase]') ?? (document.querySelector('#room') ? document.querySelector('main') : document.body);
const racing = () => ['countdown', 'racing'].includes(phaseNode.dataset.phase);
let player;
let layer;
let trigger;
let generation = 0;

function closeGuide(restoreFocus = true) {
  generation++;
  player?.close();
  player = undefined;
  layer?.remove();
  layer = undefined;
  if (restoreFocus && trigger?.isConnected && !trigger.disabled && trigger.getClientRects().length) trigger.focus({preventScroll:true});
}

function createLayer() {
  const root = document.createElement('div');
  root.className = 'marble-guide-root';
  document.body.append(root);
  layer = root;
  return root;
}

function writtenGuide(unavailable = false) {
  closeGuide(false);
  if (racing()) return;
  const root = createLayer();
  const dialog = document.createElement('dialog');
  dialog.className = 'guide-show';
  dialog.setAttribute('aria-label', 'How to play Marble Race');
  dialog.innerHTML = `<header class="guide-head"><strong>Marble Race · How to play</strong><button type="button" data-guide-close>Close</button></header>
    <div class="marble-guide-copy" data-marble-text-guide>
      <p>${filmWithdrawn ? 'Pick a marble, then watch gravity do the rest.' : unavailable ? 'The film could not play. You can still use this written guide.' : 'A written guide is available for reduced motion.'}</p>
      <ol>
        <li><strong>Choose your marble.</strong> Up to ${marbleRaceCapacity} players pick on their phones. With Fill the grid on, one player can race five house marbles. The host or captain starts the race. If the grid is full, watch this heat and pick in the next one.</li>
        <li><strong>Small group?</strong> With two or three players, house marbles fill the grid to six. The host or captain can turn this off. Solo practice races you against three other marbles.</li>
        <li><strong>Then watch gravity do the rest.</strong> Starting spots are shuffled. Every marble launches together and there are no buttons to press during the race.</li>
        <li><strong>Three packed, chaotic courses.</strong> The host or captain picks Switchback Circuit, Whirlpool Coil, Cascade Forks or Random (the default). Spinners, forks, timed gates and crosswinds shuffle the pack. With 13 or more racers, each gate stays open once a marble clears it.</li>
        <li><strong>Watch your marble.</strong> Follow the pack on TV. Your phone follows your marble and shows your place.</li>
        <li><strong>Nobody is knocked out.</strong> A marble that falls off or gets stuck is put back on the track a little further on.</li>
        <li><strong>How the finish works.</strong> In a solo room, all six marbles race for first place. With two or more players, the highest-placed player wins. The race ends when everyone finishes or the finish countdown runs out. Marbles still rolling are placed by distance. The host or captain can start another race.</li>
      </ol><div class="marble-guide-actions">${filmWithdrawn ? '' : '<button type="button" data-guide-film>Play film</button>'}<button type="button" data-guide-close>Back to the race</button></div>
    </div>`;
  root.append(dialog);
  for (const button of dialog.querySelectorAll('[data-guide-close]')) button.onclick = () => closeGuide();
  const film = dialog.querySelector('[data-guide-film]');
  if (film) film.onclick = () => filmGuide();
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeGuide(); });
  if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open','');
  dialog.querySelector('[data-guide-close]').focus({preventScroll:true});
}

function filmGuide() {
  closeGuide(false);
  if (racing()) return;
  const token = generation;
  const root = createLayer();
  const current = callback => () => { if (token === generation) callback(); };
  player = openFilmGuide(root, 'marble', 'Marble Race', {
    onSkip: current(() => closeGuide()),
    onEnd: current(() => closeGuide()),
    onFallback: current(() => writtenGuide(true)),
    onMusic: () => {},
  });
  // Shared film controls keep keyboard/remote playback and native captions.
  root.querySelector('.guide-skip').textContent = 'Close';
}

for (const button of buttons) button.addEventListener('click', () => {
  trigger = button;
  if (filmWithdrawn || matchMedia('(prefers-reduced-motion: reduce)').matches) writtenGuide();
  else filmGuide();
});

function followPhase() {
  const active = racing();
  for (const button of buttons) button.disabled = active;
  if (active) closeGuide(false);
}
new MutationObserver(followPhase).observe(phaseNode, {attributes:true,attributeFilter:['data-phase']});
followPhase();
document.addEventListener('click', event => {
  if (event.target.closest?.('#start, #rematch, a[href]')) closeGuide(false);
}, true);
window.addEventListener('pagehide', () => closeGuide(false));
