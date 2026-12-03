import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { welcomeTimeline } from '../scripts/welcome-film/timeline.mjs';
import { hosts, spoken, welcomeScript } from '../public/duo-scripts.js';
import { duoRecordings } from '../public/duo-recordings.js';
import { gameGuides } from '../public/guide-scripts.js';

const { cues, segments, duration } = welcomeTimeline();

test('the film uses the recorded tour and three Classic Quiz explanations once and in order', () => {
  const guide = gameGuides.classic;
  const expected = [
    ...welcomeScript.slice(0, 8), guide[1], welcomeScript[8], guide[5], guide[6], ...welcomeScript.slice(9),
  ];
  assert.deepEqual(cues.map(cue => [cue.speaker, cue.text]), expected.map(([cast, line]) => [cast, spoken(line)]));
  const join = cues.find(cue => cue.scene === 'join');
  assert.deepEqual([join.start, join.end], duoRecordings.welcome[5], 'real room overlay stays on the joining shot');
  const firstClosingLine = cues.findIndex(cue => cue.scene === 'ready');
  assert.ok(cues[firstClosingLine].start - cues[firstClosingLine - 1].end >= 3.9, 'time to read how to play again');
});

test('the film voice edits cannot overlap or run beyond its end', () => {
  let previousEnd = 0;
  for (const { sourceStart, sourceEnd, playAt } of segments) {
    assert.ok(sourceEnd > sourceStart);
    assert.ok(playAt >= previousEnd - 0.001, 'one cast take must finish before the next starts');
    previousEnd = playAt + sourceEnd - sourceStart;
  }
  assert.ok(previousEnd < duration);
});

test('the published captions and scene cues match the edited speech and timing', () => {
  const sceneCues = JSON.parse(readFileSync(new URL('../scripts/welcome-film/cues.json', import.meta.url)));
  assert.deepEqual(sceneCues, cues);
  const vtt = readFileSync(new URL('../public/videos/welcome.vtt', import.meta.url), 'utf8').trim();
  const [header, ...blocks] = vtt.split(/\r?\n\s*\r?\n/);
  assert.equal(header, 'WEBVTT');
  const time = value => new Date(Math.round(value * 1000)).toISOString().slice(11, 23);
  const captions = blocks.map(block => {
    const [, timing, ...words] = block.split(/\r?\n/);
    return [timing, words.join(' ')];
  });
  const expected = cues.map(({ speaker, text, start, end }) =>
    [`${time(start)} --> ${time(end)}`, `${hosts[speaker].name}: ${text}`]);
  assert.deepEqual(captions, expected);
});
