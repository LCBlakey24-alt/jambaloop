// Phone look, second batch, 16 December 2026 (docs/PHONE_LOOK_AUDIT_2026-12-16.md, "Second batch"). Each
// problem was first seen in a real browser by the screen harnesses; these tests pin the view code and the CSS
// each fix depends on. They also pin the privacy rule for the batch: a phone shows only what its own state
// already holds (the public top ten at the finish, and its own locked guess), never another player's secret.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { partyFinale } from '../public/party-finale.js';
import { partyView } from '../public/party-views.js';
import { rareFindView } from '../public/rare-find-view.js';
import { moreLessView } from '../public/more-less-view.js';
import { debateView } from '../public/debate-view.js';
import { gridGambitView } from '../public/grid-gambit-view.js';
import { quizRaceView } from '../public/quiz-race-view.js';
import { soCloseRevealView } from '../public/so-close-view.js';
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
const rulesWith = (file, pattern, property) => cssRules(read(file)).filter(rule => pattern.test(rule.selector) && declaration(rule, property));
const px = value => Number(String(value).match(/(\d+(?:\.\d+)?)px/)?.[1] || 0);

const escape = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const players = [
  { id: 'a', name: 'Alex', score: 300 },
  { id: 'b', name: 'Bailey', score: 200 },
  { id: 'c', name: 'Charlie', score: 100 },
];
const room = (mode, party = {}) => ({
  mode, phase: 'finished', index: 2, total: 3, game: 1, code: '123456', playStyle: 'individual', teams: [], party,
  players, playerCount: 3, player: players[1], rank: 2,
});
const phone = { host: false, canControl: false, escape, icons: () => '', reply: '' };
const host = { ...phone, host: true };

test('partyFinale names the winner on a phone only when asked, beside the phone’s own finish', () => {
  const state = room('rare');
  const plain = partyFinale(state, phone);
  assert.doesNotMatch(plain, /GAME WINNER/, 'the default phone finish is unchanged');
  const named = partyFinale(state, { ...phone, winner: true });
  assert.match(named, /GAME WINNER/);
  assert.match(named, /Alex/);
  assert.match(named, /YOUR FINISH/);
  assert.equal(partyFinale(state, { ...host, winner: true }), partyFinale(state, host), 'the TV is unchanged');
  const hostile = partyFinale({ ...state, players: [{ ...players[0], name: '<img src=x>' }, ...players.slice(1)] }, { ...phone, winner: true });
  assert.match(hostile, /&lt;img src=x&gt;/);
  assert.doesNotMatch(hostile, /<img src=x>/);
});

