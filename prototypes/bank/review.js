import {act, createDeck, createGame, publicView, shuffleDeck} from './engine.js';
import {scenarios, createScenario} from './scenarios.js';

// Deliberately local review UI. No room API, credentials, analytics or persistence.
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const view = params.get('view');
if (['tv', 'phone'].includes(view)) document.body.dataset.view = view;
let state, deckFactory, sequence = 0, currentScenario = 'last-bank';
const roster = [{id:'p1', name:'Alex'}, {id:'p2', name:'Sam'}, {id:'p3', name:'Charlie'}];

function option(value, text) {
  const node = document.createElement('option');
  node.value = value;
  node.textContent = text;
  return node;
}
$('scenario').append(...scenarios.map(item => option(item.id, item.title)), option('random', 'Random local match'));
$('waiting-view').checked = params.get('viewer') === 'waiting';

function randomInt(max) {
  const values = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max;
  do { crypto.getRandomValues(values); } while (values[0] >= limit);
  return values[0] % max;
}

function randomFactory({jokerCount}) { return shuffleDeck(createDeck({jokerCount}), randomInt); }

function start(id) {
  $('action-error').textContent = '';
  currentScenario = id;
  const jokerCount = Number($('jokers').value);
  if (id === 'random') {
    deckFactory = randomFactory;
    state = createGame({gameId:'local-' + crypto.randomUUID(), players:roster,
      target:Number($('target').value), jokerCount}, {deckFactory});
    $('scenario-description').textContent = 'A random local match with three sample players. Pass the controller between turns. No questions or trivia are involved.';
  } else {
    const scenario = createScenario(id, {jokerCount});
    state = scenario.state;
    deckFactory = scenario.deckFactory;
    $('scenario-description').textContent = 'Fixed-card review example: ' + scenario.description;
  }
  $('scenario').value = id;
  render();
}

function message(v) {
  const event = v.latestEvent;
  if (v.phase === 'finished') return ['The vault is yours!', 'Bank plus run reached ' + v.target + '. The win is immediate.'];
  if (v.phase === 'turn-result') {
    if (event.type === 'banked') return ['Banked ' + event.banked + ' points', 'Your bank is now ' + event.bank + '. Next player.'];
    if (event.type === 'joker') return ['Joker! The bank is gone.', event.bankLost + ' banked + ' + event.runLost + ' in the run lost.'];
    if (event.type === 'pair') return ['A pair ends the turn', 'Same rank. Run lost; ' + event.bank + ' banked points kept.'];
    return ['That call missed', 'Run lost; ' + event.bank + ' banked points kept.'];
  }
  if (v.currentCard.suit === 'joker') return ['An opening Joker', 'Replace it once before the penalty, or keep it and lose your bank.'];
  if (v.finalBankDecision) return ['Your last chance to bank', 'Bank at ' + v.lastBankTotal + ', or push all the way to ' + v.target + '.'];
  if (v.finalStretch) return ['Banking is locked', 'Keep calling Higher or Lower. ' + (v.target - v.combined) + ' more correct to win.'];
  if (v.phase === 'opening') return ['Keep your card or change it once', 'The starting card earns no points. Ace is low.'];
  if (v.run > 0) return ['Bank the run, or take another card?', 'A wrong guess loses the run. A Joker takes the bank too.'];
  return ['Higher or Lower?', 'A correct prediction earns one point. An equal rank ends your turn.'];
}

function text(id, value) { $(id).textContent = String(value); }

