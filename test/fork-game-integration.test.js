import assert from 'node:assert/strict';
import test from 'node:test';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {forkSentence} from '../fork-sentence-cards.js';
import {forkSentenceStages, forkSentenceDecks} from '../fork-sentence-cards.js';

async function liveServer(action) {
  const child=spawn(process.execPath,['server.js'],{
    env:{...process.env,PORT:'0',PUBLIC_URL:''},stdio:['ignore','pipe','pipe']
  });
  try {
    const [output]=await Promise.race([
      once(child.stdout,'data'),
      once(child,'exit').then(([code])=>{throw new Error('Server exited '+code);}),
    ]);
    const origin=String(output).match(/http:\/\/localhost:\d+/)?.[0];
    assert.ok(origin,'Server must report a local address');
    const request=async (path,key,data,status=200)=>{
      const res=await fetch(origin+'/api/rooms'+path,{
        method:data===undefined?'GET':'POST',
        headers:{'content-type':'application/json',...(key?{'x-game-key':key}:{})},
        ...(data===undefined?{}:{body:JSON.stringify(data)}),
      });
      const json=res.status===204?undefined:await res.json();
      assert.equal(res.status,status,JSON.stringify(json));
      return json;
    };
    const makeRoom=async (players=4,rounds=5)=>{
      const setup=await request('',undefined,{mode:'tracks',playStyle:'teams',teamCount:2,
        category:'mixed',format:'mixed',count:rounds,seconds:0},201);
      const path='/'+setup.code;
      const keys=[];
      for(let i=0;i<players;i++){
        const joined=await request(path+'/join',undefined,{name:'Guest '+i},201);
        keys.push(joined.key);
      }
      const state=(key=setup.host)=>request(path,key);
      const advance=async(key=setup.host)=>{
        const now=await state();
        return request(path+'/advance',key,{game:now.game,index:now.index,phase:now.phase},204);
      };
      const party=async (key,action,more={},status=204)=>{
        const now=await state(key);
        return request(path+'/party',key,{game:now.game,index:now.index,action,...more},status);
      };
      // The two new prompts are shown one at a time: Track A's, then Track B's.
      const readBoth=async()=>{await advance();await advance();};
      // The game opens on the teams, with time to move seats.
      const begin=async()=>{await advance();assert.equal((await state()).phase,'party-teams');await advance();};
      return {...setup,path,keys,state,advance,readBoth,begin,party};
    };
    await action({request,makeRoom});
  }finally {child.kill();}
}


test('four players rotate the driver, choose one of three cards, and place coherent tracks',async()=>{
  await liveServer(async({makeRoom})=>{
    const room=await makeRoom(4,5);
    const lobby=await room.state();
    assert.deepEqual(lobby.teamPreview.map(group=>group.size),[2,2]);
    await room.begin();
    let host=await room.state();
    assert.equal(host.total,4,'Exactly one trolley round per player');
    assert.equal(host.phase,'party-build');
    assert.equal(host.party.hand,undefined);
    const first=await Promise.all(room.keys.map(key=>room.state(key)));
    const driverIndex=first.findIndex(x=>x.party.driverTurn);
    assert.ok(driverIndex>=0);
    assert.equal(first[driverIndex].party.hand,undefined,'Driver must not see team cards');
    assert.deepEqual(first.map(x=>x.player.team).filter(x=>x!==undefined).sort(),[0,0,1]);
    const byTeam=stageStates=>new Map(stageStates.filter(x=>!x.party.driverTurn)
      .map(x=>[x.player.team,x.party.hand[0]]));
    const firstCards=byTeam(first);
    assert.ok(first.filter(x=>!x.party.driverTurn).every(x=>x.party.hand.length===3));
    for(let i=0;i<room.keys.length;i++) if(i!==driverIndex)
      await room.party(room.keys[i],'card',{step:0,option:0});
    host=await room.state();
    assert.equal(host.phase,'party-placed','each placement is revealed before play moves on');
    assert.equal(host.party.placed,0);
    assert.equal((await room.state(room.keys[(driverIndex+1)%room.keys.length])).party.hand,undefined,'no new hand during the reveal');
    await room.readBoth();
    host=await room.state();
    assert.equal(host.party.step,1);
    assert.equal(host.party.placements[0][0],firstCards.get(0));
    assert.equal(host.party.placements[1][0],firstCards.get(1));
    const second=await Promise.all(room.keys.map(key=>room.state(key)));
    const badCards=byTeam(second);
    for(let i=0;i<room.keys.length;i++) if(i!==driverIndex)
      await room.party(room.keys[i],'card',{step:1,option:0});
    host=await room.state();
    assert.equal(host.phase,'party-placed','each placement is revealed before play moves on');
    assert.equal(host.party.placed,1);
    assert.equal((await room.state(room.keys[(driverIndex+1)%room.keys.length])).party.hand,undefined,'no new hand during the reveal');
    await room.readBoth();
    host=await room.state();
    assert.equal(host.party.step,2);
    assert.equal(host.party.placements[0][1],badCards.get(1));
    assert.equal(host.party.placements[1][1],badCards.get(0));
    const third=await Promise.all(room.keys.map(key=>room.state(key)));
    const finalCards=byTeam(third);
    for(let i=0;i<room.keys.length;i++) if(i!==driverIndex)
      await room.party(room.keys[i],'card',{step:2,option:0});
    host=await room.state();
    assert.equal(host.phase,'party-placed','each placement is revealed before play moves on');
    assert.equal(host.party.placed,2);
    assert.equal((await room.state(room.keys[(driverIndex+1)%room.keys.length])).party.hand,undefined,'no new hand during the reveal');
    await room.readBoth();
    host=await room.state();
    assert.equal(host.phase,'party-judge');
    assert.equal(host.party.placements[0][2],finalCards.get(0));
    assert.equal(host.party.placements[1][2],finalCards.get(1));
    for(const [i,cards] of host.party.placements.entries())
      assert.match(forkSentence(cards,'AB'[i]),/^(?:Track A|Track B): A .+, but its .+, although the .+\.$/);
    const denied=await room.party(room.host,'judge',{track:0},403);
    assert.match(denied.error,/current Trolley Driver/);
    await room.party(room.keys[driverIndex],'judge',{track:0});
    host=await room.state();
    assert.equal(host.phase,'party-reveal');
    assert.equal(host.party.saved,1);
    const scored=await Promise.all(room.keys.map(key=>room.state(key)));
    for(const p of scored) assert.equal(p.player.score,p.player.team===1?100:0);
    await room.advance();
    const next=await Promise.all(room.keys.map(key=>room.state(key)));
    assert.equal(next[0].index,1);
    assert.equal(next.filter(x=>x.party.driverTurn).length,1);
    assert.notEqual(next.findIndex(x=>x.party.driverTurn),driverIndex);
  });
});

