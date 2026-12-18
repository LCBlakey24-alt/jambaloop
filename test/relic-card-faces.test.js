import test from 'node:test';
import assert from 'node:assert/strict';
import {CHARACTERS, cardView, createDeck, publicView} from '../relic-riot-game.js';
import {movePrint, relicRiotView} from '../public/relic-riot-view.js';
import {dealt, play, stage} from './relic-riot-helpers.js';

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const phone = (state, me, cardId) => relicRiotView({game:1, player:{id:me}, cardTable:publicView(state, me)},
  {host:false, escape, selection:{cardId}});

test('every deck has a labelled icon-first hand and only opens a painting when one exists', () => {
  const shared = new Map();
  for (const hero of CHARACTERS) {
    const game = dealt([hero.id, hero.id === 'lantern' ? 'brass' : 'lantern']);
    for (const id of createDeck(hero.id)) {
      const state = stage(game, hero.id, []);
      const card = cardView(id);
      // Place this exact copy (including the last duplicate in its deck) in the private hand.
      const player = state.players[state.activeIndex];
      player.deck.splice(player.deck.indexOf(id), 1);
      player.hand = [id];
      const html = phone(state, player.id);
      assert.ok(html.includes(`aria-label="${escape(card.label)}: ${escape(card.description)}"`), id);
      assert.doesNotMatch(html, /relic-moves/);
      const token = html.match(/class="rr-medal" aria-hidden="true">(.+?)<\/span>/)?.[1];
      assert.ok(token, id);
      if (card.power) assert.ok(token.includes(`/card-table/${hero.id}-small.webp`), id);
      else {
        assert.match(token, /^<svg /);
        if (shared.has(card.key)) assert.equal(shared.get(card.key), token);
        shared.set(card.key, token);
      }
      const opened = phone(state, player.id, id);
      assert.ok(opened.includes(escape(card.description)), id);
      if (movePrint(card)) assert.ok(opened.includes(`/card-table/relic-moves/${movePrint(card)}-small.webp`), id);
      else assert.ok(opened.includes(token), id);
    }
  }
  assert.equal(new Set(shared.values()).size, 7, 'each of the seven shared moves has its own enamel symbol');
});

test('the TV shows only a settled power and the portrait belongs to its caster after the turn passes', () => {
  const before = stage(dealt(['ghost', 'moth']), 'ghost', ['boo', 'chains']);
  const tv = (state, fights) => relicRiotView({game:1, relicFights:fights, cardTable:publicView(state)}, {host:true, escape});
  const after = play(before, 'chains', 'p2');
  assert.equal(after.currentPlayerId, 'p2');
  for (const fights of [true, false]) {
    assert.doesNotMatch(tv(before, fights), /rr-medal|Rattle the Chains|Boo!/);
    const shown = tv(after, fights);
    assert.match(shown, /Rattle the Chains[\s\S]*?rr-medal[^>]*><img src="\/card-table\/ghost-small.webp"/);
    assert.doesNotMatch(shown, /rr-hand-card|Boo!|data-card-id/);
  }
});

test('unrecognised card and character identifiers cannot manufacture a token or image URL', () => {
  const state = stage(dealt(['ghost', 'moth']), 'ghost', ['boo']);
  const table = publicView(state, 'p1');
  table.players.find(player => player.id === 'p1').hero.id = '../untrusted';
  for (const key of ['__proto__', 'constructor', '../untrusted']) {
    table.hand[0].key = key;
    const html = relicRiotView({game:1, player:{id:'p1'}, cardTable:table}, {host:false, escape});
    assert.doesNotMatch(html, /rr-medal|\/untrusted/);
    assert.match(html, /Boo!/);
  }
});
