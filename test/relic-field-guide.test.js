import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {CARD_TYPES, HEROES} from '../relic-riot-game.js';
import {bindRelicFieldGuide, relicFieldGuideView, relicMoveDetail} from '../public/relic-field-guide.js';

test('the guide covers every real hero trick and shared move by canonical name', () => {
  const expected = new Set();
  for (const hero of HEROES) {
    const move = relicMoveDetail('signature', hero.id);
    assert.equal(move.id, hero.id);
    assert.equal(move.label, hero.signature);
    assert.equal(move.hero, hero.name);
    assert.equal(move.role, hero.title);
    expected.add(hero.id);
  }
  for (const [id, definition] of Object.entries(CARD_TYPES)) {
    if (id === 'signature') continue;
    const move = relicMoveDetail(id);
    assert.equal(move.id, id);
    assert.equal(move.label, definition.label);
    expected.add(id);
  }
  for (const id of expected) {
    const html = relicFieldGuideView(id);
    assert.match(html, new RegExp('<option value="' + id + '" selected>'));
    assert.match(html, new RegExp('data-relic-entry-id="' + id + '"'));
    assert.match(html, new RegExp('src="/card-table/relic-moves/' + id + '\\.webp"'));
    assert.equal((html.match(/<option /g) ?? []).length, expected.size);
    assert.equal((html.match(/src="\/card-table\/relic-moves\//g) ?? []).length, 1, 'only the open page loads its illustration');
    const move = HEROES.some(hero => hero.id === id) ? relicMoveDetail('signature', id) : relicMoveDetail(id);
    assert.doesNotMatch(move.tip + move.action, /\d/, id + ' conveys the move without extra stats');
  }
});

test('each illustrated move and portrait ships a compact print for the table', () => {
  const heroIds = HEROES.map(hero => hero.id);
  const moveIds = [...heroIds, ...Object.keys(CARD_TYPES).filter(type => type !== 'signature')];
  const files = [
    ...moveIds.map(id => 'relic-moves/' + id),
    ...heroIds,
    ...heroIds.map(id => 'hero-poses/' + id + '-cast'),
  ];
  for (const file of files) {
    const print = suffix => readFileSync(new URL('../public/card-table/' + file + suffix + '.webp', import.meta.url));
    const full = print('');
    const small = print('-small');
    assert.equal(full.toString('ascii', 8, 12), 'WEBP', file);
    assert.equal(small.toString('ascii', 8, 12), 'WEBP', file);
    assert.ok(small.length < full.length && small.length <= 24 * 1024, file + ' has a small controller export');
  }
});

test('the move artwork lookup rejects unknown or mismatched card and hero IDs', () => {
  assert.equal(relicMoveDetail('signature', 'ward'), undefined);
  assert.equal(relicMoveDetail('lantern'), undefined);
  assert.equal(relicMoveDetail('toString'), undefined);
  assert.equal(relicMoveDetail('signature', ['brass']), undefined);
  const html = relicFieldGuideView('future-hero');
  assert.match(html, /value="lantern" selected/);
  assert.doesNotMatch(html, /future-hero/);
});

test('turning a page keeps the chosen selector and changes just its labelled article', () => {
  const select = {value:'spore'};
  const page = {dataset:{relicEntryId:'ward'}, innerHTML:''};
  const root = {querySelector:selector => selector === '[data-relic-guide-index]' ? select : page};
  bindRelicFieldGuide(root);
  select.onchange();
  assert.equal(page.dataset.relicEntryId, 'spore');
  assert.match(page.innerHTML, /Mox Cap/);
  assert.match(page.innerHTML, /Parcel Pounce/);
  assert.match(page.innerHTML, /draw can set up a follow-up/);
  const displayed = page.innerHTML;
  select.value = 'missing';
  select.onchange();
  assert.equal(page.innerHTML, displayed);
  assert.equal(page.dataset.relicEntryId, 'spore');
  select.value = 'mend';
  select.onchange();
  assert.match(page.innerHTML, /Campfire Snack/);
  assert.doesNotMatch(page.innerHTML, /Mox Cap/);
});