test('phone finales of Rare Answers, More or Less, Floor Time, Punchline Party and Grid Gambit show who won', () => {
  const finales = {
    rare: rareFindView(room('rare', { type: 'rare' }), phone),
    moreless: moreLessView(room('moreless', { type: 'moreless' }), phone),
    debate: debateView(room('debate', { type: 'debate' }), phone),
    punchline: partyView(room('punchline', { tracks: [] }), phone),
    gridgambit: gridGambitView(room('gridgambit', { type: 'gridgambit', board: [{}] }), phone),
  };
  for (const [mode, html] of Object.entries(finales)) {
    assert.match(html, /GAME WINNER/, `${mode} names the winner`);
    assert.match(html, /Alex/, `${mode} shows the winner's name from the public standings`);
  }
  assert.doesNotMatch(finales.gridgambit, /gg-standings|class="gg-standing/, 'Grid Gambit keeps the full table on the TV');
  assert.doesNotMatch(finales.rare, /rare-eyebrow/, 'the 10px eyebrow is gone from the phone finale');
});

test('Quiz Race tells a phone that did not win who did, and says nothing extra to the winner', () => {
  const state = {
    phase: 'finished', playStyle: 'individual', player: { id: 'a', team: 0 }, playerCount: 2, isCaptain: false,
    race: { track: 'neon', length: 70, racers: [
      { id: 'b', name: 'Bl<ake', color: '#1dd9be', position: 1, distance: 70, finishedAt: 55_000 },
      { id: 'a', name: 'Alex', color: '#ffbd43', position: 2, distance: 70, finishedAt: 58_000 },
    ], own: { position: 2, distance: 70 } },
    teams: [], teamWinners: [],
  };
  const controls = { canControl: false, icons: () => '', sending: false, replayButtons: () => '' };
  const second = quizRaceView(state, { ...controls, host: false });
  assert.match(second, /class="race-phone-winner"/);
  assert.match(second, /RACE WINNER/);
  assert.match(second, /Bl&lt;ake/);
  const winner = quizRaceView({ ...state, player: { id: 'b', team: 0 } }, { ...controls, host: false });
  assert.doesNotMatch(winner, /race-phone-winner/);
  assert.doesNotMatch(quizRaceView(state, { ...controls, host: true }), /race-phone-winner/, 'the TV is unchanged');
});

test('So Close and Way Off show a waiting phone its own locked guess, and nothing of anyone else’s', () => {
  const reveal = { startedAt: 0, count: 2, stage: 'guesses' };
  const state = { estimateReveal: reveal, selection: 640, question: { correct: 917, min: 0, max: 1000, unit: 'metres' }, estimateGuesses: [
    { id: 'a', name: 'Winner', guess: 920, won: true, points: 100, distance: 3 },
    { id: 'b', name: 'Other', guess: 800, won: false, points: 0, distance: 117 },
  ] };
  for (const frame of [{ kind: 'opening', shown: 0 }, { kind: 'suspense', shown: 2 }, { kind: 'suspense', shown: 2, static: true }]) {
    const seen = soCloseRevealView(state, frame, false, escape);
    assert.match(seen, /class="so-close-own-guess"/, `${frame.kind} shows the phone's own guess`);
    assert.match(seen, /640/);
    assert.doesNotMatch(seen, /920|800|Winner|Other|917/, `${frame.kind} shows no other guess and no answer`);
    assert.doesNotMatch(soCloseRevealView(state, frame, true, escape), /so-close-own-guess/, 'the TV is unchanged');
  }
  assert.match(soCloseRevealView({ ...state, selection: undefined }, { kind: 'opening', shown: 0 }, false, escape), /No guess submitted/);
});

test('the live guesses on the TV reach the 24px floor at 1080p and stay readable at 720p', () => {
  const rule = rulesWith('public/so-close.css', /\.live-guess span/, 'font-size').find(item => /clamp/.test(declaration(item, 'font-size')));
  const [min, vh, max] = declaration(rule, 'font-size').match(/clamp\(\s*([\d.]+)px,\s*([\d.]+)vh,\s*([\d.]+)px\s*\)/).slice(1).map(Number);
  const at = height => Math.min(max, Math.max(min, vh * height / 100));
  assert.ok(at(1080) >= 24, `1080p gives ${at(1080)}px`);
  assert.ok(at(720) >= 16, `720p gives ${at(720)}px`);
});

test('waiting screens on a tall phone show the game’s own art behind the words, never over a control', () => {
  const rules = cssRules(read('public/phone-simple.css')).filter(rule => /min-height:\s*700px/.test(rule.media) && /::after$/.test(rule.selector));
  const art = rules.find(rule => /var\(--id-cover\)/.test(declaration(rule, 'background') || ''));
  assert.ok(art, 'the waiting art uses the game cover');
  assert.equal(declaration(art, 'pointer-events'), 'none');
  assert.equal(declaration(art, 'z-index'), '-1');
  for (const target of ['bank-body', 'gg-follow', 'look-note', 'rare-locked', 'catch-watch-count', 'so-close-own-guess']) {
    assert.match(art.selector, new RegExp(target), `${target} has waiting art`);
  }
  assert.match(art.selector, /bank-phone:has\(\[data-bank-watching\]\)/, 'Bank shows it only while watching, never on the active turn');
  assert.match(rules[0].media + art.media, /forced-colors:\s*none/, 'high-contrast mode keeps the plain screen');
});

test('Settings dropdowns take the full width below 360px', () => {
  const row = cssRules(read('public/phone-simple.css')).find(rule => /max-width:\s*359px/.test(rule.media) && /room-settings \.form-row/.test(rule.selector));
  assert.ok(row);
  assert.equal(declaration(row, 'grid-template-columns'), 'minmax(0, 1fr)');
});

test('held sideways, the twist card is one line and Hot Potato’s answers sit two by two', () => {
  const sideways = cssRules(read('public/phone-simple.css')).filter(rule => /orientation:\s*landscape/.test(rule.media) && /max-height:\s*500px/.test(rule.media));
  assert.equal(declaration(sideways.find(rule => /question-panel \.twist-card$/.test(rule.selector)), 'display'), 'flex');
  assert.match(declaration(sideways.find(rule => /potato-question \.answers/.test(rule.selector)), 'grid-template-columns'), /repeat\(2/);
  const pause = sideways.find(rule => /party-potato"\] > \.round-pace/.test(rule.selector));
  assert.equal(declaration(pause, 'position'), 'absolute');
  // The game's top bar has z-index 6; at 4 the Pause sat hidden behind it (seen in the browser, 568×320).
  assert.ok(Number(declaration(pause, 'z-index')) > 6, 'the captain’s Pause is drawn above the top bar');
});

test('Catch Up: shirts on the phone line-ups and Start before the line-ups on a short phone', () => {
  const css = cssRules(read('public/catch-up.css'));
  const shirt = css.find(rule => /player-only.*catch-side .avatar-initial.*::before/.test(rule.selector));
  assert.ok(shirt && /polygon/.test(declaration(shirt, 'clip-path')), 'the phone uses the TV’s shirt shape');
  const short = css.filter(rule => /max-height:\s*740px/.test(rule.media));
  assert.equal(declaration(short.find(rule => /catch-actions/.test(rule.selector)), 'order'), '1');
  assert.equal(declaration(short.find(rule => /catch-sides/.test(rule.selector)), 'order'), '2');
});

test('Colour Circuit fits two whole rows of the hand on a 320×568 phone', () => {
  const small = cssRules(read('public/card-table.css')).filter(rule => /max-width:\s*380px/.test(rule.media) && /max-height:\s*700px/.test(rule.media));
  const hand = small.find(rule => /colourcircuit.*\.ct-hand$/.test(rule.selector) || /\.ct-hand$/.test(rule.selector));
  const card = small.find(rule => declaration(rule, 'max-height') && /card/.test(rule.selector) && rule !== hand);
  assert.ok(hand && card);
  assert.ok(2 * px(declaration(card, 'max-height')) + px(declaration(hand, 'gap')) <= px(declaration(hand, 'max-height')), 'two rows fit the hand area');
  assert.ok(px(declaration(card, 'max-height')) >= 44, 'cards stay thumb-sized');
});

test('Sketch Sprint: the desk shows round the paper on a phone, and its tools are thumb-sized', () => {
  const css = cssRules(read('public/sketch-sprint.css'));
  // The desk is the phone's own small scene (already loaded for the controller), never the TV's full-size picture.
  assert.ok(css.some(rule => /player-only\[data-mode="sketch"\]$/.test(rule.selector) && /\/live-art\/phone\/sketch\.webp/.test(declaration(rule, 'background') || '')));
  assert.ok(!css.some(rule => /player-only/.test(rule.selector) && /sketch-workbench\.webp/.test(declaration(rule, 'background') || '')), 'a phone never fetches the TV workbench picture');
  assert.ok(css.some(rule => /data-mode="sketch"\].*> \.game-panel/.test(rule.selector) && declaration(rule, 'flex') === '0 1 auto'));
  assert.ok(css.some(rule => /sketch-tools .button/.test(rule.selector) && px(declaration(rule, 'min-height')) >= 48));
});

test('Board Race keeps its name on one line beside the timer at 320px', () => {
  const title = cssRules(read('public/phone-simple.css')).find(rule => /max-width:\s*359px/.test(rule.media) && /data-mode="board"\].*screen-mode-title/.test(rule.selector));
  assert.equal(declaration(title, 'white-space'), 'nowrap');
  assert.match(declaration(title, 'font-size'), /clamp\(11px/, 'never below the 11px floor');
});
