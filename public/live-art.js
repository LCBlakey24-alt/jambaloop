import { flatRace } from './game-config.js';
// Keep the film artwork off the game shelf and load just the current show's
// stylesheet when play starts. The existing identity is the network fallback.
const families = {
  'card-tables': ['relicriot','colourcircuit'],
  bank: ['bank'],
  strike: ['strike'],
  offer: ['offer'],
  edge: ['edge'],
  'slam-deck': ['slamdeck'],
  trivia: ['classic', 'wheel', 'board', 'dice', 'knockout', 'gridgambit'],
  party: ['punchline', 'cards', 'tracks', 'bluff', 'samepage', 'debate'],
  action: ['quizrace', 'showdown', 'catchup', 'sketch', 'potato'],
  mystery: ['bloodmoon', 'shade', 'dontlook', 'brain', 'spotlight'],
  survey: ['rare', 'topanswers', 'soclose', 'wayoff', 'moreless'],
};
// The question games are played on one simple stage in their own colours and fonts (owner, 23 December 2026).
// It takes the place of the painted sets above on the TV and of the phone artwork, so it is one small sheet and
// no pictures. The painted sets are kept: a game leaves this list to have its own back.
export const stageModes = Object.freeze(['classic', 'wheel', 'board', 'dice', 'knockout', 'potato', 'showdown', 'spotlight',
  'brain', 'rare', 'soclose', 'wayoff', 'catchup', 'moreless', 'gridgambit', 'edge', 'tracks']);
// Symbol Dash joins them in its flat version; its 3D preview keeps the painted pit lane.
// Pinfall Party stands on the same stage; its lane is the one 3D picture the owner kept (23 December 2026).
export const onStage = mode => stageModes.includes(mode) || mode === 'strike' || (mode === 'quizrace' && flatRace());
const byMode = new Map(Object.entries(families).flatMap(([family, modes]) =>
  modes.map(mode => [mode, family])));

export function liveArtFamily(mode) {
  return byMode.get(mode);
}

export function loadLiveArt(mode, { controller = false, head = document.head, ready } = {}) {
  const family = onStage(mode) ? 'stage' : liveArtFamily(mode);
  const previous = head.querySelector('link[data-live-art]');
  const controls = head.querySelector('link[data-controller-art]');
  if (!family) previous?.remove();
  else if (previous?.dataset.liveArt !== family) {
    const link = head.ownerDocument.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/live-art/' + family + '.css';
    link.dataset.liveArt = family;
    if (ready) link.onload = ready;
    if (previous) previous.replaceWith(link);
    else head.append(link);
  }
  if (!family || !controller || family === 'stage') controls?.remove();
  else if (!controls) {
    const link = head.ownerDocument.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/live-art/controller.css';
    link.dataset.controllerArt = '';
    head.append(link);
  }
}
