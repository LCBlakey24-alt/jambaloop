import assert from 'node:assert/strict';
import test from 'node:test';
import {punchlineV6, blankV6, cardV6, samepageV6, forkGoodV6, forkBadV6, topanswersV6, backstageSketches} from '../creative-expansion-v6.js';
import {v2Cards, v2ForkGood, v2ForkBad} from '../creative-expansion-v2.js';
import {cardV3} from '../party-content-v3.js';
import {cardV4, forkGoodV4, forkBadV4} from '../creative-expansion-v4.js';
import {cardV5, forkGoodV5, forkBadV5} from '../creative-expansion-v5.js';
import {forkGoodCards, forkBadCards} from '../public/fork-cards.js';
import {afterHoursBlanks, afterHoursPunchlines, afterHoursCards, afterHoursSamePage} from '../after-hours.js';
import {afterDarkGood, afterDarkBad} from '../fork-after-dark.js';
import {samePagePrompts} from '../same-page.js';
import {topAnswersPrompts, chooseTopAnswersPrompt} from '../top-answers.js';
import {startSocialRound} from '../social-games.js';
import {lookDecks} from '../dont-look-words.js';
import {lookRounds} from '../dont-look.js';
import {sketchPrompts, normaliseSketchGuess, chooseSketchPrompt} from '../sketch-prompts.js';

const norm = text => text.normalize('NFKC').toLocaleLowerCase('en-GB').replace(/[^\p{L}\p{N}]+/gu,' ').trim();

function checkFresh(items, older, maxLength) {
  const seen = new Set(older.map(norm));
  for (const item of items) {
    assert.equal(item.trim(), item);
    assert.ok(item.length >= 3 && item.length <= maxLength, item);
    assert.ok(!seen.has(norm(item)), 'Repeated entry: '+item);
    seen.add(norm(item));
  }
}

test('family prompts enter the actual draw once and stay out of After Hours', () => {
  // Play until the first refill. This checks the original built-in prompts and all later packs together.
  for (const [mode, additions, adult] of [
    ['punchline', punchlineV6, afterHoursPunchlines], ['cards', blankV6, afterHoursBlanks],
  ]) {
    const room = {mode, seen:new Set(), players:new Map(), index:0, count:3};
    let before;
    do {
      before = room.seen.size;
      startSocialRound(room, () => {});
    } while (room.seen.size > before);
    const older = [...room.seen].filter(prompt => !additions.includes(prompt));
    checkFresh(additions, [...older, ...adult], 150);
    for (const prompt of additions) assert.ok(room.seen.has(prompt), prompt);
  }
  for (const blank of blankV6) assert.equal(blank.split('____').length, 2, blank);
  checkFresh(cardV6, [...v2Cards, ...cardV3, ...cardV4, ...cardV5, ...afterHoursCards], 50);
  for (const card of cardV6) assert.match(card, /^(?:a|an|the) [^.?!]+$/);
  checkFresh([...forkGoodV6, ...forkBadV6], [...forkGoodCards, ...forkBadCards, ...v2ForkGood, ...v2ForkBad,
    ...forkGoodV4, ...forkBadV4, ...forkGoodV5, ...forkBadV5, ...afterDarkGood, ...afterDarkBad], 70);
  for (const card of [...forkGoodV6, ...forkBadV6]) assert.match(card, /^(?:a|an|the) [^.?!]+$/);
});

test('new match prompts and room polls keep distinct choices and remain selectable with older history', () => {
  checkFresh(samepageV6, [...samePagePrompts.filter(prompt => !samepageV6.includes(prompt)), ...afterHoursSamePage], 125);
  for (const prompt of samepageV6) assert.equal(samePagePrompts.filter(p => p === prompt).length, 1, prompt);
  const livePolls = new Map(topAnswersPrompts.map(p => [p.prompt, p]));
  checkFresh(topanswersV6.map(([prompt])=>prompt), [], 125);
  for (const [prompt, ...options] of topanswersV6) {
    assert.equal(options.length, 4);
    checkFresh(options, [], 36);
    assert.deepEqual(livePolls.get(prompt)?.options, options);
    const seen = new Set(topAnswersPrompts.filter(p => p.prompt !== prompt).map(p => p.historyId));
    assert.equal(chooseTopAnswersPrompt(seen).prompt, prompt);
  }
});

test('Backstage words can be mimed, and every drawing and accepted alias identifies exactly one picture', () => {
  assert.ok(lookRounds.find(r => r.id === 'act').decks.includes('Backstage'));
  const olderWords = Object.entries(lookDecks).filter(([name]) => name !== 'Backstage').flatMap(([,words]) => words);
  checkFresh(lookDecks.Backstage, olderWords, 32);
  const earlier = sketchPrompts.filter(p => !p.id.startsWith('backstage-'));
  const accepted = new Set(earlier.flatMap(p => [p.answer,...p.aliases].map(normaliseSketchGuess)));
  for (const [difficulty, answer, ...aliases] of backstageSketches) {
    const prompt = sketchPrompts.find(p => p.answer === answer && p.id.startsWith('backstage-'));
    assert.ok(prompt, answer);
    assert.equal(prompt.difficulty, difficulty);
    assert.deepEqual(prompt.aliases, aliases);
    for (const guess of [answer,...aliases]) {
      const normal = normaliseSketchGuess(guess);
      assert.ok(!accepted.has(normal), 'Ambiguous or redundant guess: '+guess);
      accepted.add(normal);
    }
    const seen = new Set(sketchPrompts.filter(p => p !== prompt).map(p => p.historyId));
    assert.equal(chooseSketchPrompt(seen).id, prompt.id);
  }
});
