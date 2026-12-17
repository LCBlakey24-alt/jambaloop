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
const byMode = new Map(Object.entries(families).flatMap(([family, modes]) =>
  modes.map(mode => [mode, family])));

export function liveArtFamily(mode) {
  return byMode.get(mode);
}

export function loadLiveArt(mode, { controller = false, head = document.head } = {}) {
  const family = liveArtFamily(mode);
  const previous = head.querySelector('link[data-live-art]');
  const controls = head.querySelector('link[data-controller-art]');
  if (!family) previous?.remove();
  else if (previous?.dataset.liveArt !== family) {
    const link = head.ownerDocument.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/live-art/' + family + '.css';
    link.dataset.liveArt = family;
    if (previous) previous.replaceWith(link);
    else head.append(link);
  }
  if (!family || !controller) controls?.remove();
  else if (!controls) {
    const link = head.ownerDocument.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/live-art/controller.css';
    link.dataset.controllerArt = '';
    head.append(link);
  }
}
