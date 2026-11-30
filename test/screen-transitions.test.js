import assert from 'node:assert/strict';
import test from 'node:test';
import {createScreenTransitions, gameScreenKey, homeScreenKey} from '../public/screen-transitions.js';

const quiz = {code:'123456', game:1, mode:'classic', phase:'question', index:0,
  questionVersion:0, question:{historyId:'fact-1', prompt:'A private prompt', options:['A', 'B']}};

test('ordinary live publications do not become new screen entrances', () => {
  assert.equal(gameScreenKey(quiz), gameScreenKey({...quiz, revision:90, now:1200,
    connected:3, answered:2, selection:1, earned:100, ends:9999,
    players:[{id:'p1', score:300}], player:{id:'p1', score:300}}));
  assert.notEqual(gameScreenKey(quiz), gameScreenKey({...quiz, phase:'reveal'}));
  assert.notEqual(gameScreenKey(quiz), gameScreenKey({...quiz, index:1}));
  assert.notEqual(gameScreenKey(quiz), gameScreenKey({...quiz, game:2}));
});

test('a refreshed Board question enters without replaying the board turn', () => {
  const board = {...quiz, mode:'board'};
  assert.notEqual(gameScreenKey(board), gameScreenKey({...board, questionVersion:1}));
  assert.equal(gameScreenKey(board), gameScreenKey({...board, removedOptions:[1, 3],
    teams:[{score:200, armed:{points:true}}], motion:{die:6}}));
});

test('Bank follows physical card/turn identity, never the action acknowledgement revision', () => {
  const card = {code:'123456', game:1, mode:'bank', phase:'bank-turn', index:0,
    bank:{gameId:'b1', turnId:'t1', phase:'opening', currentCard:{id:'clubs-3'}, revision:0}};
  assert.equal(gameScreenKey(card), gameScreenKey({...card,
    bank:{...card.bank, revision:3, activeConnected:false, canPass:true}}));
  for (const change of [{currentCard:{id:'hearts-4'}}, {turnId:'t2'}, {phase:'playing'}, {gameId:'b2'}]) {
    assert.notEqual(gameScreenKey(card), gameScreenKey({...card, bank:{...card.bank, ...change}}));
  }
});

test('Quiz Race phone question changes animate while the TV and other racers stay steady', () => {
  const race = {code:'123456', game:1, mode:'quizrace', phase:'race', index:0,
    race:{own:{question:{id:1, prompt:'A private phone question'}}, racers:[{distance:20}]}};
  const next = {...race, race:{...race.race, own:{question:{id:2}}}};
  assert.notEqual(gameScreenKey(race), gameScreenKey(next));
  assert.equal(gameScreenKey(race, {host:true}), gameScreenKey(next, {host:true}));
  assert.equal(gameScreenKey(race), gameScreenKey({...race, race:{...race.race, racers:[{distance:50}]}}));
  const receipt = {...race, race:{own:{feedback:{at:1234, outcome:'correct'}}}};
  assert.notEqual(gameScreenKey(race), gameScreenKey(receipt));
  assert.equal(gameScreenKey(receipt), gameScreenKey({...receipt, revision:88}));
});

test('card tables keep their stage steady through draws, choices and turn changes', () => {
  const room = {code:'123456',game:1,mode:'colourcircuit',phase:'card-table',index:0,
    cardTable:{gameId:'table-1',phase:'playing',turnId:'turn-1',revision:0,hand:[{id:'private-card'}]}};
  const next = {...room,index:5,cardTable:{...room.cardTable,turnId:'turn-6',revision:9,
    hand:[{id:'different-private-card'}],topCard:{id:'public-discard'}}};
  assert.equal(gameScreenKey(room),gameScreenKey(next));
  assert.equal(gameScreenKey(room,{host:true}),gameScreenKey(next,{host:true}));
  assert.doesNotMatch(gameScreenKey(room),/private-card|turn-1/);
  assert.notEqual(gameScreenKey(room),gameScreenKey({...room,phase:'finished',cardTable:{...room.cardTable,phase:'finished'}}));
  assert.notEqual(gameScreenKey(room),gameScreenKey({...room,cardTable:{...room.cardTable,gameId:'table-2'}}));
});

test('Punchline spotlights move only the TV while results follow their released step', () => {
  const room = {code:'123456', game:1, mode:'punchline', phase:'party-vote', index:0,
    party:{type:'punchline', show:{enabled:true, focus:0, revealed:0, version:1}, votedCount:0}};
  const next = {...room, party:{...room.party, show:{...room.party.show, focus:1, version:2}}};
  assert.notEqual(gameScreenKey(room, {host:true}), gameScreenKey(next, {host:true}));
  assert.equal(gameScreenKey(room), gameScreenKey(next), 'The phone ballot stays steady');
  const gallery = {...room, party:{...room.party, show:{...room.party.show, gallery:true}}};
  assert.notEqual(gameScreenKey(room, {host:true}), gameScreenKey(gallery, {host:true}));
  assert.equal(gameScreenKey(room), gameScreenKey(gallery), 'TV gallery choice does not replace the phone ballot');
  const presence = {...room, connected:5, revision:14,
    party:{...room.party, votedCount:3, show:{...room.party.show, version:7}}};
  assert.equal(gameScreenKey(room, {host:true}), gameScreenKey(presence, {host:true}));
  const reveal = {...room, phase:'party-reveal'};
  const released = {...reveal, party:{...reveal.party, show:{...room.party.show, revealed:1}}};
  assert.notEqual(gameScreenKey(reveal), gameScreenKey(released));
  assert.notEqual(gameScreenKey(reveal, {host:true}), gameScreenKey(released, {host:true}));
});

