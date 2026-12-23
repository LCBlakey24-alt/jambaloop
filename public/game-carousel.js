// The home carousel for the big screen: games sit on a curved 3D shelf, the
// centred one in front. The page behind takes on that game's identity, an
// optional voice guide reads its introduction, and a TV remote (arrow keys),
// swipe, scroll or click moves the shelf. Phones keep the tile grid.
import { launcherCopy, launcherRoute, launcherTheme, launcherVariables, tileArt } from './home-launcher.js';
import { isComingSoon, marbleRaceCapacity, playerRange } from './game-config.js';
import { narratorAsset } from './narration-scripts.js';
import { playableTake } from './outdated-recordings.js';
import { castNames, duoIntros } from './duo-intros.js';

export const CAROUSEL_REACH = 3;
// One transparent card just outside each edge lets the arriving poster glide
// in. More distant cards keep their place in the DOM without a rendered box.
const STAGE_REACH = CAROUSEL_REACH + 1;
const cardLabel = (name, current) => current ? name + ' (selected)' : name;

/** Signed shortest distance from the centre for every card on a circular shelf. */
export function carouselOffsets(count, index) {
  return Array.from({ length: count }, (_, i) => {
    let offset = ((i - index) % count + count) % count;
    if (offset > count / 2) offset -= count;
    return offset;
  });
}

export const wrapIndex = (index, count) => ((index % count) + count) % count;

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);

// Home posters are focusable buttons. The lobby mirrors the same layout
// as decoration, with its own controls and a separate live announcement.
export function shelfAttributes(offset, name) {
  const distance = Math.abs(offset);
  const attributes = [];
  if (offset === 0) attributes.push('aria-current="true"');
  if (distance > CAROUSEL_REACH) {
    if (name != null) attributes.push('tabindex="-1"');
    attributes.push('aria-hidden="true"');
  }
  if (distance > STAGE_REACH) attributes.push('hidden');
  if (name != null) attributes.push(`aria-label="${escapeHtml(cardLabel(name, offset === 0))}"`);
  return attributes.join(' ');
}

function card([id, name], offset) {
  return `<button type="button" class="carousel-card" data-action="carousel-go" data-mode="${id}" style="${launcherVariables(id)};--offset:${offset};--distance:${Math.abs(offset)}"
    ${shelfAttributes(offset, isComingSoon(id) ? name + ' · Coming Soon' : name)}>
    ${tileArt(id)}</button>`;
}

