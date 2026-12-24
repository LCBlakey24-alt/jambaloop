// Simple phone screens (owner direction, 28 November 2026): one screen per phone view with no Back/Next
// pages, only the options that matter for the game being played, and one clear way to do each thing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gameNightView } from '../public/game-night.js';
import { lobbyView } from '../public/game-views.js';
import { modes } from '../public/game-config.js';
import { homeQuestion, homeWay } from '../public/captain-cover-view.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const app = read('public/app.js');
const escape = value => String(value).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
const helpers = { host: false, escape, icons: () => '', modeName: id => modes.find(([key]) => key === id)?.[1] ?? id };
const lobby = (overrides = {}, extra = {}) => lobbyView({
  code: '123456', game: 1, mode: 'bloodmoon', total: 1, connected: 5, playerCount: 5, readyCount: 0, isCaptain: true,
  playStyle: 'individual', players: [], teamPreview: [], player: { name: 'Ada', ready: false }, captainName: 'Ada', ...overrides,
}, { ...helpers, ...extra });

test('a link to an answer\u2019s source keeps its thumb size when the page is drawn smaller', () => {
  // Found on 24 December 2026: "Read the reference" and "Verified answer source" were 33 to 43px on small phones.
  const thumbs = read('public/mobile-deck.js').match(/const THUMBS = '([^']+)';/)[1].split(', ');
  for (const link of ['a.question-source', '.spotlight-source > a', '.rare-source > a']) assert.ok(thumbs.includes(link), link);
  assert.ok(thumbs.includes('button'));
});

