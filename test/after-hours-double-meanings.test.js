import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {syncBuiltinESMExports} from 'node:module';
import test from 'node:test';
import * as pack from '../after-hours-double-meanings.js';
import * as adult from '../after-hours.js';
import {startParty, publicParty} from '../party-games.js';
import {bluffHint} from '../bluff-hints.js';

const rounds = [
  ['punchline', pack.doubleMeaningPunchlines, adult.afterHoursPunchlines],
  ['samepage', pack.doubleMeaningSamePage, adult.afterHoursSamePage],
  ['bluff', pack.doubleMeaningBluffs, adult.afterHoursBluffs],
  ['cards', pack.doubleMeaningBlanks, adult.afterHoursBlanks],
];
const normal = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();

test('the prompts and cards are distinct, with one complete noun phrase per gap and useful bluffer hints', () => {
  const newItems = [...rounds.flatMap(([, additions])=>additions), ...pack.doubleMeaningCards];
  assert.deepEqual(rounds.map(([, additions])=>additions.length), [12,8,8,8]);
  assert.equal(pack.doubleMeaningCards.length,8);
  const allAdult = [...rounds.flatMap(([, , deck])=>deck), ...adult.afterHoursCards].map(normal);
  for (const text of newItems) {
    assert.ok(text.trim()===text && text.length <= 110,text);
    assert.equal(allAdult.filter(item=>item===normal(text)).length,1,text);
  }
  for (const text of pack.doubleMeaningBlanks) assert.equal(text.split('____').length,2,text);
  for (const text of pack.doubleMeaningCards) assert.match(text,/^(?:a|an|the) [^.!?]+$/);
  assert.deepEqual(pack.doubleMeaningBluffs.map(bluffHint),[
    'An object you could pick up or point at','Something somebody might say',
    'A sound, or something that makes one','A reason or an excuse','A name or a title',
    'A place','Something somebody might say','An object you could pick up or point at',
  ]);
});

test('real round deals reach each new adult prompt and hand card, and exclude them when After Hours is off', t => {
  // Reproduce the real shuffles without making card coverage depend on chance.
  let seed = 0x3673;
  const rng = t.mock.method(crypto,'randomInt',bound=>{
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return Math.floor(seed / 0x100000000 * bound);
  });
  syncBuiltinESMExports();
  t.after(()=>{rng.mock.restore(); syncBuiltinESMExports();});

  const keys = ['one','two','three'];
  for (const [mode,additions,adultBank] of rounds) {
    for (const afterDark of [undefined,true]) {
      const room={mode,afterDark,game:1,index:0,count:3,host:'tv',seen:new Set(),
        players:new Map(keys.map(id=>[id,{id,name:id,score:0}])), lastSeen:new Map(),
        liveConnections:new Map(keys.map(id=>[id,{}]))};
      const prompts=new Set(), cards=new Set();
      for (;;) {
        startParty(room,()=>{});
        assert.equal(room.phase,'party-write');
        const prompt=room.party.prompt;
        if (prompts.has(prompt)) break;
        prompts.add(prompt);
        if (mode==='cards') {
          assert.equal(publicParty(room,room.host).hand,undefined);
          for (const key of keys) {
            const hand = publicParty(room,key).hand;
            assert.equal(new Set(hand).size,6);
            for (const card of hand) {
              assert.equal(adult.afterHoursCards.includes(card),Boolean(afterDark),card);
              cards.add(card);
            }
          }
        }
        room.index++;
      }
      for(const item of additions) assert.equal(prompts.has(item), Boolean(afterDark),mode+' '+item);
      if (afterDark) assert.deepEqual(prompts, new Set(adultBank));
      if (mode==='cards') {
        for(const card of pack.doubleMeaningCards) assert.equal(cards.has(card),Boolean(afterDark),card);
      }
    }
  }
});
