// A big room writes more answers than one TV screen holds, so the TV turns through them (public/party-views.js).
import assert from 'node:assert/strict';
import test from 'node:test';
import {ballotNote, pageStarts} from '../public/party-views.js';
import {bluffView} from '../public/bluff-view.js';
import {punchlineRoundView} from '../public/punchline-show.js';
import {gameViews} from '../public/view-loader.js';

await gameViews.loadAll();

const escape = value => String(value).replaceAll('<', '&lt;');
const row = (top, height, count) => Array.from({length: count}, () => ({top, bottom: top + height}));

test('a page holds whole rows, and every answer is on exactly one page', () => {
  const boxes = [...row(0, 100, 4), ...row(110, 100, 4), ...row(220, 100, 4), ...row(330, 100, 1)];
  assert.deepEqual(pageStarts(boxes, 210), [0, 8]);
  assert.deepEqual(pageStarts(boxes, 320), [0, 12]);
  assert.deepEqual(pageStarts(boxes, 430), [0], 'one page when everything fits');
  assert.deepEqual(pageStarts(boxes, 40), [0, 4, 8, 12], 'a row taller than the space still gets its own page');
  assert.deepEqual(pageStarts([], 300), [0]);
});

test('a row is as tall as its tallest answer', () => {
  const uneven = [{top: 0, bottom: 60}, {top: 0, bottom: 60}, {top: 70, bottom: 110}, {top: 70, bottom: 190}];
  assert.deepEqual(pageStarts(uneven, 150), [0, 2]);
});

test('the TV is never told to scroll, and phones still are', () => {
  assert.doesNotMatch(ballotNote(30, {host: true, voting: true}), /scroll/i);
  assert.match(ballotNote(30, {host: false, voting: true}), /Scroll to see every choice/);
  assert.equal(ballotNote(4, {host: false, voting: true}), '');
});

const replies = Array.from({length: 12}, (_, i) => ({id: 'r' + i, name: 'Player ' + i, text: 'Reply ' + i, votes: i === 5 ? 7 : i === 9 ? 4 : 0}));
const bluffState = extra => ({game: 1, phase: 'party-reveal', index: 0, total: 3, players: [], player: {id: 'x'},
  party: {type: 'bluff', prompt: 'Why?', replies, submissions: 0, responseTarget: 12, correctVotes: 4, ...extra}});
const order = html => [...html.matchAll(/<p>Reply (\d+)<\/p>/g)].map(match => Number(match[1]));
const host = {host: true, canControl: true, escape, icons: () => ''};

test('Spot the Bluff leads with the replies that drew votes, and never hints at the bluffer before the unmasking', () => {
  const counting = bluffView(bluffState({stage: 'count', suspects: ['r5']}), host);
  assert.deepEqual(order(counting).slice(0, 3), [5, 9, 0]);
  // Even if a bluffer's id were present during the count, their place in the list must not give them away.
  assert.deepEqual(order(bluffView(bluffState({stage: 'count', suspects: ['r5'], liarId: 'r3'}), host)), order(counting));
  const unmasked = bluffView(bluffState({liarId: 'r3', liarName: 'Player 3', suspects: ['r5']}), host);
  assert.deepEqual(order(unmasked).slice(0, 3), [3, 5, 9]);
});

test('small rooms and phones keep every reply in its own order on one screen', () => {
  const small = bluffState({liarId: 'r3', liarName: 'Player 3'});
  small.party.replies = replies.slice(0, 6);
  const tv = bluffView(small, host);
  assert.doesNotMatch(tv, /data-answer-pages/);
  assert.deepEqual(order(tv), [0, 1, 2, 3, 4, 5]);
  const phone = bluffView(bluffState({liarId: 'r3', liarName: 'Player 3'}), {...host, host: false, canControl: false});
  assert.doesNotMatch(phone, /data-answer-pages/);
});

test('more than three people sharing an award are counted, not listed', () => {
  const finished = names => bluffView({...bluffState({titles: {eye: {names, count: 2}}}), phase: 'finished', night: {queue: []}, playStyle: 'individual', teams: [],
    players: [{id: 'a', name: 'Ann', score: 100}, {id: 'b', name: 'Bo', score: 50}]}, host);
  assert.match(finished(['Ann', 'Bo']), /<strong>Ann &(?:amp;)? Bo<\/strong>/);
  assert.match(finished(['Ann', 'Bo', 'Cy', 'Di', 'Ed']), /<strong>5 players<\/strong>/);
});

test('Punchline Party marks its TV answers for paging and leaves the phone alone', () => {
  const state = {game: 2, index: 1, total: 3, phase: 'party-vote', players: [], party: {prompt: 'Go', submissions: 0, responseTarget: 12,
    show: {enabled: false, version: 0}, ballot: replies.map(({id, text}) => ({id, text}))}};
  const view = {canControl: false, escape, vote: () => '', next: () => ''};
  assert.match(punchlineRoundView(state, {...view, host: true}), /data-answer-pages="2-1-party-vote-"/);
  assert.doesNotMatch(punchlineRoundView(state, {...view, host: false}), /data-answer-pages/);
});
