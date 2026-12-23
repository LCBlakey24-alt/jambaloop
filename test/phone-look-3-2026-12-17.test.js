// Phone look, third batch, 17 December 2026 (docs/PHONE_LOOK_AUDIT_2026-12-16.md, "Third batch"). Each change
// was first seen in a real browser by the screen harnesses; these tests pin the view markup and the CSS each fix
// depends on. They also pin the privacy limits of the batch: every new thing a phone shows comes from that phone's
// own state (its own hand, its own guesses, a question the reveal has already made public), and the waiting art is
// the phone's own small picture, never the TV's full-size background.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { advanceLook, publicLook, startLook, submitLook } from '../dont-look.js';
import { dontLookView } from '../public/dont-look-view.js';
import { act, cardView, createGame, publicView } from '../relic-riot-game.js';
import { relicRiotView } from '../public/relic-riot-view.js';
import { partyView } from '../public/party-views.js';
import { shadeView } from '../public/shade-view.js';
import { advanceGridGambit, publicGridGambit, startGridGambit, submitGridGambit } from '../grid-gambit.js';
import { gridGambitView } from '../public/grid-gambit-view.js';
import { quizRaceView } from '../public/quiz-race-view.js';
import { gameViews } from '../public/view-loader.js';
await gameViews.loadAll();

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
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
const find = (file, test) => cssRules(read(file)).filter(test);
const escape = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const phone = { host: false, canControl: false, escape, icons: () => '', reply: '' };
const tv = { ...phone, host: true };
// The block each file gained in this batch: everything after its "Phone look, third batch" comment.
const batch3 = file => { const after = read(file).split('Phone look, third batch')[1]; return after === undefined ? '' : after.slice(after.indexOf('*/') + 2); };

