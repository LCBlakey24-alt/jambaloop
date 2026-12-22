import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { debateView } from '../public/debate-view.js';
import { forkView } from '../public/fork-view.js';
import { samePageView } from '../public/same-page-view.js';
import { partyView } from '../public/party-views.js';
import { punchlineRoundView } from '../public/punchline-show.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const escape = value => String(value), icons = () => '';
const players = scores => scores.map((score, i) => ({ id: 'p' + i, name: 'Player ' + i, score }));
const places = html => [...html.matchAll(/#(\d+)/g)].map(match => +match[1]);
const finished = (mode, scores, party = {}) => ({ mode, phase: 'finished', code: '1', game: 1, index: 4, total: 5, teams: [], night: { queue: [], standings: [] }, players: players(scores), party });

test('Floor Time and Same Page finales give equal scores the same place', () => {
  const debate = debateView(finished('debate', [2, 2, 2, 1]), { host: true, canControl: true, escape, icons });
  assert.deepEqual(places(debate), [1, 1, 1, 4]);
  assert.match(debate, /<strong>1 pt<\/strong>/);
  assert.match(debate, /class="actions debate-final-actions"/, 'the result buttons share one row');
  const same = samePageView(finished('samepage', [500, 500, 0, 0], { type: 'samepage', groups: [] }), { host: true, canControl: true, escape, icons });
  assert.deepEqual(places(same), [1, 1, 3, 3]);
});

test('Fork in the Tracks TV finale shares places, says 1 point and keeps every result button in one row', () => {
  const html = forkView(finished('tracks', [300, 200, 200, 100], { type: 'fork', step: 0, scene: '', team: 0, driver: { id: 'p0', name: 'Player 0' }, tracks: [[], []] }),
    { host: true, canControl: true, escape, icons, replayButtons: () => '<button>Replay</button>' });
  assert.deepEqual(places(html), [1, 2, 2, 4]);
  assert.match(html, />1 point</);
  assert.doesNotMatch(html, />1 points</);
  assert.match(html, /<div class="actions"><button>Replay<\/button><\/div>/);
});

test('The top voted entries are marked once the votes are in, and never during the vote', () => {
  const ballot = [{ id: 'a', text: 'A', name: 'One', votes: 2 }, { id: 'b', text: 'B', name: 'Two', votes: 2 }, { id: 'c', text: 'C', name: 'Three', votes: 0 }];
  const state = { ...finished('cards', [0], { tracks: [], ballot, prompt: 'P', submissions: 3, responseTarget: 3 }) };
  const options = { host: true, canControl: true, escape, icons };
  assert.equal((partyView({ ...state, phase: 'party-reveal' }, options).match(/party-top-entry/g) ?? []).length, 2);
  assert.doesNotMatch(partyView({ ...state, phase: 'party-vote' }, options), /party-top-entry/);
  const none = ballot.map(entry => ({ ...entry, votes: 0 }));
  assert.doesNotMatch(partyView({ ...state, phase: 'party-reveal', party: { ...state.party, ballot: none } }, options), /party-top-entry/);
  const show = { mode: 'punchline', phase: 'party-reveal', index: 0, total: 3, party: { show: { stage: 'complete' }, prompt: 'P', ballot, favourites: ['a'], votePoints: 100 } };
  const sole = punchlineRoundView(show, { host: true, canControl: true, escape, vote: () => '', next: () => '' });
  assert.equal((sole.match(/punchline-favourite-entry/g) ?? []).length, 1);
  assert.doesNotMatch(sole, /Joint favourite/, 'a sole favourite is not called joint');
});

test('The Game Night leader and the phone clock stay readable on the paper-coloured shows', () => {
  const night = read('public/game-night.css'), identities = read('public/game-identities.css');
  assert.match(night, /body \.game\.host-screen\[data-mode\] \.game-panel\.night-panel \.night-standings li\[data-night-first\] > span \{color:#fff\}/);
  assert.match(identities, /\.round-pace \.timer \{ background:var\(--id-accent\); color:#fff; \}/);
  assert.match(read('scripts/screen-phases-party-browser.mjs'), /record\(name, 'faint'/, 'the real-screen run fails on faint text');
});
