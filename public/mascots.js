// The players' faces (owner direction, 22 December 2026): original 2D mascots in place of photos. This is the one
// list; the server checks a join against it and each picture is /mascots/<id>.svg. No picture ever leaves a phone.
import { assetUrl } from './asset-url.js';

// Sixty since 24 December 2026 (owner: "more mascots… more variety… if we have a massive group"), in five groups of
// twelve, so that a group is one page of large faces on a phone.
export const MASCOT_GROUPS = Object.freeze([
  ['furry', 'Furry', [['fox', 'Fig the Fox'], ['cat', 'Mochi the Cat'], ['dog', 'Waffles the Dog'], ['rabbit', 'Clover the Rabbit'], ['bear', 'Biscuit the Bear'], ['lion', 'Marmalade the Lion'],
    ['tiger', 'Ziggy the Tiger'], ['panda', 'Dumpling the Panda'], ['koala', 'Gumdrop the Koala'], ['hedgehog', 'Bristle the Hedgehog'], ['mouse', 'Nibbles the Mouse'], ['raccoon', 'Bandit the Raccoon']]],
  ['wild', 'Wild', [['elephant', 'Peanut the Elephant'], ['monkey', 'Banjo the Monkey'], ['giraffe', 'Stretch the Giraffe'], ['pig', 'Truffle the Pig'], ['zebra', 'Domino the Zebra'], ['cow', 'Buttercup the Cow'],
    ['sloth', 'Dozy the Sloth'], ['hippo', 'Puddle the Hippo'], ['sheep', 'Muffin the Sheep'], ['moose', 'Maple the Moose'], ['llama', 'Tango the Llama'], ['crocodile', 'Snapper the Crocodile']]],
  ['splash', 'Sea & sky', [['frog', 'Pip the Frog'], ['octopus', 'Tangle the Octopus'], ['shark', 'Gus the Shark'], ['penguin', 'Pickle the Penguin'], ['owl', 'Olive the Owl'], ['whale', 'Ripple the Whale'],
    ['parrot', 'Mango the Parrot'], ['crab', 'Nipper the Crab'], ['duck', 'Quackers the Duck'], ['turtle', 'Shelby the Turtle'], ['flamingo', 'Coral the Flamingo'], ['bee', 'Honey the Bee']]],
  ['magic', 'Magic', [['robot', 'Toggle the Robot'], ['unicorn', 'Sherbet the Unicorn'], ['alien', 'Zib the Alien'], ['dragon', 'Ember the Dragon'], ['ghost', 'Wisp the Ghost'], ['yeti', 'Flurry the Yeti'],
    ['dinosaur', 'Rumble the Dinosaur'], ['monster', 'Blink the Monster'], ['cloud', 'Nimbus the Cloud'], ['star', 'Twinkle the Star'], ['moon', 'Luna the Moon'], ['snowman', 'Carrots the Snowman']]],
  ['tasty', 'Tasty', [['toast', 'Crumbs the Toast'], ['pineapple', 'Sunny the Pineapple'], ['doughnut', 'Sprinkles the Doughnut'], ['cactus', 'Prickle the Cactus'], ['pizza', 'Pepper the Pizza'], ['strawberry', 'Jammy the Strawberry'],
    ['burger', 'Patty the Burger'], ['avocado', 'Smash the Avocado'], ['icecream', 'Scoop the Ice Cream'], ['popcorn', 'Poppy the Popcorn'], ['mushroom', 'Button the Mushroom'], ['teapot', 'Brew the Teapot']]],
].map(([id, name, mascots]) => Object.freeze({ id, name, mascots: Object.freeze(mascots.map(([mascot, called]) => Object.freeze({ id: mascot, name: called, group: id }))) })));
export const MASCOTS = Object.freeze(MASCOT_GROUPS.flatMap(group => group.mascots));

const byId = new Map(MASCOTS.map(mascot => [mascot.id, mascot]));
export const isMascot = id => typeof id === 'string' && byId.has(id);
export const mascotName = id => byId.get(id)?.name ?? '';

