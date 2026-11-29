import test from 'node:test';
import assert from 'node:assert/strict';
import {teamAssignments} from '../public/team-play.js';
import {scoreShowdownRound, publicShowdownRound, showdownCall, showdownCaptains} from '../public/showdown.js';
import {decodeRoom, encodeRoom} from '../room-handover.js';

const match = (scores, sizes=scores.map(()=>1)) => scores.map((score,id)=>({id,score,size:sizes[id],captain:showdownCaptains[id]}));
const score = (scores, sums, final=false, sizes) => {
  const teams = match(scores,sizes);
  const result = scoreShowdownRound(teams,sums,3,final);
  return {teams,result};
};
test('captains remain fixed across all supported team counts and individual players keep their personal scoring',()=>{
  const players=Array.from({length:9},(_,id)=>['key'+id,{id,name:'Driver '+id}]);
  for (const count of [2,3,4]) {
    const {groups}=teamAssignments(players,'showdown','teams',count);
    assert.deepEqual(groups.map(group=>group.captain),showdownCaptains.slice(0,count));
  }
  assert.deepEqual(teamAssignments(players,'showdown','individual',4).groups,[]);
  assert.ok(teamAssignments(players,'classic','teams',2).groups.every(group=>group.captain===undefined));
});
test('one point per won round uses exact per-member averages, including close fractions and disconnected or missing answers',()=>{
  const small=score([0,0],[1000,1000],false,[3,2]);
  assert.deepEqual(small.teams.map(t=>[t.score,t.roundPoints]), [[0,0],[1,1]]);
  const fractions=score([3,1],[1001,667],false,[3,2]);
  assert.equal(fractions.result.winner,0);
  assert.equal(fractions.result.margin,'narrow');
  assert.equal(score([0,0],[1500,1000],false,[3,2]).result.margin,'tie');
  const empty=score([4,3,0],[0,0,0]);
  assert.deepEqual(empty.teams.map(t=>t.score),[4,3,0]);
  assert.equal(empty.result.margin,'empty');
  assert.equal(score([1,2,3],[200,1000,1000]).result.winner,undefined);
});
test('round commentary follows the actual winning captain and the visible score situation',()=>{
  const cases=[
    {scores:[1,1],sums:[100,96],call:'max-narrow'},
    {scores:[0,0,0],sums:[20,40,100],call:'baz-landslide'},
    {scores:[0,0,0,0],sums:[55,60,65,89],call:'clive-win'},
    {scores:[2,1],sums:[400,900],call:'poppy-comeback'},
    {scores:[3,1],sums:[900,100],call:'max-runaway'},
    {scores:[4,4],sums:[0,500],final:true,call:'poppy-decider'},
    {scores:[4,1],sums:[0,500],final:true,call:'poppy-landslide'},
    {scores:[1,2],sums:[100,100],call:'tie'},
    {scores:[0,0],sums:[0,0],call:'empty'},
  ];
  for(const c of cases){
    const {teams,result}=score(c.scores,c.sums,c.final);
    const room={mode:'showdown',teams,showdownRound:result,game:1,index:3,phase:'reveal'};
    const before={...room,phase:'question',showdownRound:undefined};
    const revealed={...room,showdownRound:publicShowdownRound(room,false)};
    assert.equal(showdownCall(before,revealed),c.call);
    assert.equal(showdownCall(revealed,revealed),undefined);
    const hidden={...room,showdownRound:publicShowdownRound(room,true)};
    assert.ok(!hidden.showdownRound.situation);
    assert.equal(publicShowdownRound({...room,index:4},true),undefined);
    if(result.situation) {
      const checkpoint={...room,phase:'score-break'};
      assert.equal(showdownCall(hidden,{...checkpoint,showdownRound:publicShowdownRound(checkpoint,true)}),c.call);
    }
    const copy=encodeRoom(room);
    assert.deepEqual(copy.skipped,[]);
    assert.deepEqual(decodeRoom(copy.data,copy.images).showdownRound,result);
  }
});

test('the TV reveals tied captains together and awards personal honours after the match standings', async () => {
  const {showdownFrames, frameView} = await import('../public/ceremony.js');
  const teams = match([2,1,2,0]).map((team,id) => ({...team,name:['Ruby','Sapphire','Jade','Amber'][id]}));
  const frames = showdownFrames(teams, [{id:'fast'}]);
  assert.deepEqual(frames.map(frame => frame.rows.map(row => row.rank)), [[],[4],[3],[1,1],[]]);
  const winners = frameView(frames[3], String);
  assert.match(winners, /Shared victory/);
  assert.match(winners, /Captain Max/);
  assert.match(winners, /Captain Baz/);
  assert.match(winners, /2 round wins/);
  assert.deepEqual(frames.at(-1).awards, [{id:'fast'}]);
});