// Three short steps for the box under the shelf (owner, 29 November 2026): every game's box is the same size
// and shape, so its steps are kept short. Full details still has each game's complete steps (launcherCopy).
export const shelfSteps = {
  relicriot: ['Pick a hero or a monster. Each has their own deck.', 'Hit, shield, heal, draw and go again.', 'Last one standing, or last side, wins.'],
  slamdeck: ['Pick a wrestler, a rival and a move.', 'Land three hits to charge a Signature or Finisher.', 'No quiz questions: win by pinning your rivals.'],
  colourcircuit: ['Seven cards, a shared table, private hands.', 'Match a colour, number or symbol.', 'Empty your hand before your friends.'],
  strike: ['Choose one of four games in Settings.', 'Tap to aim, then tap to set the power.', 'Watch your ball roll on the TV.'],
  offer: ['Keep one sealed locker. Open the rest.', 'Take the Broker’s offer or play on.', 'Tipsters know a locker: help or bluff.'],
  bank: ['Keep your starter or replace it once.', 'Call Higher or Lower, then bank or continue.', 'A Joker wipes your bank. Reach the target first.'],
  classic: ['Pick a topic and how many questions.', 'Answer on your phone.', 'Fast right answers score the most.'],
  wheel: ['Flick the wheel when it’s your turn.', 'It picks a topic and a twist.', 'Answer on your phone.'],
  board: ['Choose individual pieces or teams.', 'Roll, then answer the square you land on.', 'The furthest piece wins. Points break ties.'],
  marble: ['Pick your marble.', 'Then watch gravity do the rest: no buttons.', 'First across the line wins.'],
  dice: ['Bank ×1 or ride the dice.', 'Riders: 7+ doubles, 11+ trebles, 6 or under busts.', 'Answer on your phone.'],
  knockout: ['Everyone starts with three hearts.', 'A wrong answer breaks one.', 'Last one standing wins.'],
  moreless: ['Read the comparison.', 'Choose your answer on your phone.', 'Play for points, or one miss and you are out.'],
  soclose: ['Read the question and its unit.', 'Scroll to your best guess.', 'The four closest score. Spot on earns 200.'],
  wayoff: ['Everyone guesses the same number.', 'The furthest guess is out.', 'Last one left wins.'],
  punchline: ['Read a ridiculous prompt.', 'Write your funniest reply.', 'Vote for the best one.'],
  cards: ['Get a private hand of phrase cards.', 'Pick the funniest way to finish the prompt.', 'Vote for the best one.'],
  tracks: ['One player drives; the rest form two teams.', 'Pick a prompt or write your own, to save your track or ruin theirs.', 'Argue your case. The Driver pulls the lever.'],
  bluff: ['One player never sees the secret prompt.', 'Everyone answers privately.', 'Vote to catch the bluffer.'],
  bloodmoon: ['Peek at your secret role on your phone.', 'By night, the vampires bite.', 'By day, talk and vote to banish someone.'],
  potato: ['Someone starts with the hot potato.', 'Answer right, or find the symbol, to pass it on.', 'Do not be holding it at the end.'],
  quizrace: ['Everyone races at once.', 'Tap the matching symbol to speed up.', 'First across the line wins.'],
  showdown: ['Split into two to four teams.', 'Answer on phones for your captain.', 'Best average wins a point. Ties earn none.'],
  samepage: ['Everyone answers the same prompt privately.', 'Answers are grouped on the TV.', 'Score for every answer matching yours.'],
  spotlight: ['The wheel picks a topic and an expert.', 'The expert suggests an answer.', 'The contestant makes the final call.'],
  brain: ['Climb a ladder of logic puzzles.', 'Two lives: a miss costs one.', 'Higher levels earn bigger points.'],
  topanswers: ['Secretly pick your own favourite.', 'Then predict the room\'s favourite.', 'Score for reading the room.'],
  gridgambit: ['Choose a topic and a level on your turn.', 'Answer on your phone for 100–600 points.', 'Most points after 36 squares wins.'],
  rare: ['Give one correct answer privately.', 'Rarity uses the UK panel or this room.', 'Rarer correct answers score more points.'],
  catchup: ['Two sides, sixty seconds each.', 'One side sets a target of right answers.', 'The other side tries to catch it.'],
  edge: ['Answer right to win counters.', 'Drop them down a chute.', 'Whatever falls off the front is yours.'],
  shade: ['One player sees a secret colour square.', 'They give a one-word clue, three times.', 'Drag, pick a square and confirm.'],
  dontlook: ['One player turns their back to the TV.', 'Their team describes the word on screen.', 'Tap Correct or Pass on your phones.'],
  sketch: ['The artist draws a secret prompt.', 'Everyone else guesses on their phone.', 'Quick guesses score the most.'],
  debate: ['Two speakers take opposite sides.', 'Each has sixty seconds to argue.', 'Everyone votes for the better case.'],
};

/** Info for the centred game, set in that game's own face and colours. */
export function carouselInfo([id, name, description], voiceOn) {
  const { kind } = launcherCopy(id);
  const steps = shelfSteps[id] ?? launcherCopy(id).steps.slice(0, 3);
  if (launcherRoute(id)) return `<div class="carousel-info" data-mode="${id}" style="${launcherVariables(id)}" aria-live="polite">
    <p class="carousel-kind">RACING · 2–${marbleRaceCapacity} players · 3 courses</p>
    <h2 class="carousel-name">Marble Race</h2><p class="carousel-description">${escapeHtml(description)}</p>
    <ol class="carousel-steps">${steps.map(step => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
    <div class="carousel-actions"><a class="button primary" data-launcher-route href="${launcherRoute(id)}?host=1">Host game <span aria-hidden="true">→</span></a>
      <a class="button outline" data-launcher-practice href="/marble-preview/">Solo practice</a></div>
    <small class="carousel-voice-note">TV follows the leaders · Phones ride with their own marble</small>
  </div>`;
  if (isComingSoon(id)) return `<div class="carousel-info" data-mode="${id}" style="${launcherVariables(id)}" aria-live="polite">
    <p class="carousel-kind">COMING SOON</p><h2 class="carousel-name">${escapeHtml(name)}</h2>
    <p class="carousel-description">${escapeHtml(description)}</p>
    ${id === 'marble' ? '' : `<div class="carousel-actions"><button type="button" class="button outline" data-action="preview-mode" data-mode="${id}">Full details</button></div>`}
    <small class="carousel-voice-note">Not playable yet · ← → or swipe to browse</small></div>`;
  const players = playerRange(id);
  return `<div class="carousel-info" data-mode="${id}" style="${launcherVariables(id)}" aria-live="polite">
    <p class="carousel-kind">${kind} · ${players} players · ${escapeHtml(launcherTheme(id).title)}</p>
    <h2 class="carousel-name">${escapeHtml(name)}</h2>
    <p class="carousel-description">${escapeHtml(description)}</p>
    <ol class="carousel-steps">${steps.slice(0, 3).map(step => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
    <div class="carousel-actions">
      <button type="button" class="button primary" data-action="party" data-mode="${id}">Host a party <span aria-hidden="true">→</span></button>
      <button type="button" class="button outline" data-action="preview-mode" data-mode="${id}">Full details</button>
      <button type="button" class="button outline carousel-voice" data-action="carousel-voice" aria-pressed="${voiceOn}">
        <span aria-hidden="true">${voiceOn ? '🔊' : '🔈'}</span> Voice guide ${voiceOn ? 'on' : 'off'}</button>
    </div>
    <small class="carousel-voice-note">${playableTake(id) ? 'Hosted by ' + castNames(duoIntros[id]) : narratorAsset(id) ? 'Recorded announcer' : 'Read aloud by this device'} · ← → or swipe to browse · Enter to play</small>
  </div>`;
}

