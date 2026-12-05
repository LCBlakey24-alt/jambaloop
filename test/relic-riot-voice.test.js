// Relic Riot's recorded voice and film against rules original-2026-12-05: a recording whose words are no longer
// true never plays (the device voice reads the current script, or the illustrated guide replaces the film), and a
// recorded host call that says "hero" plays only when it is about heroes.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {duoIntros, momentCalls, spoken} from '../public/duo-scripts.js';
import {gameGuides} from '../public/guide-scripts.js';
import {narration} from '../public/narration-scripts.js';
import {duoRecordings} from '../public/duo-recordings.js';
import {filmModeIds, hasFilm} from '../public/game-media.js';
import {outdatedFilms, outdatedTakes, playableTake, recordedWords} from '../public/outdated-recordings.js';
import {relicAllowedVariants, relicTakeAllowed} from '../public/relic-riot-voice.js';
import {explainer} from '../public/learning.js';
import {launcherPreview} from '../public/home-launcher.js';
import {momentFor} from '../public/moment-calls.js';

const UNTRUE = /two to four|2[–-]4 players|\bchain\b|lap nine|one protection|last hero standing|final heroes|meet your hero/i;
const words = lines => lines.map(([, text]) => spoken(text)).join(' ');

test('the recorded Relic Riot introduction, guide and film said things that are no longer true, so none of them plays', () => {
  for (const key of ['relicriot', 'guide-relicriot']) {
    assert.ok(duoRecordings[key], `${key} is still recorded (the file stays on disk)`);
    assert.ok(outdatedTakes.has(key));
    assert.equal(playableTake(key), undefined, `${key} is treated as unrecorded`);
    assert.match(words(recordedWords[key]), UNTRUE, `${key}: the recording really is out of date`);
    assert.equal(recordedWords[key].length, duoRecordings[key].length, `${key}: the kept words still caption the take line for line`);
  }
  assert.ok(filmModeIds.includes('relicriot') && outdatedFilms.has('relicriot'));
  assert.equal(hasFilm('relicriot'), false, 'the film is not offered');
  assert.equal(hasFilm('colourcircuit'), true, 'other films are untouched');
  assert.ok(playableTake('bank') && playableTake('guide-colourcircuit'), 'other recordings are untouched');
});

test('what is read aloud and shown instead tells the current rules', () => {
  for (const text of [words(duoIntros.relicriot), words(gameGuides.relicriot), narration.relicriot]) {
    assert.doesNotMatch(text, UNTRUE);
    assert.match(text, /twelve/i, 'the player count is the real one');
  }
  assert.match(words(gameGuides.relicriot), /heroes against monsters/i);
  assert.equal(gameGuides.relicriot.length, recordedWords['guide-relicriot'].length, 'the same scenes, so a re-recording drops straight in');
  const learn = explainer('relicriot', true);
  assert.doesNotMatch(learn, /videos\/relicriot\.mp4/, 'no outdated film in How to play');
  assert.match(learn, /Illustrated TV guide · captions and optional device voice/);
  const preview = launcherPreview('relicriot');
  assert.match(preview, /Device read-aloud/);
  assert.doesNotMatch(preview, /preview-film/);
  assert.ok(preview.includes(narration.relicriot), 'the transcript matches what the device reads');
});

test('the device voice, never the outdated take, reads the Relic Riot introduction', async () => {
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
    assert.deepEqual(takes, [], 'the outdated recording is never loaded');
    assert.equal(spokenLines[0], spoken(duoIntros.relicriot[0][1]));
    stopNarration();
    playScript('bank', duoIntros.bank);
    assert.deepEqual(takes, ['/audio/duo/bank.mp3'], 'a current recording still plays');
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
