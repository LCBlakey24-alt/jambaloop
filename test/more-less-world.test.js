import assert from 'node:assert/strict';
import test from 'node:test';
import {comparisons} from '../more-less-bank.js';
import {regularChoices} from '../more-less-regular.js';
import {worldCloseCalls} from '../more-less-statistics-2026-12-18.js';
import {startMoreLess, publicMoreLess, voteMoreLess} from '../more-less.js';
import {questionHistoryId} from '../public/question-history.js';

// Manual direction check against the WDI observations.
const key = {
  'esp-col': 'Colombia', 'bel-cze': 'Czechia', 'che-aut': 'Austria', 'rou-nld': 'Netherlands',
  'aus-isl': 'Iceland', 'nzl-fin': 'Finland', 'deu-che': 'Germany', 'vnm-jpn': 'Vietnam',
  'gbr-irl': 'United Kingdom', 'esp-fra': 'Spain', 'arg-bra': 'Argentina', 'chn-ita': 'China',
  'nzl-usa': 'New Zealand', 'ita-swe': 'Italy', 'jpn-chn': 'China', 'gbr-fra': 'France',
  'jpn-swe': 'Sweden', 'nor-deu': 'Germany', 'chl-fra': 'Chile', 'gbr-prt': 'United Kingdom',
  'idn-ind': 'Indonesia', 'fra-can': 'France', 'aus-tha': 'Australia', 'bra-mex': 'Mexico'
};

test('the 24 extra World Bank pairs have dated references and give the checked winner through actual voting', () => {
  assert.equal(worldCloseCalls.length, Object.keys(key).length);
  assert.equal(new Set(worldCloseCalls.map(q=>q.indicator)).size,6);
  const pairs = new Set();
  for (const q of worldCloseCalls) {
    const pair = q.id.slice(-7);
    assert.ok(!pairs.has(pair), q.id);
    pairs.add(pair);
    const year = q.indicator === 'IT.NET.USER.ZS' ? '2023' : '2024';
    assert.ok(q.prompt.includes(year));
    assert.equal(q.asOf, year+'-12-31');
    assert.equal(q.status, 'verified');
    assert.equal(q.source, 'https://api.worldbank.org/v2/country/all/indicator/'+q.indicator+'?date='+year+'&format=json&per_page=400');
    const [low, high] = q.options.map(o=>o.value).sort((a,b)=>a-b);
    assert.ok(low > 0 && high > low && high < 1.15 * low, q.id);
    const room = {mode:'moreless', moreLessDifficulty:'regular', moreLessStyle:'points', index:0, count:3, game:1,
      players:new Map(['a','b'].map(id=>[id,{id,score:0,wins:0}])),
      lastSeen:new Map([['a',Date.now()],['b',Date.now()]]), liveConnections:new Map(),
      seen:new Set(comparisons.filter(item=>item!==q).map(item=>questionHistoryId('moreless:'+item.id)))};
    const publish = () => {};
    startMoreLess(room,publish);
    const view = publicMoreLess(room,'a');
    assert.equal(view.id,q.id);
    for (const field of ['source','evidence','values','correct','indicator']) assert.equal(view[field],undefined);
    const option = view.options.indexOf(key[pair]);
    assert.ok(option >= 0,q.id);
    const vote = (seat,option) => voteMoreLess(room,seat,{game:1,index:0,action:'vote',option},publish);
    assert.deepEqual(vote('a',option),[204]);
    assert.deepEqual(vote('b',1-option),[204]);
    assert.equal(publicMoreLess(room,'b').correct,option,q.id);
    assert.equal(room.players.get('a').score,100);
    assert.equal(room.players.get('b').score,0);
  }
  for (const difficulty of [3,4]) for (const direction of ['less','more']) {
    assert.equal(worldCloseCalls.filter(q=>q.difficulty===difficulty && q.direction===direction).length,6);
  }
});

test('Regular avoids returning to the same countries when an equally fresh alternative exists', () => {
  const pair = id => worldCloseCalls.find(q=>q.id.endsWith(id));
  const old = pair('deu-che');
  const repeated = pair('nor-deu');
  const fresh = pair('jpn-swe');
  assert.deepEqual(regularChoices([repeated,fresh],[old],2),[fresh]);
  assert.deepEqual(regularChoices([repeated],[old],2),[repeated], 'never go outside the fresh pool');
});
