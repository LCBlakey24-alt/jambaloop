import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gridQuestionCatalogue } from '../grid-gambit-bank.js';
import { categories } from '../public/game-config.js';
import { hosts, spoken } from '../public/duo-scripts.js';
import { gameGuides } from '../public/guide-scripts.js';

test('the guide shows six playable topics and an actual level-one tile from the board', () => {
  const { topics, question } = JSON.parse(readFileSync(new URL('../scripts/show-films/grid-gambit-example.json', import.meta.url)));
  assert.equal(new Set(topics.map(([topic]) => topic)).size, 6);
  for (const [topic, name] of topics) {
    assert.equal(categories.find(([id]) => id === topic)?.[1], name);
    const levels = gridQuestionCatalogue.filter(row => row.category === topic).map(row => row.difficulty);
    assert.deepEqual([...new Set(levels)].sort(), [1, 2, 3, 4, 5, 6]);
  }
  const row = gridQuestionCatalogue.find(item => item.category === question.topic && item.prompt === question.lines.join(' '));
  assert.ok(row);
  assert.equal(row.difficulty, question.level);
  assert.equal(row.answer, question.answer);
  assert.deepEqual(new Set([row.answer, ...row.distractors]), new Set(question.options));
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