test('phone screens are never split into pages', () => {
  const deck = read('public/mobile-deck.js');
  assert.doesNotMatch(deck, /data-deck-hidden|mobile-pager|deck-next|measure\(/, 'no pager is built');
  // Nothing else still expects a paged screen.
  for (const file of readdirSync(new URL('../public/', import.meta.url)).filter(name => /\.(js|css|html)$/.test(name))) {
    assert.doesNotMatch(read('public/' + file), /data-deck-hidden|data-deck-next|data-deck-prev|\.mobile-pager/, `${file} has no paging left`);
  }
  // A taller screen scrolls on the same page instead, in the room and in pop-ups.
  const css = read('public/mobile-deck.css');
  assert.match(css, /\.mobile-deck #app \{[^}]*overflow-y: auto;/);
  assert.match(css, /\.mobile-deck #dialog-content \{[^}]*overflow-y: auto;/);
  assert.doesNotMatch(css, /\.mobile-deck (#app|#dialog-content) \{[^}]*overflow: clip/, 'nothing on the phone is cut off');
  assert.match(app, /mobileDeck\(\);/);
});

test('the phone lobby is one simple screen: ready or start, then How to play and the captain\'s own tools', () => {
  const captain = lobby();
  assert.match(captain, /data-action="advance"[^>]*>Start game/);
  assert.doesNotMatch(captain, /data-action="ready-toggle"/, 'the captain presses Start, so is never waited for');
  for (const [action, label] of [['lobby-page" data-page="how', 'How to play'], ['configure', 'Settings'], ['picker-open', 'Change game'], ['lobby-page" data-page="players', 'Players']])
    assert.match(captain, new RegExp(`data-action="${action}"[^>]*>(<span>)?${label}`), label);
  assert.match(captain, /class="lobby-settings-line">[^<]+</, 'the chosen settings, in one line');
  assert.doesNotMatch(captain, /data-action="practice"|<details/, 'nothing opens downwards, and practice is on the TV');
  const player = lobby({ isCaptain: false, captainName: 'Bo', notReadyCount: 0 });
  assert.match(player, /data-action="ready-toggle" aria-pressed="false"[^>]*>\s*I’m ready/);
  assert.match(player, /Bo can start\./);
  assert.doesNotMatch(player, /data-action="(advance|configure|picker-open|practice)"|data-page="players"/, 'only the captain runs the room');
  // A saved quiz keeps its own setup too. Its settings page no longer lists every game, so Change game is the way out.
  assert.match(lobby({ mode: 'classic', quizTitle: 'Our quiz' }), /data-action="picker-open"/);
  // After Hours is still announced in the phone lobby, and who is still to come.
  assert.match(lobby({ mode: 'bluff', afterDark: true }), /After Hours · adults only \(18\+\)/);
  assert.match(lobby({ notReadyCount: 2, notReady: ['Cy', 'Di'] }), /Waiting for Cy and Di/);
});

test('How to play and Players are pages of their own on the phone, with one way back', () => {
  const how = lobby({ mode: 'classic', format: 'choice' }, { page: 'how' });
  assert.equal(how.match(/<li>/g).length, 3);
  assert.match(how, /Facts checked to \d/);
  const players = lobby({}, { page: 'players' });
  for (const html of [how, players]) {
    assert.match(html, /class="button primary hand-done" data-action="lobby-page">Done/);
    assert.doesNotMatch(html, /data-action="advance"/);
  }
  assert.match(lobby({ isCaptain: false }, { page: 'players' }), /data-page="ready"/, 'the player list is the captain’s');
});

test('the TV\'s ready screen says the game, the code and who is ready, and nothing else', () => {
  const people = ['Ada', 'Bo', 'Cy'].map((name, index) => ({ id: 'p' + index, name, connected: name !== 'Cy', ready: name === 'Bo' }));
  const room = { mode: 'classic', format: 'choice', seconds: 30, total: 5, category: 'mixed', joinUrl: 'https://example.test/?join=123456', players: people, captainId: 'p0', playerCount: 3, connected: 3 };
  const tv = lobby(room, { host: true });
  // Loop says how it is played, one short line at a time (test/loop.test.js).
  assert.match(tv, /<h1>Classic Quiz<\/h1>\s*<div class="loop-says"[\s\S]*<p class="loop-bubble ready-how">/);
  assert.match(tv, /<span class="lobby-settings-line">Family mix|<span class="lobby-settings-line">Mixed/, 'the chosen settings sit in the bar at the foot');
  assert.match(tv, /<strong class="room-code">123456<\/strong><small>or go to example\.test<\/small>/);
  assert.equal(tv.match(/class="ready-name"/g).length, 3);
  assert.equal(tv.match(/class="sr-only">Ready</g).length, 1);
  assert.match(tv, /<small>Away<\/small>/);
  assert.match(tv, /aria-label="Captain">★/);
  // The owner asked for less on this screen: everything else is one press away, behind More.
  assert.deepEqual([...tv.matchAll(/data-action="([\w-]+)"/g)].map(([, action]) => action), ['lobby-page', 'picker-open', 'configure', 'advance']);
  assert.doesNotMatch(tv, /Facts checked|Question bank updated|Practice|Change captain|Copy join link|Game Night/);
  assert.match(lobby({ ...room, notReadyCount: 1, notReady: ['Cy'] }, { host: true }), /Waiting for Cy/);
  assert.match(tv, /Everyone’s ready! Ada can start\./);
  assert.match(lobby({ ...room, players: [], playerCount: 0, connected: 0 }, { host: true }), /Scan the code to join[\s\S]*data-action="advance" disabled/);
  assert.match(lobby({ ...room, mode: 'bluff', afterDark: true }, { host: true }), /After Hours · adults only \(18\+\)/);
  // Teams are shown as teams.
  const teams = lobby({ ...room, playStyle: 'teams', teamCount: 2, teamPreview: [{ name: 'Ruby', color: '#f00', members: [{ id: 'p0' }, { id: 'p2' }] }, { name: 'Jade', color: '#0f0', members: [{ id: 'p1' }] }] }, { host: true });
  assert.match(teams, /<h2>Ruby<\/h2>[\s\S]*Ada[\s\S]*Cy[\s\S]*<h2>Jade<\/h2>[\s\S]*Bo/);
  // Short of players: one press adds a computer player where the game takes them, and each is labelled.
  const short = lobby({ ...room, mode: 'bank', players: people.slice(0, 1), playerCount: 1, connected: 1, computers: { supported: true, canAdd: true, levels: [], players: [], benched: 0, limit: 8 } }, { host: true });
  assert.match(short, /Needs at least 2 players[\s\S]*data-action="computer-add" data-level="medium">Add a computer player/);
  assert.match(lobby({ ...room, players: [{ id: 'c', name: 'Robo', connected: true, ready: true, computer: { level: 'easy' } }] }, { host: true }), /<small>Computer<span class="sr-only"> player, Easy/);
});

test('More, on the TV, keeps the rest: practice, the captain, computer players and the join link', () => {
  const room = { mode: 'classic', format: 'choice', joinUrl: 'https://example.test/?join=123456', players: [{ id: 'a', name: 'Ada', connected: true }, { id: 'b', name: 'Bo', connected: true }], captainId: 'a',
    phase: 'lobby', computers: { supported: true, canAdd: true, levels: [{ id: 'easy', name: 'Easy' }], players: [], benched: 0, limit: 8 } };
  const more = lobby(room, { host: true, page: 'more' });
  for (const action of ['practice', 'copy', 'computer-add', 'lobby-page']) assert.match(more, new RegExp(`data-action="${action}"`), action);
  assert.match(more, /id="captain-form"[\s\S]*<option value="a" selected>Ada/);
  assert.match(more, /class="button primary" data-action="lobby-page">Back/);
  assert.doesNotMatch(more, /data-action="advance"/, 'the game starts from the ready screen');
  const css = read('public/ready-tv.css');
  assert.match(css, /\.is-more-tv > \.more-tv \{[^}]*overflow-y:auto/, 'a long list scrolls inside');
  assert.match(css, /\.more-tv > header \{[^}]*position:sticky/, 'and Back stays on the screen');
});

test('the phone lobby and end screen leave out what belongs on the TV', () => {
  assert.match(app, /\['lobby', 'waiting'\]\.includes\(s\.phase\) && !s\.picker && host\) body \+= gameNightView/, 'Game Night planning on the TV only');
  assert.match(app, /const nextUp = gameNightView\(s, \{ canControl, escape, icons, host \}\);/, 'the finished view passes the actual screen role to Game Night');
  assert.match(app, /\(host \? awardView\(s\.awards, escape, icons\) : ''\)/, 'awards on the TV only');
  const css = read('public/phone-simple.css');
  assert.match(css, /\[data-phase="finished"\] \.personal-scorecard \{ display: none; \}/);
  assert.match(css, /\[data-phase="finished"\] \.actions > \[data-action="leave"\] \{ display: none; \}/);
});

test('Home leads the party back to the games, and asks before anyone leaves; the phone bar names the game', () => {
  const at = (phase, more = {}) => ({ phase, code: '123456', playerCount: 3, captainName: 'Ada <b>', ...more });
  // Playing: the TV and the captain stop the game for everybody; anybody else is asked before they leave.
  assert.equal(homeWay(at('question'), { host: true }), 'stop');
  assert.equal(homeWay(at('question', { isCaptain: true })), 'stop');
  assert.equal(homeWay(at('question')), 'leave');
  // Between games: straight to the wall, and only the wall leads out.
  for (const state of [at('finished', { isCaptain: true }), at('lobby', { isCaptain: true })]) assert.equal(homeWay(state), 'games');
  assert.equal(homeWay(at('lobby'), { host: true }), 'games');
  assert.equal(homeWay(at('lobby', { picker: { mode: 'classic' } }), { host: true }), 'leave');
  assert.equal(homeWay(at('lobby', { picker: { mode: 'classic' }, gathering: true, isCaptain: true })), 'leave');
  assert.equal(homeWay(at('lobby', { picker: { mode: 'classic' }, playerCount: 0 }), { host: true }), 'out', 'a TV nobody joined just closes');
  for (const phase of ['lobby', 'finished', 'waiting']) assert.equal(homeWay(at(phase)), 'leave');
  const ask = (state, options = {}) => homeQuestion(state, { escape: text => String(text).replace(/</g, '&lt;'), ...options });
  const stop = ask(at('question', { isCaptain: true, cup: { status: 'active' } }));
  assert.match(stop, /Stop this game\?[\s\S]*Nobody leaves the room[\s\S]*ends the cup too[\s\S]*data-action="home-games">Back to the games[\s\S]*data-home-stay>Keep playing[\s\S]*data-action="leave-now"/);
  const player = ask(at('question'));
  assert.doesNotMatch(player, /home-games/, 'a player is not offered to stop it for everybody');
  assert.match(player, /room <strong>123456<\/strong>[\s\S]*Only the TV or Ada &lt;b> can stop the game/);
  assert.match(app, /if \(way === 'out'\) return leave\(\);\n\s+if \(way === 'games'\) return backToGames\(\)/);
  assert.match(app, /(s\.mode === 'classic' && host|host && s\.mode === 'classic') \? categoryName\(s\.category\) : modeName\(s\.mode\)/);
});

test('the captain\'s Settings on a phone are this game\'s settings only', () => {
  // A playlist entry's settings on a phone (the lobby's own have the settings page, test/settings-page.test.js).
  assert.match(app, /const phoneSettings = \(queued \|\| page && !layout\) && smallScreen\(\);/);
  assert.match(app, /<form id="\$\{mode\}-form" class="\$\{phoneSettings \? 'room-settings' : ''\}">/);
  for (const field of ['quiz-source', 'score-interval-field', 'setup-presets', 'quiz-scoring', 'phone-view-field']) {
    assert.match(app, new RegExp(`${field}[^>]*advanced-setting|advanced-setting[^>]*${field}`), `${field} is under More options`);
  }
  assert.match(app, /data-more-settings aria-expanded="false">More options/);
  assert.match(app, /classList\.toggle\('no-choice', !allowsTeams \|\| trolley\)/);
  const css = read('public/phone-simple.css');
  assert.match(css, /\.room-settings :is\(\.mode-options, \.explainer-slot\) \{ display: none; \}/, 'no list of every game in Settings');
  assert.match(css, /\.room-settings:not\(\.show-more\) \.advanced-setting \{ display: none; \}/);
  assert.match(css, /\.more-settings-toggle \{ display: none; \}/, 'the toggle is phone-only');
  assert.match(read('public/index.html'), /href="\/phone-simple\.css"/);
});

test('every finished phone can reach the recap, including an empty playlist', () => {
  for (const canControl of [false, true]) {
    for (const queue of [[], ['bank']]) {
      const html = gameNightView({phase:'finished', playerCount:4, night:{
        queue, played:1, completed:2, standings:[{name:'Ada',rank:1,stars:6,wins:2}],
      }}, {...helpers, canControl});
      assert.match(html, /<button[^>]+data-action="night-recap"[^>]*>[^<]*View recap/);
      assert.doesNotMatch(html, /data-night-champions|night-cover|night-cup/);
      assert.equal(html.includes('data-action="night-next"'), canControl && queue.length > 0);
      assert.equal(html.includes('data-action="night"'), canControl);
    }
  }
});