test('Don’t Look!: Correct and Pass are big keys on the clue phone, never under 56px; the guesser’s phone has none', () => {
  const room = { mode: 'dontlook', game: 1, phase: 'lobby', seen: new Set(), players: new Map(), lastSeen: new Map(), liveConnections: new Map(), waiting: new Map(), host: 'host', pausedAt: 0, ends: 0, index: 0 };
  for (let i = 0; i < 4; i++) { room.players.set('k' + i, { id: 'p' + i, name: 'Player ' + i, score: 0, wins: 0 }); room.lastSeen.set('k' + i, Date.now()); }
  const publish = () => {};
  startLook(room, publish);
  try {
    while (room.phase !== 'look-turn') advanceLook(room, publish);
    const turn = room.party.turns[room.party.turn];
    const describer = room.party.teams[turn.team].keys.find(key => key !== turn.guesser);
    submitLook(room, describer, { game: 1, action: 'start', step: room.party.step }, publish);
    const clue = dontLookView({ phase: room.phase, party: publicLook(room, describer) }, phone);
    assert.match(clue, /look-phone-word/);
    assert.match(clue, /class="look-button is-correct"[^>]*data-result="correct"/);
    assert.match(clue, /class="look-button is-pass"[^>]*data-result="pass"/);
    const guesser = dontLookView({ phase: room.phase, party: publicLook(room, turn.guesser) }, phone);
    assert.doesNotMatch(guesser, /data-result=|look-phone-word/, 'the guesser never sees the word or the keys');
  } finally { clearTimeout(room.deadline); }

  const rules = cssRules(batch3('public/dont-look.css')).filter(rule => /look-button\[data-result\]/.test(rule.selector) && declaration(rule, 'min-height'));
  assert.ok(rules.length, 'one rule sizes both keys');
  for (const rule of rules) {
    assert.match(rule.selector, /\.game\.player-only\[data-mode="dontlook"\]/, 'phones only; the TV is unchanged');
    assert.match(declaration(rule, 'min-height'), /^max\(56px,/, 'never under 56px, whatever the screen');
  }
  const keys = find('public/dont-look.css', rule => /look-button\.is-(correct|pass)/.test(rule.selector) && declaration(rule, '--look-key'));
  const plain = Object.fromEntries(keys.filter(rule => !rule.media).map(rule => [rule.selector.match(/is-(correct|pass)/)[1], declaration(rule, '--look-key')]));
  assert.deepEqual(plain, { correct: '92px', pass: '68px' }, 'the old sizes stay the default on every phone');
  const tall = keys.filter(rule => /orientation:\s*portrait/.test(rule.media) && /min-height:\s*700px/.test(rule.media));
  assert.ok(tall.some(rule => /is-correct/.test(rule.selector) && /^clamp\(120px/.test(declaration(rule, '--look-key'))), 'Correct fills a tall phone');
  assert.ok(tall.some(rule => /is-pass/.test(rule.selector) && /^clamp\(92px/.test(declaration(rule, '--look-key'))));
  const sideways = find('public/dont-look.css', rule => /orientation:\s*landscape/.test(rule.media) && /max-height:\s*500px/.test(rule.media));
  assert.ok(sideways.some(rule => /> \.look-buttons$/.test(rule.selector) && declaration(rule, 'grid-column') === '2'), 'held sideways the keys sit beside the word');
  assert.ok(sideways.some(rule => /data-result/.test(rule.selector) && /^clamp\(56px/.test(declaration(rule, '--look-key'))));
  for (const rule of find('public/dont-look.css', rule => /:has\(\.look-phone-word\)/.test(rule.selector))) {
    assert.match(rule.selector, /player-only/, 'the word layout is the clue phone’s only');
  }
});

function relicGame(seed = 5) {
  let value = seed;
  const randomInt = max => { value = (value * 1103515245 + 12345) % 2147483648; return value % max; };
  const players = Array.from({ length: 4 }, (_, index) => ({ id: 'p' + index, name: 'Player ' + index }));
  let state = createGame({ gameId: 'look-3', players, mode: 'ffa', pick: false }, { randomInt });
  // A few real turns, so the hands are mid-game.
  for (let n = 0; n < 6 && state.phase === 'playing'; n++) {
    const player = state.players[state.activeIndex];
    const result = act(state, { role: 'player', playerId: player.id }, { gameId: state.gameId, turnId: state.turnId, revision: state.revision, actionId: 'a' + n, type: 'end' }, { randomInt });
    if (!result.ok) break;
    state = result.state;
  }
  return state;
}

test('Relic Riot: the hand shows each card’s words on a tall phone, from this phone’s own hand only', () => {
  const state = relicGame();
  for (const me of state.players) {
    const html = relicRiotView({ game: 'g1', mode: 'relicriot', cardTable: publicView(state, me.id), players: [] }, phone);
    const shown = [...html.matchAll(/<span class="rr-hand-text" aria-hidden="true">([^<]*)<\/span>/g)].map(match => match[1]);
    assert.deepEqual(shown, me.hand.map(id => escape(cardView(id).description)), me.id + ' sees its own cards’ words, in its own order');
    for (const other of state.players.filter(player => player.id !== me.id)) {
      for (const id of other.hand) if (!me.hand.includes(id)) assert.ok(!html.includes(`data-card-id="${id}"`), 'no other hand reaches this phone');
    }
  }
  const tvHtml = relicRiotView({ game: 'g1', mode: 'relicriot', cardTable: publicView(state), players: [] }, tv);
  assert.doesNotMatch(tvHtml, /rr-hand-text/, 'the TV is unchanged');

  const css = cssRules(batch3('public/relic-riot.css'));
  assert.ok(css.some(rule => rule.selector.endsWith('.rr-hand-text') && declaration(rule, 'display') === 'none' && !rule.media), 'hidden unless the phone is tall');
  const tall = css.filter(rule => /orientation:\s*portrait/.test(rule.media) && /min-height:\s*700px/.test(rule.media));
  assert.ok(tall.some(rule => /:not\(:has\(> :nth-child\(5\)\)\)/.test(rule.selector) && /rr-hand-text/.test(rule.selector)), 'the words show only while four cards or fewer fit');
  assert.ok(tall.some(rule => /\.rr-health/.test(rule.selector)) && tall.some(rule => /\.rr-shield/.test(rule.selector)), 'a health and shield strip');
  for (const rule of css) assert.match(rule.selector, /player-only|ct-phone|rr-phone|rr-hand|rr-me/, 'phone-only rules: ' + rule.selector);
});

test('Punchline Party: a sent line is a clear status card, with no one else’s entry', () => {
  const state = {
    mode: 'punchline', phase: 'party-write', index: 0, total: 3, game: 1, playStyle: 'individual', teams: [], players: [],
    party: { prompt: 'Worst thing to hear from a pilot', wrote: true, submissions: 2, responseTarget: 4, tracks: [], entries: [] },
  };
  const html = partyView(state, phone);
  assert.match(html, /<div class="party-vote-confirmation party-entry-locked" role="status"><strong>Entry locked in\.<\/strong><span>Your line is in\. Watch the TV/);
  const cards = partyView({ ...state, mode: 'cards' }, phone);
  assert.match(cards, /Your card is in\./);
  assert.doesNotMatch(partyView({ ...state, party: { ...state.party, wrote: false } }, phone), /party-entry-locked/, 'only once this phone has sent');
  assert.doesNotMatch(partyView(state, tv), /party-entry-locked/, 'the TV is unchanged');
});

test('Shade: the waiting phone shows its own guesses as colour chips, and the art is in the flow', () => {
  const mine = [[3, 4], [10, 7]];
  const html = shadeView({ phase: 'shade-clue', index: 0, total: 4, party: { step: 'x', clue: 1, left: 0, mine, giver: { name: 'Ada' } } }, phone);
  const chips = [...html.matchAll(/<span class="shade-own-guess"><i style="background:([^"]+)" aria-hidden="true"><\/i>/g)];
  assert.equal(chips.length, mine.length, 'one chip for each of this phone’s own guesses');
  assert.match(html, /role="status">Your guesses: /);
  assert.match(html, /<span class="shade-own-comma">, <\/span>/, 'screen readers still hear a list');
  const nobody = shadeView({ phase: 'shade-clue', index: 0, total: 4, party: { step: 'x', clue: 1, left: 0, giver: { name: 'Ada' } } }, phone);
  assert.doesNotMatch(nobody, /shade-own-guess/, 'a late joiner has no guesses to show');

  const art = cssRules(batch3('public/shade.css')).filter(rule => /::after/.test(rule.selector));
  assert.ok(art.length, 'waiting art');
  for (const rule of art) {
    assert.match(rule.selector, /:has\(> \.shade-own-guesses\)/, 'only on the waiting screen');
    assert.match(rule.media, /forced-colors:\s*none/);
    assert.doesNotMatch(rule.body, /position:\s*absolute/, 'in the flow, so it cannot land on the text');
    assert.match(declaration(rule, 'background'), /var\(--hand-scene/, 'the phone’s own small picture');
  }
});

test('Grid Gambit: another phone’s reveal shows the question only once it is public', () => {
  const players = new Map(Array.from({ length: 3 }, (_, i) => ['seat-' + i, { id: 'p' + i, name: 'Player ' + i, avatar: i, score: 0, wins: 0 }]));
  const room = { code: 'LOOK3', host: 'host-key', game: 1, mode: 'gridgambit', count: 36, index: 0, players, seen: new Set(), lastSeen: new Map([...players.keys()].map(key => [key, Date.now()])) };
  const publish = () => {};
  startGridGambit(room, publish);
  try {
    const active = room.party.active;
    const other = [...players.keys()].find(key => key !== active);
    const view = key => gridGambitView({ mode: 'gridgambit', phase: room.phase, party: publicGridGambit(room, key), players: [], player: players.get(key) }, phone);
    const tile = publicGridGambit(room, room.host).board[0].tiles[0];
    const question = room.party.columns.find(column => tile.id.startsWith(column.category + ':')).questions[0];
    submitGridGambit(room, active, { game: 1, index: 0, turn: room.party.turn, action: 'pick', tile: tile.id }, publish);
    assert.equal(room.phase, 'grid-question');
    // Big groups (19 December 2026): the TV already shows the question, so seated phones play along privately.
    // They get the prompt and options inside the play-along panel, never the answer, and no reveal block yet.
    const live = view(other);
    assert.match(live, /data-gg-along/, 'another phone plays along while the question is live');
    assert.ok(live.includes(escape(question.prompt)));
    assert.equal(publicGridGambit(room, other).question.correct, undefined, 'no answer key on another phone');
    assert.equal(publicGridGambit(room, other).result, undefined);
    assert.doesNotMatch(live, /gg-reveal-prompt/);
    submitGridGambit(room, active, { game: 1, index: 0, turn: room.party.turn, action: 'answer', tile: tile.id, option: question.correct }, publish);
    assert.equal(room.phase, 'grid-reveal');
    const reveal = view(other);
    assert.match(reveal, /<small class="gg-reveal-asked">The question<\/small><p class="gg-reveal-prompt">/);
    assert.ok(reveal.includes(escape(question.prompt)), 'the reveal shows the question the TV already shows');
    assert.ok(reveal.includes(escape(question.options[question.correct])));
    const tvReveal = gridGambitView({ mode: 'gridgambit', phase: room.phase, party: publicGridGambit(room, room.host), players: [] }, tv);
    assert.doesNotMatch(tvReveal, /gg-reveal-prompt/, 'the TV is unchanged');
    advanceGridGambit(room, publish);
  } finally { clearTimeout(room.deadline); clearTimeout(room.party?.timer); }

  const css = cssRules(batch3('public/grid-gambit.css'));
  assert.ok(css.some(rule => /gg-reveal-prompt/.test(rule.selector) && declaration(rule, 'display') === 'none' && !rule.media), 'hidden unless the phone is tall');
  // Every picture drawn there: a rule that only puts a decoration away draws nothing.
  const art = css.filter(rule => /::before/.test(rule.selector) && declaration(rule, 'display') !== 'none');
  assert.ok(art.length && art.every(rule => /data-gg-phase="grid-reveal"/.test(rule.selector) && /var\(--id-cover/.test(rule.body) && !/position:\s*absolute/.test(rule.body)), 'the game’s cover, in the flow');
});

test('Way Off: held sideways the final result is two columns; upright is unchanged', () => {
  // Scope the legacy layout assertion to its own block; the later crowded-result rules have separate browser coverage.
  const legacy = batch3('public/so-close.css').split('/* Way Off uses the same result structure')[0];
  const rules = cssRules(legacy);
  assert.ok(rules.length);
  for (const rule of rules) {
    assert.match(rule.media, /orientation:\s*landscape/);
    assert.match(rule.media, /max-height:\s*500px/);
    assert.match(rule.selector, /player-only\[data-mode="wayoff"\]/, 'Way Off phones only; So Close and the TV are unchanged');
    assert.match(rule.selector, /data-frame\^="winner\/"/, 'only the final frame of the reveal');
  }
  const grid = rules.find(rule => declaration(rule, 'display') === 'grid');
  assert.match(declaration(grid, 'grid-template-columns'), /minmax\(0,\s*1fr\)\s+minmax\(0,\s*1\.1fr\)/);
  const source = rules.find(rule => /question-source/.test(rule.selector));
  assert.equal(declaration(source, 'min-height'), '44px', 'the source link stays a proper target');
});

test('Quiz Race: the replay phone has the track picture between its words and its finish, never over them', () => {
  const state = {
    phase: 'finished', playStyle: 'individual', player: { id: 'a', team: 0 }, playerCount: 2, isCaptain: false,
    race: { track: 'neon', length: 70, racers: [
      { id: 'b', name: 'Blake', color: '#1dd9be', position: 1, distance: 70, finishedAt: 55_000 },
      { id: 'a', name: 'Ada', color: '#ff4fd8', position: 2, distance: 70, finishedAt: 61_000 },
    ] },
  };
  const html = quizRaceView(state, { host: false, canControl: false, icons: () => '', replayButtons: () => '', replaying: true });
  assert.match(html, /race-replay-phone/);
  const art = cssRules(batch3('public/quiz-race.css')).filter(rule => /race-replay-phone::after/.test(rule.selector) && declaration(rule, 'background'));
  assert.equal(art.length, 1);
  assert.equal(declaration(art[0], 'order'), '1');
  assert.doesNotMatch(art[0].body, /position:\s*absolute/, 'in the flow: last time the art landed over the text');
  assert.match(declaration(art[0], 'background'), /var\(--hand-scene/);
  assert.match(art[0].media, /orientation:\s*portrait/);
  assert.ok(cssRules(batch3('public/quiz-race.css')).some(rule => /race-replay-phone > :is\(\.race-personal-finish,\s*\.race-phone-winner,\s*\.actions\)/.test(rule.selector) && declaration(rule, 'order') === '2'), 'the finish and buttons come after the picture');
});

test('Bloodmoon: the village is the panel’s background, stronger only on waiting screens, never over the brief', () => {
  const rules = cssRules(batch3('public/bloodmoon.css'));
  assert.ok(rules.length);
  for (const rule of rules) {
    assert.match(rule.selector, /^html body\.playing \.game\.player-only\[data-mode="bloodmoon"\] > \.game-panel\.blood-game/, 'the panel itself, not a layer on top');
    assert.doesNotMatch(rule.selector, /::(before|after)/, 'no overlay element');
    assert.doesNotMatch(rule.body, /position:|z-index/);
  }
  const base = rules.find(rule => declaration(rule, 'background'));
  assert.match(declaration(base, 'background'), /var\(--hand-scene,none\) center bottom/);
  const waiting = rules.find(rule => /--blood-solid:\s*68vw/.test(rule.body));
  assert.match(waiting.selector, /:not\(:has\(\.blood-seats,\s*details\[open\]\)\)/, 'full strength only with nothing to pick and no brief open');
});

test('Sketch Sprint: the artist canvas is wider on a tall phone, with the same 1000 by 680 drawing', () => {
  const rules = cssRules(batch3('public/sketch-sprint.css'));
  const frame = rules.find(rule => /\.sketch-frame$/.test(rule.selector));
  assert.ok(frame);
  assert.match(frame.media, /orientation:\s*portrait/);
  assert.match(frame.media, /min-height:\s*700px/);
  assert.match(frame.selector, /data-phase="sketch-draw"\] \.sketch-game:has\(\.sketch-artist-tools\)/, 'the artist only');
  assert.equal(declaration(frame, 'aspect-ratio'), '1000/680', 'the same shape, so a stroke lands under the finger');
  assert.match(read('public/sketch-canvas.js'), /getBoundingClientRect/, 'pointAt still scales by the canvas’s own box');
});

test('Dice Rally and Knockout: the vote share on the TV never drops under the TV floor', () => {
  const rules = cssRules(batch3('public/tv-immersive.css'));
  assert.equal(rules.length, 1, 'the one TV change in this batch');
  const [rule] = rules;
  assert.match(rule.selector, /\.game\.host-screen \.question-panel \.answers \.answer \.answer-count$/, 'every multiple-choice reveal on the TV, never a phone');
  const size = declaration(rule, 'font-size');
  assert.match(size, /^max\(\.57em,\s*2\.2223dvh,\s*16px\)$/);
  // 2.2223dvh is 24.0px on a 1080p TV and 16.0px on a 720p one: the harness floors, round(16 * height / 720).
  assert.ok(2.2223 * 1080 / 100 >= 24 && 2.2223 * 720 / 100 >= 16);
});

test('no batch-three art fetches the TV’s full-size pictures on a phone', () => {
  const files = ['public/shade.css', 'public/grid-gambit.css', 'public/quiz-race.css', 'public/bloodmoon.css', 'public/relic-riot.css', 'public/dont-look.css', 'public/so-close.css', 'public/sketch-sprint.css'];
  for (const file of files) {
    const added = batch3(file);
    assert.ok(added, file + ' has a third-batch block');
    assert.doesNotMatch(added, /url\(/, file + ': art comes from the existing phone variables only');
    assert.doesNotMatch(added, /live-art\/(?!phone\/)/, file);
  }
});
