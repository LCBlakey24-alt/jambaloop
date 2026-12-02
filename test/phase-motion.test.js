import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {releasedGameIds} from '../released-games.js';
import {ARRIVAL_MS, ROUND_CARD_MS, WIPE_MS, beatMoment, beatView, createArrivals, createPhaseBeats, phaseBeat, phaseKind,
  signatureOf, signatures} from '../public/phase-motion.js';
import {INTRO_CARDS_MS, INTRO_STRIP_MS, introLayout, introLines, stingView} from '../public/show-sting.js';
import {OPTION_STAGGER, createScreenTransitions, entranceDurations} from '../public/screen-transitions.js';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8');
const wipeCss = read('phase-motion.css');
const screenCss = read('screen-transitions.css');
const stingCss = read('show-sting.css');

/** Every @keyframes block in a stylesheet, as {name: [declared property, ...]}. */
function keyframes(css) {
  const found = {};
  const pattern = /@keyframes\s+([\w-]+)\s*\{/g;
  for (let match; (match = pattern.exec(css));) {
    let depth = 1, at = pattern.lastIndex;
    while (depth && at < css.length) { if (css[at] === '{') depth++; else if (css[at] === '}') depth--; at++; }
    const body = css.slice(pattern.lastIndex, at - 1);
    found[match[1]] = [...body.matchAll(/\{([^}]*)\}/g)].flatMap(([, declarations]) =>
      declarations.split(';').map(line => line.split(':')[0].trim()).filter(Boolean));
  }
  return found;
}

const room = (phase, index = 0, extra = {}) => ({code:'123456', game:1, mode:'classic', phase, index, total:5, ...extra});
const beat = (from, to, options = {host:true}) => phaseBeat(beatMoment(from), to, options);

test('every released game has its own wipe shape and its own settle', () => {
  assert.deepEqual(Object.keys(signatures).sort(), [...releasedGameIds].sort());
  const wipes = releasedGameIds.map(mode => signatures[mode].wipe);
  assert.equal(new Set(wipes).size, wipes.length, 'No two games share a wipe');
  for (const mode of releasedGameIds) {
    const {wipe, enter, motif} = signatures[mode];
    assert.match(wipeCss, new RegExp(`\\[data-wipe="${wipe}"\\]`), `${mode}: ${wipe} is drawn in phase-motion.css`);
    assert.ok(motif.length > 10, mode + ' says what its shape is');
    const [x, y, scale, rotate] = enter;
    assert.ok(Math.abs(x) <= 16 && Math.abs(y) <= 16, mode + ' settles a few pixels, never a slide across the screen');
    assert.ok(scale >= .94 && scale <= 1.04 && Math.abs(rotate) <= 1.5, mode + ' scale and lean stay slight');
  }
  assert.ok(new Set(releasedGameIds.map(mode => signatures[mode].enter.join())).size >= 20, 'The settles vary too');
  assert.equal(signatureOf('unknown-game'), signatures.classic);
});

test('each phase is one kind of moment', () => {
  const kinds = {lobby:'lobby', waiting:'lobby', finished:'results', 'score-break':'scores', 'race-standings':'scores',
    question:'prompt', reveal:'reveal', ready:'stage', rolling:'stage', 'party-write':'prompt', 'party-vote':'prompt',
    'party-reveal':'reveal', 'party-placed':'reveal', 'party-build':'prompt', 'party-judge':'prompt', 'bluff-discuss':'prompt',
    'spotlight-ready':'stage', 'spotlight-expert':'prompt', 'spotlight-reveal':'reveal', 'grid-pick':'prompt', 'grid-reveal':'reveal',
    'bank-turn':'prompt', 'bank-result':'reveal', 'card-table':'prompt', 'brain-question':'prompt', 'brain-reveal':'reveal',
    'moreless-vote':'prompt', 'moreless-reveal':'reveal', 'top-poll':'prompt', 'top-reveal':'reveal', 'debate-first':'prompt',
    'debate-reveal':'reveal', 'rare-review':'prompt', 'rare-reveal':'reveal', 'party-potato':'prompt', 'potato-break':'reveal',
    'shade-clue':'prompt', 'shade-reveal':'reveal', 'look-ready':'stage', 'look-turn':'prompt', 'look-result':'reveal',
    'catch-ready':'stage', 'catch-leg':'prompt', 'catch-result':'reveal', 'blood-roles':'stage', 'blood-night':'prompt',
    'blood-dawn':'reveal', 'blood-verdict':'reveal', 'sketch-draw':'prompt', 'sketch-reveal':'reveal', 'race-countdown':'stage', race:'prompt'};
  for (const [phase, kind] of Object.entries(kinds)) assert.equal(phaseKind(phase), kind, phase);
});

