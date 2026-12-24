// Loop, Jambaloop's little assistant (owner, 23 December 2026: "use the loop symbol, but it has eyes over the remote
// control"). The loop is the body, the controller shape is the whites of the eyes. Loop explains the chosen game on
// the TV's ready page, a line at a time, and waits by "How to play" on phones. Loop never speaks aloud, never covers a
// button and never holds anything up. The official logo is a separate file and is not changed here.
import { twistModes, usesTwists } from './quiz-twists.js';
import { phaseSeconds } from './play-controls.js';
import { outfitLayers } from './loop-outfits.js';

const navy = '#12033a';
const smile = `<path d="M133 131q17 15 34 0" fill="none" stroke="${navy}" stroke-width="6" stroke-linecap="round"/>`;
const open = `<path d="M131 127h38q-1 21-19 21t-19-21z" fill="${navy}" stroke="${navy}" stroke-width="4" stroke-linejoin="round"/><path d="M139 141q11-8 22 0-4 6-11 6t-11-6z" fill="#fb8f8a"/>`;
const pupils = '<g class="loop-look"><circle cx="100" cy="98" r="19"/><circle cx="206" cy="98" r="19"/><circle cx="107" cy="91" r="6" fill="#fff"/><circle cx="213" cy="91" r="6" fill="#fff"/></g>';
export const loopMoods = Object.freeze(['hello', 'think', 'wow', 'happy']);

let drawn = 0;
/**
 * Loop. One drawing holds every mood; `data-mood` and `data-talking` on it choose the eyes and the mouth. An `outfit`
 * (loop-outfits.js) goes behind and over that drawing.
 */
export function loopFace(mood = 'hello', outfit) {
  const clip = `loop-body-${++drawn}`, { behind, over } = outfitLayers(outfit);
  return `<span class="loop" data-mood="${mood}"${outfit ? ` data-outfit="${outfit}"` : ''} aria-hidden="true"><svg viewBox="-6 -2 312 186" focusable="false">
    <defs><clipPath id="${clip}"><circle cx="87" cy="92" r="75"/><circle cx="213" cy="92" r="75"/><path d="M87 92h126v75c-32 0-42-11-63-11s-31 11-63 11z"/></clipPath></defs>${behind}
    <g fill="${navy}"><circle cx="87" cy="92" r="87"/><circle cx="213" cy="92" r="87"/><path d="M87 92h126v87c-32 0-42-11-63-11s-31 11-63 11z"/></g>
    <g clip-path="url(#${clip})"><path fill="#00d2b4" d="M0 0h300v190H0z"/><path fill="#fda800" d="M168 0H300V190H118q14-60 14-105 22-20 36-85z"/>
      <path fill="#6d38ea" d="M20 190V118C20 78 52 51 87 51c34 0 42 28 63 28s29-28 63-28c35 0 67 27 67 67v72z"/>
      <path fill="#fb5a53" d="M280 190V118c0-40-32-67-67-67-10 0-18 3-25 7l-22 60q-12 12-20 34l-4 38z"/>
      <path d="M20 145v-27C20 78 52 51 87 51c34 0 42 28 63 28s29-28 63-28c35 0 67 27 67 67v27" fill="none" stroke="${navy}" stroke-width="6.5"/></g>
    <path fill="#fbf7ea" d="M96 56c26 0 34 24 54 24s31-24 57-24a41.5 41.5 0 0 1 0 83c-26 0-34-24-57-24s-28 24-54 24a41.5 41.5 0 0 1 0-83z"/>
    <g class="loop-eyes" fill="${navy}">${pupils}</g>
    <path class="loop-glad" d="M80 103q17-22 34 0M187 103q17-22 34 0" fill="none" stroke="${navy}" stroke-width="9" stroke-linecap="round"/>
    <g class="loop-smile">${smile}</g><g class="loop-open">${open}</g>
    <path class="loop-hmm" d="M137 134q15 6 27-4" fill="none" stroke="${navy}" stroke-width="6" stroke-linecap="round"/>
    <ellipse class="loop-oh" cx="150" cy="136" rx="9" ry="10.5" fill="${navy}"/>${over}</svg></span>`;
}

