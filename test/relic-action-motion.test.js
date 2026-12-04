import test from 'node:test';
import assert from 'node:assert/strict';
import {animateCardTableChange} from '../public/card-table-moments.js';

// Mirror a real TV DOM while recording the short-lived WAAPI cels without a wall clock.
function arenaView({phone=false, hidden=false, missingTarget=false, final=false, rail}={}) {
  const records = [];
  const box = {left:10,top:15,width:800,height:400};
  const doc = {hidden,documentElement:{clientHeight:720},createElement:() => element()};
  function element(rect=box) {
    return {
      ownerDocument:doc,children:[],dataset:{},style:{},clientWidth:rect.width,clientHeight:rect.height,
      get childElementCount(){ return this.children.length; },
      setAttribute(k,v){this[k]=v;},getBoundingClientRect(){return rect;},
      append(child){child.parent=this;this.children.push(child);},
      remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);},
      animate(frames,options){const record={node:this,move:this.dataset.move,frames,options};records.push(record);return record;},
    };
  }
  const makeSeat = (id,left,top) => {
    const portrait = element({left,top,width:40,height:40});
    portrait.seated=id;
    return {dataset:{seatId:id},querySelector:()=>portrait};
  };
  const seats = [makeSeat('rival',650,rail??190),makeSeat('third',370,305),makeSeat('caster',70,rail??110)];
  if (missingTarget) seats.shift();
  const arena=element();
  arena.querySelectorAll=()=>seats;
  const stage={
    matches:selector=>!phone && selector==='.ct-tv.ct-relic',
    querySelector:s=>s.includes(final ? '.ct-finale' : '.ct-arena') ? arena : null,
    querySelectorAll:()=>[],
  };
  return {stage,arena,records};
}
const initial={id:'game:event:1',type:'started'};
const before={gameId:'game',revision:0,phase:'playing',currentPlayerId:'caster',turnId:'t1',latestEvent:initial,log:[initial]};
const signature={id:'game:event:2',type:'played',playerId:'caster',targetId:'rival',card:{type:'signature',id:'card1'},
  effects:[{playerId:'rival',damage:2,blocked:1}],eliminatedIds:[]};
function run(view,{events=[signature],hero='lantern',prior=before,settings={},reducedMotion=false}={}) {
  const next={...before,revision:1,currentPlayerId:'third',turnId:'t2',playsRemaining:1,
    players:[{id:'rival',heroId:'cloud'},{id:'caster',heroId:hero},{id:'third',heroId:'spore'}],
    latestEvent:events.at(-1),log:[initial,...events],...settings};
  return animateCardTableChange(view.stage,prior,next,{reducedMotion});
}

test('the four signature cels travel from the acting portrait to the named rival despite the turn changing',()=>{
  for(const hero of ['lantern','brass','cloud','spore']) {
    const view=arenaView();
    assert.equal(run(view,{hero}),true);
    const bolt=view.records.find(r=>r.move===hero);
    assert.match(bolt.frames[0].transform,/^translate\(80px,115px\)/);
    assert.match(bolt.frames.at(-1).transform,/^translate\(660px,195px\)/);
    assert.ok(view.records.some(r=>r.node.seated==='caster'),'the acting hero moves');
    assert.ok(view.records.some(r=>r.node.seated==='rival'),'the target reacts');
    assert.ok(!view.records.some(r=>r.node.seated==='third'),'next player does not take the visual hit');
    assert.equal(view.arena.children[0]['aria-hidden'],'true');
    for(const record of view.records.filter(r=>r.move)) record.onfinish();
    assert.equal(view.arena.childElementCount,0,'effects release their layer after the cue');
  }
});