test('a beat is owed only for a real phase change on the TV', () => {
  assert.deepEqual(beat(room('question'), room('reveal')), {kind:'reveal', round:null, wipe:'bars', mode:'classic'});
  assert.equal(beat(room('question'), room('reveal'), {host:false}), null, 'Phones never get a wipe');
  assert.equal(phaseBeat(undefined, room('question'), {host:true}), null, 'First paint, refresh or restored room');
  assert.equal(beat(room('question'), {...room('question'), revision:9, connected:7, answered:3, lockCount:3, now:99,
    players:[{id:'p', score:400}], selection:2}), null, 'Presence, counts, scores and receipts');
  assert.equal(beat(room('question'), {...room('question'), pausedAt:5}), null, 'Pausing');
  assert.equal(beat({...room('question'), pausedAt:5}, room('reveal')), null, 'Leaving a paused screen');
  assert.equal(beat(room('reveal', 4), {...room('lobby'), game:2}), null, 'The lobby has its own card swap');
  assert.equal(beat(room('lobby'), room('question'), {host:true, sting:'title'}), null, 'The intro is the transition');
  assert.equal(beat(room('reveal', 3), room('question', 4), {host:true, sting:'final'}), null, 'The final band is the transition');
  assert.equal(beat({...room('question'), code:'999999'}, room('reveal')), null, 'Another room');
  assert.equal(beat(room('finished'), room('finished'), {host:true, replaying:true}), null, 'An action replay');
  assert.equal(beat(room('reveal', 4), room('finished', 4)).kind, 'results');
  assert.equal(beat(room('party-write', 0, {mode:'punchline'}), room('party-vote', 0, {mode:'punchline'})).wipe, 'burst');
});

test('the round card marks a new round, in games that count rounds', () => {
  assert.deepEqual(beat(room('reveal', 0), room('question', 1)).round, {number:2, total:5, label:'Question'});
  assert.deepEqual(beat(room('party-reveal', 1, {mode:'punchline'}), room('party-write', 2, {mode:'punchline'})).round,
    {number:3, total:5, label:'Round'});
  assert.equal(beat(room('question', 1), room('reveal', 1)).round, null, 'Not on the reveal');
  assert.equal(beat(room('lobby', 0), room('question', 0)).round, null, 'The first round has the intro');
  assert.equal(beat(room('reveal', 0), room('question', 1, {total:1})).round, null);
  for (const mode of ['knockout', 'board', 'bank', 'relicriot', 'colourcircuit', 'quizrace', 'potato', 'bloodmoon', 'gridgambit']) {
    assert.equal(beat(room('reveal', 0, {mode}), room('question', 1, {mode})).round, null, mode + ' counts levels, turns, laps or nights');
  }
  assert.equal(beat(room('party-write', 1, {mode:'punchline'}), room('party-vote', 2, {mode:'punchline'})).round, null,
    'Only the first phase of a round');
});

