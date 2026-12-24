// What Loop wears for each game (public/loop-outfits.js; owner, 24 December 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boardLengths } from '../public/board-route.js';
import { modes } from '../public/game-config.js';
import { loopFace, loopMoods, loopSays } from '../public/loop.js';
import { loopOutfits, outfitFor, outfitLayers } from '../public/loop-outfits.js';
import { gatherTv } from '../public/lobby-picker.js';
import { lobbyView } from '../public/game-views.js';

const escape = String;

test('the looks the owner asked for: a helmet for the race, a vampire for Bloodmoon', () => {
  assert.equal(outfitFor({ mode: 'quizrace' }), 'racer');
  assert.equal(outfitFor({ mode: 'bloodmoon' }), 'vampire');
});

test('Board Race has a look for each of its boards; every outfit belongs to a game', () => {
  const looks = boardLengths.map(boardLength => outfitFor({ mode: 'board', boardLength }));
  assert.equal(new Set(looks).size, boardLengths.length);
  const worn = new Set([...looks, ...modes.map(([mode]) => outfitFor({ mode })).filter(Boolean)]);
  assert.deepEqual([...worn].sort(), [...loopOutfits].sort());
  assert.equal(outfitFor({ mode: 'showdown' }), undefined, 'a game that suits no outfit has none');
  assert.equal(outfitFor(undefined), undefined);
});

test('an outfit is laid behind and over Loop, who is the same underneath', () => {
  const bare = html => html.replace(/loop-body-\d+/g, 'body');
  for (const id of loopOutfits) {
    const { behind, over } = outfitLayers(id);
    assert.ok(over.length > 100, id);
    assert.ok((behind + over).length < 2600, `${id} is light enough to draw on every page`);
    assert.doesNotMatch(behind + over, /<(script|image|foreignObject|use)|href|undefined|NaN/, id);
    for (const mood of loopMoods) {
      const dressed = bare(loopFace(mood, id));
      assert.match(dressed, new RegExp(`data-mood="${mood}" data-outfit="${id}" aria-hidden="true"`));
      assert.equal(dressed.replace(behind, '').replace(over, '').replace(` data-outfit="${id}"`, ''), bare(loopFace(mood)));
    }
  }
  assert.doesNotMatch(loopFace(), /data-outfit/);
});

test('Loop is dressed on the TV’s ready page and on phones, and in no costume before a game is chosen', () => {
  globalThis.location ??= { host: 'example.test' };
  const people = [{ id: 'a', name: 'Ada', connected: true }, { id: 'b', name: 'Bo', connected: true }];
  const state = { mode: 'quizrace', seconds: 30, total: 5, code: '123456', joinUrl: 'https://example.test/?join=123456', connected: 2, playerCount: 2, captainId: 'a', players: people, player: people[1], phase: 'lobby' };
  const options = { escape, icons: () => '', modeName: () => 'Symbol Dash' };
  for (const change of [{ host: true }, { host: false }, { host: false, page: 'how' }]) assert.match(lobbyView(state, { ...options, ...change }), /data-outfit="racer"/, JSON.stringify(change));
  assert.doesNotMatch(gatherTv({ code: '123456', players: [], playerCount: 0 }, { escape }), /data-outfit/);
  assert.match(loopSays([{ text: 'Hi', mood: 'hello' }], { escape, outfit: 'chef', at: 0 }), /data-talking="true" aria-hidden/);
});

test('there is room for a hat on the phone’s How to play page', () => {
  assert.match(readFileSync(new URL('../public/loop.css', import.meta.url), 'utf8'), /h2:has\(> \.loop\[data-outfit\]\) \{ padding-top/);
});
