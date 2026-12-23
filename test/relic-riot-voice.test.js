// Relic Riot's recorded voice and film against rules original-2026-12-05: the introduction and guide were
// re-recorded against the current scripts and play again, the film cut to the earlier recording stays withdrawn
// (the illustrated guide replaces it), and a recorded host call that says "hero" plays only when it is about heroes.
import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync, readFileSync} from 'node:fs';
import {duoIntros, momentCalls, spoken} from '../public/duo-scripts.js';
import {gameGuides} from '../public/guide-scripts.js';
import {narration} from '../public/narration-scripts.js';
import {duoRecordings} from '../public/duo-recordings.js';
import {filmModeIds, hasFilm} from '../public/film-list.js';
import {previewVoice} from '../public/voice-controls.js';
import {outdatedFilms, outdatedTakes, playableTake, withdrawnFilmCaptions} from '../public/outdated-recordings.js';
import {relicAllowedVariants, relicTakeAllowed} from '../public/relic-riot-voice.js';
import {explainer} from '../public/learning.js';
import {launcherPreview} from '../public/home-launcher.js';
import {momentFor} from '../public/moment-calls.js';

const UNTRUE = /two to four|2[–-]4 players|\bchain\b|lap nine|one protection|last hero standing|final heroes|meet your hero/i;
const words = lines => lines.map(([, text]) => spoken(text)).join(' ');

test('the re-recorded Relic Riot introduction and guide play, mastered, with one caption timing per script line', () => {
  const mastered = JSON.parse(readFileSync(new URL('../public/audio/mastered.json', import.meta.url), 'utf8'));
  for (const [key, lines] of [['relicriot', duoIntros.relicriot], ['guide-relicriot', gameGuides.relicriot]]) {
    assert.equal(outdatedTakes.has(key), false, `${key} is no longer muted`);
    assert.deepEqual(playableTake(key), duoRecordings[key], `${key} plays its recording`);
    assert.ok(existsSync(new URL(`../public/audio/duo/${key}.mp3`, import.meta.url)), `${key}.mp3 exists`);
    assert.equal(duoRecordings[key].length, lines.length, `${key}: one caption timing for each line of the current script`);
    duoRecordings[key].forEach(([start, end], index) => {
      assert.ok(end > start, `${key} line ${index + 1} has a duration`);
      if (index) assert.ok(start >= duoRecordings[key][index - 1][1] - 0.001, `${key} line ${index + 1} follows the line before`);
    });
    const ledger = mastered[`duo/${key}.mp3`];
    assert.ok(ledger, `${key} is mastered`);
    assert.ok(duoRecordings[key].at(-1)[1] <= ledger.seconds + 0.01, `${key}: the captions end inside the mastered take`);
  }
});

test('the film cut to the earlier recording stays withdrawn, and its captions still match what it says', () => {
  assert.ok(filmModeIds.includes('relicriot') && outdatedFilms.has('relicriot'));
  assert.equal(hasFilm('relicriot'), false, 'the film is not offered');
  assert.equal(hasFilm('colourcircuit'), true, 'other films are untouched');
  const film = withdrawnFilmCaptions.relicriot;
  assert.match(words(film.words), UNTRUE, 'the film really is out of date');
  assert.equal(film.words.length, film.timings.length);
  assert.notDeepEqual(film.timings, duoRecordings['guide-relicriot'], 'the film keeps the earlier recording’s clock, not the new take’s');
  assert.deepEqual(film.words.map(([, , scene]) => scene), gameGuides.relicriot.map(([, , scene]) => scene), 'the same scenes as the current guide');
  assert.ok(playableTake('bank') && playableTake('guide-colourcircuit'), 'other recordings are untouched');
});

test('what the recordings and the written rules say tells the current rules', () => {
  for (const text of [words(duoIntros.relicriot), words(gameGuides.relicriot), narration.relicriot]) {
    assert.doesNotMatch(text, UNTRUE);
    assert.match(text, /twelve/i, 'the player count is the real one');
  }
  assert.match(words(gameGuides.relicriot), /heroes against monsters/i);
  assert.equal(gameGuides.relicriot.length, withdrawnFilmCaptions.relicriot.words.length, 'the same scenes as the withdrawn film');
  const learn = explainer('relicriot', true);
  assert.doesNotMatch(learn, /videos\/relicriot\.mp4/, 'no outdated film in How to play');
  assert.doesNotMatch(launcherPreview('relicriot'), /preview-film|Recorded|narrator/);
  const preview = previewVoice('relicriot', 'Relic Riot');
  assert.match(preview, /Recorded: Max and Poppy/);
  for (const [, text] of duoIntros.relicriot) assert.ok(preview.includes(spoken(text)), 'the transcript is exactly what the recording says');
});

