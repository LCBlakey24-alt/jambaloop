// A question too tall for the host's screen steps down until it fits (public/question-fit.js). Found on
// 9 December 2026: a host's own quiz at the editor's limits (300-character questions, 120-character answers)
// pushed Pause timer, Reveal answer and Next question below the TV. scripts/host-question-fit-browser.mjs
// measures the real screens; this covers the stepping logic and pins what the real screens depend on.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fitHostQuestion, fitQuestionPanel, fitSteps } from '../public/question-fit.js';

// A card whose contents shrink by `perStep` pixels with each step.
function card(content, room, perStep = 60) {
  const classes = new Set();
  const panel = { dataset: {}, clientHeight: room, measuredWith: [],
    classList: { add: name => classes.add(name), remove: name => classes.delete(name), contains: name => classes.has(name) } };
  Object.defineProperty(panel, 'scrollHeight', { get() { panel.measuredWith.push(classes.has('fit-measuring')); return Math.max(room, content - perStep * Number(panel.dataset.fit ?? 0)); } });
  return panel;
}

test('an ordinary question is left alone', () => {
  const panel = card(600, 690);
  assert.equal(fitQuestionPanel(panel), 0);
  assert.equal(panel.dataset.fit, undefined, 'no attribute, so the usual sizes apply');
});

test('a tall question steps down only as far as it needs to', () => {
  const panel = card(800, 690);
  assert.equal(fitQuestionPanel(panel), 2, '800 - 2 x 60 = 680 fits in 690');
  assert.equal(panel.dataset.fit, '2');
  assert.ok(panel.measuredWith.every(Boolean), 'every measurement is taken with animations held still');
  assert.equal(panel.classList.contains('fit-measuring'), false, 'and they run again afterwards');
});

test('each draw starts again from full size', () => {
  const panel = card(800, 690);
  fitQuestionPanel(panel);
  panel.clientHeight = 1040;
  assert.equal(fitQuestionPanel(panel), 0, 'a bigger window gives the question its size back');
  assert.equal(panel.dataset.fit, undefined);
});

test('a question nothing can fit stops at the last step', () => {
  const panel = card(5000, 690);
  assert.equal(fitQuestionPanel(panel), fitSteps);
  assert.equal(panel.dataset.fit, String(fitSteps));
});

// The same card on a screen: a timer pill at the foot, and answers whose bottom edge rises by 30px a step.
function cardWithPill(answersBottom, pillTop, perStep = 30) {
  const panel = card(600, 690);
  const box = (top, bottom) => ({ left: 100, right: 900, top, bottom, width: 800, height: bottom - top });
  const pill = { getBoundingClientRect: () => box(pillTop, pillTop + 100) };
  const answer = { getBoundingClientRect: () => box(300, answersBottom - perStep * Number(panel.dataset.fit ?? 0)) };
  panel.closest = selector => selector === '.host-screen' ? { querySelector: () => pill } : null;
  panel.querySelectorAll = () => [answer];
  return panel;
}

test('a card that fits still steps down while the timer pill lies over an answer', () => {
  const panel = cardWithPill(560, 500);
  assert.equal(fitQuestionPanel(panel), 2, '560 - 2 x 30 = 500: the answers end where the pill begins');
  assert.equal(panel.dataset.fit, '2');
  assert.equal(fitQuestionPanel(cardWithPill(480, 500)), 0, 'answers already clear of the pill are left alone');
});

test('a pill that no step can clear does not make the question smaller for nothing', () => {
  const panel = cardWithPill(900, 500);
  assert.equal(fitQuestionPanel(panel), 0);
  assert.equal(panel.dataset.fit, undefined);
});