test('the beat markup is decorative and carries nothing but the round number', () => {
  const html = beatView({kind:'prompt', wipe:'bars', mode:'classic', round:{label:'Question', number:3, total:10}});
  assert.match(html, /^<div class="phase-wipe" data-wipe="bars" data-mode="classic" data-kind="prompt" data-round style="[^"]*--id-accent:#ffc93c[^"]*" aria-hidden="true">/);
  assert.match(html, /<b class="phase-round"><span>Question 3<\/span><small>of 10<\/small><\/b>/);
  assert.equal((html.match(/<i><\/i>/g) ?? []).length, 6);
  assert.doesNotMatch(beatView({kind:'reveal', wipe:'bars', mode:'classic', round:null}), /phase-round|data-round/);
  assert.match(beatView({kind:'prompt', wipe:'x"><script>', mode:'classic', round:null}), /data-wipe="x&#34;&#62;&#60;script&#62;"/);
});

function fakeDocument() {
  const added = [];
  const node = () => ({listeners:{}, removed:false, firstElementChild:null,
    set innerHTML(html) { this.firstElementChild = {html, removed:false, addEventListener() {}, remove() { this.removed = true; added.splice(added.indexOf(this), 1); }}; },
  });
  return {added, body:{append:element => added.push(element)}, createElement:node,
    querySelector:() => added[0] ?? null};
}

test('the beat controller plays once per phase change and never on a repeat', () => {
  const doc = fakeDocument();
  let clock = 0;
  const beats = createPhaseBeats({doc, now:() => clock});
  const tv = {host:true};
  assert.equal(beats.update(room('lobby'), tv), null);
  assert.equal(beats.update(room('question'), {...tv, sting:'title'}), null, 'Game start belongs to the intro');
  clock = 5000;
  assert.equal(beats.update({...room('question'), connected:9, answered:2}, tv), null, 'A presence render');
  assert.equal(beats.update(room('reveal'), tv).kind, 'reveal');
  assert.equal(doc.added.length, 1);
  for (let repeat = 0; repeat < 5; repeat++) assert.equal(beats.update({...room('reveal'), revision:repeat}, tv), null);
  assert.equal(doc.added.length, 1, 'Re-renders and stream reconnects add nothing');
  clock = 5100;
  assert.equal(beats.update(room('question', 1), tv), null, 'A second change inside the gap is seen, not decorated');
  assert.equal(doc.added.length, 0, 'and the earlier wipe is retired with its phase');
  clock = 9000;
  assert.equal(beats.update(room('reveal', 1), {...tv, reducedMotion:true}), null, 'Reduced motion plays nothing');
  assert.equal(beats.update(room('reveal', 1), tv), null, 'and owes nothing afterwards');
  clock = 12000;
  assert.deepEqual(beats.update(room('question', 2), tv).round, {number:3, total:5, label:'Question'});
  beats.reset();
  assert.equal(doc.added.length, 0);
  assert.equal(beats.update(room('reveal', 2), tv), null, 'Coming back to a room is a first paint');
  assert.equal(beats.update(room('question', 3), {host:false}), null);
  assert.ok(WIPE_MS <= 700 && ROUND_CARD_MS <= 1600, 'Short enough for a Fire TV stick');
});

test('lobby faces arrive once: when that player joins', () => {
  let clock = 1000;
  const arrivals = createArrivals({now:() => clock});
  const lobby = (...ids) => ({code:'123456', game:1, phase:'lobby', players:ids.map(id => ({id}))});
  assert.deepEqual(arrivals.arriving(lobby('a', 'b')), [], 'Whoever is already in the room when the screen opens is not new');
  assert.deepEqual(arrivals.arriving(lobby('a', 'b')), [], 'A presence redraw');
  assert.deepEqual(arrivals.arriving(lobby('a', 'b', 'c')), [{index:2, elapsed:0}]);
  clock += 200;
  assert.deepEqual(arrivals.arriving(lobby('a', 'b', 'c')), [{index:2, elapsed:200}], 'A redraw continues the same pop');
  clock += ARRIVAL_MS;
  assert.deepEqual(arrivals.arriving(lobby('a', 'b', 'c')), [], 'and never replays it');
  assert.deepEqual(arrivals.arriving({...lobby('a', 'b', 'c', 'd'), game:2}), [], 'The next game opens quietly');
  const marked = [];
  const face = () => ({classList:{contains:() => false}, style:{setProperty:(key, value) => marked.push([key, value])}, setAttribute:key => marked.push(key)});
  const root = {querySelectorAll:() => [{children:[face(), face(), face(), face(), face()]}]};
  assert.equal(arrivals.mark(root, {...lobby('a', 'b', 'c', 'd', 'e'), game:2}), 1);
  assert.deepEqual(marked, [['--arrived-elapsed', '0ms'], 'data-arrived']);
  assert.equal(arrivals.mark(root, {...lobby('a', 'b', 'c', 'd', 'e', 'f'), game:2}, {reducedMotion:true}), 0);
});

