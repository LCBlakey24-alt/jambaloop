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
  // Relic Riot opens with a pick; these screens are about the dealt game, so its characters are dealt at random.
  const game=engine.createGame({gameId:'view-'+mode,players:roster,...(mode==='relicriot'&&{pick:false})},{randomInt});
  const id=viewer==='active'?game.currentPlayerId:viewer==='other'?game.players.find(player=>player.id!==game.currentPlayerId).id:undefined;
  return {mode,phase:'card-table',game:1,playerCount:4,playStyle:'individual',player:id?{id}:undefined,
    cardTable:engine.publicView(game,id)};
};
const playButton = html => html.match(/<button\b[^>]*data-action="table-play"[^>]*>/)?.[0];

for (const mode of ['relicriot','colourcircuit']) {
  test(`${mode} keeps the round counter on the handset without repeating the game title`, () => {
    for (const viewer of ['active', 'other']) {
      const state = make(mode, viewer);
      const expected = mode === 'relicriot' ? 'Lap 1' : 'Turn 1';
      assert.equal(cardTableRoundLabel(state), expected);
      assert.doesNotMatch(cardTableView(state, options), /class="ct-stage-heading"/);
      assert.match(cardTableView(state, {...options, host:true}), /class="ct-stage-heading"/);
      assert.ok(cardTableView(state, {...options, host:true}).includes(expected.toUpperCase()));
    }
  });

  if (mode === 'colourcircuit') test('colourcircuit names the turn limit only in the last 20 turns', () => {
    const state = make(mode, 'active');
    assert.equal(cardTableRoundLabel({...state, cardTable:{...state.cardTable, turnNumber:2}}), 'Turn 2');
    assert.equal(cardTableRoundLabel({...state, cardTable:{...state.cardTable, turnNumber:380}}), 'Turn 380');
    assert.equal(cardTableRoundLabel({...state, cardTable:{...state.cardTable, turnNumber:381}}), 'Turn 381 / 400');
    assert.equal(cardTableRoundLabel({...state, cardTable:{...state.cardTable, phase:'finished'}}), 'Final result');
  });

  test(`${mode} shows only the public seats on TV and the complete own hand on a phone`,()=>{
    const own=make(mode,'active');
    const phone=cardTableView(own,options);
    assert.equal((phone.match(/data-action="table-select"/g)||[]).length,own.cardTable.hand.length);
    for(const card of own.cardTable.hand)assert.ok(phone.includes(`data-card-id="${escape(card.id)}"`));
    // Even if mistakenly handed an owner projection, the TV renderer must not
    // expose that hand in hidden DOM or show play controls.
    // Relic Riot's seat-card layout is the host's "Fights on the TV: Off" choice since 16 December 2026; the fights
    // layout (the default) is checked here for the same privacy and in test/relic-riot-fights.test.js.
    const tv=cardTableView(mode==='relicriot'?{...own,relicFights:false}:own,{...options,host:true});
    const seatClass=mode==='relicriot'?'rr-seat':'ct-seat';
    assert.equal((tv.match(new RegExp(`class="${seatClass}(?: |")`,'g'))||[]).length,4);
    const screens=mode==='relicriot'?[tv,cardTableView(own,{...options,host:true})]:[tv];
    if(mode==='relicriot')assert.equal((screens[1].match(/class="rr-fight-static-plate[^"]*" data-seat-id=/g)||[]).length,4);
    for(const html of screens){
      assert.doesNotMatch(html,/data-card-id=|data-action="table-(?:select|play|draw|keep|target|colour)"|Your private cards/);
      for(const card of own.cardTable.hand)assert.ok(!html.includes(card.id),'unplayed card IDs stay off the TV');
    }
  });

  test(`${mode} lets a waiting player inspect a hand without enabling a play`,()=>{
    const state=make(mode,'other');
    const card=state.cardTable.hand[0];
    const html=cardTableView(state,{...options,selection:{cardId:card.id}});
    assert.match(html,/WAITING FOR YOUR TURN/);
    assert.match(html,new RegExp(escape(card.description).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
    assert.doesNotMatch(html,/data-action="table-(?:play|draw|keep|end|target|colour)"/);
    // Relic Riot shows the card being read on its own, with one way back to the whole hand.
    if(mode==='relicriot')assert.equal((html.match(/data-action="table-back"/g)||[]).length,1);
    else assert.equal((html.match(/data-action="table-select"/g)||[]).length,state.cardTable.hand.length);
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
  // The seat-card layout (fights off). The fights layout shows the storm card itself after a storm.
  const state={...make('relicriot','active'),relicFights:false};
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
    assert.match(html,/<div class="rr-last-card">[\s\S]*?Moonlight Strike/);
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
  // The seat-card layout (fights off); with fights on, the arena shows the same badges (test/relic-riot-fights.test.js).
  const state={...make('relicriot','active'),relicFights:false};
  const target=state.player.id, other=state.cardTable.players.find(p=>p.id!==target);
  const played={id:'turn-effect',type:'played',playerId:other.id,card:{id:'published-card',key:'rattle',label:'Relic Rattle',icons:{hit:3}},
    effects:[{playerId:target,hit:3,damage:1,blocked:1,openingPrevented:1}],message:'A card was played.'};
  state.cardTable.latestEvent=played;state.cardTable.log=[played];
  const tv=cardTableView(state,{...options,host:true});
  const phone=cardTableView(state,options);
  const seatHtml=tv.match(new RegExp(`<article class="rr-seat[^"]*" data-seat-id="${target}"[\\s\\S]*?</article>`))[0];
  assert.match(seatHtml,/◇ −1/);assert.match(seatHtml,/♥ −1/);assert.match(seatHtml,/SAFE 1/);
  assert.doesNotMatch(tv,/−3/,'the TV never shows the printed number as health lost');
  assert.match(phone,/data-rr-impact="hit"[^>]*>Your shield blocked 1 · First-lap protection stopped 1 · You lost 1 health/);
  assert.match(tv,/<div class="rr-last-card">[\s\S]*?Relic Rattle/);
  const otherPhone=cardTableView({...state,player:{id:other.id},cardTable:{...state.cardTable,hand:[]}},options);
  assert.doesNotMatch(otherPhone,/data-rr-impact=/,'a phone only carries its own impact strip');
  state.cardTable.latestEvent={type:'played',card:{key:'mend',label:'Campfire Snack',icons:{heal:2}},effects:[{playerId:target,healed:0}]};
  assert.doesNotMatch(cardTableView(state,options),/data-rr-impact=/,'a capped heal cannot claim to restore health');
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

test('Relic Riot portraits inside pick and target buttons keep their colours (the site inverts icons in buttons)', async () => {
  const {readFile} = await import('node:fs/promises');
  const site = await readFile(new URL('../public/style.css', import.meta.url), 'utf8');
  const relicCss = await readFile(new URL('../public/relic-riot.css', import.meta.url), 'utf8');
  assert.match(site, /button img[^{]*\{[^}]*filter:invert\(1\)/, 'the site-wide rule this guards against');
  assert.match(relicCss, /\.rr-stage button \.rr-portrait \{filter:none\}/);
  assert.match(cardTableView(make('relicriot', 'active'), options), /<button[^>]*class="rr-hand-card|class="rr-portrait"/);
});

test('the Relic Riot pick shows wishes, never locks a tile, and offers Surprise me', () => {
  let game = relic.createGame({gameId:'pick-view', players:roster, mode:'teams'}, {randomInt});
  const pick = (playerId, characterId) => {
    const result = relic.act(game, {role:'player', playerId}, {gameId:game.gameId, turnId:game.turnId, revision:game.revision,
      actionId:'pick-' + playerId + characterId, type:'pick', characterId}, {randomInt});
    assert.equal(result.ok, true, result.message);
    game = result.state;
  };
  pick('p0', 'cloud');
  pick('p1', 'cloud');
  const view = id => ({mode:'relicriot', phase:'card-table', game:1, playerCount:4, playStyle:'individual', player:id ? {id} : undefined,
    cardTable:{...relic.publicView(game, id), canDeal:false}});
  const mine = cardTableView(view('p1'), options);
  const tiles = mine.match(/<button\b[^>]*class="rr-pick[^"]*"[^>]*>/g);
  assert.equal(tiles.length, 12, 'all twelve characters');
  assert.ok(tiles.every(tile => !/\sdisabled/.test(tile)), 'a wanted character can still be asked for: the deal settles clashes');
  assert.ok(tiles.every(tile => /aria-pressed="(true|false)"/.test(tile)));
  assert.match(mine, /class="rr-pick is-mine is-taken is-clash"[^>]*data-character-id="cloud"[^>]*aria-pressed="true"/);
  assert.match(mine, /YOU \+ Ada/);
  assert.match(mine, /You asked for Nimbus Nell/);
  assert.match(mine, /class="rr-surprise" data-action="table-pick" data-character-id="" aria-pressed="false"/);
  assert.match(mine, /Good at:/);
  const waiting = cardTableView(view('p2'), options);
  assert.match(waiting, /Ada \+ Bo/, 'everyone sees who has asked for whom');
  assert.match(waiting, /2 of 4 have chosen · waiting for Cy, Di/);
  assert.match(waiting, /2 asked · 2 places/, 'the Heroes side counts its wishes');
  const tv = cardTableView(view(undefined), {...options, host:true});
  assert.doesNotMatch(tv, /data-action="table-pick"/, 'only phones choose');
  pick('p2', null);
  assert.match(cardTableView(view('p2'), options), /class="rr-surprise" data-action="table-pick" data-character-id="" aria-pressed="true"/);
});

test('the Relic Riot TV and phone say when the storm begins, how hard it hits and when it next gets stronger', () => {
  const players = count => Array.from({length:count}, (_, index) => ({id:'p' + index, name:'Player ' + (index + 1)}));
  const screen = (game, host) => cardTableView({mode:'relicriot', phase:'card-table', game:1, playerCount:game.players.length,
    player:host ? undefined : {id:game.currentPlayerId}, cardTable:relic.publicView(game, host ? undefined : game.currentPlayerId)}, {...options, host});
  const eight = relic.createGame({gameId:'storm-8', players:players(8), pick:false}, {randomInt});
  assert.ok(screen(eight, true).includes('Storm begins at lap 6: 1 damage, rising every 3 laps'));
  const twelve = relic.createGame({gameId:'storm-12', mode:'teams', players:players(12), pick:false}, {randomInt});
  assert.ok(screen(twelve, true).includes('Storm begins at lap 3: 2 damage, rising by 2 every 2 laps'));
  // Once the storm is on, the phone's lap note gives this lap's damage and the lap it next rises.
  eight.round = 7;
  assert.ok(screen(eight, false).includes('Lap 7 · STORM · 1 damage to everyone each lap · 2 from lap 9'));
  eight.round = 9;
  assert.ok(screen(eight, true).includes('STORM · 2 damage to everyone each lap · 3 from lap 12'));
});

test('Moonmoss art: twelve portraits share the print style and available card illustrations match their real keys', async () => {
  const {readFileSync, existsSync} = await import('node:fs');
  const {paintedHeroes, castingHeroes, movePrint} = await import('../public/relic-riot-view.js');
  assert.deepEqual([...paintedHeroes].sort(), relic.CHARACTERS.map(hero => hero.id).sort());
  assert.deepEqual([...castingHeroes].sort(), ['brass', 'cloud', 'lantern', 'spore']);
  // The seat-card layout (fights off) carries the portraits; the fights arena draws the same art on its figures.
  const state = {...make('relicriot', 'active'), relicFights:false};
  const table = state.cardTable;
  const [first, second] = table.players;
  first.hero = {...first.hero, id:'lantern', name:'Luma Reed'};
  second.hero = {...second.hero, id:'troll', name:'Grumble Gus'};
  const tv = cardTableView(state, {...options, host:true});
  assert.match(tv, /class="rr-portrait rr-painted"[^>]*src="\/card-table\/(hero-poses\/)?lantern(-cast)?-small\.webp"/, 'a painted hero uses its Moonmoss portrait');
  assert.match(tv, /class="rr-portrait rr-painted"[^>]*src="\/card-table\/troll-small\.webp"/, 'the troll uses the same illustrated portrait family');
  for (const character of relic.CHARACTERS) {
    first.hero = character;
    const html = cardTableView({...state, cardTable:{...table, currentPlayerId:first.id}}, {...options, host:true});
    const path = castingHeroes.has(character.id) ? 'hero-poses/'+character.id+'-cast' : character.id;
    assert.ok(html.includes('src="/card-table/'+path+'-small.webp"'), character.id+' active portrait exists');
  }
  first.hero = {...first.hero, id:'lantern', name:'Luma Reed'};
  assert.match(tv, /class="rr-deck-back" src="\/card-table\/moonmoss-deck-back\.webp"/, 'the empty arena shows the Moonmoss deck back');
  // The TV's last play: an illustrated card shows its print, an undrawn card stays the plain icon card.
  const playedBy = (key, label) => {
    const event = {id:'e-' + key, type:'played', playerId:first.id, card:{id:'c-' + key, key, label, icons:{hit:2}}, effects:[]};
    return cardTableView({...state, cardTable:{...table, latestEvent:event, log:[event]}}, {...options, host:true});
  };
  assert.match(playedBy('lunge', 'Lantern Lunge'), /rr-card-printed[\s\S]*?\/card-table\/relic-moves\/lantern-small\.webp/);
  assert.match(playedBy('rattle', 'Relic Rattle'), /\/card-table\/relic-moves\/rattle-small\.webp/);
  assert.doesNotMatch(playedBy('bash', 'Shield Bash'), /relic-moves|rr-card-printed/);
  assert.doesNotMatch(playedBy('toll', 'Troll Toll'), /relic-moves|rr-card-printed/);
  // The private hand stays icon-first; the chosen card carries the print on the owner's phone only.
  table.hand = [{id:'h1', key:'ward', label:'Pocket Ward', description:'Gain 2 shield.', icons:{shield:2}}];
  table.legalCardIds = ['h1'];
  assert.doesNotMatch(cardTableView(state, options), /relic-moves/);
  assert.match(cardTableView(state, {...options, selection:{cardId:'h1'}}), /\/card-table\/relic-moves\/ward-small\.webp/);
  for (const key of ['rattle', 'jab', 'ward', 'mend', 'idea', 'lunge', 'hammer', 'cushion', 'pounce']) {
    const print = movePrint({key});
    for (const suffix of ['', '-small']) assert.ok(existsSync(new URL(`../public/card-table/relic-moves/${print}${suffix}.webp`, import.meta.url)), key + suffix);
  }
  for (const hero of paintedHeroes) for (const path of [hero, ...(castingHeroes.has(hero) ? ['hero-poses/' + hero + '-cast'] : [])]) for (const suffix of ['', '-small']) {
    const bytes = readFileSync(new URL(`../public/card-table/${path}${suffix}.webp`, import.meta.url));
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', path + suffix);
    assert.ok(bytes.length <= (suffix ? 12 : 72) * 1024, path + suffix + ' stays phone-sized');
  }
  for (const key of ['bash', 'swipe', 'flash', 'marsh', 'trellis', 'greenhouse']) assert.equal(movePrint({key}), undefined, key + ' has no drawing yet');
});
