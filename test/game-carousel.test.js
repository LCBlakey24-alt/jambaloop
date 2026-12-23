import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAROUSEL_REACH, carouselInfo, carouselOffsets, carouselView, wrapIndex } from '../public/game-carousel.js';
import { modes, BOARD_PIECES } from '../public/game-config.js';
import { lobbyView } from '../public/game-views.js';

test('the shelf is circular: every card takes its shortest signed distance from the centre', () => {
  assert.deepEqual(carouselOffsets(7, 0), [0, 1, 2, 3, -3, -2, -1]);
  assert.deepEqual(carouselOffsets(19, 18).slice(0, 3), [1, 2, 3]);
  assert.equal(carouselOffsets(19, 18)[17], -1);
  for (const count of [1, 2, 6, 19]) for (let index = 0; index < count; index++) {
    const offsets = carouselOffsets(count, index);
    assert.equal(offsets[index], 0);
    assert.equal(new Set(offsets).size, count, 'no two cards share a slot');
    assert.ok(offsets.every(offset => Math.abs(offset) <= count / 2));
  }
  assert.equal(wrapIndex(-1, 19), 18);
  assert.equal(wrapIndex(19, 19), 0);
});

test('only nearby cards are reachable; the centre one is current and shows its own look', () => {
  const html = carouselView(modes, 0, false);
  assert.equal(html.match(/class="carousel-card"/g).length, modes.length);
  assert.equal(html.match(/aria-current="true"/g).length, 1);
  assert.equal(html.match(/tabindex="-1" aria-hidden="true"/g).length, modes.length - (2 * CAROUSEL_REACH + 1));
  const info = carouselInfo(modes.find(([id]) => id === 'cards'), false);
  assert.match(info, /--id-display:'Show Cards'/);
  // The landing page only starts parties; this one opens on Fill the Blank.
  assert.match(info, /data-action="party" data-mode="cards"/);
  assert.doesNotMatch((info + carouselInfo(modes[0], true)).replaceAll('class="carousel-voice-note"', ''), /voice|aloud|hosted by|recorded/i, 'no voice guide is offered');
  assert.match(carouselInfo(['x', '<b>', '<i>'], false), /&#60;b&#62;/, 'escaped copy');
});

test('the captain can flick between games from the lobby; saved quizzes are left alone', () => {
  const base = { mode: 'classic', isCaptain: true, players: [], playerCount: 1, connected: 1, code: '123456', game: 1, joinUrl: 'https://example.test/?join=123456', teamPreview: [],
    player: { name: 'Ada', ready: false }, scoring: { base: 500 }, total: 5, seconds: 20, phoneView: 'answers' };
  const helpers = { host: false, escape: String, icons: () => '', modeName: id => modes.find(([key]) => key === id)?.[1] ?? id };
  // The TV flicks between neighbouring games; the captain's phone has one "Change game" button instead.
  const tv = lobbyView(base, { ...helpers, host: true });
  assert.match(tv, new RegExp(`data-action="lobby-mode" data-mode="${modes.at(-1)[0]}"`), 'wraps round to the last registered game');
  assert.match(tv, /data-action="lobby-mode" data-mode="wheel"/);
  const phone = lobbyView(base, helpers);
  assert.doesNotMatch(phone, /data-action="lobby-mode"/, 'the phone lobby keeps one way to change game');
  assert.match(phone, /data-action="picker-open"[^>]*>[^<]*Change game/);
  assert.doesNotMatch(lobbyView({ ...base, isCaptain: false }, helpers), /data-action="(lobby-mode|picker-open)"/, 'only the captain or TV switches');
  assert.doesNotMatch(lobbyView({ ...base, quizTitle: 'My quiz' }, { ...helpers, host: true }), /data-action="lobby-mode"/);
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  // Every way of choosing a game in the lobby opens its settings page; only the page's own button configures the room.
  assert.match(app, /if \(action === 'lobby-mode' && [^\n]*\n(?:[^\n]*\n){1,3}    return openDialog\('configure', openingCategory\(button\.dataset\.mode\), button\.dataset\.mode\);/);
  assert.match(app, /if \(action === 'picker-play' && [^\n]*\n(?:[^\n]*\n){1,5}    return openDialog\('configure', openingCategory\(centredPick\(\)\), centredPick\(\)\);/);
  // If the voices come back (voices.js), the guide is opt-in and waits for the shelf to settle.
  assert.match(app, /if \(carouselVoice\) carouselTimer = setTimeout/);
});

test('Board Race lobby shows the supported individual limit and team assignment', () => {
  const base = { mode: 'board', isCaptain: true, players: [], playerCount: 1, connected: 1, code: '123456', game: 1, joinUrl: 'https://example.test/?join=123456', teamPreview: [],
    player: { name: 'Ada', ready: false }, scoring: { base: 500 }, total: 12, boardLength: 24, teamCount: 2,
    seconds: 20, phoneView: 'answers', playStyle: 'individual' };
  // The game summary is on the TV lobby; the phone lobby keeps to who you are, ready and how to play (PR #145).
  const helpers = { host: true, escape: String, icons: () => '', modeName: () => 'Board Race' };
  assert.match(lobbyView(base, helpers), new RegExp(`Individual racers · up to ${BOARD_PIECES} pieces`));
  assert.match(lobbyView({ ...base, playStyle: 'teams' }, helpers), /2 balanced teams · players automatically allocated/);
});