// In a very big group the same mascot is used again in front of another colour, so sixty mascots in five colours give
// a full room of 300 a face each. The colour is a mark on the end of the address: /mascots/fox.svg, /mascots/fox.svg#2.
export const MASCOT_COLOURS = 5;
export const mascotUrl = (id, colour = 1) => `/mascots/${id}.svg${colour > 1 ? '#' + colour : ''}`;
const address = url => typeof url === 'string' ? /^\/mascots\/([a-z]+)\.svg(?:#([2-5]))?$/.exec(url) : null;
/** The mascot a player's `avatar` address shows, or undefined for anything that is not one of ours. */
export function mascotOf(url) {
  const id = address(url)?.[1];
  return isMascot(id) ? id : undefined;
}
/** Which colour stands behind it: 1 is the usual cream. */
export const mascotColour = url => Number(address(url)?.[2] ?? 1);
/** A mascot nobody has yet, chosen at random; any mascot once they are all taken. */
export function randomMascot(taken = [], random = Math.random) {
  const free = MASCOTS.filter(({ id }) => !taken.includes(id));
  const from = free.length ? free : MASCOTS;
  return from[Math.floor(random() * from.length)].id;
}

/**
 * A massive group on the TV (owner, 24 December 2026): the most faces across that lets `count` round faces fill a space
 * `width` by `height` (both in hundredths of the screen's width), and how large each may then be.
 */
export function crowdGrid(count, width, height) {
  let best = { cols: 1, face: 0 };
  for (let cols = 1; cols <= count; cols++) {
    const face = Math.min(width / cols, height / Math.ceil(count / cols));
    if (face > best.face) best = { cols, face };
  }
  return { cols: best.cols, face: Math.min(6, Math.round(best.face * 90) / 100) };
}

// ---- The join form's picker (phones) ----

const lastKey = 'jambaloop-mascot';
export function lastMascot() {
  try { const id = localStorage.getItem(lastKey); return isMascot(id) ? id : undefined; } catch { return undefined; }
}
export function rememberMascot(id) {
  if (isMascot(id)) try { localStorage.setItem(lastKey, id); } catch { /* This join still uses it. */ }
}

/**
 * One row of mascots, a radio group: one tap, or the arrow keys. This phone's last mascot, or a random one, is ready.
 * "All" at its end opens the page of large faces.
 */
export function mascotPicker(chosen = lastMascot() ?? randomMascot()) {
  return `<fieldset class="mascot-picker">
      <legend>Pick your mascot <span data-mascot-name>${mascotName(chosen)}</span></legend>
      <div class="mascot-row">${MASCOTS.map(({ id, name }) => `<label class="mascot-choice"><input type="radio" name="mascot" value="${id}" aria-label="${name}"${id === chosen ? ' checked' : ''}>
        <img src="${assetUrl(mascotUrl(id))}" alt="" width="52" height="52" loading="lazy" decoding="async" draggable="false"><small aria-hidden="true" hidden>Taken</small></label>`).join('')}</div>
      <button class="mascot-all" type="button" data-mascot-wall aria-label="See all ${MASCOTS.length} mascots"><b>All</b><span>${MASCOTS.length}</span></button>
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

// ---- Every mascot, one group at a time (owner, 24 December 2026) ----

const firstName = name => name.replace(/ the .*/, '');
/** The page of large faces: five groups along the top, twelve faces, and one large button at the thumb. */
export function mascotWallView(group, chosen, taken = []) {
  const { mascots } = MASCOT_GROUPS.find(({ id }) => id === group) ?? MASCOT_GROUPS[0];
  return `<header><h2 id="mascot-wall-title">Pick your mascot</h2><button class="mascot-wall-close" type="button" value="close" aria-label="Close"></button></header>
    <nav aria-label="Kinds of mascot">${MASCOT_GROUPS.map(({ id, name, mascots: [first] }) => `<button type="button" value="group:${id}" aria-pressed="${id === mascots[0].group}"><img src="${assetUrl(mascotUrl(first.id))}" alt="" width="30" height="30"><span>${name.replace('&', '&amp;')}</span></button>`).join('')}</nav>
    <div class="mascot-faces">${mascots.map(({ id, name }) => { const used = taken.includes(id);
      return `<button type="button" value="pick:${id}" aria-label="${name}${used ? ', taken' : ''}" aria-pressed="${id === chosen}"${used ? ' disabled' : ''}><img src="${assetUrl(mascotUrl(id))}" alt="" width="84" height="84" draggable="false"><span aria-hidden="true">${used ? 'Taken' : firstName(name)}</span></button>`; }).join('')}</div>
    <button class="button primary mascot-surprise" type="button" value="surprise">Surprise me</button>`;
}

/** Opens it over the join form. One tap picks and goes back; the form hears about it as if its own row was used. */
export function openMascotWall(form) {
  const wall = document.createElement('dialog');
  wall.className = 'mascot-wall';
  wall.setAttribute('aria-labelledby', 'mascot-wall-title');
  const inputs = [...form.querySelectorAll('.mascot-picker input')];
  const taken = () => inputs.filter(input => input.disabled).map(input => input.value);
  let group = byId.get(chosenMascot(form))?.group;
  const draw = focus => {
    wall.innerHTML = mascotWallView(group, chosenMascot(form), taken());
    (wall.querySelector(focus) ?? wall.querySelector('.mascot-faces :enabled'))?.focus();
  };
  const pick = id => {
    const input = inputs.find(({ value }) => value === id);
    if (!input || input.disabled) return;
    input.checked = true;
    showChosenMascot(form);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    wall.close();
  };
  wall.addEventListener('click', event => {
    if (event.target === wall) return wall.close();
    const [action, value] = (event.target.closest('button')?.value ?? '').split(':');
    if (action === 'close') wall.close();
    else if (action === 'group') { group = value; draw('nav [aria-pressed="true"]'); }
    else if (action === 'pick') pick(value);
    else if (action === 'surprise') pick(randomMascot([...taken(), chosenMascot(form)]));
  });
  wall.addEventListener('close', () => { wall.remove(); form.querySelector('[data-mascot-wall]')?.focus({ preventScroll: true }); });
  document.body.append(wall);
  wall.showModal();
  draw('.mascot-faces [aria-pressed="true"]');
}
