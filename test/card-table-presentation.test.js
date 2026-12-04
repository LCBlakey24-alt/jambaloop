import assert from 'node:assert/strict';
import test from 'node:test';
import * as circuit from '../colour-circuit-game.js';
import * as relic from '../relic-riot-game.js';
import {animateCardTableChange, cardTableRoundLabel, cardTableView} from '../public/card-table-view.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const options = {host:false,canControl:false,escape,icons:()=>''};
const randomInt = max => max - 1;
const roster = Array.from({length:4},(_,index)=>({id:'p'+index,name:['Ada','Bo','Cy','Di'][index]}));
const make = (mode,viewer) => {
  const engine=mode==='relicriot'?relic:circuit;
  const game=engine.createGame({gameId:'view-'+mode,players:roster},{randomInt});
  const id=viewer==='active'?game.currentPlayerId:viewer==='other'?game.players.find(player=>player.id!==game.currentPlayerId).id:undefined;
  return {mode,phase:'card-table',game:1,playerCount:4,playStyle:'individual',player:id?{id}:undefined,
    cardTable:engine.publicView(game,id)};
};
const playButton = html => html.match(/<button\b[^>]*data-action="table-play"[^>]*>/)?.[0];

for (const mode of ['relicriot','colourcircuit']) {
  test(`${mode} keeps the round counter on the handset without repeating the game title`, () => {
    for (const viewer of ['active', 'other']) {
      const state = make(mode, viewer);
      const expected = mode === 'relicriot' ? 'Lap 1' : 'Turn 1 / 400';
      assert.equal(cardTableRoundLabel(state), expected);
      assert.doesNotMatch(cardTableView(state, options), /class="ct-stage-heading"/);
      assert.match(cardTableView(state, {...options, host:true}), /class="ct-stage-heading"/);
      assert.ok(cardTableView(state, {...options, host:true}).includes(expected.toUpperCase()));
    }
  });

  test(`${mode} shows only the public seats on TV and the complete own hand on a phone`,()=>{
    const own=make(mode,'active');
    const phone=cardTableView(own,options);
    assert.equal((phone.match(/data-action="table-select"/g)||[]).length,own.cardTable.hand.length);
    for(const card of own.cardTable.hand)assert.ok(phone.includes(`data-card-id="${escape(card.id)}"`));
    // Even if mistakenly handed an owner projection, the TV renderer must not
    // expose that hand in hidden DOM or show play controls.
    const tv=cardTableView(own,{...options,host:true});
    assert.equal((tv.match(/class="ct-seat(?: |")/g)||[]).length,4);
    assert.doesNotMatch(tv,/data-card-id=|data-action="table-(?:select|play|draw|keep|target|colour)"|Your private cards/);
    for(const card of own.cardTable.hand)assert.ok(!tv.includes(card.id),'unplayed card IDs stay off the TV');
  });

  test(`${mode} lets a waiting player inspect a hand without enabling a play`,()=>{
    const state=make(mode,'other');
    const card=state.cardTable.hand[0];
    const html=cardTableView(state,{...options,selection:{cardId:card.id}});
    assert.match(html,/WAITING FOR YOUR TURN/);
    assert.match(html,new RegExp(escape(card.description).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
    assert.doesNotMatch(html,/data-action="table-(?:play|draw|keep|end|target|colour)"/);
    assert.equal((html.match(/data-action="table-select"/g)||[]).length,state.cardTable.hand.length);
  });
}

test('attack inspection requires a valid rival before committing the card',()=>{
  const state=make('relicriot','active');
  const attack={id:'attack-1',label:'A bright attack',description:'Deal damage.',attack:3,requiresTarget:true};
  state.cardTable.hand=[attack];state.cardTable.legalCardIds=[attack.id];
  const selected={cardId:attack.id};
  assert.match(playButton(cardTableView(state,{...options,selection:selected})),/disabled/);
  assert.match(playButton(cardTableView(state,{...options,selection:{...selected,targetId:'not-a-rival'}})),/disabled/);
  const html=cardTableView(state,{...options,selection:{...selected,targetId:state.cardTable.targetIds[0]}});
  assert.doesNotMatch(playButton(html),/disabled/);
  assert.equal((html.match(/data-action="table-target"/g)||[]).length,3);
  assert.ok(!html.includes(`data-target-id="${state.player.id}"`),'self-target is never offered');
});

test('colour-changing cards need a colour and unavailable cards remain inspectable',()=>{
  const state=make('colourcircuit','active');
  const wild={id:'wild-1',kind:'wild',label:'Prism',description:'Choose the next colour.'};
  state.cardTable.hand=[wild];state.cardTable.legalCardIds=[wild.id];
  const selected={cardId:wild.id};
  const choose=cardTableView(state,{...options,selection:selected});
  assert.equal((choose.match(/data-action="table-colour"/g)||[]).length,4);
  assert.match(playButton(choose),/disabled/);
  assert.match(playButton(cardTableView(state,{...options,selection:{...selected,colour:'unknown'}})),/disabled/);
  assert.doesNotMatch(playButton(cardTableView(state,{...options,selection:{...selected,colour:'teal'}})),/disabled/);
  state.cardTable.legalCardIds=[];
  const unavailable=cardTableView(state,{...options,selection:{...selected,colour:'teal'}});
  assert.match(playButton(unavailable),/disabled/);
  assert.match(unavailable,/This card cannot be played now/);
  assert.doesNotMatch(unavailable,/data-action="table-colour"/);
});

test('pending actions disable all controller buttons, including inspection and colour choice',()=>{
  const state=make('colourcircuit','active');
  state.cardTable.hand=[{id:'wild-1',kind:'wild',label:'Prism',description:'Choose a colour.'}];
  state.cardTable.legalCardIds=['wild-1'];state.cardTable.canDraw=true;
  const html=cardTableView(state,{...options,pending:true,selection:{cardId:'wild-1',colour:'teal'}});
  const buttons=html.match(/<button\b[^>]*>/g);
  assert.ok(buttons.length>=7);
  assert.ok(buttons.every(button=>/\sdisabled(?:\s|>)/.test(button)));
  assert.match(html,/Sending…/);
});

test('names, card text, events and action attributes are escaped',()=>{
  const state=make('colourcircuit','active');
  const bad='<img src=x onerror="alert(1)">';
  state.cardTable.players[0].name=bad;
  state.cardTable.latestEvent={message:bad};
  const card={id:'a" autofocus onfocus="bad',kind:'number',number:3,colour:'coral',label:bad,description:bad};
  state.cardTable.hand=[card];state.cardTable.legalCardIds=[card.id];
  for(const host of [false,true]){
    const html=cardTableView(state,{...options,host,selection:{cardId:card.id}});
    assert.doesNotMatch(html,/<img src=x|" autofocus|onfocus="bad/);
    assert.match(html,/&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/);
  }
});

test('finished cards show authoritative shared results without any playable hand',()=>{
  const state=make('colourcircuit','active');
  state.phase='finished';state.cardTable.phase='finished';state.cardTable.finishReason='turn-limit';
  state.cardTable.winnerIds=['p0','p1'];
  state.cardTable.results=roster.map((player,index)=>({...player,rank:index<2?1:index+1,handCount:index<2?2:index+2}));
  const html=cardTableView(state,options);
  assert.match(html,/A shared victory!/);
  assert.match(html,/Turn limit reached/);
  assert.equal((html.match(/class="is-winner"/g)||[]).length,2);
  assert.doesNotMatch(html,/Your private cards|data-action="table-play"/);
});

test('the last Relic card stays visible after a storm or a passed extra play',()=>{
  const state=make('relicriot','active');
  const card={id:'last-strike',label:'Moonlight Strike',description:'A played attack.',attack:3};
  const played={type:'played',card,message:'Ada played Moonlight Strike.'};
  state.cardTable.log=[played];
  state.cardTable.latestEvent=played;
  const before={...state.cardTable};
  for(const event of [
    {type:'storm',message:'The storm dealt 2 damage to each hero.'},
    {type:'ended',message:'Bo passed the remaining extra play.'},
  ]){
    state.cardTable.latestEvent=event;
    state.cardTable.log=[played,event];
    state.cardTable.revision=before.revision+1;
    const html=cardTableView(state,{...options,host:true});
    assert.match(html,/<div class="ct-centre-card">[\s\S]*?Moonlight Strike/);
    assert.ok(html.includes(escape(event.message)),'the public event still reports the latest event');
    assert.doesNotMatch(html,/alt="The Moonmoss Arena"/,'the played card does not revert to the opening emblem');
    let animations=0;
    assert.equal(animateCardTableChange({querySelector:()=>({animate:()=>animations++})},before,state.cardTable,{reducedMotion:true}),false,
      'a new event with the same played card cannot replay a card cue');
    assert.equal(animations,0);
  }
});

test('hydration, stale revisions and reduced motion never replay card movement',()=>{
  let animations=0;
  const stage={querySelector:()=>({animate:()=>animations++})};
  const before={gameId:'g',revision:2,currentPlayerId:'a',topCard:{id:'card-a'}};
  const after={...before,revision:3,currentPlayerId:'b',topCard:{id:'card-b'}};
  assert.equal(animateCardTableChange(stage,undefined,after,{reducedMotion:false}),false);
  assert.equal(animateCardTableChange(stage,before,before,{reducedMotion:false}),false);
  assert.equal(animateCardTableChange(stage,after,before,{reducedMotion:false}),false);
  assert.equal(animateCardTableChange(stage,before,{...after,gameId:'other'},{reducedMotion:false}),false);
  assert.equal(animateCardTableChange(stage,before,after,{reducedMotion:true}),true,'a genuine play remains an event when movement is reduced');
  assert.equal(animateCardTableChange(stage,before,{...before,revision:3,currentPlayerId:'b'},{reducedMotion:true}),false,
    'drawing, keeping or passing without changing the discard is not a card-play event');
  assert.equal(animations,0);
  assert.equal(animateCardTableChange(stage,before,after,{reducedMotion:false}),true);
  assert.equal(animations,2,'one card movement and one active-seat movement');
  animateCardTableChange(stage,after,after,{reducedMotion:false});
  assert.equal(animations,2,'a repeated server snapshot does not replay them');
});

test('Moonmoss shows settled block, opening protection and health loss on the affected seat and phone',()=>{
  const state=make('relicriot','active');
  const target=state.player.id, other=state.cardTable.players.find(p=>p.id!==target);
  const played={id:'turn-effect',type:'played',playerId:other.id,card:{id:'published-card',type:'rattle',label:'Relic Rattle',attack:3},
    effects:[{playerId:target,damage:1,blocked:1,openingPrevented:1}],message:'A card was played.'};
  state.cardTable.latestEvent=played;
  const tv=cardTableView(state,{...options,host:true});
  const phone=cardTableView(state,options);
  for(const html of [tv,phone])assert.match(html,/data-ct-impact="ward">1 blocked · Opening ward stopped 1 · −1 health/);
  assert.match(tv,/class="ct-relic-origin">[\s\S]*?Played by/);
  assert.match(tv,/data-relic-move="rattle"[\s\S]*?\/card-table\/relic-moves\/rattle\.webp/);
  assert.doesNotMatch(tv,/−3 health/);
  const otherPhone=cardTableView({...state,player:other},options);
  assert.doesNotMatch(otherPhone,/data-ct-impact=/,'a phone only carries its own impact stamp');
  state.cardTable.latestEvent={type:'played',card:{type:'mend',heal:2},effects:[{playerId:target,healed:0}]};
  assert.doesNotMatch(cardTableView(state,options),/data-ct-impact=/,'a capped heal cannot claim to restore health');
});

test('both Circuit screens identify the live colour and route even after a neutral Prism',()=>{
  const state=make('colourcircuit','active');
  state.cardTable.activeColour='violet';state.cardTable.direction=-1;
  state.cardTable.topCard={id:'shown',kind:'wild',label:'Prism'};
  for(const host of [true,false]){
    const html=cardTableView(state,{...options,host});
    assert.match(html,/class="ct-signal-label"><strong>■ Violet<\/strong>\s*<small>Anticlockwise<\/small>/);
    assert.equal(html.includes('data-your-turn'),!host);
  }
});

test('a resolved play drives distinct effects once and reconnect gaps land on the final state',()=>{
  const record=[];
  const sink=label=>({animate:(frames,options)=>record.push({label,frames,options})});
  const stage={querySelector:s=>sink(s),querySelectorAll:()=>[{...sink('ward'),dataset:{ctImpact:'ward'}}]};
  const before={gameId:'g',revision:5,turnId:'t5',currentPlayerId:'p'};
  const first={type:'played',id:'play-A',card:{id:'relic-2'}};
  const second={...first,id:'play-B'};
  const previous={...before,latestEvent:first};
  const play={...previous,revision:6,latestEvent:second};
  assert.equal(animateCardTableChange(stage,previous,play,{reducedMotion:false}),true,'replaying a recycled physical card is a new public play');
  assert.ok(record.some(cue=>cue.label==='ward'));
  assert.ok(record.every(({options})=>options.duration<=350),'film cues never hold the next turn');
  record.length=0;
  assert.equal(animateCardTableChange(stage,before,{...play,revision:9},{reducedMotion:false}),false);
  assert.equal(record.length,0,'a skipped snapshot cannot replay obsolete impacts');
  const old={...before,direction:1,activeColour:'teal',topCard:{id:'t'}};
  const reversed={...old,direction:-1,revision:6,turnId:'t6',latestEvent:{type:'played'},topCard:{id:'r'}};
  animateCardTableChange(stage,old,reversed,{reducedMotion:false});
  assert.ok(record.some(cue=>cue.label==='.ct-signal-dial'));
  assert.ok(record.some(cue=>cue.label.includes('[data-your-turn]')),'a two-seat Reverse visibly gives the same player a fresh turn');
});

test('Relic inspection pairs the real move and its rules with a relevant field note', () => {
  const state = make('relicriot', 'active');
  const table = state.cardTable;
  const me = table.players.find(player => player.id === state.player.id);
  const rival = table.players.find(player => player.id !== me.id);
  me.heroId = 'brass';
  me.hero = {id:'brass', name:'Bramble-8', title:'Brass Gardener'};
  me.shield = 1;
  const card = {id:'private-instance', type:'signature', label:'Hedge Hammer', description:'Deal 3 damage to one rival. If you have no shield, gain 1.', attack:3, shield:1, shieldIfEmpty:true, requiresTarget:true};
  table.hand = [card];
  table.legalCardIds = [card.id];
  table.targetIds = [rival.id];
  const selected = {cardId:card.id, targetId:rival.id};
  const phone = () => cardTableView(state,{...options,selection:selected});
  assert.match(phone(),/data-relic-move="brass"/);
  assert.match(phone(),/data-relic-entry="brass" data-relic-from="move"/);
  assert.ok(phone().includes(card.description));
  assert.match(phone(),/Your hedge is intact/);
  me.shield = 0;
  rival.shield = 2;
  assert.match(phone(),/Their protection takes the hit first/);
  const host = cardTableView(state,{...options,host:true});
  assert.ok(!host.includes(card.id) && !host.includes('relic-moves/brass.webp') && !host.includes('rr-tactic'));
  table.latestEvent = {type:'played',playerId:me.id,card,targetId:rival.id};
  const played = cardTableView(state,{...options,host:true});
  assert.match(played,/hero-poses\/brass-cast\.webp/);
  assert.match(played,/relic-moves\/brass\.webp/);
  assert.ok(!played.includes(card.id));
});