test('every player drives once, and the last Driver can win Games Night on earlier points',async()=>{
  await liveServer(async({makeRoom})=>{
    const room=await makeRoom(3,7);
    await room.advance();
    const driven=new Set();
    for(let round=0;round<3;round++){
      assert.equal((await room.state()).phase,'party-teams');
      await room.advance();
      let states=await Promise.all(room.keys.map(key=>room.state(key)));
      assert.equal(states[0].total,3);
      const driver=states.findIndex(x=>x.party.driverTurn);
      assert.ok(driver>=0);
      assert.ok(!driven.has(driver),'Driver must never repeat in a standard game');
      driven.add(driver);
      for(let stage=0;stage<3;stage++){
        states=await Promise.all(room.keys.map(key=>room.state(key)));
        for(let i=0;i<room.keys.length;i++) if(i!==driver)
          await room.party(room.keys[i],'card',{step:stage,option:0});
        assert.equal((await room.state()).phase,'party-placed');
        await room.readBoth();
      }
      assert.equal((await room.state()).phase,'party-judge');
      // Spare the final Driver while they are still playing for a track.
      const finalDriver = states.at(-1);
      const track = finalDriver.party.driverTurn ? 0 : 1 - finalDriver.player.team;
      await room.party(room.keys[driver],'judge',{track});
      assert.equal((await room.state()).phase,'party-reveal');
      await room.advance();
    }
    assert.equal(driven.size,3);
    const finished=await room.state();
    assert.equal(finished.phase,'finished');
    assert.equal(finished.playerCount,3);
    const finalDriver = (await room.state(room.keys.at(-1))).player;
    assert.equal(finalDriver.team, undefined);
    assert.equal(finalDriver.score, 200);
    assert.equal(finished.players[0].id, finalDriver.id);
    assert.deepEqual(finished.night.results[0].winners, [finalDriver.id]);
    assert.deepEqual(finished.night.standings.map(row => row.stars), [3, 2, 1]);
  });
});

