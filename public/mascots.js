// The players' faces (owner direction, 22 December 2026): original 2D mascots in place of photos. This is the one
// list; the server checks a join against it and each picture is /mascots/<id>.svg. No picture ever leaves a phone.
import { assetUrl } from './asset-url.js';

export const MASCOTS = Object.freeze([
  ['fox', 'Fig the Fox'], ['frog', 'Pip the Frog'], ['octopus', 'Tangle the Octopus'], ['lion', 'Marmalade the Lion'],
  ['robot', 'Toggle the Robot'], ['cat', 'Mochi the Cat'], ['toast', 'Crumbs the Toast'], ['shark', 'Gus the Shark'],
  ['cactus', 'Prickle the Cactus'], ['rabbit', 'Clover the Rabbit'], ['alien', 'Zib the Alien'], ['bear', 'Biscuit the Bear'],
  ['penguin', 'Pickle the Penguin'], ['dragon', 'Ember the Dragon'], ['unicorn', 'Sherbet the Unicorn'], ['parrot', 'Mango the Parrot'],
  ['pineapple', 'Sunny the Pineapple'], ['elephant', 'Peanut the Elephant'], ['hedgehog', 'Bristle the Hedgehog'], ['cloud', 'Nimbus the Cloud'],
  ['owl', 'Olive the Owl'], ['moose', 'Maple the Moose'], ['panda', 'Dumpling the Panda'], ['yeti', 'Flurry the Yeti'],
].map(([id, name]) => Object.freeze({ id, name })));

const byId = new Map(MASCOTS.map(mascot => [mascot.id, mascot]));
export const isMascot = id => typeof id === 'string' && byId.has(id);
export const mascotName = id => byId.get(id)?.name ?? '';
export const mascotUrl = id => `/mascots/${id}.svg`;
/** The mascot a player's `avatar` address shows, or undefined for anything that is not one of ours. */
export function mascotOf(url) {
  const id = typeof url === 'string' ? /^\/mascots\/([a-z]+)\.svg$/.exec(url)?.[1] : undefined;
  return isMascot(id) ? id : undefined;
}
/** A mascot nobody has yet, chosen at random; any mascot once they are all taken. */
export function randomMascot(taken = [], random = Math.random) {
  const free = MASCOTS.filter(({ id }) => !taken.includes(id));
  const from = free.length ? free : MASCOTS;
  return from[Math.floor(random() * from.length)].id;
}

// ---- The join form's picker (phones) ----

const lastKey = 'jambaloop-mascot';
export function lastMascot() {
  try { const id = localStorage.getItem(lastKey); return isMascot(id) ? id : undefined; } catch { return undefined; }
}
export function rememberMascot(id) {
  if (isMascot(id)) try { localStorage.setItem(lastKey, id); } catch { /* This join still uses it. */ }
}

/** One row of mascots, a radio group: one tap, or the arrow keys. This phone's last mascot, or a random one, is ready. */
export function mascotPicker(chosen = lastMascot() ?? randomMascot()) {
  return `<fieldset class="mascot-picker">
      <legend>Pick your mascot <span data-mascot-name>${mascotName(chosen)}</span></legend>
      <div class="mascot-row">${MASCOTS.map(({ id, name }) => `<label class="mascot-choice"><input type="radio" name="mascot" value="${id}" aria-label="${name}"${id === chosen ? ' checked' : ''}>
        <img src="${assetUrl(mascotUrl(id))}" alt="" width="52" height="52" decoding="async" draggable="false"><small aria-hidden="true" hidden>Taken</small></label>`).join('')}</div>
    </fieldset>`;
}

export const chosenMascot = form => form?.querySelector('.mascot-picker input:checked')?.value;

/** Bring the chosen mascot into view in its row, without moving the page. */
export function showChosenMascot(form) {
  const row = form?.querySelector('.mascot-row');
  const choice = row?.querySelector('input:checked')?.closest('label');
  if (choice) row.scrollLeft = choice.offsetLeft - row.offsetLeft - (row.clientWidth - choice.offsetWidth) / 2;
}

/** Mark the mascots other players in the room already have. A taken choice moves on to a free one. */
export function markTakenMascots(form, taken = []) {
  const all = MASCOTS.every(({ id }) => taken.includes(id));
  const before = chosenMascot(form);
  for (const input of form.querySelectorAll('.mascot-picker input')) {
    const used = !all && taken.includes(input.value);
    input.disabled = used;
    input.setAttribute('aria-label', mascotName(input.value) + (used ? ', taken' : ''));
    input.parentElement.querySelector('small').hidden = !used;
  }
  if (all || !taken.includes(before)) return;
  form.querySelector(`.mascot-picker input[value="${randomMascot(taken)}"]`).checked = true;
  showChosenMascot(form);
}
