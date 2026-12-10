import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync, readFileSync} from 'node:fs';
import {CHARACTERS, cardView, createDeck} from '../relic-riot-game.js';
import {GUIDE_CHARACTERS, SHARED_CARDS, guideEntry, relicFieldGuideView, bindRelicFieldGuide} from '../public/relic-field-guide.js';
import {movePrint, castingHeroes} from '../public/relic-riot-view.js';
import {featureImporters, featureExports, featureModules} from '../public/view-loader.js';

const file = path => new URL('../public/' + path, import.meta.url);

test('the field guide lists every character on the roster, in order, with the game’s own facts', () => {
  assert.deepEqual(GUIDE_CHARACTERS.map(item => item.id), CHARACTERS.map(item => item.id), 'one entry per roster character, nobody missing or extra');
  for (const [index, item] of CHARACTERS.entries()) {
    const entry = GUIDE_CHARACTERS[index];
    for (const field of ['side', 'name', 'title', 'style', 'description', 'reason', 'limit']) assert.equal(entry[field], item[field], `${item.id} ${field}`);
    assert.deepEqual({...entry.mix}, {...item.mix}, item.id + ' deck mix');
    assert.deepEqual(entry.cards.map(card => ({...card})), item.own.map(({key, label, copies, text}) => ({key, label, copies, text})), item.id + ' named cards');
    assert.equal(Object.values(entry.mix).reduce((a, b) => a + b, 0) + entry.cards.reduce((a, card) => a + card.copies, 0), 24, item.id + ' has 24 cards');
    assert.equal(entry.cards.find(card => card.key === entry.signature)?.copies, 3, item.id + ' pictures their three-copy card');
  }
});

test('the shared cards in the guide match the cards the game deals', () => {
  const dealt = {};
  for (const item of CHARACTERS) for (const id of createDeck(item.id)) {
    const card = cardView(id);
    if (!card.power) dealt[card.key] = {label:card.label, text:card.description};
  }
  assert.deepEqual(Object.keys(SHARED_CARDS).sort(), Object.keys(dealt).sort());
  for (const [key, card] of Object.entries(dealt)) {
    assert.equal(SHARED_CARDS[key].label, card.label, key);
    assert.equal(SHARED_CARDS[key].text, card.text, key);
  }
});

test('every page uses existing painted art without inventing signature or casting assets', () => {
  for (const item of GUIDE_CHARACTERS) {
    const markup = relicFieldGuideView(item.id);
    const print = movePrint({key:item.signature});
    assert.ok(markup.includes(`<option value="${item.id}" selected>`));
    assert.ok(markup.includes(`src="/card-table/${item.id}-small.webp"`), item.id + ' portrait');
    assert.doesNotMatch(markup, /\.svg"/, item.id + ' uses no vector placeholder');
    assert.equal((markup.match(/src="\/card-table\/relic-moves\//g) ?? []).length, print ? 1 : 0, 'only existing signature art loads');
    if (print) {
      assert.ok(markup.includes(`src="/card-table/relic-moves/${print}-small.webp"`));
      assert.match(markup, /Pictured:/);
    } else {
      assert.ok(markup.includes(`src="/card-table/${item.id}.webp"`), 'painted portrait replaces missing signature illustration');
      assert.doesNotMatch(markup, /Pictured:/, 'no description of an illustration that is not shown');
    }
    for (const card of item.cards) assert.ok(markup.includes(card.text), `${item.id} ${card.key} text`);
    assert.doesNotMatch(markup, /\bChain\b|opening ward/i, item.id + ' uses the current terms');
    const paths = [`card-table/${item.id}`];
    if (print) paths.push(`card-table/relic-moves/${print}`);
    if (castingHeroes.has(item.id)) paths.push(`card-table/hero-poses/${item.id}-cast`);
    for (const path of paths) for (const suffix of ['', '-small']) {
      assert.ok(existsSync(file(path + suffix + '.webp')), path + suffix);
      assert.equal(readFileSync(file(path + suffix + '.webp')).toString('ascii', 8, 12), 'WEBP', path + suffix);
    }
  }
  const options = relicFieldGuideView('lantern').match(/<option /g) ?? [];
  assert.equal(options.length, CHARACTERS.length + Object.keys(SHARED_CARDS).length, 'twelve characters and seven shared cards in the index');
  for (const key of Object.keys(SHARED_CARDS)) {
    const html = relicFieldGuideView(key);
    assert.match(html, new RegExp(`data-relic-entry-id="${key}"`));
    assert.match(html, /Shared card/);
  }
  assert.match(relicFieldGuideView('bash'), /rr-guide-plain/, 'a shared card without a print gets a plain plate, not a missing image');
});

test('unknown or hostile keys fall back to the first character and never reach the markup', () => {
  for (const key of ['future-hero', 'toString', '__proto__', '<script>', ['brass'], undefined]) assert.equal(guideEntry(key), 'lantern');
  const html = relicFieldGuideView('<img onerror=alert(1)>');
  assert.match(html, /value="lantern" selected/);
  assert.doesNotMatch(html, /onerror/);
});

test('turning a page changes only the labelled article, and ignores unknown values', () => {
  const select = {value:'ghost'};
  const page = {dataset:{relicEntryId:'lantern'}, innerHTML:''};
  bindRelicFieldGuide({querySelector:selector => selector === '[data-relic-guide-index]' ? select : page});
  select.onchange();
  assert.equal(page.dataset.relicEntryId, 'ghost');
  assert.match(page.innerHTML, /Whoops/);
  assert.match(page.innerHTML, /Rattle the Chains/);
  const shown = page.innerHTML;
  select.value = 'missing';
  select.onchange();
  assert.equal(page.innerHTML, shown);
  select.value = 'swipe';
  select.onchange();
  assert.match(page.innerHTML, /Cheeky Swipe/);
  assert.doesNotMatch(page.innerHTML, /Whoops<\/h3>/);
});

test('the guide loads on demand, and Relic Riot’s screens open it', async () => {
  assert.equal(typeof featureImporters['relic-field-guide'], 'function');
  assert.deepEqual(featureExports['relic-field-guide'], ['relicFieldGuideView', 'bindRelicFieldGuide']);
  assert.deepEqual(featureModules['relic-guide'], ['relic-field-guide']);
  const app = readFileSync(file('app.js'), 'utf8');
  assert.doesNotMatch(app, /from '\.\/relic-field-guide\.js'/, 'not in the home screen’s static imports');
  assert.match(app, /action === 'relic-guide'/);
  const view = readFileSync(file('relic-riot-view.js'), 'utf8');
  assert.match(view, /data-action="relic-guide"/);
});
