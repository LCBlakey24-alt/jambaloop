import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { modes } from '../public/game-config.js';
import { explainer, demoView } from '../public/learning.js';
import { musicFor, titleStingFor } from '../public/game-media.js';
import { filmModeIds, hasFilm, hasNarratedGuide } from '../public/film-list.js';
import {duoRecordings} from '../public/duo-recordings.js';
import {outdatedFilms, playableTake} from '../public/outdated-recordings.js';
import {launcherPreview} from '../public/home-launcher.js';
import {guideForRoom, hasRecordedGuide} from '../public/guide-show.js';
import {filmPlayer} from '../public/game-film.js';

test('How to play is written steps in every setup: no film, no guide and no word of one', () => {
  for (const [mode] of modes) {
    const html = explainer(mode, true);
    assert.match(html, /How to play/, mode);
    assert.match(html, /<ol>/, mode);
    assert.doesNotMatch(html, /undefined|<video|<track|\/videos\/|film|caption|recorded|hosts?\b.*guide/i, mode);
    assert.doesNotMatch(launcherPreview(mode), /<video|\/videos\/|preview-film|film/i, mode);
  }
  assert.equal(explainer('missing-game', true), '');
});

test('the films themselves stay on disk, complete with their posters and captions', () => {
  for (const mode of filmModeIds) {
    for (const ext of ['mp4','jpg','vtt']) assert.ok(existsSync(new URL(`../public/videos/${mode}.${ext}`, import.meta.url)), mode + '.' + ext);
    const captions = readFileSync(new URL(`../public/videos/${mode}.vtt`, import.meta.url), 'utf8');
    assert.match(captions, /^WEBVTT/);
    assert.ok((captions.match(/ --> /g) || []).length >= 5, mode);
  }
  // The list still says which of them are true to the current rules, for the day they come back.
  for (const mode of outdatedFilms) assert.equal(hasFilm(mode), false, mode);
});

test('More or Less teaches the all-miss reprieve in the recording kept on disk and in the written rules', async () => {
  // Re-recorded from the current guide on 1 December 2026 (reprieve rule included), one timing per line.
  const {gameGuides}=await import('../public/guide-scripts.js');
  assert.equal(duoRecordings['guide-moreless']?.length,gameGuides.moreless.length);
  assert.match(gameGuides.moreless.map(([,text])=>text).join(' '),/If everyone left misses, they stay in/);
  assert.ok(duoRecordings.moreless?.length,'the still-accurate short intro stays recorded');
  assert.equal(musicFor('moreless'),'game-moreless');
  assert.equal(titleStingFor('moreless'),'sting-moreless');
  assert.match(explainer('moreless',true),/if everyone still in misses together/i);
});

test('Fork explains how each player on the spared track scores', () => {
  assert.match(explainer('tracks', true), /Each player on the spared team earns 100 points/);
});

test('Fork practice describes the card phases and the rotating driver', () => {
  const helpers = value => value;
  const first = demoView({mode:'tracks',step:0}, '', helpers);
  const second = demoView({mode:'tracks',step:1}, '', helpers);
  assert.match(first, /good prompt.*or writes one/i);
  assert.match(second, /ruins the other track.*last chance to save its own.*Trolley Driver.*spared team earns 100 points/i);
  assert.doesNotMatch(second, /vote locked/i);
});

test('Bloodmoon explains private hunches, the optional faction challenge and its end-of-game cap', () => {
  const html = explainer('bloodmoon', true);
  assert.match(html, /your private brief.*peek.*tap again to hide/i);
  assert.match(html, /only you can see your hunch/i);
  assert.match(html, /how many night decisions remain/i);
  assert.match(html, /Night Cipher is optional/i);
  assert.match(html, /at least half.*living, connected.*nightfall.*everyone on your side earns 5.*finale.*fallen teammates/i);
  assert.match(html, /both sides.*up to 15 points per player/i);
  const practice = step => demoView({ mode: 'bloodmoon', step }, '', value => value);
  assert.match(practice(0), /hunch.*no effect on the bite/i);
  assert.match(practice(1), /abstain/i);
  assert.match(practice(2), /a tie banishes nobody/i);
  assert.doesNotMatch(practice(2), /data-action="demo-answer"/);
});

test('six superseded explainers keep their media withdrawn and offer current rules in both preview entry points', () => {
  const withdrawn = {
    quizrace: [/tap the match on your grid/, /the wrong symbol slows you down/, /Ten in a row earns another Boost/, /Shove a nearby rival/],
    gridgambit: [/Only you answer for points/, /play along privately for fun/],
    bluff: [/up to 150/, /100 for escaping/],
    shade: [/up to 9 a round/],
    potato: [/one, three or five potatoes/, /fewer turns/, /Fewest catches wins/],
    debate: [/more than twelve speaks once each/],
  };
  for (const [mode, words] of Object.entries(withdrawn)) {
    assert.equal(hasFilm(mode), false, mode);
    assert.equal(filmPlayer(mode, mode), '', mode);
    assert.ok(duoRecordings['guide-' + mode]?.length, mode + ' retains its original recording');
    assert.equal(playableTake('guide-' + mode), undefined, mode);
    assert.equal(hasNarratedGuide(mode), false, mode);
    const guide = guideForRoom({mode, playerCount:6, connected:6});
    assert.equal(hasRecordedGuide(guide.recordingKey, guide.script), false, mode);
    const setup = explainer(mode, true);
    const preview = launcherPreview(mode);
    assert.doesNotMatch(setup, /<video/);
    assert.doesNotMatch(preview, /data-action="preview-film"/);
    for (const word of words) {
      assert.match(setup, word, mode);
      assert.match(preview, word, mode);
    }
  }
  const crowd = guideForRoom({mode:'debate', playerCount:13, connected:13});
  assert.match(crowd.script.map(([,text])=>text).join(' '), /one scoring turn/);
  assert.equal(hasNarratedGuide('debate', false, 13, 13), false);
});
