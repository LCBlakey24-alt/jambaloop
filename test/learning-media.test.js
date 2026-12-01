import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { modes } from '../public/game-config.js';
import { explainer, demoView } from '../public/learning.js';
import { filmModeIds, hasFilm, musicFor, titleStingFor } from '../public/game-media.js';
import {duoRecordings} from '../public/duo-recordings.js';
import {filmPlayer} from '../public/game-film.js';

test('every setup has written rules and only published films advertise playable media', () => {
  assert.deepEqual(modes.filter(([mode]) => hasFilm(mode)).map(([mode]) => mode), filmModeIds.filter(mode => mode !== 'marble'));
  for (const [mode] of modes) {
    const html = explainer(mode, true);
    assert.doesNotMatch(html, /undefined|autoplay/i, mode);
    assert.match(html, /How to play/);
    assert.match(html, /<ol>/);
    if (!hasFilm(mode)) {
      assert.ok(['bank','moreless','colourcircuit','relicriot'].includes(mode), 'only an explicitly reviewed fallback may omit a film');
      assert.doesNotMatch(html, /<video|\/videos\//);
      // Each of these guides was recorded on 1 December 2026; the note says so.
      assert.match(html, /Illustrated TV guide · captions and recorded hosts/);
      continue;
    }
    assert.match(html, /controls playsinline preload="none"/);
    for (const ext of ['mp4','jpg','vtt']) {
      const path = `/videos/${mode}.${ext}`;
      assert.ok(html.includes(path), path);
      assert.ok(existsSync(new URL('../public' + path, import.meta.url)), path);
    }
    assert.match(html, /kind="captions"[^>]+srclang="en"[^>]+default/);
    const captions = readFileSync(new URL(`../public/videos/${mode}.vtt`, import.meta.url), 'utf8');
    assert.match(captions, /^WEBVTT/);
    assert.ok((captions.match(/ --> /g) || []).length >= 5, mode);
  }
  assert.equal(explainer('missing-game', true), '');
});

test('More or Less uses the current guide instead of its obsolete immediate-tie recording', async () => {
  assert.equal(hasFilm('moreless'),false);
  assert.equal(filmPlayer('moreless','More or Less'),'');
  // Re-recorded from the current guide on 1 December 2026 (reprieve rule included), one timing per line.
  const {gameGuides}=await import('../public/guide-scripts.js');
  assert.equal(duoRecordings['guide-moreless']?.length,gameGuides.moreless.length);
  assert.match(gameGuides.moreless.map(([,text])=>text).join(' '),/If everyone left misses, they stay in/);
  assert.ok(duoRecordings.moreless?.length,'the still-accurate short intro stays recorded');
  assert.equal(musicFor('moreless'),'game-moreless');
  assert.equal(titleStingFor('moreless'),'sting-moreless');
  const guide=explainer('moreless',true);
  assert.doesNotMatch(guide,/<video|\/videos\/moreless/);
  assert.match(guide,/Illustrated TV guide · captions and recorded hosts/);
});

test('Fork explains how each player on the spared track scores', () => {
  assert.match(explainer('tracks', true), /Each player on the spared team earns 100 points/);
});

test('Fork practice describes the card phases and the rotating driver', () => {
  const helpers = value => value;
  const first = demoView({mode:'tracks',step:0}, '', helpers);
  const second = demoView({mode:'tracks',step:1}, '', helpers);
  assert.match(first, /good card/i);
  assert.match(second, /sabotage.*final defence.*Trolley Driver.*spared team earns 100 points/i);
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