export function carouselView(list, index, voiceOn) {
  if (!list.length) return '';
  const centre = wrapIndex(index, list.length);
  const offsets = carouselOffsets(list.length, centre);
  return `<div class="carousel-stage" data-carousel>
      <button type="button" class="carousel-arrow" data-action="carousel-step" data-direction="-1" aria-label="Previous game">‹</button>
      <div class="carousel-track" role="listbox" aria-label="Games">${list.map((mode, i) => card(mode, offsets[i])).join('')}</div>
      <button type="button" class="carousel-arrow" data-action="carousel-step" data-direction="1" aria-label="Next game">›</button>
    </div>
    ${carouselInfo(list[centre], voiceOn)}
    <p class="carousel-count"><span>${centre + 1}</span> / ${list.length}</p>`;
}

/** Keep the cards mounted to preserve focus. Only the current and next
 * windows need changes, even on a wrap or a jump to another game. */
export function positionShelf(cards, centre, buttons) {
  if (cards[centre]?.hasAttribute('aria-current')) return;
  const offsets = carouselOffsets(cards.length, centre);
  cards.forEach((element, i) => {
    const distance = Math.abs(offsets[i]);
    const parked = distance > STAGE_REACH;
    if (parked && element.hidden) return;
    if (element.hidden !== parked) element.hidden = parked;
    if (!parked) {
      element.style.setProperty('--offset', offsets[i]);
      element.style.setProperty('--distance', distance);
    }
    const current = i === centre;
    if (element.hasAttribute('aria-current') !== current) {
      if (current) element.setAttribute('aria-current', 'true');
      else element.removeAttribute('aria-current');
      if (buttons) element.setAttribute('aria-label', cardLabel(buttons[i][1] + (isComingSoon(buttons[i][0]) ? ' · Coming Soon' : ''), current));
    }
    const hidden = distance > CAROUSEL_REACH;
    if (element.hasAttribute('aria-hidden') !== hidden) {
      if (hidden) {
        if (buttons) element.tabIndex = -1;
        element.setAttribute('aria-hidden', 'true');
      } else {
        if (buttons) element.removeAttribute('tabindex');
        element.removeAttribute('aria-hidden');
      }
    }
  });
}

/** Update an existing carousel in place so cards glide rather than re-render. */
export function moveCarousel(root, list, index, voiceOn) {
  const cards = root.querySelectorAll('.carousel-card');
  if (cards.length !== list.length) return false;
  const centre = wrapIndex(index, list.length);
  positionShelf(cards, centre, list);
  root.querySelector('.carousel-info').outerHTML = carouselInfo(list[centre], voiceOn);
  root.querySelector('.carousel-count span').textContent = centre + 1;
  return true;
}

/** The static backdrop inherits the selected show's palette from the shelf. */
// Browsing the shelf keeps the Jambaloop home look for every game: its background, colours and buttons.
// Each game's own design starts once it is opened. (Owner, 29 November 2026: some games re-coloured the
// whole home screen when highlighted and others did not.) The game's own tile and details panel keep its
// identity.
export const homeLook = '--id-ink:#f4f7ff;--id-muted:#d6e2f5;--id-accent:#23dfbc;--id-accent2:#38cfca;--id-bg1:#1b2140;--id-bg2:#101626;--id-surface:#101626;--id-surface2:#1b2140';
export function themeHome(shell) {
  if (shell.dataset.carouselScheme !== 'dark') shell.dataset.carouselScheme = 'dark';
  if (shell.getAttribute?.('style') !== homeLook) shell.setAttribute('style', homeLook);
}
