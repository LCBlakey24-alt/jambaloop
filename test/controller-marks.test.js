import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { modes } from '../public/game-config.js';

test('each handset badge crops its own illustration from the shared sheet', () => {
  const css = readFileSync(new URL('../public/live-art/controller.css', import.meta.url), 'utf8');
  const svg = readFileSync(new URL('../public/live-art/controls/show-marks.svg', import.meta.url), 'utf8');
  const cells = new Map([...svg.matchAll(/<g id="([a-z]+)" transform="translate\((\d+) (\d+)\)"/g)]
    .map(([, id, x, y]) => [id, [Number(x), Number(y)]]));
  const crops = new Map([...css.matchAll(/\.game\.player-only\[data-mode="([a-z]+)"\]\s*\{[^}]*?--hand-mark:\s*(\d+)% (\d+)%/g)]
    .map(([, id, x, y]) => [id, [Number(x), Number(y)]]));
  const size = Number(svg.match(/width="(\d+)"/)[1]);
  const height = Number(svg.match(/height="(\d+)"/)[1]);
  const occupied = new Set();
  // Grid Gambit paints its standalone cabinet emblem, checked in its real-room browser test.
  for (const [id] of modes.filter(([id]) => id !== 'gridgambit')) {
    const origin = cells.get(id);
    assert.ok(origin, id + ' needs an illustrated cell');
    assert.deepEqual(crops.get(id), [origin[0] / (size - 64) * 100, origin[1] / (height - 64) * 100], id);
    assert.ok(!occupied.has(origin.join(',')), id + ' shares another game’s badge');
    occupied.add(origin.join(','));
  }
});