// What Loop says about each open game: [line, mood]. Short enough to read from a sofa, and true for every setting;
// where a setting changes the rules, the line changes with it.
const lines = {
  classic: state => ['The TV asks. You answer on your phone.',
    state.scoring?.bonus ? 'Right answers score, and quick ones score more.' : 'Every right answer scores.', ['Most points at the end wins!', 'happy']],
  wheel: state => ['Take turns to flick the wheel with your thumb.', ...usesTwists('wheel', state.classicRules)
    ? [['It lands on a topic and a twist: Double, Steal, Danger or Straight.', 'wow'], ['Danger costs points if you’re wrong. Not sure? Tap Pass.', 'think']]
    : ['It picks the topic. Then everyone answers on their phone.', ['Most points at the end wins!', 'happy']]],
  board: () => ['Roll the die and move around the board.', ['Answer the question for the space you land on.', 'think'], ['First to the finish wins!', 'happy']],
  dice: state => usesTwists('dice', state.classicRules)
    ? ['Before each roll, choose in secret: bank or ride.', ['Bank a safe ×1, or ride the dice for double, treble or nothing!', 'wow'], ['Then answer. Only a right answer cashes in.', 'think']]
    : [['Two dice set what the next question is worth.', 'wow'], 'Answer it on your phone.', ['Most points at the end wins!', 'happy']],
  knockout: () => ['Everyone starts with three hearts.', ['A wrong answer breaks one. Lose all three and you’re out!', 'wow'], ['Last one standing wins!', 'happy']],
  potato: state => state.potatoStyle === 'symbols'
    ? ['Got the potato? Find the matching symbol to pass it on.', ['A wrong tap freezes you for a moment.', 'think'], ...potatoEnd(state)]
    : ['Got the potato? Answer correctly to pass it on.', ['Get it wrong and it stays with you.', 'think'], ...potatoEnd(state)],
  showdown: () => ['You’re in teams. Everyone answers on their own phone.', ['The team with the best average wins the round.', 'think'], ['Win the most rounds to win the match!', 'happy']],
  spotlight: () => ['On your turn, the wheel picks a topic and an expert to help you.', ['Your expert suggests an answer. You make the final choice.', 'think'], ['Trust them… or don’t!', 'happy']],
  brain: () => ['Solve a puzzle to climb each step.', ['You have two lives. A wrong answer costs one.', 'wow'], ['The higher you climb, the more each puzzle is worth!', 'happy']],
  rare: () => ['Everyone gets the same question.', ['Give a right answer that hardly anyone else would think of.', 'think'], ['The rarer it is, the more you score!', 'happy']],
  soclose: () => ['It’s all numbers. Scroll to your best guess and lock it in.', ['The four closest score 100, 75, 50 and 25.', 'think'], ['Spot on? That’s 200!', 'happy']],
  wayoff: () => ['Everyone guesses the same number.', ['The guess furthest from the answer is out!', 'wow'], ['Last one left wins!', 'happy']],
  catchup: state => [`One side has ${phaseSeconds(state, 'turn', 60) || 60} seconds to get as many right as it can.`, ['Then the other side has to beat that number.', 'wow'], ['A wrong answer freezes your side for a moment. Careful!', 'think']],
  moreless: state => ['Two choices. Which has more? Or which has less?', 'Lock in your answer on your phone.',
    state.moreLessStyle === 'elimination' ? ['Get it wrong and you’re out, unless everybody does!', 'wow'] : ['Most right answers wins!', 'happy']],
  gridgambit: () => ['On your turn, pick a topic and a square from 1 to 6.', ['Harder squares score more. A miss scores nothing.', 'think'], ['When the grid is empty, the highest score wins!', 'happy']],
  quizrace: state => ['Your phone names a symbol. Tap the match as fast as you can.', ['A match speeds your car up. A wrong tap slows you down.', 'think'],
    state.raceLeague ? ['Three races. Points for every place, and the most points wins!', 'happy'] : ['First over the line wins!', 'happy']],
  strike: state => ({
    storm: ['Everyone bowls at once, at a wall of a hundred pins.', ['Good timing gets you there first, and the pins are yours.', 'think'], ['Three throws each. Most pins wins!', 'happy']],
    lastpin: ['One pin, and everyone bowls at once.', ['The first ball to touch it wins the round.', 'wow'], ['Good timing rolls the fastest ball!', 'think']],
    finalpin: ['One big rack. Take turns knocking it down.', ['Whoever fells the last pin wins the rack!', 'happy'], ['Three balls that hit nothing, and you’re out of that rack.', 'wow']],
  })[state.strikeMode] ?? ['Stop the arrow to aim, then stop the power bar in the yellow.', ['Good timing keeps your ball straight.', 'think'], ['Strikes and spares score extra. Most points wins!', 'happy']],
  edge: () => ['Everyone answers at once. Get it right to win a counter.', ['Drop it down a chute, and the shelf pushes the pile.', 'wow'], ['Whatever falls off the front is yours!', 'happy']],
};
const potatoEnd = state => state.potatoSeconds === 0 ? [['This is practice, so there’s no timer.', 'happy']] : [['Don’t be holding it when the timer runs out!', 'wow']];