test('invalid configuration, too few players, stale choices and premature judging are rejected',async()=>{
  await liveServer(async({request,makeRoom})=>{
    const base={mode:'tracks',category:'mixed',format:'mixed',seconds:0,count:5};
    await request('',undefined,{...base,playStyle:'individual',teamCount:2},400);
    await request('',undefined,{...base,playStyle:'teams',teamCount:3},400);
    await request('',undefined,{...base,playStyle:'teams',teamCount:2,count:10},400);
    const room=await makeRoom(3,3);
    await room.advance();
    const waiting=await room.party(room.keys[0],'card',{step:0,option:1},409);
    assert.match(waiting.error,/not available/,'nobody chooses while the teams are finding their seats');
    await room.advance();
    const state=await Promise.all(room.keys.map(key=>room.state(key)));
    const voters=room.keys.filter((_,i)=>!state[i].party.driverTurn);
    await room.party(voters[0],'card',{step:0,option:1});
    // A vote can be changed until both teams have chosen (owner's Fork rework, 23 December 2026).
    await room.party(voters[0],'card',{step:0,option:2});
    const changed=await room.state(voters[0]);
    assert.deepEqual([changed.party.pick,changed.party.tally,changed.party.submissions],[2,[0,0,1],1]);
    await room.party(voters[0],'card',{step:0,option:9},400);
    const stale=await room.party(voters[1],'card',{step:2,option:0},409);
    assert.match(stale.error,/already ended/);
    const early=await room.party(voters[1],'judge',{track:0},409);
    assert.match(early.error,/not available/);
    const now=await room.state(voters[0]);
    const denied=await request(room.path+'/advance',voters[0],{
      phase:now.phase,game:now.game,index:now.index},403);
    assert.match(denied.error,/TV host/);
    await room.party(voters[1],'card',{step:0,option:0});
    assert.equal((await room.state()).phase,'party-placed');
    await room.readBoth();
    assert.equal((await room.state()).party.step,1);
  });
});

test('After Dark is an adults-only deck for the trolley game: off by default, never mixed with the family deck',async()=>{
  const {afterDarkGood,afterDarkBad,afterDarkScenes,afterDarkStages}=await import('../fork-after-dark.js');
  // Use the assembled server banks so new family packs remain covered by the
  // exact membership and edition-isolation checks below.
  const {familyForkGoodCards,familyForkBadCards}=await import('../fork-game.js');
  const familyGood=new Set(forkSentenceDecks.family.opening);
  const family=new Set(Object.values(forkSentenceDecks.family).flat());
  const adult=new Set(Object.values(forkSentenceDecks.afterDark).flat());
  assert.equal(family.size,2400,'Family has 800 unique cards in each sentence position');
  assert.equal(adult.size,2400,'After Dark has 800 unique cards in each sentence position');
  for(const card of adult) assert.ok(!family.has(card),'After Dark never leaks into Family: '+card);
  assert.equal(afterDarkGood.length,400,'legacy After Dark helpful history remains intact');
  assert.equal(afterDarkBad.length,400,'legacy After Dark nuisance history remains intact');
  for(const card of adult) assert.ok(!family.has(card),'not in the family deck: '+card);
  assert.deepEqual(forkSentenceStages.map(stage=>stage.kind),['opening','continuation','twist']);
  for(const [edition,slots] of Object.entries(forkSentenceDecks)) {
    for(const [kind,cards] of Object.entries(slots)) {
      assert.equal(cards.length,800,edition+' '+kind+' pool size');
      assert.equal(new Set(cards).size,800,edition+' '+kind+' uniqueness');
      for(const card of cards) {
        assert.ok(card.length>=20&&card.length<=190,card);
        if(kind==='continuation') assert.match(card,/^, but its /);
        if(kind==='twist') assert.match(card,/^, although the /);
      }
    }
  }
  assert.equal(afterDarkStages.length,3);
  assert.deepEqual(afterDarkStages.map(stage=>stage.kind),['good','bad','good']);
  assert.ok(afterDarkScenes.length>=15);
  assert.equal(new Set(afterDarkScenes).size,afterDarkScenes.length,'no repeated scenes');
  await liveServer(async({request,makeRoom})=>{
    const base={playStyle:'teams',teamCount:2,category:'mixed',format:'mixed',count:5,seconds:0};
    // Only the trolley game may ask for it, and only with a real boolean.
    await request('',undefined,{...base,mode:'classic',playStyle:'individual',format:'choice',afterDark:true},400);
    await request('',undefined,{...base,mode:'tracks',afterDark:'yes'},400);
    // Family by default.
    const plain=await makeRoom(4,5);
    assert.equal((await plain.state()).afterDark,undefined);
    await plain.begin();
    const hands=[];
    for(const key of plain.keys){const view=await plain.state(key);assert.equal(view.party.afterDark,false);if(view.party.hand)hands.push(...view.party.hand);}
    assert.ok(hands.length>0&&hands.every(card=>familyGood.has(card)&&!adult.has(card)),
      'the family room’s first placement deals family good cards only');
    // Switched on by the host.
    const setup=await request('',undefined,{...base,mode:'tracks',afterDark:true,adultConfirmed:true},201);
    const path='/'+setup.code;const keys=[];
    for(let i=0;i<4;i++)keys.push((await request(path+'/join',undefined,{name:'Adult '+i,adultConfirmed:true},201)).key);
    let now=await request(path,setup.host);
    assert.equal(now.afterDark,true,'the lobby says so');
    for(let i=0;i<2;i++) {
      await request(path+'/advance',setup.host,{game:now.game,index:now.index,phase:now.phase},204);
      now=await request(path,setup.host);
    }
    assert.equal(now.party.afterDark,true);
    assert.ok(afterDarkScenes.includes(now.party.scene));
    const dealt=[];
    for(const key of keys){const view=await request(path,key);if(view.party.hand){dealt.push(...view.party.hand);assert.equal(view.party.stage.title,forkSentenceStages[0].title);}}
    assert.ok(dealt.length>0&&dealt.every(card=>forkSentenceDecks.afterDark.opening.includes(card)),'the first placement deals from the After Dark opening deck');
  });
});

