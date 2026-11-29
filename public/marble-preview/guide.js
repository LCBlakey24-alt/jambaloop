import { openFilmGuide } from '../game-film.js';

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
      <p>${unavailable ? 'The film could not play. You can still use this written guide.' : 'A written guide is available for reduced motion.'}</p>
      <ol>
        <li><strong>Choose your marble.</strong> Two to twelve people join on their phones and pick an available marble. The host or captain starts. Solo practice races you against three computer marbles.</li>
        <li><strong>Your marble rolls automatically.</strong> You do not steer. The TV follows the leaders; your phone shows the view from your marble.</li>
        <li><strong>Three boosts and three jumps for the whole race.</strong> Tap Boost for speed. Timing it on the painted gold track markings makes the burst stronger; the marks do not refill your charges.</li>
        <li><strong>Jump just before an obstacle.</strong> Watch for hurdles, bumps and gaps. Wait until the control is ready and your marble is on the ground before jumping again.</li>
        <li><strong>Keep racing.</strong> Collisions can change your line. If you fall, you return to the course. Using all your charges does not stop your marble.</li>
        <li><strong>First across the line wins.</strong> Everyone gets to finish, then the host or captain can open another race.</li>
      </ol><div class="marble-guide-actions"><button type="button" data-guide-film>Play film</button><button type="button" data-guide-close>Back to the race</button></div>
    </div>`;
  root.append(dialog);
  for (const button of dialog.querySelectorAll('[data-guide-close]')) button.onclick = () => closeGuide();
  dialog.querySelector('[data-guide-film]').onclick = () => filmGuide();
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
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) writtenGuide();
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
