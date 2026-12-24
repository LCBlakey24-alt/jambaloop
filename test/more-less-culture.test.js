import {comparisonSource} from '../confirmed-sources.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import {comparisons,restedComparisons} from '../more-less-bank.js';
import {cultureCloseCalls as pack} from '../more-less-culture-2026-12-20.js';
import {regularTopic} from '../more-less-regular.js';
import {startMoreLess, publicMoreLess, voteMoreLess} from '../more-less.js';
import {moreLessView} from '../public/more-less-view.js';
import {questionHistoryId} from '../public/question-history.js';

// Winners checked separately against the source tables, keyed by pairing.
// A direction error can otherwise pass even when both numbers are correct.
const winners = {
  'straw-list': 'STRAW', 'despicable-minions': 'Despicable Me 3', 'plankton-boss': 'The Boss Baby',
  'sing-croods': 'The Croods', 'mario-venom': 'Venom: The Last Dance', 'patrol-bee': 'Bee Movie',
  'boots-uncharted': 'Puss in Boots: The Last Wish', 'shrek-despicable': 'Shrek 2',
  'ginny-night': 'Ginny & Georgia S3', 'mirror-residence': 'The Residence S1',
  'squid-running': 'Squid Game', 'cobra-doves': 'Black Doves S1',
  'oliver-theodore': 'Oliver', 'james-elijah': 'Elijah', 'noah-liam': 'Liam', 'lucas-william': 'Lucas',
  'mia-sophia': 'Mia', 'aurora-violet': 'Violet', 'charlotte-emma': 'Charlotte', 'chloe-luna': 'Luna',
  'houston-chicago': 'Chicago, IL', 'phoenix-philadelphia': 'Philadelphia, PA',
  'seattle-denver': 'Seattle, WA', 'miami-atlanta': 'Miami, FL', 'austin-jacksonville': 'Austin, TX',
  'vegas-boston': 'Las Vegas, NV', 'detroit-portland': 'Portland, OR', 'tampa-minneapolis': 'Minneapolis, MN',
  'history-british': 'Natural History Museum', 'national-tate': 'National Gallery',
  'abbey-albert': 'Royal Albert Hall', 'ashmolean-blenheim': 'Blenheim Palace',
  'portrait-barbican': 'Barbican Centre', 'greenwich-scotland': 'National Museum of Scotland',
  'parliament-hampton': 'UK Parliament', 'whipsnade-liverpool': 'Whipsnade Zoo',
  'zaf-pol': 'South Africa', 'nor-bel': 'Belgium', 'kaz-gbr': 'United Kingdom', 'cze-swe': 'Czechia',
  'esp-fin': 'Finland', 'irl-ita': 'Ireland', 'jpn-usa': 'Japan', 'swe-prt': 'Portugal',
  'can-deu': 'Germany', 'tha-sau': 'Thailand', 'gbr-jpn': 'United Kingdom', 'prt-grc': 'Greece',
};
const credits = {
  streaming: 'Netflix', names: 'US Social Security', cities: 'US Census Bureau', tourism: 'ALVA',
  air: 'World Bank', rail: 'World Bank', power: 'World Bank',
};

test('48 new dated Regular pairs are distinct, closely matched and balanced by level and direction', () => {
  assert.equal(pack.length, 48);
  assert.equal(pack.length, Object.keys(winners).length);
  const pair = q => q.options.map(o => o.label.toLowerCase()).sort().join('|');
  const previous = new Set(comparisons.filter(q => !pack.includes(q)).map(pair));
  for (const q of pack) {
    assert.ok(!previous.has(pair(q)), q.id);
    previous.add(pair(q));
    assert.ok(credits[regularTopic(q)], q.id);
    assert.ok(q.prompt.includes(q.asOf.slice(0,4)), q.id);
    assert.equal(q.status, 'verified');
    assert.equal(q.verifiedOn, '2026-12-20');
    assert.ok(q.options.every(o => q.evidence.includes(o.label)), q.id);
    const [a,b] = q.options.map(o => o.value).sort((x,y) => x-y);
    assert.ok(a > 0 && b > a && b < 1.15*a, q.id);
    assert.equal(q.difficulty, b < 1.06*a ? 4 : 3, q.id);
    assert.match(q.prompt, q.direction === 'less' ? /fewer|less|smaller|lower|shorter/ : /more|higher|larger|longer/);
  }
  for (const difficulty of [3,4]) for (const direction of ['more','less']) {
    assert.equal(pack.filter(q => q.direction === direction && q.difficulty === difficulty).length,12);
  }
});

test('Regular deals each new pair, hides figures until the reveal and credits the source on TV', () => {
  const publish = () => {};
  // Pairs whose figures nobody could open again are rested, and never dealt.
  for (const q of pack.filter(row => restedComparisons.includes(row.id))) assert.ok(!comparisons.includes(q), q.id);
  for (const q of pack.filter(row => !restedComparisons.includes(row.id))) {
    const winner = winners[q.id.split('-').slice(2).join('-')];
    assert.ok(winner, q.id);
    const players = new Map(['a','b'].map(id => [id, {id,score:0,wins:0}]));
    const room = {
      mode:'moreless', moreLessDifficulty:'regular', moreLessStyle:'points', game:1, index:0, count:3,
      players, lastSeen:new Map(), liveConnections:new Map([...players.keys()].map(key => [key,{destroyed:false,writableEnded:false}])),
      seen:new Set(comparisons.filter(c => c !== q).map(c => questionHistoryId('moreless:' + c.id))),
    };
    startMoreLess(room, publish);
    const tv = () => publicMoreLess(room, 'host');
    const vote = (key,option) => voteMoreLess(room,key,{action:'vote',game:1,index:0,option},publish);
    assert.equal(tv().id, q.id);
    const option = tv().options.indexOf(winner);
    assert.deepEqual(vote('a', option), [204], q.id);
    for (const view of [tv(), publicMoreLess(room,'b')]) {
      for (const field of ['values','correct','source','indicator','evidence','ownVote']) assert.equal(view[field], undefined);
    }
    assert.deepEqual(vote('b', 1-option), [204]);
    const reveal = tv();
    assert.equal(reveal.options[reveal.correct], winner, q.id);
    assert.deepEqual([...players.values()].map(p => p.score), [100,0]);
    assert.deepEqual(reveal.source, comparisonSource(q.id));
    const html = moreLessView({party:reveal, phase:room.phase, index:0, total:3}, {host:true, escape:String});
    // Only a page somebody opened and found both figures on is credited.
    const page = [comparisonSource(q.id)].flat()[0];
    const credit = page?.includes('whats-on-netflix.com') ? 'What’s on Netflix'
      : page?.includes('theartnewspaper.com') ? 'The Art Newspaper' : credits[q.topic];
    assert.equal(html.includes(' · ' + credit), page !== undefined, q.id);
  }
});
