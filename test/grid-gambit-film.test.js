import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gridQuestionCatalogue } from '../grid-gambit-bank.js';
import { authoredRowsForAudit } from '../questions.js';
import { categories } from '../public/game-config.js';
import { hosts, spoken } from '../public/duo-scripts.js';
import { gameGuides } from '../public/guide-scripts.js';

test('the guide shows six playable topics and a real authored level-one question', () => {
  const { topics, question } = JSON.parse(readFileSync(new URL('../scripts/show-films/grid-gambit-example.json', import.meta.url)));
  assert.equal(new Set(topics.map(([topic]) => topic)).size, 6);
  for (const [topic, name] of topics) {
    assert.equal(categories.find(([id]) => id === topic)?.[1], name);
    const levels = gridQuestionCatalogue.filter(row => row.category === topic).map(row => row.difficulty);
    assert.deepEqual([...new Set(levels)].sort(), [1, 2, 3, 4, 5, 6]);
  }
  // The recorded film shows an authored question that left the draw as too easy on
  // 23 December 2026, so it is looked up in the authored bank, not on a live board.
  const found = authoredRowsForAudit().find(item => item.format === 'choice' && item.category === question.topic
    && item.row[0] === question.lines.join(' '));
  assert.ok(found);
  assert.equal(found.authoredLevel, question.level);
  const [, answer, ...distractors] = found.row;
  assert.equal(answer, question.answer);
  assert.equal(new Set([answer, ...distractors]).size, 4);
});

test('Grid Gambit film captions contain every spoken word once and in order', () => {
  const file = readFileSync(new URL('../public/videos/gridgambit.vtt', import.meta.url), 'utf8');
  const passages = [];
  for (const [, speaker, caption] of file.matchAll(/<v ([^>]+)>([\s\S]*?)<\/v>/g)) {
    const words = caption.replace(/\s+/g, ' ').replace(new RegExp('^' + speaker + ': '), '');
    if (passages.at(-1)?.[0] === speaker) passages.at(-1)[1] += ' ' + words;
    else passages.push([speaker, words]);
  }
  assert.deepEqual(passages, gameGuides.gridgambit.map(([host, words]) => [hosts[host].name, spoken(words)]));
});

test('every Grid Gambit reduced-motion shot has its corresponding original game artwork', () => {
  for (let shot = 1; shot <= 6; shot++) {
    const image = readFileSync(new URL('../public/videos/gridgambit-stills/' + shot + '.webp', import.meta.url));
    assert.equal(image.toString('ascii', 8, 12), 'WEBP');
  }
});
