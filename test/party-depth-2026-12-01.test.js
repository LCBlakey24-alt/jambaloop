import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {familyPartyDepthDebates, familyPartyDepthForkGood, familyPartyDepthForkBad} from '../family-party-depth-2026-12-01.js';
import {adultDebateDepth3, afterHoursDepth3ForkGood, afterHoursDepth3ForkBad} from '../after-hours-depth-2026-12-01d.js';
import {debateScenarios} from '../debate-scenarios.js';
import {afterHoursDebates} from '../after-hours.js';
import {drawDebateScenario} from '../debate.js';
import {familyForkGoodCards, familyForkBadCards, startForkRound, advanceFork, publicFork} from '../fork-game.js';
import {afterDarkGood, afterDarkBad} from '../fork-after-dark.js';
import {forkSentenceDecks, forkSentenceStages} from '../fork-sentence-cards.js';
import {questionHistoryId} from '../public/question-history.js';
import {textSafetyIssue} from '../content-safety.js';

const editions = [
  {name:'Family', afterDark:false, scenes:debateScenarios, addedScenes:familyPartyDepthDebates, beforeScenes:158,
    good:familyForkGoodCards, bad:familyForkBadCards, addedGood:familyPartyDepthForkGood, addedBad:familyPartyDepthForkBad,
    beforeGood:191, beforeBad:161, sizes:[42,9,39],
    hashes:['2ecf6828336ab599da5327fe63c6e4e5c8579364616de8c29a3cb9fd05af1112',
      '982161a5697ad22980b3aedb4469500c62914ae0f9a9e135eccbe869ed1afe58',
      '39b2f98ee2ad92b351062bde17098722b2b20ec9958953a052bcd6f4b419920b']},
  {name:'After Hours', afterDark:true, scenes:afterHoursDebates, addedScenes:adultDebateDepth3, beforeScenes:156,
    good:afterDarkGood, bad:afterDarkBad, addedGood:afterHoursDepth3ForkGood, addedBad:afterHoursDepth3ForkBad,
    beforeGood:190, beforeBad:157, sizes:[44,10,43],
    hashes:['95964ed598277063a96b1cd33a9f6d000492593c921544c21a03ea6dfa8d42c6',
      'd9b82b00f5d3a3c78d1643b17b601d0a0eab9ae8edc363c8279d2bf21705eb47',
      'ef0cdcaae2a2b09408c89b76d8f1d89883973411640cfff9b62d49f771f2d6b2']},
];
const historyIds = scenes => scenes.flatMap(scene => scene.choices.flatMap((_, left) =>
  scene.choices.slice(left + 1).map((__, offset) => questionHistoryId('debate:pair:' + scene.id + ':' + left + '-' + (left + 1 + offset)))));

for (const edition of editions) {
  test(edition.name + ' reaches 200 scenes and 200 cards of each kind without rewriting existing history', () => {
    assert.deepEqual([edition.addedScenes.length,edition.addedGood.length,edition.addedBad.length],edition.sizes);
    for (const [index,[bank,added,before]] of [
      [edition.scenes,edition.addedScenes,edition.beforeScenes],
      [edition.good,edition.addedGood,edition.beforeGood],
      [edition.bad,edition.addedBad,edition.beforeBad],
    ].entries()) {
      // Later packs append after these, so the 1 December total is a floor and a position.
      assert.ok(bank.length >= 200);
      assert.equal(before + added.length,200);
      assert.deepEqual(bank.slice(before,200),[...added],'the additions enter their live bank exactly once');
      assert.equal(createHash('sha256').update(JSON.stringify(bank.slice(0,before))).digest('hex'),edition.hashes[index],
        'all earlier text, IDs and choice positions stay byte-for-byte unchanged');
    }
  });

  test(edition.name + ' new scenes fit their controls and stay original opinion prompts', () => {
    for (const scene of edition.addedScenes) {
      assert.ok(Object.isFrozen(scene) && Object.isFrozen(scene.choices));
      assert.equal(scene.choices.length,2,'each authored scene adds one matchup, not a claimed set of extra prompts');
      assert.ok(scene.premise.length >= 30 && scene.premise.length <= 120,scene.id);
      assert.match(scene.premise,/\?$/);
      assert.equal(scene.id.startsWith('ah-'),edition.afterDark);
      for (const choice of scene.choices) assert.ok(choice.length > 0 && choice.length <= 44,choice);
      for (const text of [scene.premise,...scene.choices]) {
        assert.equal(text,text.trim());
        assert.equal(textSafetyIssue(text,{family:!edition.afterDark}),undefined,text);
        assert.doesNotMatch(text,/trending|viral|everyone agrees|most popular/i);
      }
    }
    for (const card of [...edition.addedGood,...edition.addedBad]) {
      assert.ok(card.length <= 64,card);
      assert.match(card,/^(?:a|an|the|your) /,'a complete mid-sentence noun phrase');
      assert.equal(textSafetyIssue(card,{family:!edition.afterDark}),undefined,card);
    }
  });

  test(edition.name + ' returning players draw every new debate before any old matchup recycles', () => {
    const wanted = new Set(edition.addedScenes.map(scene => scene.id));
    // Everything outside this batch has been played, including scenes later batches append after it.
    const seen = new Set(historyIds(edition.scenes.filter(scene => !wanted.has(scene.id))));
    const reached = new Set();
    let played;
    for (let index = 0; index < wanted.size; index++) {
      if (index % 12 === 0) played = new Set();
      const scene = drawDebateScenario(seen,played,edition.afterDark);
      assert.ok(wanted.has(scene.id),'the unseen addition takes priority over an old matchup');
      assert.ok(!reached.has(scene.id),'the new scene is not repeated');
      reached.add(scene.id);
    }
    assert.deepEqual(reached,wanted);
  });

  test(edition.name + ' live Fork uses its own three sentence stages and private hands', () => {
    const keys = ['one','two','three','four'];
    const room = {mode:'tracks',afterDark:edition.afterDark,game:1,index:0,count:1,host:'tv',phase:'lobby',
      players:new Map(keys.map((key,index) => [key,{id:'p'+index,name:'Player '+index,score:0,wins:0}])),
      lastSeen:new Map(keys.map(key => [key,Date.now()])),liveConnections:new Map(),teams:[{id:0},{id:1}]};
    const own = forkSentenceDecks[edition.afterDark ? 'afterDark' : 'family'];
    const other = forkSentenceDecks[edition.afterDark ? 'family' : 'afterDark'];
    try {
      startForkRound(room,() => {});
      advanceFork(room,() => {}); // the teams first
      for (let step=0; step<forkSentenceStages.length; step++) {
        const kind=forkSentenceStages[step].kind;
        assert.equal(room.party.step,step);
        for (const card of room.party.hands.flat()) {
          assert.ok(own[kind].includes(card),'the correct edition and sentence stage are dealt');
          assert.ok(!Object.values(other).some(bank=>bank.includes(card)),'no edition crossover');
        }
        assert.equal(publicFork(room,room.host).hand,undefined);
        assert.equal(publicFork(room,room.party.driverKey).hand,undefined);
        for (const [key,player] of room.players) {
          if (key === room.party.driverKey) continue;
          assert.deepEqual(publicFork(room,key).hand,room.party.hands[player.team]);
          const wire=JSON.stringify(publicFork(room,key));
          for (const card of room.party.hands[1-player.team]) assert.ok(!wire.includes(card),'rival hand stays private');
        }
        if(step<2)for(let press=0;press<3;press++)advanceFork(room,() => {}); // close the vote, then one prompt at a time
      }
    } finally {clearTimeout(room.forkTimer);}
  });
}
