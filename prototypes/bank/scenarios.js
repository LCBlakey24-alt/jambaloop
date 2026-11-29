/** Fixed-deck review fixtures only. Never use these decks in a real room. */
import {act, createDeck, createGame} from './engine.js';

export const scenarios = Object.freeze([
  {id:'opening', title:'Start a turn', description:'The starter earns zero. Keep it or replace once, then predict.'},
  {id:'last-bank', title:'15: the last chance to bank', description:'Twelve banked points and three correct guesses make fifteen. Bank now or push.'},
  {id:'forced-finish', title:'16: banking is locked', description:'The run has passed the last banking total. Keep predicting to reach twenty.'},
  {id:'joker-at-19', title:'A Joker at nineteen', description:'Fifteen banked plus four in the run. The next card demonstrates the Joker wipe.'},
  {id:'opening-joker', title:'An opening Joker', description:'The existing bank survives while you choose your one opening replacement.'},
  {id:'replacement-joker', title:'A Joker on the replacement', description:'Replacing this normal opener reveals a Joker: the run and bank are lost.'},
  {id:'wrong-guess', title:'An ordinary missed guess', description:'Guess Higher to see the unbanked run disappear while the saved bank survives.'},
  {id:'pair', title:'An equal-rank pair', description:'Either prediction draws another six. The turn ends and the bank stays safe.'},
  {id:'winning-card', title:'The winning twentieth point', description:'One correct Higher guess reaches twenty combined points and wins immediately.'},
]);

export function fixedDeckFactory(prefixIds, jokerCount) {
  const deck = createDeck({jokerCount});
  const byId = new Map(deck.map(card => [card.id, card]));
  const prefix = prefixIds.map(id => {
    if (!byId.has(id)) throw new TypeError('Unknown or duplicate fixture card: ' + id);
    const card = byId.get(id);
    byId.delete(id);
    return card;
  });
  const ordered = [...prefix, ...byId.values()];
  return () => structuredClone(ordered);
}

export function createScenario(id, {jokerCount} = {}) {
  const scenario = scenarios.find(item => item.id === id);
  if (!scenario) throw new TypeError('Unknown Bank review scenario.');
  const definitions = {
    opening:{bank:0, prefix:['clubs-7', 'spades-11', 'diamonds-3', 'hearts-9'], guesses:[]},
    'last-bank':{bank:12, prefix:['clubs-2', 'diamonds-4', 'hearts-6', 'spades-8', 'clubs-10', 'diamonds-12'], guesses:['higher', 'higher', 'higher']},
    'forced-finish':{bank:12, prefix:['clubs-2', 'diamonds-4', 'hearts-6', 'spades-8', 'clubs-10', 'diamonds-12', 'hearts-11', 'spades-9', 'clubs-13'], guesses:['higher', 'higher', 'higher', 'higher']},
    'joker-at-19':{bank:15, prefix:['clubs-2', 'diamonds-4', 'hearts-6', 'spades-8', 'clubs-10', 'joker-1'], guesses:['higher', 'higher', 'higher', 'higher']},
    'opening-joker':{bank:8, prefix:['joker-1', 'clubs-7', 'diamonds-8'], guesses:[]},
    'replacement-joker':{bank:8, prefix:['clubs-7', 'joker-1'], guesses:[]},
    'wrong-guess':{bank:9, prefix:['clubs-2', 'diamonds-4', 'hearts-6', 'spades-3'], guesses:['higher', 'higher']},
    pair:{bank:9, prefix:['clubs-2', 'diamonds-4', 'hearts-6', 'spades-6'], guesses:['higher', 'higher']},
    'winning-card':{bank:15, prefix:['clubs-2', 'diamonds-4', 'hearts-6', 'spades-8', 'clubs-10', 'diamonds-12'], guesses:['higher', 'higher', 'higher', 'higher']},
  };
  const definition = definitions[id];
  const deckFactory = fixedDeckFactory(definition.prefix, jokerCount);
  let state = createGame({
    gameId:'review-' + id, players:[{id:'p1', name:'Alex'}, {id:'p2', name:'Sam'}, {id:'p3', name:'Charlie'}],
    target:20, jokerCount,
  }, {deckFactory});
  // A labelled review setup supplies earlier banked points; this is not a client action.
  state.players[0].bank = definition.bank;
  for (const [index, direction] of definition.guesses.entries()) {
    const result = act(state, {role:'player', playerId:'p1'}, {
      gameId:state.gameId, turnId:state.turnId, revision:state.revision,
      actionId:'fixture-' + index, type:'predict', direction,
    });
    if (!result.ok) throw new Error('Invalid review setup: ' + result.error.code);
    state = result.state;
  }
  return {...scenario, state, deckFactory};
}