test('Hot Potato gets a fresh question entrance only on the holding phone', () => {
  const potato = {code:'123456', game:1, mode:'potato', phase:'party-potato', index:0,
    party:{holder:{id:'p1'}, holding:true, step:1}};
  const next = {...potato, party:{...potato.party, step:2}};
  assert.notEqual(gameScreenKey(potato), gameScreenKey(next));
  assert.equal(gameScreenKey(potato, {host:true}), gameScreenKey(next, {host:true}));
  assert.equal(gameScreenKey({...potato, party:{...potato.party, holding:false}}),
    gameScreenKey({...next, party:{...next.party, holding:false}}));
});

test('private text and access keys are absent from transition identity', () => {
  const key = gameScreenKey({...quiz, key:'access-secret', player:{name:'Private name'},
    party:{type:'bloodmoon', night:1, you:{role:'vampire', brief:'Private brief', pick:'Private choice'}}});
  assert.doesNotMatch(key, /private|access-secret|vampire/i);
  assert.equal(key, gameScreenKey({...quiz, key:'different-secret',
    party:{type:'bloodmoon', night:1, you:{role:'oracle', pick:'Different choice'}}}));
});

test('home navigation follows tabs/pages/previews, not a topic search keystroke', () => {
  const topics = {tab:'topics', categoryGroup:0};
  assert.equal(homeScreenKey(topics), homeScreenKey({...topics, query:'sport'}));
  assert.notEqual(homeScreenKey(topics), homeScreenKey({...topics, categoryGroup:1}));
  const games = {tab:'games', view:'tiles', group:'all', page:0};
  assert.notEqual(homeScreenKey(games), homeScreenKey({...games, page:1}));
  assert.notEqual(homeScreenKey(games), homeScreenKey({...games, view:'preview', selected:'bank'}));
});

test('pause, replay and a lobby game selection are real screen changes', () => {
  assert.notEqual(gameScreenKey(quiz), gameScreenKey({...quiz, pausedAt:123}));
  assert.equal(gameScreenKey({...quiz, pausedAt:123}), gameScreenKey({...quiz, pausedAt:456}));
  const lobby = {code:'123456', game:1, mode:'classic', phase:'lobby', index:0, picker:{mode:'bank'}};
  assert.notEqual(gameScreenKey(lobby), gameScreenKey({...lobby, picker:{mode:'moreless'}}));
  assert.equal(gameScreenKey(lobby), gameScreenKey({...lobby, picker:{mode:'bank', version:4}, connected:12}));
  const finished = {...quiz, mode:'quizrace', phase:'finished', raceReplay:{id:'r1'}};
  assert.notEqual(gameScreenKey(finished), gameScreenKey(finished, {replaying:true}));
});

test('an acknowledgement replacing unpainted content continues the same entrance clock', () => {
  let clock = 0;
  let current;
  const root = {querySelector:() => current};
  const node = () => {
    const attributes = new Map(), styles = new Map(), listeners = new Map();
    return {attributes, styles, listeners, isConnected:true, childElementCount:1, parentElement:root,
      closest:() => null, querySelector:() => null, getClientRects:() => [{}],
      matches:() => false, contains:() => false,
      setAttribute:(key, value) => attributes.set(key, value), removeAttribute:key => attributes.delete(key),
      style:{setProperty:(key, value) => styles.set(key, value), removeProperty:key => styles.delete(key)},
      addEventListener:(key, value) => listeners.set(key, value), removeEventListener:key => listeners.delete(key),
    };
  };
  const transitions = createScreenTransitions({reducedMotion:() => false, mediaQuery:null,
    styleOf:() => ({animationName:'none'}), now:() => clock});
  const options = {tab:'games', view:'tiles', page:0};
  current = node();
  assert.equal(transitions.home(root, options), 1);
  const cycle = current.attributes.get('data-screen-cycle');
  assert.equal(current.styles.get('--screen-elapsed'), '0ms');
  for (const elapsed of [40, 110, 240]) {
    const prior = current;
    prior.isConnected = false;
    current = node();
    clock = elapsed;
    assert.equal(transitions.home(root, options), 1);
    assert.equal(current.attributes.get('data-screen-cycle'), cycle, 'Same semantic entrance');
    assert.equal(current.styles.get('--screen-elapsed'), `-${elapsed}ms`, 'Continue, never restart from zero');
    assert.equal(prior.listeners.size, 0, 'Detached nodes release their handlers');
  }
  current.isConnected = false;
  current = node();
  clock = 301;
  assert.equal(transitions.home(root, options), 0, 'The original 300ms window has ended');
  assert.equal(current.attributes.has('data-screen-enter'), false);
  assert.equal(transitions.home(root, {...options, page:1}), 1, 'A real next page gets a new entrance');
  assert.notEqual(current.attributes.get('data-screen-cycle'), cycle);
  transitions.dispose();
  assert.equal(current.listeners.size, 0);
});