test('After Hours covers Punchline, Fill the Blank, Spot the Bluff, Same Page and Floor Time: opt-in, labelled, never mixed',async()=>{
  const adult=await import('../after-hours.js');
  const {afterHoursModes}=await import('../public/game-config.js');
  assert.deepEqual([...afterHoursModes].sort(),['bluff','cards','debate','dontlook','punchline','samepage','tracks']);
  const pools={punchline:adult.afterHoursPunchlines,cards:adult.afterHoursBlanks,bluff:adult.afterHoursBluffs,samepage:adult.afterHoursSamePage};
  for(const [name,pool] of [...Object.entries(pools),['answer cards',adult.afterHoursCards]]){
    // Deep enough that a group can play many rounds without repeats (content round, 28 November 2026).
    assert.ok(pool.length>=(name==='answer cards'?140:80),name+' size');
    assert.equal(new Set(pool).size,pool.length,name+' has no repeats');
    assert.ok(pool.every(text=>typeof text==='string'&&text.length>=4&&text.length<=170),name+' lengths');
  }
  for(const blank of adult.afterHoursBlanks)assert.equal(blank.split('____').length,2,blank);
  for(const card of adult.afterHoursCards)assert.ok(card.length<=60&&!/[.?!]$/.test(card),card);
  await liveServer(async({request})=>{
    for(const [mode,pool] of Object.entries(pools))for(const afterDark of [false,true]){
      const setup=await request('',undefined,{mode,playStyle:'individual',category:'mixed',format:'mixed',count:3,seconds:0,...(afterDark&&{afterDark,adultConfirmed:true})},201);
      const path='/'+setup.code;const keys=[];
      for(let i=0;i<4;i++)keys.push((await request(path+'/join',undefined,{name:'P'+i,adultConfirmed:afterDark},201)).key);
      let now=await request(path,setup.host);
      assert.equal(now.afterDark,afterDark||undefined,mode+' lobby flag');
      await request(path+'/advance',setup.host,{game:now.game,index:now.index,phase:now.phase,lobbyVersion:now.lobbyVersion},204);
      const views=await Promise.all([setup.host,...keys].map(key=>request(path,key)));
      const prompts=[...new Set(views.map(view=>view.party?.prompt).filter(Boolean))];
      assert.ok(prompts.length>=1,mode+' shows a prompt');
      // Spot the Bluff hides the prompt from the bluffer, so look at everyone who was shown one.
      for(const prompt of prompts)assert.equal(pool.includes(prompt),afterDark,`${mode}: "${prompt}" ${afterDark?'should be':'must not be'} an After Hours prompt`);
      if(mode==='cards'){
        const hands=views.flatMap(view=>view.party?.hand??[]);
        assert.ok(hands.length>0);
        assert.ok(hands.every(card=>adult.afterHoursCards.includes(card)===afterDark),'answer cards match the room’s setting');
      }
    }
  });
});

test('Floor Time After Hours: the host switches it on, the room shows an 18+ debate, and family rooms never do',async()=>{
  const {afterHoursDebates}=await import('../after-hours.js');
  const adultPremises=new Set(afterHoursDebates.map(d=>d.premise));
  await liveServer(async({request})=>{
    for(const afterDark of [false,true]){
      const setup=await request('',undefined,{mode:'debate',category:'mixed',format:'choice',count:1,seconds:0,...(afterDark&&{afterDark,adultConfirmed:true})},201);
      const path='/'+setup.code;const keys=[];
      for(let i=0;i<4;i++)keys.push((await request(path+'/join',undefined,{name:'P'+i,adultConfirmed:afterDark},201)).key);
      let now=await request(path,setup.host);
      assert.equal(now.afterDark,afterDark||undefined,'lobby flag');
      await request(path+'/advance',setup.host,{game:now.game,index:now.index,phase:now.phase,lobbyVersion:now.lobbyVersion},204);
      for(const key of [setup.host,...keys]){
        const view=await request(path,key);
        assert.equal(view.afterDark,afterDark||undefined,'every screen knows it is After Hours, for its 18+ tag');
        assert.equal(adultPremises.has(view.party.scenario.premise),afterDark,`"${view.party.scenario.premise}"`);
      }
    }
  });
});
