import assert from 'node:assert/strict';
import {test} from 'node:test';
import {act, createDeck, createGame, publicView} from '../bank-game.js';
import {keepRoom, openKept, sealingKey} from '../room-handover.js';
import {animateBankChange, bankPresentationChange, bankView} from '../public/bank-view.js';

const player = {role:'player', playerId:'p1'};
const host = {role:'host'};
const players = [{id:'p1', name:'Alex'}, {id:'p2', name:'Sam'}];
let serial = 0;
function fixture(prefix = ['clubs-2','hearts-8','spades-5','diamonds-11']) {
  const cards = createDeck({jokerCount:2});
  const deckFactory = () => structuredClone([...prefix.map(id => cards.find(card => card.id === id)),
    ...cards.filter(card => !prefix.includes(card.id))]);
  return {state:createGame({gameId:'presentation-1', players, target:20, jokerCount:2}, {deckFactory}), deckFactory};
}
const command = (state,type,extra={}) => ({gameId:state.gameId,turnId:state.turnId,revision:state.revision,
  actionId:'presentation-' + (++serial),type,...extra});
function move(state,type,extra={},actor=player,options={}) {
  const result = act(state,actor,command(state,type,extra),options);
  assert.equal(result.ok,true,result.error?.message);
  return result.state;
}
const ids = state => publicView(state).turnTrail.map(entry => entry.card.id);
const escape = value => String(value).replace(/[&<>"']/g,char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function html(state,host=true) {
  const bank = publicView(state,host ? null : 'p1');
  return bankView({game:1,phase:state.phase === 'finished' ? 'finished' : 'bank-turn',player:{id:'p1'},night:{queue:[]},bank},
    {host,canControl:true,escape,icons:()=>'',pending:false});
}

test('Bank trail records only exposed cards, accepted directions and zero-point replacement', () => {
  const {state:opening} = fixture();
  assert.deepEqual(ids(opening),['clubs-2']);
  assert.equal(publicView(opening).turnTrail[0].kind,'opening');
  const swapped = move(opening,'replace');
  assert.deepEqual(ids(swapped),['clubs-2','hearts-8']);
  assert.equal(publicView(swapped).turnTrail[1].kind,'replacement');
  assert.equal(swapped.run,0);
  assert.equal(publicView(swapped,'p1').availableActions.includes('bank'),false);
  assert.match(html(swapped,false),/<h1>Higher or lower\?<\/h1>/,'the player cannot bank a replacement');
  assert.doesNotMatch(html(swapped,false),/Bank or keep going\?|data-action="bank-save"/);
  const correct = move(swapped,'predict',{direction:'lower'});
  assert.deepEqual(ids(correct),['clubs-2','hearts-8','spades-5']);
  assert.equal(correct.run,1);
  assert.equal(correct.latestEvent.direction,'lower');
  assert.equal(correct.latestEvent.previousCard.id,'hearts-8');
  assert.deepEqual(publicView(correct).turnTrail.at(-1), {
    kind:'prediction',card:{id:'spades-5',rank:5,suit:'spades',label:'5 of spades'},direction:'lower',outcome:'correct',
  });
  for (const viewer of [null,'p1','p2']) {
    const projection = publicView(correct,viewer);
    assert.doesNotMatch(JSON.stringify(projection), /diamonds-11|"deck"|"cursor"|"receipts"/);
    projection.turnTrail[0].card.rank = 99;
    assert.equal(correct.turnTrail[0].card.rank,2,'the public history is detached');
  }
  assert.deepEqual(ids(opening),['clubs-2'],'successful actions preserve earlier snapshots');
});

test('changing the private next cards cannot change any public Bank history or feedback', () => {
  let first = fixture(['clubs-2','hearts-8','spades-5','diamonds-11']).state;
  let second = fixture(['clubs-2','hearts-8','spades-5','joker-1']).state;
  for (const direction of ['higher','lower']) {
    first = move(first,'predict',{direction});
    second = move(second,'predict',{direction});
    for (const viewer of [null,'p1','p2']) assert.deepEqual(publicView(first,viewer),publicView(second,viewer));
  }
  // Public history is an explicit projection, not a spread of server objects.
  first.turnTrail[0].future = first.deck[3];
  first.turnTrail[0].card.privateNote = 'server-secret';
  assert.doesNotMatch(JSON.stringify(publicView(first)),/future|server-secret|diamonds-11/);
});

test('Bank public trail is the last six known cards with an honest total and resets each turn', () => {
  let {state,deckFactory} = fixture(['clubs-1','clubs-13','clubs-2','clubs-12','clubs-3','clubs-11','clubs-4','clubs-10','clubs-5']);
  for (let index=0;index<8;index++) state = move(state,'predict',{direction:index%2 ? 'lower' : 'higher'});
  const view = publicView(state);
  assert.equal(view.turnTrail.length,6);
  assert.equal(view.trailTotal,9);
  assert.deepEqual(ids(state),['clubs-12','clubs-3','clubs-11','clubs-4','clubs-10','clubs-5']);
  assert.equal(state.run,8);
  assert.match(html(state),/Recent cards this turn/);
  assert.match(html(state),/Last 6 of 9/);
  const banked = move(state,'bank');
  assert.equal(banked.players[0].bank,8);
  assert.deepEqual(ids(banked),ids(state),'banking does not pretend to draw another card');
  const advanced = move(banked,'advance',{},host,{deckFactory});
  assert.equal(advanced.currentPlayerId,'p2');
  assert.deepEqual(ids(advanced),['clubs-1']);
  assert.equal(publicView(advanced).trailTotal,1);
});

test('trail and chosen direction describe wrong, pair, Joker and winning cards without changing outcomes', () => {
  for (const [last,outcome,expectedBank] of [['spades-3','wrong',7],['spades-8','pair',7],['joker-1','joker',0]]) {
    let state = fixture(['clubs-2','hearts-8',last]).state;
    state.players[0].bank = 7;
    state = move(state,'predict',{direction:'higher'});
    state = move(state,'predict',{direction:'higher'});
    assert.equal(state.latestEvent.type,outcome);
    assert.equal(state.latestEvent.direction,'higher');
    assert.equal(state.latestEvent.runLost,1);
    assert.equal(state.players[0].bank,expectedBank);
    assert.equal(state.run,0);
    assert.equal(publicView(state).turnTrail.at(-1).outcome,outcome);
    assert.deepEqual(ids(state),['clubs-2','hearts-8',last]);
    for (const onTv of [true,false]) {
      const label=publicView(state).currentCard.label;
      assert.ok(html(state,onTv).includes('aria-label="8 of hearts to '+label+'"'),'comparison shows only the two exposed cards');
    }
    assert.match(html(state),new RegExp('data-bank-call="'+outcome+'"'));
    assert.match(html(state),new RegExp('data-bank-outcome="'+(outcome==='joker'?'joker':'lost')+'"'));
  }
  let winning = fixture(['clubs-1','clubs-2','clubs-3','clubs-4','clubs-5','clubs-6']).state;
  winning.players[0].bank = 15;
  for (let index=0;index<5;index++) winning = move(winning,'predict',{direction:'higher'});
  assert.equal(winning.phase,'finished');
  assert.equal(winning.run + winning.players[0].bank,20);
  assert.equal(winning.latestEvent.type,'won');
  assert.equal(publicView(winning).turnTrail.at(-1).outcome,'won');
  assert.match(html(winning),/data-bank-outcome="won"/);
  for (const onTv of [true,false]) {
    assert.match(html(winning,onTv),/data-bank-call="won".*aria-label="5 of clubs to 6 of clubs"/,'the winning draw stays visible in the finale');
  }
});

test('rejected actions and retries never append a Bank card or replay an outcome', () => {
  const {state:before} = fixture();
  const requested = command(before,'predict',{direction:'higher'});
  const accepted = act(before,player,requested);
  assert.equal(accepted.ok,true);
  const snapshot = structuredClone(accepted.state);
  const retried = act(accepted.state,player,requested);
  assert.equal(retried.duplicate,true);
  assert.equal(retried.state,accepted.state);
  assert.deepEqual(retried.state,snapshot);
  assert.equal(act(accepted.state,player,{...requested,actionId:'late'}).ok,false);
  assert.equal(act(accepted.state,{role:'player',playerId:'p2'},command(accepted.state,'predict',{direction:'higher'})).ok,false);
  assert.deepEqual(accepted.state,snapshot);
  assert.equal(bankPresentationChange(publicView(snapshot),publicView(retried.state)),null);
});

test('new and pre-trail sealed rooms restore safely and keep the exact next private draw', () => {
  let state = fixture().state;
  state = move(state,'predict',{direction:'higher'});
  const key = sealingKey('bank-presentation-test-seal-key');
  for (const legacy of [false,true]) {
    const saved = structuredClone(state);
    if (legacy) delete saved.turnTrail;
    const room = {code:'123456',host:'private-host-key',bank:saved,players:new Map()};
    const sealed = keepRoom(key,room);
    assert.deepEqual(sealed.skipped,[]);
    const restored = openKept(key,sealed.room,sealed.faces).room.bank;
    assert.deepEqual(publicView(restored),publicView(saved));
    assert.deepEqual(ids(restored),legacy ? ['hearts-8'] : ['clubs-2','hearts-8']);
    assert.doesNotMatch(JSON.stringify(publicView(restored)),/spades-5|diamonds-11|private-host-key/);
    const next = move(restored,'predict',{direction:'lower'});
    assert.equal(next.currentCard.id,'spades-5');
    assert.equal(next.run,2);
    assert.deepEqual(ids(next),legacy ? ['hearts-8','spades-5'] : ['clubs-2','hearts-8','spades-5']);
  }
});

test('Bank presentation is once per accepted revision, quiet on hydration and reduced motion, and non-blocking', () => {
  const {state} = fixture();
  const before = publicView(state);
  const after = publicView(move(state,'predict',{direction:'higher'}));
  assert.equal(bankPresentationChange(null,after),null);
  assert.equal(bankPresentationChange(before,{...after,gameId:'another-match'}),null);
  assert.equal(bankPresentationChange(after,before),null);
  assert.equal(bankPresentationChange(before,{...after,revision:after.revision+1}),null,'a reconnect settles missed revisions silently');
  assert.equal(bankPresentationChange(after,{...after,activeConnected:false,canPass:true}),null);
  assert.deepEqual(bankPresentationChange(before,after),{kind:'correct',cardChanged:true});
  const effects = [];
  const stage = {querySelectorAll(selector) {return [{animate(frames,options) {effects.push({selector,frames,options});}}];}};
  assert.deepEqual(animateBankChange(stage,before,after,{reducedMotion:true}),{kind:'correct',cardChanged:true});
  assert.equal(effects.length,0);
  animateBankChange(stage,before,after,{reducedMotion:false});
  assert.ok(effects.some(effect => effect.selector === '.bank-card img'));
  assert.ok(effects.every(effect => effect.options.duration <= 420),'ordinary play has no long forced wait');
  const count = effects.length;
  animateBankChange(stage,after,after,{reducedMotion:false});
  assert.equal(effects.length,count);
  const markup = html(state,false);
  assert.match(markup,/data-bank-direction="higher"/);
  assert.doesNotMatch(markup,/<button[^>]*disabled/,'motion has no effect on action availability');
});


test('Bank score motion distinguishes securing a run, losing a run and wiping both balances', () => {
  const meterEffects = (before,after) => {
    const fills=[];
    const stage={querySelectorAll(selector){
      return [{animate(frames){
        if(selector.startsWith('[data-bank-fill=')) fills.push([selector,...frames.map(frame=>frame.transform)]);
      }}];
    }};
    animateBankChange(stage,publicView(before),publicView(after),{reducedMotion:false});
    return fills;
  };
  for (const [card,wipe] of [['spades-3',false],['joker-1',true]]) {
    const {state:opening,deckFactory}=fixture(['clubs-2','hearts-8',card]);
    opening.players[0].bank=4;
    const scoring=move(opening,'predict',{direction:'higher'});
    assert.deepEqual(meterEffects(opening,scoring),[['[data-bank-fill="combined"]','scaleX(0.2)','scaleX(0.25)']]);
    const banked=move(scoring,'bank');
    assert.deepEqual(meterEffects(scoring,banked),[['[data-bank-fill="bank"]','scaleX(0.2)','scaleX(0.25)']]);
    const failed=move(scoring,'predict',{direction:'higher'});
    const expected=[['[data-bank-fill="combined"]','scaleX(0.25)',wipe?'scaleX(0)':'scaleX(0.2)']];
    if(wipe) expected.push(['[data-bank-fill="bank"]','scaleX(0.2)','scaleX(0)']);
    assert.deepEqual(meterEffects(scoring,failed),expected);
    const nextTurn=move(failed,'advance',{},host,{deckFactory});
    assert.deepEqual(meterEffects(failed,nextTurn),[],'a fresh turn never transfers the previous player’s money');
  }
});

test('a waiting phone names the active player in capitals, without a stray capital S', () => {
  const {state} = fixture();
  const bank = publicView(state,'p2');
  const markup = bankView({game:1,phase:'bank-turn',player:{id:'p2'},night:{queue:[]},bank},
    {host:false,canControl:true,escape,icons:()=>'',pending:false});
  assert.match(markup,/<p class="bank-eyebrow">ALEX’S TURN<\/p>/);
  assert.doesNotMatch(markup,/Alex’S TURN/);
});
