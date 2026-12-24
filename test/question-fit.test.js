// A question too tall for the host's screen steps down until it fits (public/question-fit.js). Found on
// 9 December 2026: a host's own quiz at the editor's limits (300-character questions, 120-character answers)
// pushed Pause timer, Reveal answer and Next question below the TV. scripts/host-question-fit-browser.mjs
// measures the real screens; this covers the stepping logic and pins what the real screens depend on.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fitHostQuestion, fitQuestionPanel, fitSteps, fitTurnColumn, turnSteps } from '../public/question-fit.js';
import { wordFit, wordFitStyle } from '../public/word-fit.js';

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
  // Since 24 December 2026 the column beside the Board Race board is fitted in the same pass, before the card.
  assert.equal(asked.length, 4);
  assert.equal(asked[0], '.stage-set.host-screen > .board-turn > .board-stage.race-stage + .turn-copy');
  assert.equal(asked[1], '.stage-set.host-screen .tv-round > .question-panel');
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

// Found on 24 December 2026: Board Race with three pieces, or with one long name, ran the column beside the board
// off the top and the bottom of the TV (the heading broke a name mid-word across four lines).
test('the column beside the board gives things up, in turn, until it is no taller than the board', () => {
  const column = (need, dataset = {}) => ({ dataset, tooTall() { return Number(this.dataset.tight ?? 0) < need; } });
  const measure = part => part.tooTall();
  const short = column(0, { tight: '3' });
  assert.equal(fitTurnColumn(short, measure), 0);
  assert.equal(short.dataset.tight, undefined, 'each draw starts from the full page, so a shorter name gets its lines back');
  const long = column(2);
  assert.equal(fitTurnColumn(long, measure), 2, 'only as far as it needs');
  assert.equal(long.dataset.tight, '2');
  const hopeless = column(99);
  assert.equal(fitTurnColumn(hopeless, measure), turnSteps, 'and it stops at the last step');
  assert.equal(fitTurnColumn(undefined), 0, 'a screen without the column is left alone');
});

test('each step of the column has its rule, and a long name is sized so its longest word stays whole', () => {
  const css = readFileSync(new URL('../public/live-art/stage.css', import.meta.url), 'utf8');
  assert.match(css, /\.turn-copy\[data-tight\] > \.turn-status \{ display:none; \}/, 'first the rules line');
  assert.match(css, /\.turn-copy:is\(\[data-tight="2"\]\) h1 \{ font-size:calc\(3\.9\*var\(--u\)/, 'then the heading, twice');
  assert.match(css, /\.turn-copy:is\(\[data-tight="3"\],\[data-tight="4"\]\) h1 \{ font-size:calc\(3\*var\(--u\)/);
  assert.match(css, /\.turn-copy\[data-tight="4"\] > \.board-forecast \{ display:none; \}/, 'last the line about predicting');
  assert.equal(turnSteps, 4, 'one rule for every step');
  assert.match(css, /\.turn-copy h1 \{[^}]*font-size:calc\(5\.4\*var\(--u\)\*var\(--ds\)\*var\(--word-fit,1\)\)/);
  assert.match(app, /<h1\$\{board \? wordFitStyle\(team\.name \+ '’s', 10\) : ''\}>\$\{title\}<\/h1>/, 'the Board Race heading is sized to its longest word');
  assert.equal(wordFit('Ruby’s', 10), 1, 'a short name keeps the full size');
  assert.equal(wordFit('Bartholomew-Featherstone’s', 10), .75, 'a double-barrelled name may break at its hyphen, so only its longer half counts');
  assert.equal(wordFit('Bartholomewfeatherstonehaugh’s', 10), .45, 'and never less than under half size');
  assert.equal(wordFitStyle('Ruby’s', 10), '');
  assert.equal(wordFitStyle('Bartholomew-Featherstone’s', 10), ' style="--word-fit:0.75"');
  assert.match(readFileSync(new URL('../public/question-fit.js', import.meta.url), 'utf8'), /export function fitHostQuestion\(root\) \{\n  fitTurnColumn\(/, 'fitted after every draw, with the question card');
});

test('the flat board fills its stage through the roll, and small squares show what fits beside their markers', () => {
  const css = readFileSync(new URL('../public/live-art/stage.css', import.meta.url), 'utf8');
  assert.match(css, /\.board-stage\.race-stage \.board-fallback \{ inset:50% auto auto 50%; transform:translate\(-50%,-50%\); width:calc\(56\*var\(--u\)\); height:calc\(43\.5\*var\(--u\)\);/, 'one place, before and during the roll');
  assert.match(css, /\.board-stage\.race-stage > \.stage-score \{ inset:22% auto auto 50%;/, 'the roll banner stands in the board\u2019s empty middle, clear of the finish square');
  assert.match(css, /\.board-stage\.race-stage > \.board-fork-key \{ display:none; \}/, 'no key for lanes this board does not draw');
  assert.match(css, /\.fallback-tile:has\(i\):not\(:has\(i:nth-child\(3\)\)\) > strong \{ display:none; \}/, 'one or two markers: the square keeps its name');
  assert.match(css, /\.fallback-tile:has\(i:nth-child\(5\)\) > strong,/, 'five or more: the markers alone');
});
