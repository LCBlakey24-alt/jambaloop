import test from 'node:test';
import assert from 'node:assert/strict';
import { minimumPlayers, maximumPlayers, modes, roomCapacity } from '../public/game-config.js';
import { requiredPlayers } from '../public/team-play.js';
import {
  gameNightPresets, gameNightView, playlistEditor, playlistGroupSize, presetLineup, surpriseLineup, queuedGameIssue, queuedSettings,
} from '../public/game-night.js';

const icons = () => '';
const escape = value => value;
const optionFor = (html, id) => html.match(new RegExp('<option value="' + id + '"[^>]*>[^<]*</option>'))?.[0];

test('lineups fill every possible slot with distinct eligible games for any supported room size', () => {
  for (let players = 1; players <= roomCapacity; players++) {
    const eligible = modes.filter(([id]) => {
      const {playStyle, teamCount} = queuedSettings(id, undefined, players);
      return players >= requiredPlayers(id, playStyle, teamCount, minimumPlayers(id))
        && players <= maximumPlayers(id, playStyle);
    }).map(([id]) => id);
    for (const [preset, preferred] of Object.entries(gameNightPresets)) {
      const lineup = presetLineup(preset, players);
      assert.equal(lineup.length, Math.min(preferred.length, eligible.length));
      assert.equal(new Set(lineup).size, lineup.length);
      assert.ok(lineup.every(id => eligible.includes(id)), preset + ' at ' + players);
      const originals = preferred.filter(id => eligible.includes(id));
      assert.deepEqual(lineup.slice(0, originals.length), originals);
    }
  }
  assert.deepEqual(presetLineup(15, 2), ['potato', 'soclose', 'moreless']);
  assert.deepEqual(presetLineup(60, 0), gameNightPresets[60]);
});

test('the editor explains minimums, team requirements and real queue capacity before saving', () => {
  const pair = playlistEditor(['rare', 'quizrace'], escape, icons, 2);
  assert.match(optionFor(pair, 'rare'), /disabled.*Needs 3 players/);
  assert.doesNotMatch(optionFor(pair, 'board'), /disabled/, 'two people each get a piece of their own');
  assert.deepEqual([1, 2, 3, 4].map(players => { const {playStyle, teamCount} = queuedSettings('board', undefined, players); return playStyle + teamCount; }),
    ['individual2', 'individual2', 'individual3', 'teams4']);
  assert.deepEqual([0, 2, 3, 9].map(players => queuedSettings('dice', undefined, players).teamCount), [4, 2, 3, 4], 'choosing Teams never asks for more teams than people');
  assert.doesNotMatch(optionFor(pair, 'showdown'), /disabled/);
  assert.equal(queuedSettings('showdown').teamCount, 2, 'Max and Poppy can start with a player each');
  assert.match(optionFor(pair, 'quizrace'), /2–30 players/);
  assert.doesNotMatch(optionFor(pair, 'quizrace'), /disabled/);
  assert.match(pair, /type="submit" disabled/);
  assert.match(pair, /Quick mix · 3 games/);
  assert.match(optionFor(pair, 'gridgambit'), /2–30 players/);
  assert.match(pair, /Full lineup · 12 games/);
  assert.doesNotMatch(pair, /About \d+ min/);
  const emptyRoom = playlistEditor(['rare', 'board'], escape, icons, 0);
  assert.doesNotMatch(emptyRoom, /playlist-unfit|type="submit" disabled/);
  assert.match(optionFor(emptyRoom, 'board'), /4\+ players · 4 teams/);
  assert.equal(queuedGameIssue('quizrace', 30), '');
  assert.equal(queuedGameIssue('quizrace', 31), 'Up to 30 players');
  assert.equal(queuedGameIssue('board', 13), '', 'the queue loads the team preset, not thirteen individual tokens');
  assert.equal(queuedGameIssue('spotlight', 30), '');
  assert.equal(queuedGameIssue('spotlight', 31), 'Up to 30 players');
  assert.equal(queuedGameIssue('rare', 31), 'Up to 30 players');
  assert.equal(queuedGameIssue('tracks', 3), '', 'two tracks and one driver');
  const maxed = playlistEditor(Array(12).fill('classic'), escape, icons, 2);
  assert.match(maxed, /data-night-edit="add" disabled/);
  assert.doesNotMatch(playlistEditor([], escape, icons, 2), /type="submit" disabled/);
});

test('the upcoming game uses the returning roster plus waiting phones and leaves editing available', () => {
  const screen = {phase:'finished', playerCount:2, waitingCount:0, night:{queue:['rare'], played:0}};
  const view = state => gameNightView(state, {canControl:true, escape, icons});
  assert.match(view(screen), /data-action="night-next" disabled/);
  assert.match(view(screen), /Needs 3 players/);
  assert.match(view(screen), /Edit playlist/);
  const withJoiner = {...screen, waitingCount:1};
  assert.equal(playlistGroupSize(withJoiner), 3);
  assert.doesNotMatch(view(withJoiner), /data-action="night-next" disabled/);
  assert.match(view(withJoiner), /3–30 players/);
});

test('a catalogue mismatch leaves the old queue visible, skippable and safe to edit', () => {
  const unknown = '<old-game>';
  const queue = [unknown, 'classic', 'withdrawn-game'];
  const stale = playlistEditor(queue, escape, icons, 2);
  assert.doesNotMatch(stale, /<old-game>|withdrawn-game/);
  assert.match(stale, /Skip Unavailable game/);
  assert.match(stale, /Remove Unavailable game/);
  assert.match(stale, /type="submit" disabled/);
  const screen = {phase:'finished', playerCount:2, waitingCount:0, night:{queue, played:1}};
  const view = gameNightView(screen, {canControl:true, escape, icons});
  assert.match(view, /<h2>Unavailable game<\/h2>/);
  assert.match(view, /<li>Unavailable game<\/li>/);
  assert.match(view, /data-action="night-next" disabled/);
  assert.match(view, /Edit playlist/);
  assert.doesNotMatch(playlistEditor(['classic'], escape, icons, 2), /type="submit" disabled/);
});

test('Surprise me draws an editable set of distinct, eligible alternatives, even with waiting players', () => {
  for (let players = 0; players <= roomCapacity; players++) {
    const eligible = modes.map(([id]) => id).filter(id => id !== 'classic' && !queuedGameIssue(id, players));
    const draft = surpriseLineup(players,'classic',[],()=>0.5);
    assert.equal(new Set(draft).size, Math.min(5,eligible.length));
    assert.equal(draft.length, new Set(draft).size);
    assert.ok(draft.every(id => eligible.includes(id)));
    const next = surpriseLineup(players,'classic',draft.map(mode=>({mode})),()=>0.5);
    assert.equal(next.filter(id => draft.includes(id)).length, Math.max(0,2*draft.length-eligible.length));
  }
});

test('Surprise me uses oldest repeats first and leaves completed games and the draft intact', () => {
  const eligible = modes.map(([id]) => id).filter(id => id !== 'classic' && !queuedGameIssue(id,4));
  const history = Object.freeze([...eligible, {mode:eligible[0]}]);
  assert.deepEqual(surpriseLineup(4,'classic',history),eligible.slice(1,6));
  assert.notDeepEqual(surpriseLineup(4,'classic',[],()=>0), surpriseLineup(4,'classic',[],()=>0.999));
  assert.match(playlistEditor([],escape,icons,4), /data-night-edit="surprise"/);
});