/** Loop's lines for this room's game, as {text, mood}. `usual` is said by games Loop has no lines for. */
export function loopLines(state, usual = '') {
  const own = lines[state.mode]?.(state) ?? [usual];
  return own.map(line => typeof line === 'string' ? { text: line, mood: 'hello' } : { text: line[0], mood: line[1] }).filter(line => line.text);
}

// The page behind Loop draws again whenever somebody joins or is ready. The clock is kept here, so Loop carries on
// from the same word instead of starting over.
const wordPace = .11;
const heldFor = line => 2.4 + line.text.split(' ').length * .34;
let telling = { key: '', since: 0 };
const now = () => Date.now() / 1000;
function place(said, at) {
  const whole = said.reduce((sum, line) => sum + heldFor(line), 0);
  let left = at % whole, index = 0;
  while (left >= heldFor(said[index]) && index < said.length - 1) left -= heldFor(said[index++]);
  return { index, into: left };
}
const talking = (line, into) => into < line.text.split(' ').length * wordPace;

/**
 * Loop and a speech bubble. Every line is in the bubble, one on show at a time, so it is as large as the longest and
 * never changes size. `outfit` is what Loop wears.
 */
export function loopSays(said, { escape, className = '', at, outfit }) {
  const key = said.map(line => line.text).join('|');
  if (telling.key !== key) telling = { key, since: now() };
  const { index, into } = place(said, at ?? now() - telling.since);
  const line = said[index];
  return `<div class="loop-says" data-loop="${escape(key)}">${loopFace(line.mood, outfit).replace('aria-hidden', `data-talking="${talking(line, into)}" aria-hidden`)}
    <p class="loop-bubble${className ? ' ' + className : ''}">${said.map((each, i) => `<span class="loop-line" data-mood="${each.mood}"${i === index ? ` data-on style="--into:${into.toFixed(2)}s"` : ''}>${each.text.split(' ').map((word, w) => `<i style="--w:${w}">${escape(word)}</i>`).join(' ')}</span>`).join('')}</p></div>`;
}

let clock;
/** Keeps Loop talking on whatever page is up. Call it after a page is drawn; it stops itself when Loop has gone. */
export function syncLoop() {
  if (clock || !document.querySelector('[data-loop]')) return;
  clock = setInterval(() => {
    const loop = document.querySelector('[data-loop]');
    if (!loop) { clearInterval(clock); clock = undefined; return; }
    if (document.hidden) return;
    const shown = [...loop.querySelectorAll('.loop-line')];
    const said = shown.map(line => ({ text: line.textContent, mood: line.dataset.mood }));
    const { index, into } = place(said, now() - telling.since), face = loop.querySelector('.loop');
    face.dataset.talking = String(talking(said[index], into));
    if (shown[index].hasAttribute('data-on')) return;
    for (const line of shown) line.removeAttribute('data-on');
    shown[index].style.setProperty('--into', '0s');
    shown[index].setAttribute('data-on', '');
    face.dataset.mood = said[index].mood;
  }, 150);
}
