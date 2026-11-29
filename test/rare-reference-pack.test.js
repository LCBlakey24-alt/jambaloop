import test from 'node:test';
import assert from 'node:assert/strict';
import {answerMapFor, normaliseRare, panelBank, rareFindBank, selectRarePrompt} from '../rare-find-bank.js';

const cases = [
  ['apollo-surface-walkers', 12, ' Cernan ', 'Eugene Cernan', 'Michael Collins'],
  ['icao-alphabet-words', 26, 'X-Ray', 'Xray', 'Able'],
  ['first-folio-first-print', 18, 'Henry VI: Part One', 'Henry VI, Part 1', 'Henry VI Part 2'],
  ['outdoor-mens-decathlon-events', 10, '110 m hurdles', '110 metres hurdles', '100m hurdles'],
];

for (const [id, size, alias, canonical, outsider] of cases) {
  test('Rare Find deals and validates the reference round '+id, () => {
    const history = new Set(rareFindBank.filter(q => q.id !== id).map(q => q.historyId));
    const prompt = selectRarePrompt(history, 'room');
    assert.equal(prompt.id, id);
    assert.equal(prompt.status, 'verified');
    assert.equal(prompt.verifiedOn, '2026-11-29');
    assert.ok(prompt.source.startsWith('https://') && prompt.sourceSection);
    assert.equal(new Set(prompt.answers).size, size);
    const map = answerMapFor(prompt);
    for (const value of prompt.answers) assert.equal(map.get(normaliseRare(value)), value);
    assert.equal(map.get(normaliseRare(alias)), canonical);
    assert.equal(map.get(normaliseRare(outsider)), undefined);
    assert.ok(!panelBank.some(q => q.id === id));
  });
}
