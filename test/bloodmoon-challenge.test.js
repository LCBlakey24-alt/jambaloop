import test from 'node:test';
import assert from 'node:assert/strict';
import { answerNightCipher, dealNightCiphers, nightCipherBonus, privateNightCipher, settleNightCiphers } from '../bloodmoon-challenge.js';
import { nightCipherView } from '../public/bloodmoon-challenge-view.js';

const setup = () => ({
  roles: new Map([['v','vampire'],['w','vampire'],['a','oracle'],['b','warden'],['c','villager'],['out','villager']]),
  alive: new Set(['v','w','a','b','c']),
});
const solve = (p, key, right = true) => {
  const draw = p.ciphers.get(key);
  const option = draw.options.indexOf(draw.puzzle.solution);
  assert.ok(option >= 0);
  return answerNightCipher(p, key, right ? option : (option + 1) % 3);
};

test('private cipher deck avoids repeats across 36 deals, survives a reread and contains a single answer', () => {
  const party = setup();
  const seen = new Set();
  let previous;
  for (let i = 0; i <= 36; i++) {
    dealNightCiphers(party, party.alive);
    const draw = party.ciphers.get('a');
    const own = privateNightCipher(party,'a');
    assert.deepEqual(own, privateNightCipher(party,'a'));
    assert.equal(own.options.length,3);
    assert.equal(new Set(own.options).size,3);
    assert.ok(own.options.includes(draw.puzzle.solution));
    const numbers = [...own.prompt.matchAll(/\d+/g)].map(match => Number(match[0]));
    if (own.prompt.startsWith('The bell')) {
      assert.equal(draw.puzzle.solution, String(numbers.at(-1) + numbers[1] - numbers[0]));
    } else if (own.prompt.includes('windows each')) {
      assert.equal(draw.puzzle.solution, String(numbers[0] * numbers[1] - numbers[2]));
    } else {
      const ring = own.prompt.match(/repeats (.+?)\./)[1].split(' → ');
      assert.equal(draw.puzzle.solution, ring[numbers[0] % ring.length]);
    }
    assert.deepEqual(Object.keys(own).sort(),['eligible','locked','options','prompt']);
    if (i < 36) assert.equal(seen.has(own.prompt),false);
    assert.notEqual(own.prompt,previous);
    previous = own.prompt;
    seen.add(own.prompt);
  }
});

test('only eligible living solvers count toward the frozen majority; settlement is private, shared and capped', () => {
  const party = setup();
  for (let night = 0; night < 5; night++) {
    dealNightCiphers(party,['a','b','c','v','w']);
    assert.equal(privateNightCipher(party,'out'),undefined);
    assert.equal(privateNightCipher(party,'TV'),undefined);
    assert.equal(answerNightCipher(party,'out',0)[0],403);
    assert.equal(answerNightCipher(party,'a','1')[0],400);
    assert.equal(answerNightCipher(party,'a',3)[0],400);
    assert.equal(solve(party,'a')[0],204);
    assert.equal(solve(party,'a')[0],409);
    assert.equal(solve(party,'b',night!==0)[0],204);
    assert.equal(solve(party,'v')[0],204);
    assert.equal(privateNightCipher(party,'a').correct,true);
    assert.equal(privateNightCipher(party,'a').bonus,undefined);
    const old = nightCipherBonus(party,'a');
    settleNightCiphers(party);
    settleNightCiphers(party);
    assert.equal(nightCipherBonus(party,'v'),Math.min(15,(night+1)*5));
    assert.equal(nightCipherBonus(party,'w'),nightCipherBonus(party,'v'));
    assert.equal(nightCipherBonus(party,'out'),Math.min(15,old+(night===0?0:5)));
  }
});

test('reconnecting after nightfall permits practice without changing eligibility, and nobody solving is safe',()=>{
  const party=setup();
  dealNightCiphers(party,['a','b','c']);
  assert.equal(privateNightCipher(party,'v').eligible,false);
  assert.equal(solve(party,'v')[0],204);
  assert.equal(solve(party,'a')[0],204);
  settleNightCiphers(party);
  assert.equal(nightCipherBonus(party,'v'),0);
  assert.equal(nightCipherBonus(party,'a'),0);
  dealNightCiphers(party,[]);
  settleNightCiphers(party);
  assert.equal(nightCipherBonus(party,'out'),0);
});

test('the optional phone challenge carries the dealt night, no hint before submission, and no side tally',()=>{
  const party=setup();
  dealNightCiphers(party,party.alive);
  assert.equal(nightCipherView(undefined,String,1),'');
  const html=nightCipherView(privateNightCipher(party,'a'),String,3);
  assert.equal((html.match(/data-night="3"/g)||[]).length,3);
  assert.match(html,/<details/);
  assert.doesNotMatch(html,/solved|Your side’s bonus is/i);
  solve(party,'a',false);
  const done=nightCipherView(privateNightCipher(party,'a'),String,3);
  assert.match(done,/The answer was /);
  assert.doesNotMatch(done,/data-action="blood-cipher"/);
});