test('self effects use settled protection, healing and draws and chain only on a granted follow-up',()=>{
  const move={...signature,card:{type:'idea',extraPlays:1},targetId:null,effects:[{playerId:'caster',drawn:1}]};
  const view=arenaView();
  run(view,{events:[move],settings:{currentPlayerId:'caster',turnId:'t1'}});
  assert.deepEqual(view.records.map(r=>r.move).filter(Boolean),['draw','chain']);
  for(const [card,effect,motif] of [['ward',{shieldGained:1},'ward'],['mend',{healed:1},'heal']]) {
    const draw=arenaView();run(draw,{events:[{...move, card:{type:card}, effects:[{playerId:'caster',...effect}]}]});
    assert.deepEqual(draw.records.map(r=>r.move).filter(Boolean),[motif]);
  }
  const capped=arenaView();
  run(capped,{events:[{...move,effects:[]}]});
  assert.equal(capped.records.filter(r=>r.move).length,0,'a full hand and an exhausted chain grant neither effect');
  assert.equal(capped.arena.childElementCount,0);
});

test('a storm and a finished entry cannot hide the preceding strike, simultaneous knockouts or ignore the last revision',()=>{
  const storm={id:'game:event:3',type:'storm',effects:[{playerId:'caster',damage:1},{playerId:'rival',damage:1}],eliminatedIds:['rival','caster']};
  const end={id:'game:event:4',type:'finished'};
  const view=arenaView({final:true});
  run(view,{events:[signature,storm,end],settings:{phase:'finished'}});
  assert.equal(view.records.filter(r=>r.move==='lantern').length,1);
  assert.equal(view.records.filter(r=>r.move==='fallen').length,2);
  assert.equal(view.records.filter(r=>r.move==='storm').length,2);
  const later=arenaView({final:true});
  run(later,{events:[signature,storm,end],prior:{...before,latestEvent:storm},settings:{phase:'finished'}});
  assert.equal(later.records.filter(r=>r.move).length,0);
});

test('a shield-only block has no damage recoil; canceled cels clean up',()=>{
  const view=arenaView();
  run(view,{events:[{...signature,effects:[{playerId:'rival',damage:0,blocked:4}]}]});
  const reaction=view.records.find(r=>r.node.seated==='rival');
  assert.ok(reaction.frames[1].transform.includes('scale'));
  for(const record of view.records.filter(r=>r.move)) record.oncancel();
  assert.equal(view.arena.childElementCount,0);
});

test('phones, hidden TVs, reduced motion, old snapshots and an absent target never show a travelling spell',()=>{
  for (const [setup,opts] of [
    [{phone:true},{}], [{hidden:true},{}], [{},{reducedMotion:true}],
    [{},{settings:{revision:3}}], [{},{settings:{revision:0}}],
    [{},{settings:{gameId:'replacement'}}], [{missingTarget:true},{}],
  ]) {
    const view=arenaView(setup);
    run(view,opts);
    assert.equal(view.records.filter(r=>r.move==='lantern').length,0);
    assert.equal(view.arena.childElementCount,0);
  }
});

test('projectiles between the same outer seats curve inside the board with room for the whole illustrated wake',()=>{
  for (const rail of [28,368]) {
    const view=arenaView({rail});
    run(view,{hero:'brass'});
    const {frames}=view.records.find(r=>r.move==='brass');
    const point=f=>f.transform.match(/translate\(([\d.-]+)px,([\d.-]+)px\)/).slice(1).map(Number);
    const seatY=point(frames[0])[1], crestY=point(frames.find(f=>f.offset===.5))[1];
    assert.ok(rail<100 ? crestY>seatY : crestY<seatY, 'cast inward at this rail');
    // At 720p the rotated wake can reach 71px from the small projectile.
    for (const frame of frames.slice(1,-1)) {
      const [x,y]=point(frame);
      assert.ok(x>=71 && x<=800-71 && y>=71 && y<=400-71,'visible projectile and wake fit');
    }
    assert.equal(frames[1].opacity,0,'the wake is clear of the first portrait before fading in');
    assert.equal(frames.at(-2).opacity,0,'the wake fades before reaching the far rail');
  }
});