test('the recorded take, not the device voice, plays the Relic Riot introduction', async () => {
  const spokenLines = [], takes = [];
  globalThis.document = {hidden:false, addEventListener() {}, querySelector() { return null; },
    createElement: () => ({dataset:{}, isConnected:false, setAttribute() {}, append() {}, remove() {}}), body:{append(node) { node.isConnected = true; }}};
  globalThis.window = {addEventListener() {}, speechSynthesis:{}};
  globalThis.speechSynthesis = {getVoices:() => [], speak:utterance => spokenLines.push(utterance.text), cancel() {}};
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  globalThis.Audio = class { constructor(src) { takes.push(src); } play() { return Promise.resolve(); } pause() {} removeAttribute() {} load() {} };
  const {playScript, stopNarration} = await import('../public/narrator.js');
  try {
    playScript('relicriot', duoIntros.relicriot);
    assert.deepEqual(takes, ['/audio/duo/relicriot.mp3'], 'the re-recorded introduction is loaded');
    assert.deepEqual(spokenLines, [], 'the device voice stays quiet while the recording plays');
    stopNarration();
    playScript('bank', duoIntros.bank);
    assert.deepEqual(takes.at(-1), '/audio/duo/bank.mp3', 'other recordings still play');
  } finally {
    stopNarration();
    for (const name of ['Audio', 'SpeechSynthesisUtterance', 'speechSynthesis', 'document', 'window']) delete globalThis[name];
  }
});

const table = (sides, extra = {}) => ({players:sides.map((side, index) => ({id:'p' + index, side})), ...extra});
const relicPools = () => [...Object.entries(momentCalls.relic).map(([kind, lines]) => [`react-relic-${kind}`, lines]), ['react-finale-relicriot', momentCalls.finale.relicriot]];

test('a recorded host call that says “hero” only plays when it is about heroes, and every pool always has a true call', () => {
  const monsterOut = table(['heroes', 'monsters'], {latestEvent:{type:'played', eliminatedIds:['p1']}, finishReason:'storm-last'});
  const heroOut = table(['heroes', 'heroes'], {latestEvent:{type:'played', eliminatedIds:['p0']}, finishReason:'last-standing'});
  for (const [prefix, lines] of relicPools()) {
    lines.forEach(([, text], index) => {
      const key = `${prefix}-${index + 1}`;
      if (/hero/i.test(text)) assert.equal(relicTakeAllowed(key, monsterOut), false, `${key} “${spoken(text)}” is silent when monsters are involved`);
      assert.equal(relicTakeAllowed(key, heroOut), true, `${key} is true at an all-hero table`);
    });
    assert.ok(relicAllowedVariants(prefix, lines.length, monsterOut).some(Boolean), `${prefix} keeps a true call`);
  }
  assert.equal(relicTakeAllowed('react-finale-relicriot-2', monsterOut), false, '“who survived” is untrue after everyone fell to the storm');
  assert.equal(relicTakeAllowed('react-bank-joker-1', monsterOut), true, 'other games are untouched');
});

test('the Relic Riot start call waits for the deal, and the storm call comes with the first storm at any table', () => {
  const state = (phase, cardTable) => ({game:1, mode:'relicriot', phase, index:0, total:1, party:{}, cardTable});
  const call = (before, next) => momentFor(before, next)?.slice(0, 2).join('/');
  assert.equal(call(state('lobby'), state('card-table', {gameId:'t', revision:0, phase:'picking'})), undefined, 'no “cards in hand” while picking');
  assert.equal(call(state('card-table', {gameId:'t', revision:3, phase:'picking'}), state('card-table', {gameId:'t', revision:4, phase:'playing'})), 'relic/start');
  const storm = (round, start) => call(state('card-table', {gameId:'t', revision:8, phase:'playing'}),
    state('card-table', {gameId:'t', revision:9, phase:'playing', stormStartsRound:start, latestEvent:{type:'storm', round, damage:2}}));
  assert.equal(storm(3, 3), 'relic/storm', 'a big table’s first storm hits for 2 and is still announced');
  assert.equal(storm(4, 3), undefined, 'announced once');
  assert.ok(readFileSync(new URL('../public/app.js', import.meta.url), 'utf8').includes('relicAllowedVariants(prefix, lines.length, state.cardTable)'),
    'the TV passes the truth check to every host call');
});
