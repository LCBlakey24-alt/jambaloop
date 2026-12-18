import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {act,createGame,publicView,roundPending} from '../main-event-game.js';
import {buildStage,mainEventView} from '../public/main-event-view.js';
import {CLEARED,HALL_OF_FAME,SHOWSTOPPERS} from '../public/main-event-roster.js';
import {portraitIds,legendPortraitIds,portraitPath,portraitSvg} from '../public/slam-deck-art.js';
import {STATS,STAT_BUDGET} from '../public/slam-deck-roster.js';

test('Every playable wrestler has a distinct TV and handheld print, six moves and the correct stat budget for its set', () => {
  const prints=new Set();
  assert.deepEqual(new Set(portraitIds),new Set(SHOWSTOPPERS.map(w=>w.id)));
  assert.deepEqual(new Set(legendPortraitIds),new Set(HALL_OF_FAME.map(w=>w.id)));
  assert.equal(CLEARED.length,26);
  for (const w of CLEARED) {
    assert.equal(w.moves.length,6);
    assert.equal(STATS.reduce((sum,key)=>sum+w.stats[key],0),w.set==='hall-of-fame' ? 365 : STAT_BUDGET);
    for (const small of [true,false]) {
      const path=portraitPath(w.id,small);
      const data=readFileSync(new URL('../public'+path,import.meta.url));
      assert.equal(data.toString('ascii',0,4),'RIFF',path);
      assert.equal(data.readUInt32LE(4),data.length-8,path);
      assert.equal(data.toString('ascii',8,12),'WEBP',path);
      prints.add(data.toString('base64'));
    }
    assert.ok(portraitSvg(w.id).includes(portraitPath(w.id,true)));
    assert.doesNotMatch(portraitSvg(w.id,{illustrated:false}),/<image|\.webp/);
  }
  assert.equal(prints.size,2*CLEARED.length);
});

test('Sealed packs and unknown IDs cannot leak a portrait through image requests', () => {
  for(const id of ['constructor','__proto__','../foo','hidden']) {
    assert.equal(portraitPath(id),null);
    assert.doesNotMatch(portraitSvg(id),/<image/);
  }
  const game=createGame({gameId:'sealed',house:{matches:20,unlocked:CLEARED.map(w=>w.id)},players:['A','B','C'].map(id=>({id,name:id})),seed:12345,selection:'pack'});
  for(const id of [null,...game.seatOrder]){
    const mainEvent=publicView(game,id);
    const markup=mainEventView({game:1,mainEvent},{host:!id,now:0});
    assert.doesNotMatch(markup,/\/ink\/|sd-portrait|\.webp/);
    if(!id) assert.match(markup,/Sealed/);
  }
});

test('Hall of Fame brawls replay each attack once and retain the resolved round while the next one opens', () => {
  for (const matchType of ['battle-royal','gauntlet']) {
    const players=['A','B','C'].map(id=>({id,name:id}));
    const house={matches:20,unlocked:CLEARED.map(w=>w.id)};
    let game=createGame({players,seed:4342,gameId:'veterans',house,matchType});
    function play(type,playerId,fields) {
      const actor=playerId ? {role:'player',playerId} : {role:'host'};
      const result=act(game,actor,{gameId:game.gameId,turnId:game.turnId,actionId:'step-'+game.revision,type,...fields});
      assert.ok(result.ok,result.error?.message);
      game=result.state;
    }
    for (const w of HALL_OF_FAME.slice(0,players.length)) play('pick',publicView(game).currentSeatId,{wrestlerId:w.id});
    if (game.phase==='rolloff') play('begin');
    const before=new Map(publicView(game).players.map(p=>[p.id,p]));
    const attackers=roundPending(game);
    for (const id of attackers) play('attack',id,{targetId:publicView(game,id).me.targets[0],moveId:'basic-1'});
    const view=publicView(game);
    const stage=buildStage(view,before,view.lastTurn.events);
    assert.equal(view.round,2);
    assert.equal(stage.turns.length,attackers.length);
    assert.ok(stage.turns.every(t=>t.n===1));
    for (const id of attackers) {
      const fighter=HALL_OF_FAME.find(w=>w.id===before.get(id).wrestlerId);
      assert.ok(stage.captions.some(c=>c.kicker.startsWith('Round 1 · '+fighter.name+' · ')),fighter.name);
    }
  }
});
