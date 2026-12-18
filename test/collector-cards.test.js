import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,publicView} from '../main-event-game.js';
import {mainEventView} from '../public/main-event-view.js';
import {SHOWSTOPPERS} from '../public/main-event-roster.js';
import {portraitIds,portraitPath,portraitSvg} from '../public/slam-deck-art.js';
import {STATS,STAT_BUDGET} from '../public/slam-deck-roster.js';

test('Every playable wrestler has a distinct TV and handheld print, six moves and balanced Classic stats', () => {
  const prints=new Set();
  assert.deepEqual(new Set(portraitIds),new Set(SHOWSTOPPERS.map(w=>w.id)));
  for (const w of SHOWSTOPPERS) {
    assert.equal(w.moves.length,6);
    assert.equal(STATS.reduce((sum,key)=>sum+w.stats[key],0),STAT_BUDGET);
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
  assert.equal(prints.size,2*SHOWSTOPPERS.length);
});

test('Sealed packs and unknown IDs cannot leak a portrait through image requests', () => {
  for(const id of ['constructor','__proto__','../foo','hidden']) {
    assert.equal(portraitPath(id),null);
    assert.doesNotMatch(portraitSvg(id),/<image/);
  }
  const game=createGame({gameId:'sealed',players:['A','B','C'].map(id=>({id,name:id})),seed:12345,selection:'pack'});
  for(const id of [null,...game.seatOrder]){
    const mainEvent=publicView(game,id);
    const markup=mainEventView({game:1,mainEvent},{host:!id,now:0});
    assert.doesNotMatch(markup,/\/ink\/|sd-portrait|\.webp/);
    if(!id) assert.match(markup,/Sealed/);
  }
});
