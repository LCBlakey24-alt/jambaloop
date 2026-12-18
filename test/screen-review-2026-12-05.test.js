// Screen review, 5 December 2026 (docs/SCREEN_REVIEW_2026-12-05.md). Each problem below was first seen in a real
// browser by the screen harness (scripts/screen-phases-party-browser.mjs); these tests pin the CSS each fix
// depends on, so it cannot quietly come undone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

// Every rule with its selector, its declarations and the @media it sits in.
function cssRules(source) {
  const rules = [];
  const stack = [];
  let buffer = '';
  for (const char of source.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (char === '{') { stack.push(buffer.trim()); buffer = ''; }
    else if (char === '}') {
      const head = stack.pop();
      if (head && !head.startsWith('@')) rules.push({ selector: head.replace(/\s+/g, ' '), body: buffer.trim(), media: stack.filter(item => item.startsWith('@')).join(' ') });
      buffer = '';
    } else buffer += char;
  }
  return rules;
}
const declaration = (rule, property) => rule.body.match(new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`))?.[1].replace(/\s*!important/, '').trim();
const rulesWith = (file, pattern, property) => cssRules(read(file)).filter(rule => pattern.test(rule.selector) && declaration(rule, property));

test('Game Night controls on a phone are at least 44px tall', () => {
  const rules = rulesWith('public/game-night.css', /playlist-presets/, 'min-height').filter(rule => /max-width:\s*760px|pointer:\s*coarse/.test(rule.media));
  assert.ok(rules.length, 'a phone rule sizes the playlist presets');
  for (const rule of rules) assert.equal(declaration(rule, 'min-height'), '44px');
  assert.match(rules.map(rule => rule.selector).join(','), /select/, 'the drop-downs are included');
  assert.match(rules.map(rule => rule.selector).join(','), /night-panel/, 'the end-of-game Game Night buttons are included');
  const close = rulesWith('public/game-night.css', /data-action="close"/, 'min-height');
  assert.ok(close.some(rule => declaration(rule, 'min-height') === '44px' && declaration(rule, 'min-width') === '44px'), 'the dialog close button is a full tap target');
});

test('Shade magnifier: on a 320px phone a 5x5 patch around the tap, inside the 7x7 one', async () => {
  const { shadeView, shadeLens } = await import('../public/shade-view.js');
  const { SHADE_COLUMNS, SHADE_ROWS } = await import('../public/shade-grid.js');
  const escape = text => String(text);
  const corners = [[0, 0], [1, 1], [12, 8], [SHADE_COLUMNS - 1, SHADE_ROWS - 1], [SHADE_COLUMNS - 3, 2]];
  for (const [index, centre] of corners.entries()) {
    const step = 'test-step-' + index;
    shadeLens(step, { centre });
    const html = shadeView({ phase: 'shade-clue', index: 0, total: 4, party: { step, clue: 1, left: 1, mine: [], giver: { name: 'Ada' } } }, { host: false, canControl: false, escape, icons: () => '' });
    const squares = [...html.matchAll(/data-action="shade-select" data-c="(\d+)" data-r="(\d+)" class="([^"]*)"/g)].map(([, c, r, cls]) => ({ c: +c, r: +r, outer: /is-outer/.test(cls) }));
    assert.equal(squares.length, 49);
    const inner = squares.filter(square => !square.outer);
    assert.equal(inner.length, 25, 'five by five');
    const cols = [...new Set(inner.map(square => square.c))], rows = [...new Set(inner.map(square => square.r))];
    assert.equal(cols.length, 5); assert.equal(rows.length, 5);
    assert.equal(Math.max(...cols) - Math.min(...cols), 4, 'neighbouring columns');
    assert.ok(inner.some(square => square.c === centre[0] && square.r === centre[1]), 'the tapped square stays on screen');
  }
  const narrow = cssRules(read('public/shade.css')).filter(rule => /max-width:\s*379px/.test(rule.media));
  assert.ok(narrow.some(rule => rule.selector === '.shade-zoom button.is-outer' && declaration(rule, 'display') === 'none'));
  assert.ok(narrow.some(rule => rule.selector === '.shade-zoom' && /repeat\(5/.test(declaration(rule, 'grid-template-columns'))));
});

test('Spotlight Wheel: faces on the wheel, a wheel sized to the stage, readable desks on a phone', async () => {
  const { spotlightView } = await import('../public/spotlight-view.js');
  const roster = ['Bartholomew Featherstone', 'Persephone Wyndham-Hayes', 'Jo', 'Al'].map((name, index) => ({ id: 'p' + index, name }));
  const html = spotlightView({ phase: 'spotlight-expert', index: 0, total: 4, party: { type: 'spotlight', roster, contestant: roster[0], expert: roster[1], topic: 'History',
    question: { prompt: 'Q?', options: ['a', 'b', 'c', 'd'], difficulty: 2 } } }, { host: true, canControl: true, escape: text => String(text), icons: () => '' });
  const seats = [...html.matchAll(/<span class="spotlight-wheel-seat"[^>]*>/g)].map(([tag]) => tag);
  assert.equal(seats.length, 4, 'one face per player');
  assert.match(seats[0], /data-role="contestant"/);
  assert.match(seats[1], /data-role="expert"/);
  assert.match(seats[0], /title="Bartholomew Featherstone"/, 'the full name is kept on the seat');
  assert.doesNotMatch(html, /spotlight-wheel-label/, 'no names cut short on the wheel');
  const css = cssRules(read('public/spotlight-wheel.css'));
  const wheel = css.find(rule => rule.selector.endsWith('[data-mode="spotlight"] .spotlight-wheel-wrap') && /min-width:\s*900px/.test(rule.media));
  assert.match(declaration(wheel, 'width'), /100cqh/, 'the TV wheel is sized to the height left beside it');
  assert.ok(css.some(rule => rule.selector.endsWith('.spotlight-wheel-side') && declaration(rule, 'container-type') === 'size'));
  const desks = css.find(rule => rule.selector === '.game.player-only[data-mode="spotlight"] .spotlight-cast');
  assert.equal(declaration(desks, 'grid-template-columns'), 'minmax(0,1fr)', 'phone desks are full-width rows');
});

test('Fork in the Tracks: the TV tally sits in each track header and counts properly', async () => {
  const { forkView } = await import('../public/fork-view.js');
  const team = (name, roundPoints, size) => ({ id: name, name, color: '#fff', roundPoints, size });
  const state = { phase: 'party-reveal', index: 0, total: 5, code: 'X', game: 1, teams: [team('Ruby', 0, 2), team('Sapphire', 1, 1)],
    party: { type: 'fork', scene: 'S', step: 2, hit: 0, saved: 1, placements: [['a', 'b', 'c'], ['d', 'e', 'f']], driver: { name: 'Ada' }, submissions: 0, responseTarget: 0 } };
  const html = forkView(state, { host: true, escape: text => String(text), icons: () => '', replayButtons: () => '' });
  assert.match(html, /<span>Team Ruby<\/span><small class="fork-track-tally">0 POINTS THIS ROUND<\/small>/);
  assert.match(html, /<small class="fork-track-tally">1 POINT THIS ROUND<\/small>/);
  assert.doesNotMatch(html, /0 POINT THIS/);
  const css = cssRules(read('public/fork-game.css'));
  assert.ok(css.some(rule => rule.selector === '.fork-host .fork-score-strip' && declaration(rule, 'display') === 'none' && /min-width:\s*900px/.test(rule.media)));
  assert.ok(css.some(rule => rule.selector === 'body.playing .fork-game.fork-host' && declaration(rule, 'grid-template-rows') === 'auto minmax(0,1fr) auto auto'), 'the strip’s row is given to the tracks');
  const stops = css.find(rule => rule.selector.endsWith('.fork-route-stops li') && rule.selector.includes('player-only'));
  assert.match(declaration(stops, 'font-size'), /^clamp\(11px/);
});

test('on a finale the TV host bar makes room instead of covering the winner', () => {
  const rules = cssRules(read('public/tv-immersive.css')).filter(rule => /\[data-phase="finished"\]/.test(rule.selector) && declaration(rule, 'padding-top'));
  assert.ok(rules.some(rule => /tv-chrome-visible/.test(rule.selector) && /--tv-chrome-space/.test(declaration(rule, 'padding-top'))), 'shown controls push the finale down by their own height');
  assert.ok(rules.some(rule => /focus-within/.test(rule.selector)), 'also while a control in the bar has focus');
  // A slim bar on the finale: the game already says what it is, so only the controls come down.
  assert.ok(cssRules(read('public/tv-immersive.css')).some(rule => /\[data-phase="finished"\] > \.game-top > \.screen-identity/.test(rule.selector) && declaration(rule, 'display') === 'none'));
  // Spot the Bluff: no row gaps between the empty rows the standings span, so the final panel fits the TV.
  assert.ok(cssRules(read('public/bluff-show.css')).some(rule => rule.selector.includes('.results.bluff-game') && declaration(rule, 'row-gap') === '0'));
  // A shared win: the two-line headline holds at 1080p as well, so the buttons stay inside the panel.
  const headline = cssRules(read('public/bluff-show.css')).find(rule => rule.selector.endsWith('.bluff-show-finale h1') && /clamp\(26px/.test(declaration(rule, 'font-size') ?? ''));
  assert.doesNotMatch(headline.media, /max-height/);
  // The slide is motion: it only runs when motion is allowed.
  const slide = cssRules(read('public/tv-immersive.css')).filter(rule => /\[data-phase="finished"\]/.test(rule.selector) && declaration(rule, 'transition'));
  assert.ok(slide.length && slide.every(rule => /prefers-reduced-motion:\s*no-preference/.test(rule.media)));
  assert.match(read('public/app.js'), /setProperty\('--tv-chrome-space', bar\.offsetHeight \+ 'px'\)/);
});

test('Punchline writing on a 720p TV: the wall of writers gets shorter so the panel fits', () => {
  const rules = cssRules(read('public/punchline-show.css')).filter(rule => /max-height:\s*800px/.test(rule.media) && /party-write/.test(rule.selector));
  const wall = rules.find(rule => rule.selector.endsWith('ul.face-wall'));
  assert.match(declaration(wall, 'height'), /^clamp\(56px/);
});

test('Rare Find reveal and Debate finale: TV lists use the room they have instead of a fixed cap', () => {
  const rare = cssRules(read('public/rare-find.css')).find(rule => rule.selector.includes('[data-rare-phase="rare-reveal"] .rare-reveal-rows') && rule.selector.startsWith('.host-screen'));
  assert.equal(declaration(rare, 'max-height'), 'none');
  assert.match(declaration(rare, 'flex'), /^0 1/, 'it can still shrink and scroll when there is no room');
  const debate = cssRules(read('public/game-identities.css')).find(rule => rule.selector === '.host-screen .debate-stage > ol');
  assert.equal(declaration(debate, 'display'), 'grid', 'standings in columns on the TV');
});

test('Question games: readable TV reveals, thumb-sized source links and finales that fit a 720p TV', () => {
  const soClose = cssRules(read('public/so-close.css')).filter(rule => /min-width:\s*900px/.test(rule.media) && (rule.selector.startsWith('.game.host-screen') || rule.selector.startsWith('body.playing .game.host-screen')));
  for (const part of ['so-close-reveal-head .eyebrow', 'so-close-static-guesses', '.so-close-broadcast) .question-source', 'so-close-reveal-actions .button']) {
    const rule = soClose.find(item => item.selector.includes(part));
    assert.match(declaration(rule, 'font-size'), /^clamp\(16px/, part + ' keeps the 16px TV floor');
  }
  const source = cssRules(read('public/game-journey.css')).find(rule => rule.selector === '.game.player-only .question-source');
  assert.equal(declaration(source, 'min-height'), '44px');
  const finale = cssRules(read('public/host-viewport.css'));
  assert.ok(finale.some(rule => rule.selector.endsWith('.results > .board-teams') && declaration(rule, 'order') === '2'), 'Board Race team cards follow the buttons');
  assert.ok(finale.some(rule => rule.selector.includes(':has(> .board-teams) > .results-winner-banner') && declaration(rule, 'display') === 'none'));
  const short = finale.find(rule => /max-height:\s*800px/.test(rule.media) && rule.selector.endsWith('.results > h1'));
  assert.match(declaration(short, 'font-size'), /6dvh/);
  const board = cssRules(read('public/game-show-batch-2.css'));
  assert.ok(board.some(rule => rule.selector.endsWith('.question-panel > .roll-recap') && declaration(rule, 'position') === 'absolute'), 'the roll card shares the turn line');
  assert.ok(board.some(rule => rule.selector === '.game.player-only .board-teams.many-teams .power-chip' && declaration(rule, 'font-size') === '11px'));
  assert.match(read('public/live-art/controller.css'), /\.race-driver-view\) \.race-power small \{ font-size: 11px;/);
  // A three-line question on a 720p TV: smaller question and answer tiles there only.
  const shortTv = cssRules(read('public/tv-immersive.css')).filter(rule => /max-height:\s*800px/.test(rule.media));
  assert.ok(shortTv.some(rule => rule.selector.endsWith('.question-panel h2') && /5\.6dvh/.test(declaration(rule, 'font-size'))));
  assert.ok(shortTv.some(rule => rule.selector.includes('.question-panel .answer') && /11dvh/.test(declaration(rule, 'min-height'))));
  assert.ok(finale.some(rule => rule.selector.includes(':has(> .board-teams) > p.status') && declaration(rule, 'display') === 'none'));
});

test('Bloodmoon village: the ring stays inside the map and the fire count is one compact line', () => {
  const tv = cssRules(read('public/bloodmoon.css')).filter(rule => /min-width:\s*761px/.test(rule.media) && rule.selector.includes('[data-mode="bloodmoon"] .blood-village'));
  const rings = tv.filter(rule => rule.selector.endsWith(' ul') && declaration(rule, 'inset'));
  assert.ok(rings.length >= 2, 'small and medium rings are inset from the frame');
  assert.ok(rings.every(rule => !/\[data-long-names\]\) ul$/.test(rule.selector) || /:not\(\[data-long-names\]\)/.test(rule.selector)), 'the large named grid keeps its own layout');
  const fire = tv.find(rule => /\.blood-green:not\(:has\(\.blood-news, \.blood-talk\)\)$/.test(rule.selector));
  assert.equal(declaration(fire, 'display'), 'flex', 'the count sits beside the fire, not under it');
});

test('Shade keeps a pending edge choice visible in the compact patch after rotation', async () => {
  const { shadeView, shadeLens } = await import('../public/shade-view.js');
  for (const [centre, picked] of [[[0, 0], [6, 6]], [[29, 15], [23, 9]], [[12, 7], [9, 10]]]) {
    const step = 'rotate-' + centre.join('-');
    shadeLens(step, { centre, picked });
    const html = shadeView({ phase:'shade-clue', index:0, total:4, party:{step, clue:1, left:1} },
      { host:false, canControl:false, escape:String });
    const visible = [...html.matchAll(/<button [^>]*data-action="shade-select"[^>]*>/g)]
      .map(match => match[0]).filter(button => !button.includes('is-outer'));
    assert.equal(visible.length, 25);
    const selected = visible.filter(button => button.includes('aria-pressed="true"'));
    assert.equal(selected.length, 1);
    assert.ok(selected[0].includes(`data-c="${picked[0]}" data-r="${picked[1]}"`));
  }
});
