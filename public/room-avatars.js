import { assetUrl } from './asset-url.js';
import { mascotColour, mascotOf, mascotUrl } from './mascots.js';

/**
 * Views write a player's face as their initial with the mascot's address on it (avatarView, face). This puts the
 * mascot in its place straight away, before the screen is painted; the initial comes back only if the picture
 * cannot load. Anything that is not one of our mascots is left as the initial. The function returned does the
 * same at once for a screen just drawn, so what is measured next already has its pictures.
 */
export function bindRoomAvatars(root) {
  const selector = '[data-room-avatar]';

  function show(placeholder) {
    const mascot = mascotOf(placeholder.dataset.roomAvatar);
    if (!mascot || !placeholder.isConnected) return;
    const image = document.createElement('img');
    image.className = placeholder.classList?.contains('face') ? 'player-avatar face' : 'player-avatar';
    image.alt = '';
    image.decoding = 'sync';
    const colour = mascotColour(placeholder.dataset.roomAvatar);
    if (colour > 1) image.dataset.colour = colour;
    image.addEventListener('error', () => {
      placeholder.removeAttribute('data-room-avatar');
      image.replaceWith(placeholder);
    }, { once: true });
    // How this player did, once it has been revealed (mascot-life.js); the picture itself holds every mood.
    const mood = placeholder.dataset.mood;
    if (mood) image.dataset.mood = mood;
    image.src = assetUrl(mascotUrl(mascot)) + (mood ? '#' + mood : '');
    placeholder.replaceWith(image);
  }

  function watch(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    for (const item of node.matches(selector) ? [node] : node.querySelectorAll(selector)) show(item);
  }

  new MutationObserver(records => {
    for (const { addedNodes } of records) for (const node of addedNodes) watch(node);
  }).observe(root, { childList: true, subtree: true });
  return () => watch(root);
}