test('the intro has an aim and a phone line for every game and never covers a running clock', () => {
  assert.deepEqual(Object.keys(introLines).sort(), [...releasedGameIds].sort());
  for (const [mode, lines] of Object.entries(introLines)) {
    assert.equal(lines.length, 2, mode);
    for (const line of lines) assert.ok(line.length >= 12 && line.length <= 58 && /[.!]$/.test(line), `${mode}: one short sentence: ${line}`);
  }
  assert.equal(introLayout(room('ready', 0, {mode:'wheel'})), 'cards');
  assert.equal(introLayout(room('question', 0, {ends:Date.now() + 20000})), 'strip', 'A deadline is already counting');
  assert.equal(introLayout(room('question', 0, {ends:Date.now() + 20000, pausedAt:1})), 'cards');
  assert.equal(introLayout(room('race-countdown', 0, {mode:'quizrace'})), 'strip', 'The start lights stay in view');
  assert.equal(introLayout(room('party-potato', 0, {mode:'potato'})), 'strip');
  for (const mode of ['bank', 'relicriot', 'colourcircuit']) assert.equal(introLayout(room('card-table', 0, {mode})), 'strip', mode + ' keeps its table in view');
  assert.equal(introLayout(room('question', 0, {mode:'marble'})), undefined, 'Title card only where no lines are written');
  const html = stingView('title', 'bank', undefined, 'cards');
  assert.match(html, /data-layout="cards"/);
  assert.match(html, /aria-hidden="true"/);
  assert.equal((html.match(/class="sting-card/g) ?? []).length, 3);
  assert.ok(html.includes(introLines.bank[0]) && html.includes('Now playing') && html.includes('The aim') && html.includes('On your phone'));
  assert.doesNotMatch(stingView('title', 'bank'), /intro-card|data-layout/, 'Without a layout it is the plain title card');
  assert.doesNotMatch(stingView('final', 'bank', 'Final round', 'cards'), /intro-card|data-layout/);
  const source = read('show-sting.js');
  assert.match(source, /played\.has\(key\)\) return false/, 'Once per game');
  assert.doesNotMatch(source, /preventDefault|stopPropagation/, 'Skipping never swallows the host’s input');
  assert.match(stingCss, new RegExp(`data-layout="cards"\\] \\{ animation-duration:${INTRO_CARDS_MS / 1000}s`));
  assert.match(stingCss, new RegExp(`data-layout="strip"\\] \\{ animation-duration:${INTRO_STRIP_MS / 1000}s`));
  assert.ok(INTRO_CARDS_MS <= 5500 && INTRO_STRIP_MS <= 5500, 'A few seconds in total');
});

test('motion stylesheets animate transform and opacity only, and take no pointer events', () => {
  const compositor = ['opacity', 'transform', 'translate', 'scale', 'rotate'];
  for (const [file, css, prefix] of [['phase-motion.css', wipeCss, /^(pw-|phase-|screen-arrive)/], ['screen-transitions.css', screenCss, /^screen-/],
    ['show-sting.css', stingCss, /^(sting-|intro-)/]]) {
    const frames = keyframes(css);
    assert.ok(Object.keys(frames).length >= 3, file);
    for (const [name, properties] of Object.entries(frames)) {
      assert.match(name, prefix, `${file}: ${name}`);
      assert.deepEqual(properties.filter(property => !compositor.includes(property)), [], `${file} @keyframes ${name} never animates layout or paint`);
    }
    assert.doesNotMatch(css, /transition\s*:/, file + ' adds no transitions');
  }
  assert.match(wipeCss, /\.phase-wipe \{ position:fixed; inset:0; z-index:880; pointer-events:none;/);
  assert.match(wipeCss, /@media \(prefers-reduced-motion:reduce\) \{\s*\.phase-wipe \{ display:none; \}/);
  assert.match(wipeCss, /\.phase-wipe-shape > i \{[^}]*opacity:0;/, 'Every piece rests invisible');
  assert.match(wipeCss, /#app \.game\[data-phase="lobby"\] ul\.players > li \{ animation:none; \}/, 'No lobby face animates unless marked as arriving');
  // Every wipe finishes inside the life of its holder.
  const longest = Math.max(500, ...[...wipeCss.matchAll(/animation:pw-[\w-]+ (\.\d+)s/g)].map(([, seconds]) => Number(seconds) * 1000));
  const latest = Math.max(...[...wipeCss.matchAll(/animation-delay:(\.\d+)s/g)].map(([, seconds]) => Number(seconds) * 1000));
  assert.match(wipeCss, /--t:\.5s;/);
  assert.ok(longest <= 500 && latest <= 200 && longest + latest <= WIPE_MS + 20, `${longest} + ${latest} fits in ${WIPE_MS}`);
  assert.ok(wipeCss.includes(`animation:phase-wipe-life ${String(WIPE_MS / 1000).replace(/^0/, '')}s`));
});

test('screen entrances stay readable and tappable from the first frame, and match the controller’s clock', () => {
  const blocks = [...screenCss.matchAll(/@keyframes (screen-[\w-]+) \{\s*from \{([^}]*)\}/g)];
  assert.ok(blocks.length >= 7);
  for (const [, name, from] of blocks) {
    const opacity = from.match(/opacity:([\d.]+)/);
    if (name === 'screen-option-in') assert.equal(opacity, null, 'Choices move into place fully opaque');
    else assert.ok(Number(opacity[1]) >= .8, name + ' starts readable');
  }
  assert.doesNotMatch(screenCss.replace(/\/\*[\s\S]*?\*\//g, ''), /pointer-events|visibility|display:none|inert/);
  for (const [entrance, ms] of Object.entries(entranceDurations)) {
    const rule = screenCss.match(new RegExp(`data-screen-enter="${entrance}"\\] \\{\\s*animation:screen-[\\w-]+ (\\.\\d+)s`));
    assert.ok(rule, entrance);
    assert.equal(Math.round(Number(rule[1]) * 1000), ms, entrance + ' runs for the time the controller expects');
    assert.ok(ms <= 500);
  }
  assert.match(screenCss, new RegExp(`var\\(--screen-order,0\\) \\* ${OPTION_STAGGER}ms`));
  assert.match(screenCss, /@media \(prefers-reduced-motion:reduce\) \{\s*#app \[data-screen-motion\]\[data-screen-enter\] \{animation:none!important\}/);
});

/** A tiny stand-in DOM: one game panel holding a prompt and two choices. */
function fakeGame({host}) {
  const root = {};
  const make = (name, parent) => {
    const attributes = new Map(), styles = new Map();
    return {name, attributes, styles, isConnected:true, parentElement:parent, children:[],
      classList:{contains:() => false}, getClientRects:() => [{}], closest:() => null, querySelector:() => null,
      matches:selector => selector.split(',').some(part => part.trim() === name),
      contains(other) { for (let node = other; node; node = node.parentElement) if (node === this) return true; return false; },
      querySelectorAll() { return []; }, getAnimations:() => [],
      setAttribute:(key, value) => attributes.set(key, value), removeAttribute:key => attributes.delete(key),
      style:{setProperty:(key, value) => styles.set(key, value), removeProperty:key => styles.delete(key)},
      addEventListener() {}, removeEventListener() {}};
  };
  const game = make('.game', root);
  const panel = make('.game-panel', game);
  const row = make('.choices', panel);
  const buttons = [make('button', row), make('button', row)];
  row.children = buttons;
  panel.querySelectorAll = () => buttons;
  game.querySelectorAll = selector => selector.startsWith('.game-panel') ? [panel] : [];
  root.querySelector = () => game;
  return {root, panel, buttons, host};
}

test('the TV settles in the game’s own direction; phones keep the calm default; choices follow the prompt', () => {
  const state = {code:'123456', game:1, mode:'cards', phase:'party-write', index:0};
  const create = () => createScreenTransitions({reducedMotion:() => false, mediaQuery:null, styleOf:() => ({animationName:'none'}), now:() => 0});
  const tv = fakeGame({host:true});
  assert.equal(create().game(tv.root, state, {host:true}), 1);
  assert.equal(tv.panel.attributes.get('data-screen-enter'), 'content');
  const [x, y, scale, rotate] = signatures.cards.enter;
  assert.deepEqual([...tv.panel.styles].filter(([key]) => /--screen-(x|y|scale|rotate)/.test(key)),
    [['--screen-x', x + 'px'], ['--screen-y', y + 'px'], ['--screen-scale', String(scale)], ['--screen-rotate', rotate + 'deg']]);
  assert.deepEqual(tv.buttons.map(button => [button.attributes.get('data-screen-enter'), button.styles.get('--screen-order') ?? '0']),
    [['option', '0'], ['option', '1']]);
  const phone = fakeGame({host:false});
  const controller = create();
  assert.equal(controller.game(phone.root, state, {host:false}), 1);
  assert.deepEqual([...phone.panel.styles.keys()], ['--screen-elapsed'], 'No signature on a phone');
  assert.equal(controller.game(phone.root, {...state, connected:9, revision:4}, {host:false}), 0, 'Presence does not re-enter');
  const reveal = fakeGame({host:true});
  assert.equal(create().game(reveal.root, {...state, phase:'party-reveal'}, {host:true}), 1);
  assert.equal(reveal.panel.attributes.get('data-screen-enter'), 'reveal');
  assert.equal(reveal.buttons[0].attributes.has('data-screen-enter'), false, 'Only a prompt stages choices');
  const reduced = fakeGame({host:true});
  assert.equal(createScreenTransitions({reducedMotion:() => true, mediaQuery:null}).game(reduced.root, state, {host:true}), 0);
  assert.equal(reduced.panel.attributes.size, 0);
});

test('the hooks outside the motion modules are the marked ones only', () => {
  const app = read('app.js');
  assert.match(app, /screenTransitions\.game\(app, s, \{host, replaying:replayPlaying\(s\)\}\);\s+\/\/ Motion hooks[^\n]*\n[^\n]*\n\s+phaseBeats\.update\(s, \{host, sting:stingKind, replaying:replayPlaying\(s\), reducedMotion:prefersReducedMotion\(\)\}\);\s+lobbyArrivals\.mark\(app, s, \{reducedMotion:prefersReducedMotion\(\)\}\);/);
  assert.match(app, /if \(enter && !stingKind\) settleSting\(s\);/);
  assert.match(app, /phaseBeats\.reset\(\); lobbyArrivals\.reset\(\); settleSting\(\);/);
  assert.equal((app.match(/phaseBeats\.|lobbyArrivals\.|settleSting\(/g) ?? []).length, 6);
  const sheets = [...read('index.html').matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(match => match[1]);
  assert.equal(sheets[sheets.indexOf('/screen-transitions.css') + 1], '/phase-motion.css');
});