function render() {
  const host = publicView(state);
  const phone = publicView(state, $('waiting-view').checked ? 'waiting-sample' : state.currentPlayerId);
  const player = host.players.find(item => item.id === host.currentPlayerId);
  const [headline, detail] = message(host);
  text('tv-target', host.target); text('tv-bank', host.bank); text('tv-run', host.run);
  $('tv-card').src = 'art/cards/' + host.currentCard.id + '.svg';
  $('tv-card').alt = host.currentCard.label;
  text('tv-card-label', host.currentCard.label);
  text('tv-player', host.phase === 'finished' ? player.name + ' wins' : player.name + ' · turn ' + host.turnNumber);
  text('tv-message', headline); text('tv-detail', detail);
  text('progress-caption', 'Last bank at ' + host.lastBankTotal + ' · Finish at ' + host.target);
  $('progress').replaceChildren(...Array.from({length:host.target}, (_, index) => {
    const point = document.createElement('i');
    point.className = index < host.bank ? 'bank-point' : index < host.combined ? 'run-point' : '';
    if (index >= host.lastBankTotal) point.classList.add('finish-point');
    point.setAttribute('aria-hidden', 'true');
    return point;
  }));
  $('progress').setAttribute('aria-label', host.bank + ' banked and ' + host.run + ' in the run out of ' + host.target);
  $('standings').replaceChildren(...host.players.map(item => {
    const node = document.createElement('div'); node.className = 'standing' + (item.id === host.currentPlayerId ? ' active' : '');
    const winner = host.phase === 'finished' && item.id === host.winnerId;
    const name = document.createElement('span'); name.textContent = item.name + (winner ? ' · winner' : '');
    const total = document.createElement('strong'); total.textContent = winner ? host.combined : item.bank;
    node.append(name, total); return node;
  }));
  $('standings').setAttribute('aria-label', host.phase === 'finished' ? 'Final scores, including the winning run' : 'Banked scores');
  const waiting = $('waiting-view').checked;
  text('phone-player', waiting ? 'Watching ' + player.name : player.name + ' · your turn');
  text('phone-card', phone.currentCard.label);
  text('phone-bank', phone.bank); text('phone-run', phone.run); text('phone-total', phone.combined + ' / ' + phone.target);
  text('phone-phase', waiting ? 'WAITING FOR YOUR TURN' : phone.phase === 'opening' ? 'OPENING CARD' : phone.phase === 'turn-result' ? 'TURN COMPLETE' : phone.phase === 'finished' ? 'MATCH COMPLETE' : phone.finalStretch ? 'THE FINAL FIVE' : 'YOUR NEXT CALL');
  text('phone-status', waiting ? player.name + ' is playing. Watch the table; your controls appear on your turn.' : headline);
  const actions = phone.availableActions;
  $('direction-actions').hidden = !actions.includes('higher');
  $('opening-actions').hidden = !actions.includes('replace');
  $('bank').hidden = !actions.includes('bank');
  $('advance').hidden = waiting || !phone.canAdvance;
  $('play-again').hidden = waiting || phone.phase !== 'finished';
  text('bank', phone.finalBankDecision ? 'BANK NOW · LAST CHANCE' : 'BANK ' + phone.run + ' ' + (phone.run === 1 ? 'POINT' : 'POINTS'));
  text('keep', phone.currentCard.suit === 'joker' ? 'Keep Joker · lose bank' : 'Keep card');
  text('phone-note', phone.finalStretch ? 'No banking above ' + phone.lastBankTotal + ' · Reach ' + phone.target + ' to win' : 'Ace is low · An equal rank ends your turn');
  document.body.dataset.phase = phone.phase;
}

function submit(type, direction) {
  const actor = type === 'advance' ? {role:'host'} : {role:'player', playerId:state.currentPlayerId};
  const result = act(state, actor, {gameId:state.gameId, turnId:state.turnId,
    revision:state.revision, actionId:'review-' + (++sequence), type, ...(direction ? {direction} : {})}, {deckFactory});
  if (!result.ok) { text('action-error', result.error.message); return; }
  state = result.state; text('action-error', ''); render();
}

$('higher').addEventListener('click', () => submit('predict', 'higher'));
$('lower').addEventListener('click', () => submit('predict', 'lower'));
for (const type of ['keep', 'replace', 'bank', 'advance']) $(type).addEventListener('click', () => submit(type));
$('scenario').addEventListener('change', event => start(event.target.value));
$('jokers').addEventListener('change', () => start(currentScenario));
$('waiting-view').addEventListener('change', render);
$('new-match').addEventListener('click', () => start('random'));
$('play-again').addEventListener('click', () => start('random'));
start(scenarios.some(item => item.id === params.get('scenario')) ? params.get('scenario') : 'last-bank');