test('only the host’s question card is fitted, and a screen without one is ignored', () => {
  const asked = [];
  const panel = card(760, 690);
  // The Studio Stage page and the games with a stage of their own are looked for first (fitStage sizes those), then
  // the earlier card. All three are the TV's own; a phone's question is never touched.
  const earlier = '.host-screen.immersive .tv-round > .question-panel';
  assert.equal(fitHostQuestion({ querySelector: selector => { asked.push(selector); return selector === earlier ? panel : null; } }), 2);
  assert.equal(asked.length, 3);
  assert.equal(asked[0], '.stage-set.host-screen .tv-round > .question-panel');
  assert.ok(asked.every(selector => /\.host-screen/.test(selector)), 'only the host’s screen');
  assert.equal(asked.at(-1), earlier);
  assert.equal(fitHostQuestion({ querySelector: () => null }), 0);
  assert.equal(fitHostQuestion(undefined), 0);
});

const css = readFileSync(new URL('../public/tv-immersive.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

test('every step has a size, and text never goes under the TV floor', () => {
  let last = 1;
  for (let step = 1; step <= fitSteps; step++) {
    const scale = Number(css.match(new RegExp(`\\.question-panel\\[data-fit="${step}"\\] \\{ --fit:([\\d.]+); \\}`))?.[1]);
    assert.ok(scale > 0 && scale < last, `step ${step} is smaller than step ${step - 1}`);
    last = scale;
  }
  assert.equal(css.includes(`[data-fit="${fitSteps + 1}"] { --fit`), false, 'no step the script never reaches');
  const sized = [...css.matchAll(/\.question-panel\[data-fit\][^{]*\{[^}]*font-size:([^;]+);/g)].map(match => match[1]);
  assert.ok(sized.length >= 3, 'question, answers and ordered items are sized');
  // The badge letter (A to D) is a mark, not text to read; everything else keeps the floor of tv-legibility.js.
  assert.ok(sized.filter(value => value.startsWith('max(2.2dvh, 16px,')).length >= 3, sized.join(' | '));
  assert.match(css, /\.question-panel\.fit-measuring \* \{ animation:none !important; transition:none !important; \}/);
  assert.ok(css.includes(`.question-panel[data-fit="${fitSteps}"] { overflow-y:auto; }`), 'past the last step the card scrolls rather than losing its buttons');
});

test('the screen fits the card after each draw and when the window changes size', () => {
  assert.match(app, /if \(immersive && innerWidth > 760\) enforceTvLegibility\(app\.querySelector\('section\.game'\)\);\n[^\n]*\n  if \(immersive && innerWidth > 760\) fitHostQuestion\(app\);/, 'after the legibility pass, which can make text larger');
  const resized = app.slice(app.indexOf('const refitQuestion = () => {'));
  assert.match(resized.slice(0, 1000), /\[data-tv-legible\][\s\S]*enforceTvLegibility\(game\);\n  fitHostQuestion\(app\);/, 'sizes raised for the old screen are worked out again, then the card is fitted');
  assert.match(app, /addEventListener\('resize', refitQuestion\);\ndocument\.fonts\?\.addEventListener\?\.\('loadingdone', refitQuestion\);/, 'a font that arrives late changes what fits too');
});

test('the Wheel’s timer pill is centred on the question card, clear of Reveal answer', () => {
  const batch = readFileSync(new URL('../public/game-show-batch-1.css', import.meta.url), 'utf8');
  // The card is the first column of minmax(0,1fr) minmax(190px,24%): its middle is half of that short of 50%.
  assert.match(batch, /\.host-screen\[data-mode="wheel"\] \.tv-round \{grid-template-columns:minmax\(0,1fr\) minmax\(190px,24%\);\}/);
  assert.match(batch, /\.immersive\[data-mode="wheel"\] \.tv-round-hud \{left:calc\(50% - max\(95px,12%\)\);max-width:36%;\}/);
});

test('the browser check runs in CI', () => {
  const workflow = readFileSync(new URL('../.github/workflows/launcher-browser.yml', import.meta.url), 'utf8');
  assert.match(workflow, /suites: [^\n]*\bhost-question-fit\b/);
  assert.match(workflow, /- 'scripts\/host-question-fit-browser\.mjs'/);
});
