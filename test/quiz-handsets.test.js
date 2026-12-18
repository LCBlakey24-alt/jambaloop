import assert from 'node:assert/strict';
import test from 'node:test';
import {moreLessView} from '../public/more-less-view.js';
import {brainLadderView} from '../public/brain-ladder-view.js';

const view = {host:false,canControl:false,escape:String,icons:()=>''};
function comparison(changes,phase='moreless-reveal',host=false) {
  const party = {type:'moreless',style:'points',options:['Left','Right'],prompt:'Choose',difficulty:1,
    locked:true,ownVote:0,correct:0,unit:'m',values:[50,60],...changes};
  return moreLessView({party,phase,index:0,total:3},{...view,host});
}

test('More or Less reports only the personal outcome after the reveal', () => {
  const locked = comparison({},'moreless-vote');
  assert.match(locked,/Answer locked · A/);
  assert.doesNotMatch(locked,/100 points|50 m|60 m|is-correct/);
  assert.match(comparison({}),/Correct · \+100 points/);
  assert.match(comparison({ownVote:1}),/Incorrect · 0 points/);
  assert.match(comparison({ownVote:undefined}),/No answer · 0 points/);
  assert.doesNotMatch(comparison({},'moreless-reveal',true),/moreless-verdict|moreless-scale|is-selected/);
});

test('Elimination feedback honours a saved miss, shared win and final elimination', () => {
  const result = changes=>comparison({style:'elimination',ownVote:1,...changes});
  assert.match(result({reprieve:true}),/Everyone missed/);
  assert.match(result({sharedFinish:true}),/share the win/);
  assert.match(result({watching:true,sharedFinish:true}),/You’re out/);
  assert.match(result({watching:true,ownVote:undefined}),/Watching/);
  assert.match(result({freeMiss:true,ownVote:undefined}),/free miss used/);
  assert.match(result({ownVote:0,lastRound:true}),/last one standing/);
});

test('Brain Ladder shows progress and the player’s locked letter only on their own phone', () => {
  const state = {phase:'brain-question',index:2,total:5,party:{type:'brain',roster:[],remaining:2,
    ownLives:1,canAnswer:true,answered:true,ownAnswer:3,question:{prompt:'Solve',options:['a','b','c','d']}}};
  const phone = brainLadderView(state,view);
  assert.match(phone,/Answer locked · D/);
  assert.match(phone,/brain-phone-steps/);
  assert.equal((phone.match(/<i class="past"/g)??[]).length,2);
  assert.doesNotMatch(phone,/data-action="brain-answer"/);
  const tv = brainLadderView(state,{...view,host:true});
  assert.doesNotMatch(tv,/brain-phone-steps|is-chosen|Answer locked · D/);
});

test('More or Less uses singular quantities on both screens and preserves measurement symbols', () => {
  for (const host of [false,true]) {
    for (const unit of ['points','hearts','moons','bars','protons','cm','ms']) {
      const reveal = comparison({values:[1,3],unit},'moreless-reveal',host);
      assert.ok(reveal.includes('>1 '+(unit.length===2 ? unit : unit.slice(0,-1))+'</span>'));
      assert.ok(reveal.includes('>3 '+unit+'</span>'));
    }
  }
});

test('More or Less groups statistics without rounding, changing years or showing figures before the reveal', () => {
  const population = {values:[27194286,29651054],unit:'people'};
  for (const host of [true,false]) {
    assert.doesNotMatch(comparison(population,'moreless-vote',host),/27,194,286|29,651,054/);
    const reveal = comparison(population,'moreless-reveal',host);
    assert.match(reveal,/27,194,286 people/);
    assert.match(reveal,/29,651,054 people/);
    assert.match(comparison({values:[2024,2025],unit:'year'},'moreless-reveal',host),/>2024<\/span>/);
    assert.match(comparison({values:[87.6,89.1],unit:'%'},'moreless-reveal',host),/>87.6%<\/span>/);
    assert.match(comparison({values:[1.123456,1.123455],unit:'m'},'moreless-reveal',host),/>1.123456 m<\/span>/);
  }
});

test('More or Less credits the statistical source on the TV reveal only', () => {
  const question = {source:'https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL'};
  assert.match(comparison(question,'moreless-reveal',true),/World Bank/);
  assert.doesNotMatch(comparison(question,'moreless-reveal',true),/https:/);
  assert.doesNotMatch(comparison(question,'moreless-vote',true),/World Bank/);
  assert.doesNotMatch(comparison(question,'moreless-reveal',false),/World Bank/);
});
