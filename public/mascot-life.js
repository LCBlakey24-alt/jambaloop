// Mascots that move and react (owner, 24 December 2026: "smile if they get it right, sad if they get it wrong ... little
// bounces and little movements of their head, or looking around while they're waiting to be ready").
//
// Every mascot's picture holds all of its faces, and the end of its address chooses one (scripts/draw-mascots.mjs), so
// changing one downloads nothing. A view says which mood a face is in: avatarView and face take 'happy' or 'sad'. A mood
// is only ever given to something the server has already revealed to that screen.
//
// On pages where people wait, a few faces at a time blink, look about, nod or hop: never the whole room, so a full
// house of 300 stays easy on a Fire Stick. A screen that asks for less motion shows the moods and keeps still.
import { prefersReducedMotion } from './motion.js';

export const MOODS = ['happy', 'sad'];
/** Where people wait or celebrate. Nowhere else moves by itself: a face should never pull eyes off a question. */
const LIVELY = ['.ready-faces', '.hand-you', '[data-gather-tv] .face-wall', '[data-picker-tv] .face-wall', '.finale-phone', '.ceremony-stand']
  .map(place => place + ' img.player-avatar').join(',');
const AT_ONCE = 3, EVERY = 1300;

const showing = (image, name) => { image.src = image.src.split('#')[0] + (name ? '#' + name : ''); };
/** Put a face already on the page in a mood; anything else gives it back its usual face. */
export function setMood(image, mood) {
  if (!image?.src) return;
  const name = MOODS.includes(mood) ? mood : '';
  if (name) image.dataset.mood = name; else delete image.dataset.mood;
  showing(image, name);
}

const moves = {
  hop: [[{ transform: 'none' }, { transform: 'translateY(-16%) scale(1.04)', offset: .32 }, { transform: 'translateY(0) scale(1.05,.95)', offset: .6 }, { transform: 'translateY(-5%)', offset: .78 }, { transform: 'none' }], 620],
  tilt: [[{ transform: 'none' }, { transform: 'rotate(-9deg)', offset: .25 }, { transform: 'rotate(-9deg)', offset: .45 }, { transform: 'rotate(7deg)', offset: .75 }, { transform: 'none' }], 1300],
};
/**
 * One small movement. Skipped where the page already places the picture with a transform of its own, and in a crowd,
 * where the faces stand too close together to hop.
 */
export function move(image, name) {
  if (prefersReducedMotion() || !image?.animate || image.closest('[data-players="crowd"]') || getComputedStyle(image).transform !== 'none') return;
  image.animate(moves[name][0], { duration: moves[name][1], easing: 'ease-in-out' });
}

/** Eyes only: shut for a moment, or a look one way and then the other. A mood drawn meanwhile is left alone. */
function eyes(image, frames) {
  const [[name, ms], ...rest] = frames;
  if (image.dataset.mood || !image.isConnected) return;
  showing(image, name);
  setTimeout(() => {
    if (image.dataset.mood || !image.isConnected) return;
    if (rest.length) eyes(image, rest); else showing(image, '');
  }, ms);
}

const idle = [image => eyes(image, [['blink', 150]]), image => eyes(image, [['left', 750], ['right', 850]]), image => eyes(image, [['blink', 130], ['', 160], ['blink', 130]]),
  image => move(image, 'tilt'), image => eyes(image, [['right', 900]]), image => move(image, 'hop')];

/** A few of the faces now waiting do something small. `random` is for the test. */
export function stir(root, random = Math.random) {
  const faces = [...root.querySelectorAll(LIVELY)], chosen = new Set();
  const many = Math.min(AT_ONCE, Math.ceil(faces.length / 4));
  while (chosen.size < many) chosen.add(faces[Math.floor(random() * faces.length)]);
  // A smiling face has its eyes shut already, so it moves its head.
  for (const image of chosen) if (image.dataset.mood) move(image, random() < .5 ? 'tilt' : 'hop'); else idle[Math.floor(random() * idle.length)](image);
  return chosen.size;
}

export function bindMascotLife(root) {
  setInterval(() => { if (!document.hidden && !prefersReducedMotion()) stir(root); }, EVERY);
}

let seen = { room: undefined, ready: new Set() };
/** Called after each drawing of a ready page: whoever has just said they are ready hops, once. */
export function greetReady(root, room) {
  const seats = [...root.querySelectorAll('.ready-faces > li[data-ready="true"], .hand-you[data-ready="true"]')];
  const ready = new Set(seats.map(seat => seat.dataset.who));
  // Someone opening a page of people who are already ready sees them as they are.
  if (seen.room === room) for (const seat of seats.filter(seat => !seen.ready.has(seat.dataset.who)).slice(0, 6)) move(seat.querySelector('img.player-avatar'), 'hop');
  seen = { room, ready };
}
