import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { reactionTakes } from '../public/duo-scripts.js';

test('voice pickup budgets work offline and count each requested take once', () => {
  const key = 'react-potato-start-1';
  const cli = ['--import', 'data:text/javascript,globalThis.fetch=()=>{throw Error("unexpected network call")}', 'scripts/generate-duo-voices.mjs'];
  const output = execFileSync(process.execPath, [...cli, '--dry-run', '--redo', '--stability=1', key, key], { encoding: 'utf8' });
  assert.ok(output.includes(`1 take, ${reactionTakes[key][0][1].length} script characters, stability 1`));
  for (const [argument, message] of [['--stability=1.2', 'Stability'], ['--stability=', 'Stability'], ['--redoo', 'Unknown recording option'], ['react-potato-typo', 'Unknown recording key']]) {
    const result = spawnSync(process.execPath, [...cli, '--dry-run', argument], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.ok(result.stderr.includes(message));
  }
});

test('mastering a named pickup leaves the rest of the audio library alone', () => {
  const cli = ['scripts/master-audio.mjs', '--dry-run'];
  const done = execFileSync(process.execPath, [...cli, 'duo/welcome.mp3'], { encoding: 'utf8' });
  assert.equal(done.trim(), '0 files mastered.');
  const bad = spawnSync(process.execPath, [...cli, 'duo/missing-pickup.mp3'], { encoding: 'utf8' });
  assert.notEqual(bad.status, 0);
  assert.ok(bad.stderr.includes('Unknown audio file'));
});
