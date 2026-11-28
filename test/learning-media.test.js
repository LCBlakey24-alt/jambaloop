import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { modes } from '../public/game-config.js';
import { explainer, demoView } from '../public/learning.js';

test('every game setup has an on-demand film, poster, timed English captions and written rules', () => {
  for (const [mode] of modes) {
    const html = explainer(mode, true);
    assert.doesNotMatch(html, /undefined|autoplay/i, mode);
    assert.match(html, /How to play/);
    assert.match(html, /controls playsinline preload="none"/);
    assert.match(html, /<ol>/);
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
