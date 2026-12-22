// The Night Broker: a left-luggage hall of sealed lockers. Everything here is drawn from the server's per-viewer
// whitelist (offer-room.js publicOffer). An unopened value only appears once the server's reveal stage
// shows it, and a tipster's secret locker and lean only ever reach that tipster's own phone.
import {computerLevel, computerTag, face} from './player-face.js';
import {replayButtons} from './game-night.js';

const pts = value => `${Number(value).toLocaleString('en-GB')} pts`;
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const bandWords = {low:'Low', middle:'Middle', high:'High', none:'No comment'};
const bandRanges = {low:'75 or less', middle:'100 to 750', high:'1,000 or more'};
const leanCopy = {
  helper:{name:'Helper', short:'You want them to do well.', earn:'You earn 10% of their result.'},
  spoiler:{name:'Spoiler', short:'You want them to miss out.', earn:'You earn 10% of what they end up below their best offer.'},
};
// A big room (up to 30 tipsters, 19 December 2026) packs its claims and leans into columns, and the TV's final
// table splits in two, so every name still fits a 720p screen.
const MANY_ROWS = 10;
const SPLIT_STANDINGS = 12;
const kindCopy = {deal:'took the Broker’s offer', keep:'kept their locker', swap:'swapped for the last locker'};

function lockerTag(locker, {button = '', escape, compact = false} = {}) {
  const state = locker.opened ? 'opened' : locker.revealed ? 'revealed' : locker.own ? 'own' : 'closed';
  const label = `Locker ${locker.number}${locker.own ? ', kept' : ''}${locker.opened ? ', opened' : 'value' in locker ? ', revealed' : ', sealed'}${'value' in locker ? ', ' + pts(locker.value) : ''}`;
  const inner = `<span class="offer-locker-plate">${locker.number}</span>${'value' in locker ? `<span class="offer-locker-ticket">${Number(locker.value).toLocaleString('en-GB')}</span>` : ''}${locker.own && !compact ? '<span class="offer-locker-tag">Kept</span>' : ''}`;
  const attrs = `class="offer-locker" data-offer-locker-state="${state}" data-offer-number="${locker.number}"${locker.own ? ' data-offer-own' : ''}${locker.final ? ' data-offer-final' : ''}`;
  return button ? `<button type="button" ${attrs} ${button} aria-label="${escape(label)}">${inner}</button>`
    : `<li ${attrs} aria-label="${escape(label)}">${inner}</li>`;
}

function lockerGrid(turn, escape, {pickable = false, openable = false, pending = false} = {}) {
  const columns = turn.lockerCount === 12 ? 4 : 5;
  const disabled = pending ? ' disabled' : '';
  if (pickable || openable) {
    const action = pickable ? 'offer-pick' : 'offer-open';
    return `<div class="offer-lockers offer-lockers-choose" style="--offer-columns:${columns}" role="group" aria-label="${pickable ? 'Choose the locker you keep' : 'Choose a locker to open'}">${turn.lockers.map(locker => {
      const open = pickable || (!locker.opened && !locker.own);
      return open ? lockerTag(locker, {escape, compact:true, button:`data-action="${action}" data-offer-locker="${locker.number}"${disabled}`})
        : lockerTag(locker, {escape, compact:true, button:'disabled aria-disabled="true"'});
    }).join('')}</div>`;
  }
  return `<ol class="offer-lockers" style="--offer-columns:${columns}" aria-label="The lockers">${turn.lockers.map(locker => lockerTag(locker, {escape})).join('')}</ol>`;
}

function departureBoard(turn) {
  const half = Math.ceil(turn.board.length / 2);
  const column = rows => `<ol>${rows.map(row => `<li${row.gone ? ' data-offer-gone' : ''}><span>${Number(row.value).toLocaleString('en-GB')}</span></li>`).join('')}</ol>`;
  return `<div class="offer-board" role="img" aria-label="Values still in the hall: ${turn.board.filter(row => !row.gone).map(row => row.value).join(', ')}">
    <p class="offer-eyebrow">STILL IN THE HALL</p><div class="offer-board-columns" aria-hidden="true">${column(turn.board.slice(0, half))}${column(turn.board.slice(half))}</div></div>`;
}

function brokerPanel(offer, turn, escape) {
  const current = turn.stage === 'offer' ? turn.offer : turn.decision?.kind === 'deal' ? turn.decision.result : undefined;
  const history = turn.offers.map((value, index) => `<li${turn.decision?.kind === 'deal' && turn.decision.offerNumber === index + 1 ? ' data-offer-taken' : ''}><span>${index + 1}</span>${Number(value).toLocaleString('en-GB')}</li>`).join('');
  return `<section class="offer-broker" aria-label="The Broker">
    <p class="offer-eyebrow">THE BROKER</p>
    ${current !== undefined ? `<p class="offer-broker-sum" data-offer-current-offer>${pts(current)}</p>`
      : `<p class="offer-broker-wait">${turn.decision || turn.stage === 'final' ? `No more offers · best was ${pts(Math.max(...turn.offers))}` : turn.offers.length ? 'Next offer after this round' : 'First offer after round 1'}</p>`}
    ${history ? `<ol class="offer-broker-history" aria-label="Offers so far">${history}</ol>` : ''}
    <p class="offer-broker-mood">${escape(offer.temperamentHint ?? '')}</p>
  </section>`;
}

function claimsPanel(offer, turn, escape) {
  const latestRound = Math.max(-1, ...turn.claims.map(claim => claim.round));
  const ask = turn.ask;
  if (ask) return `<section class="offer-claims" data-offer-asking aria-live="polite"><p class="offer-eyebrow">ASKING THE ROOM</p>
    <p class="offer-claims-count"><b>${ask.answered}</b> of ${ask.tipsters} answered</p><p class="offer-claims-note">Claims appear together when everyone has answered, or after 15 seconds.</p></section>`;
  if (latestRound < 0) return turn.tipsterIds.length ? `<section class="offer-claims"><p class="offer-eyebrow">THE ROOM</p>
    <p class="offer-claims-note">${plural(turn.tipsterIds.length, 'tipster')} secretly know${turn.tipsterIds.length === 1 ? 's' : ''} a locker each. Some help, some spoil.</p></section>` : '';
  const claims = turn.claims.filter(claim => claim.round === latestRound);
  return `<section class="offer-claims"><p class="offer-eyebrow">WHAT THE ROOM SAID · ROUND ${latestRound + 1}</p>
    <ul${claims.length > MANY_ROWS ? ' data-offer-many' : ''}>${claims.map(claim => {
      const player = offer.players.find(row => row.id === claim.playerId);
      const record = player?.honesty?.checked ? `<small>${player.honesty.honest}/${player.honesty.checked} true</small>` : '';
      const verdict = claim.verdict === 'honest' ? '<b class="offer-verdict" data-offer-verdict="honest">True</b>'
        : claim.verdict === 'bluff' ? '<b class="offer-verdict" data-offer-verdict="bluff">Bluff</b>' : '';
      return `<li>${face(player ?? {name:claim.name})}<span class="offer-claim-name">${escape(claim.name ?? 'Tipster')}</span>
        <span class="offer-claim-band" data-offer-band="${claim.band ?? 'none'}">${claim.band ? `<span class="offer-claim-word">Locker </span>${claim.locker} · ${bandWords[claim.band]}` : 'No comment'}</span>${verdict}${record}</li>`;
    }).join('')}</ul></section>`;
}

function stageCopy(offer, turn, own, viewerIsTeam) {
  const who = own ? (viewerIsTeam ? 'Your team' : 'You') : turn.contestant.name;
  // In a team, one teammate at a time has the lockers; the others watch them choose and vote on every offer.
  const handHeld = own && viewerIsTeam && turn.handName && ['pick', 'open'].includes(turn.stage)
    && !offer.availableActions?.some(action => action === 'pick' || action === 'open');
  if (handHeld) return {title:turn.stage === 'pick' ? `${turn.handName} is choosing your locker` : `${turn.handName} is opening lockers`,
    detail:'The lockers pass round your team after each pick or open. Your vote counts on every offer.'};
  const lockersLeft = turn.lockers.filter(locker => !locker.opened).length;
  switch (turn.stage) {
    case 'pick': return {title:own ? 'Choose your locker' : `${turn.contestant.name} is choosing a locker`, detail:own ? 'You keep it, sealed, to the end. Nobody knows what is inside.' : 'The one they keep stays sealed to the end.'};
    case 'open': return {title:own ? `Open ${plural(turn.toOpen, 'locker')}` : `Round ${turn.round + 1}: ${plural(turn.toOpen, 'locker')} to open`,
      detail:own ? (turn.canAskThisRound ? 'You can ask the room once before you open.' : 'Pick any sealed locker that is not yours.') : `${who} ${own ? 'are' : 'is'} opening lockers.`};
    case 'ask': return {title:own ? 'The room is answering' : `${turn.contestant.name} asked the room`, detail:'Each tipster says Low, Middle, High or No comment about their locker. Some are bluffing.'};
    case 'offer': return {title:`The Broker offers ${pts(turn.offer)}`, detail:own ? (viewerIsTeam ? 'Vote: take the offer, or play on. The majority decides.' : 'Take it and the turn ends, or play on.') : 'Take it, or play on?'};
    case 'final': return {title:own ? 'Keep or swap?' : 'The last two lockers', detail:`${lockersLeft} lockers are left: Locker ${turn.own} and one more. ${own ? 'Keep yours, or swap for the other.' : 'Keep, or swap?'}`};
    case 'spot': return {title:own ? 'Who was a Spoiler?' : `${turn.contestant.name} is naming a Spoiler`, detail:'A correct guess earns a 100-point bonus.'};
    case 'reveal': return {title:turn.reveal?.stage >= 2 ? `Locker ${turn.own} held ${pts(turn.lockers[turn.own - 1].value)}` : 'Opening the rest of the hall', detail:turn.decision ? `${who} ${kindCopy[turn.decision.kind]}.` : ''};
    default: return {title:'', detail:''};
  }
}

function resultCopy(turn, own, viewerIsTeam) {
  const who = own ? (viewerIsTeam ? 'Your team' : 'You') : turn.contestant.name;
  const decision = turn.decision ?? {};
  const best = Math.max(0, ...turn.offers);
  const title = `${who} won ${pts(turn.result)}`;
  const how = decision.kind === 'deal' ? `Took offer ${decision.offerNumber}. Their own Locker ${decision.locker} held ${pts(turn.lockers[decision.locker - 1].value)}.`
    : decision.kind === 'swap' ? `Swapped for Locker ${decision.locker}. Locker ${turn.own} held ${pts(turn.lockers[turn.own - 1].value)}.`
    : `Kept Locker ${decision.locker}${best ? `. Best offer was ${pts(best)}` : ''}.`;
  return {title, how};
}

function leansPanel(turn, escape, viewerId) {
  if (!turn.leans?.length) return '';
  return `<section class="offer-leans"><p class="offer-eyebrow">HELPERS AND SPOILERS</p><ul${turn.leans.length > MANY_ROWS ? ' data-offer-many' : ''}>${turn.leans.map(row => `<li data-offer-lean="${row.lean}"${row.id === viewerId ? ' data-offer-me' : ''}>
    ${face({id:row.id, name:row.name})}<span class="offer-claim-name">${escape(row.name)}</span><span class="offer-lean-word">${leanCopy[row.lean].name}</span><b>+${Number(row.earned).toLocaleString('en-GB')}</b></li>`).join('')}</ul>
    ${turn.spot?.guess && turn.spot.guess !== 'none' ? `<p class="offer-spot-line">${turn.spot.bonus ? 'Spoiler spotted: +100 bonus.' : 'The spoiler guess missed.'}</p>` : ''}</section>`;
}

function queueStrip(offer, escape) {
  const played = offer.played.map(entry => `<li data-offer-played>${entry.kind === 'team' ? `<i class="offer-team-dot" style="--offer-team:${escape(entry.color ?? '#7fd8cf')}"></i>` : face({id:entry.id, name:entry.name})}<span>${escape(entry.name)}</span><b>${Number(entry.result).toLocaleString('en-GB')}</b></li>`);
  const current = offer.turn && !offer.played.some(entry => entry.key === offer.turn.contestant.key) ? [`<li data-offer-now>${offer.turn.contestant.kind === 'team' ? `<i class="offer-team-dot" style="--offer-team:${escape(offer.turn.contestant.color ?? '#7fd8cf')}"></i>` : face({id:offer.turn.contestant.id, name:offer.turn.contestant.name})}<span>${escape(offer.turn.contestant.name)}</span><b>Now</b></li>`] : [];
  const waiting = offer.queue.map((entry, index) => `<li data-offer-waiting>${entry.kind === 'team' ? `<i class="offer-team-dot" style="--offer-team:${escape(entry.color ?? '#7fd8cf')}"></i>` : face({id:entry.id, name:entry.name})}<span>${escape(entry.name)}</span><b>${entry.movedOn ? 'Later' : index === 0 ? 'Next' : 'Waiting'}</b></li>`);
  const missed = offer.didNotPlay.map(entry => `<li data-offer-missed><span>${escape(entry.name)}</span><b>Did not play</b></li>`);
  return `<ol class="offer-queue" aria-label="Turn order">${[...played, ...current, ...waiting, ...missed].join('')}</ol>`;
}

function tipsterCard(offer, escape, pending) {
  const mine = offer.mine;
  if (!mine) return '';
  const lean = leanCopy[mine.lean];
  const turn = offer.turn;
  const secret = Number.isInteger(mine.locker)
    ? `<p class="offer-secret-locker"><span class="offer-locker-plate">${mine.locker}</span><span>Locker ${mine.locker} holds <b>${pts(mine.value)}</b><small>${bandWords[mine.band]} · ${bandRanges[mine.band]}</small></span></p>
       ${mine.opened ? '<p class="offer-secret-note">Your locker is open now. You get a new one with the next offer.</p>' : ''}`
    : '<p class="offer-secret-note">You will be told a locker once the contestant has chosen theirs.</p>';
  const claim = offer.availableActions.includes('claim') ? `<div class="offer-claim-buttons" role="group" aria-label="Your claim about your locker">
      ${['low', 'middle', 'high', 'none'].map(band => `<button type="button" class="offer-claim-button" data-action="offer-claim" data-offer-band="${band}"${pending ? ' disabled' : ''}>${bandWords[band]}</button>`).join('')}
    </div><p class="offer-secret-note">Tell the truth or bluff. Your claim shows on the TV with everyone else’s.</p>`
    : mine.claimed ? `<p class="offer-claimed">You said <b>${bandWords[mine.claimed]}</b>. Waiting for the others.</p>` : '';
  return `<section class="offer-secret" data-offer-lean="${mine.lean}" aria-label="Your secret">
    <p class="offer-eyebrow">ONLY ON YOUR PHONE</p>
    <h2>You are a ${lean.name}</h2><p class="offer-secret-note">${lean.short} ${lean.earn}</p>
    ${secret}${turn?.stage === 'ask' ? claim : ''}
  </section>`;
}

function contestantControls(offer, escape, pending) {
  const turn = offer.turn;
  const allowed = new Set(offer.availableActions);
  const disabled = pending ? ' disabled' : '';
  const teams = offer.format === 'teams';
  const parts = [];
  if (allowed.has('pick')) parts.push(lockerGrid(turn, escape, {pickable:true, pending}));
  if (allowed.has('open')) {
    if (allowed.has('ask')) parts.push(`<button type="button" class="offer-ask" data-action="offer-ask"${disabled}>Ask the room <span>Once this round, before you open</span></button>`);
    parts.push(lockerGrid(turn, escape, {openable:true, pending}));
  }
  const choice = (value, label, sub, tone) => `<button type="button" class="offer-choice" data-offer-tone="${tone}" data-action="offer-decide" data-offer-choice="${value}"${offer.myVote === value ? ' aria-pressed="true"' : ''}${disabled}>${label}<span>${sub}</span></button>`;
  if ((allowed.has('decide') || allowed.has('vote')) && turn.stage === 'offer') parts.push(`<div class="offer-choices">
    ${choice('take', 'Take the offer', pts(turn.offer), 'take')}${choice('play', 'Play on', turn.round < turn.rounds ? 'Open the next round' : offer.finalSwap ? 'Keep or swap next' : `Open Locker ${turn.own}`, 'play')}</div>`);
  if ((allowed.has('decide') || allowed.has('vote')) && turn.stage === 'final') {
    const other = turn.lockers.find(locker => !locker.opened && !locker.own);
    parts.push(`<div class="offer-choices">${choice('keep', `Keep Locker ${turn.own}`, 'Your locker', 'take')}${choice('swap', `Swap for ${other?.number ?? 'the other'}`, 'The last locker', 'play')}</div>`);
  }
  if (teams && turn.votes && (allowed.has('vote'))) parts.push(`<p class="offer-vote-note">${offer.myVote ? `You voted. ${turn.votes.count} of ${turn.votes.of} votes in.` : `${turn.votes.count} of ${turn.votes.of} votes in. Majority decides; a tie goes to the team captain.`}</p>`);
  if (allowed.has('spot')) parts.push(`<div class="offer-spot" role="group" aria-label="Name a Spoiler">${turn.tipsterIds.map(id => {
    const player = offer.players.find(row => row.id === id);
    return `<button type="button" class="offer-spot-button" data-action="offer-spot" data-offer-target="${escape(id)}"${disabled}>${face(player ?? {id})}${escape(player?.name ?? 'Tipster')}</button>`;
  }).join('')}<button type="button" class="offer-spot-button" data-action="offer-spot" data-offer-target="none"${disabled}>No guess</button></div>`);
  if (!parts.length) return '';
  return `<div class="offer-actions" aria-busy="${pending}">${parts.join('')}<p class="offer-send-status" role="status">${pending ? 'Sending…' : ''}</p></div>`;
}

function standingsView(offer, escape, viewerId, {split = false} = {}) {
  if (split && offer.standings.length > SPLIT_STANDINGS) {
    // Two tables side by side up to 24 rows, three beyond that (up to 30 players).
    const parts = offer.standings.length > 24 ? 3 : 2;
    const size = Math.ceil(offer.standings.length / parts);
    const part = index => standingsView({...offer, standings:offer.standings.slice(index * size, (index + 1) * size)}, escape, viewerId);
    return `<div class="offer-standings-split" style="--offer-split:${parts}">${Array.from({length:parts}, (_, index) => part(index)).join('')}</div>`;
  }
  const total = offer.ranking !== 'best';
  return `<table class="offer-standings"><caption class="offer-eyebrow">${total ? 'FINAL TOTALS · RESULT + TIPS' : 'FINAL PLACES · BEST RESULT'}</caption>
    <thead><tr><th scope="col">Place</th><th scope="col">Player</th><th scope="col">Result</th><th scope="col">Tips</th>${total ? '<th scope="col">Total</th>' : ''}</tr></thead>
    <tbody>${offer.standings.map(row => `<tr${row.id === viewerId ? ' data-offer-me' : ''}${row.rank === 1 ? ' data-offer-winner' : ''}><td>${row.rank}</td><th scope="row">${face({id:row.id, name:row.name})}${escape(row.name)}${computerTag({id:row.id})}</th>
      <td>${Number(row.result + (total ? row.spotBonus : 0)).toLocaleString('en-GB')}</td><td>${Number(row.earned).toLocaleString('en-GB')}</td>${total ? `<td><b>${Number(row.total).toLocaleString('en-GB')}</b></td>` : ''}</tr>`).join('')}</tbody></table>`;
}

function finaleView(state, offer, {host, canControl, escape, icons}) {
  const viewerId = state.player?.id;
  const top = offer.standings.filter(row => row.rank === 1);
  const mine = offer.standings.find(row => row.id === viewerId);
  const heading = !top.length ? 'Nobody played a turn' : top.length > 3 ? `${top.length} players share first` : top.length > 1 ? `${top.map(row => row.name).join(' and ')} share first` : `${top[0].name} wins`;
  const named = rows => rows.length > 4 ? `${rows.slice(0, 3).map(row => row.name).join(', ')} and ${rows.length - 3} more` : rows.map(row => row.name).join(', ');
  const sharp = offer.sharpest?.length ? `<p class="offer-sharpest">Sharpest tipster: <b>${escape(named(offer.sharpest))}</b> · ${pts(offer.sharpest[0].earned)} in tips</p>` : '';
  const missed = offer.didNotPlay.length ? `<p class="offer-secret-note">Did not play: ${escape(named(offer.didNotPlay))}</p>` : '';
  return `<div class="offer-finale" data-offer-final>
    <p class="offer-eyebrow">THE LAST TICKET · FICTIONAL POINTS ONLY</p><h1>${escape(!host && top.some(row => row.id === viewerId) ? (top.length > 1 ? 'You share first!' : 'You win!') : heading)}</h1>
    ${host ? standingsView(offer, escape, viewerId, {split:true}) : mine ? `<p class="offer-personal">Place ${mine.rank} · ${pts(offer.ranking === 'best' ? mine.result : mine.total)}</p>${standingsView(offer, escape, viewerId)}` : `<p class="offer-personal">You did not take a contestant turn this game.</p>${standingsView(offer, escape, viewerId)}`}
    ${sharp}${missed}
    ${canControl ? `<div class="offer-replay actions">${replayButtons(state, icons)}</div>` : '<p class="offer-wait-note">Stay here for the next game.</p>'}
  </div>`;
}

function awayPanel(offer, host, escape) {
  if (!offer.contestantAway || !offer.turn || ['reveal', 'done'].includes(offer.turn.stage)) return '';
  return `<div class="offer-away" role="status"><p>${escape(offer.turn.contestant.name)} ${offer.turn.contestant.kind === 'team' ? 'are' : 'is'} away.</p>
    ${offer.canPass && host ? `<p class="offer-secret-note">${escape(offer.pass.warning)}</p><button type="button" class="button outline" data-action="offer-pass">${escape(offer.pass.label)}</button>` : '<p class="offer-secret-note">Their turn waits for them. The TV can move on without penalty.</p>'}</div>`;
}

const nextButton = (offer, canControl) => offer.canAdvance && canControl
  ? `<button type="button" class="offer-next" data-action="advance">${offer.turn?.stage === 'reveal' ? 'Show the result' : offer.queue.length ? 'Next contestant' : 'Final results'} <span aria-hidden="true">→</span></button>` : '';

export function offerView(state, {host, canControl, escape, icons, pending = false}) {
  const offer = state.offer;
  if (!offer) return '';
  const turn = offer.turn;
  const viewerId = host ? null : state.player?.id ?? null;
  const finished = state.phase === 'finished' || offer.phase === 'finished';
  const own = Boolean(turn && viewerId && turn.contestant.members.includes(viewerId));
  const viewerIsTeam = turn?.contestant.kind === 'team';
  const done = turn?.stage === 'done';
  const sizeLabel = offer.size === 'quick' ? 'QUICK HALL · 12 LOCKERS' : 'FULL HALL · 20 LOCKERS';
  let content;
  if (finished) content = finaleView(state, offer, {host, canControl, escape, icons});
  else if (!turn) content = '<p class="offer-wait-note">Setting up the hall…</p>';
  else if (host) {
    const copy = done ? resultCopy(turn, false, viewerIsTeam) : stageCopy(offer, turn, false, viewerIsTeam);
    content = `<div class="offer-hall">
      <div class="offer-hall-main">
        <div class="offer-turnline">${turn.contestant.kind === 'team' ? `<i class="offer-team-dot" style="--offer-team:${escape(turn.contestant.color ?? '#7fd8cf')}"></i>` : face({id:turn.contestant.id, name:turn.contestant.name})}
          <p class="offer-eyebrow">${escape(turn.contestant.name.toLocaleUpperCase('en-GB'))} · TURN ${offer.turnNumber}${turn.stage === 'open' || turn.stage === 'ask' ? ` · ROUND ${turn.round + 1} OF ${turn.rounds}` : ''}</p>
          ${turn.contestant.kind === 'team' ? '' : computerTag({id:turn.contestant.id})}${!done && !['reveal', 'offer'].includes(turn.stage) && !offer.contestantAway ? `<span class="offer-phone-cue">${turn.contestant.kind !== 'team' && computerLevel({id:turn.contestant.id}) ? 'Computer player' : turn.contestant.kind === 'team' && turn.handName && ['pick', 'open'].includes(turn.stage) ? `${escape(turn.handName)} has the lockers` : 'On their phone'}</span>` : ''}</div>
        <div class="offer-headline"${done ? ' data-offer-result role="status"' : ''}><h1>${escape(copy.title)}</h1><p>${escape(done ? copy.how : copy.detail)}</p></div>
        ${lockerGrid(turn, escape)}
        ${awayPanel(offer, host, escape)}${nextButton(offer, canControl)}
      </div>
      <div class="offer-hall-side">
        ${brokerPanel(offer, turn, escape)}
        ${done ? leansPanel(turn, escape, null) : claimsPanel(offer, turn, escape)}
        ${done && turn.leans?.length > MANY_ROWS ? '' : departureBoard(turn)}
      </div>
    </div>${queueStrip(offer, escape)}`;
  } else {
    const copy = done ? resultCopy(turn, own, viewerIsTeam) : stageCopy(offer, turn, own, viewerIsTeam);
    const controls = own ? contestantControls(offer, escape, pending) : '';
    const watchGrid = !controls && !done && ['open', 'ask', 'offer', 'final', 'reveal'].includes(turn.stage) ? lockerGrid(turn, escape) : '';
    const myEarning = done ? turn.leans?.find(row => row.id === viewerId) : null;
    content = `<div class="offer-controller"${own ? ' data-offer-own-turn' : ' data-offer-watching'}>
      <p class="offer-eyebrow">${own ? (viewerIsTeam ? `YOUR TEAM · ${escape(turn.contestant.name.toLocaleUpperCase('en-GB'))}${turn.handId === viewerId && ['pick', 'open'].includes(turn.stage) ? ' · YOU HAVE THE LOCKERS' : ''}` : 'YOUR TURN') : `${escape(turn.contestant.name.toLocaleUpperCase('en-GB'))}’S TURN`}${turn.own ? ` · LOCKER ${turn.own}` : ''}</p>
      <div class="offer-headline"${done ? ' data-offer-result role="status"' : ''}><h1>${escape(copy.title)}</h1><p>${escape(done ? copy.how : copy.detail)}</p></div>
      ${turn.stage === 'offer' && !own ? `<p class="offer-phone-offer">${pts(turn.offer)}</p>` : ''}
      ${!own ? tipsterCard(offer, escape, pending) : ''}
      ${controls}${watchGrid}
      ${myEarning ? `<p class="offer-personal">You were a ${leanCopy[myEarning.lean].name}: +${pts(myEarning.earned)}</p>` : ''}
      ${done ? leansPanel(turn, escape, viewerId) : ''}
      ${awayPanel(offer, false, escape)}
      ${nextButton(offer, canControl) || (done ? '<p class="offer-wait-note">Waiting for the next contestant.</p>' : turn.stage === 'reveal' ? '<p class="offer-wait-note">Watch the TV.</p>' : '')}
    </div>`;
  }
  return `<section class="game-panel offer-stage ${host ? 'offer-tv' : 'offer-phone'}" ${!host && own && offer.availableActions?.some(action => action === 'pick' || action === 'open') ? 'data-locker-picker' : ''} data-offer-stage-name="${escape(turn?.stage ?? offer.phase)}" data-offer-game="${state.game}" data-offer-game-id="${escape(offer.gameId)}" data-offer-turn-id="${escape(offer.turnId ?? '')}" data-offer-revision="${offer.revision}" data-offer-round="${turn?.ask?.round ?? turn?.round ?? 0}" data-offer-offer-number="${turn?.offers.length ?? 0}"${turn?.reveal ? ` data-offer-reveal="${turn.reveal.stage}"` : ''}>
    <header class="offer-head"><span class="offer-wordmark">THE NIGHT BROKER</span><span>${sizeLabel}</span><span class="offer-fictional">Fictional points only</span></header>
    <div class="offer-body">${content}</div>
  </section>`;
}

/** Which accepted change, if any, deserves a small motion cue. Presence-only renders never replay one. */
export function offerPresentationChange(previous, next) {
  if (!previous || !next || previous.gameId !== next.gameId || next.revision <= previous.revision) return null;
  const event = next.latestEvent ?? {};
  return ['opened', 'offer', 'claims', 'reveal', 'turn-result', 'picked'].includes(event.type) ? {kind:event.type, locker:event.locker} : null;
}

/** Call after rendering a new snapshot. No timers or input locks; nothing at all with reduced motion. */
export function animateOfferChange(stage, previous, next, {reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false} = {}) {
  const change = offerPresentationChange(previous, next);
  if (!change || !stage || reducedMotion) return change;
  const animate = (selector, frames, duration = 320) => stage.querySelectorAll(selector).forEach(element => element.animate?.(frames, {duration, easing:'cubic-bezier(.2,.7,.2,1)'}));
  if (change.kind === 'opened' || change.kind === 'offer') animate(`.offer-locker[data-offer-number="${Number(next.latestEvent?.type === 'opened' ? change.locker : 0)}"]`, [{transform:'perspective(400px) rotateY(-70deg)', opacity:.4}, {transform:'none', opacity:1}], 380);
  if (change.kind === 'offer') animate('.offer-broker-sum, .offer-phone-offer', [{transform:'translateY(8px)', opacity:0}, {transform:'none', opacity:1}], 420);
  if (change.kind === 'claims') animate('.offer-claims li', [{transform:'translateX(-8px)', opacity:0}, {transform:'none', opacity:1}], 300);
  if (change.kind === 'reveal' || change.kind === 'turn-result') animate('.offer-locker[data-offer-locker-state="revealed"], .offer-headline', [{opacity:.3}, {opacity:1}], 420);
  if (change.kind === 'picked') animate('.offer-locker[data-offer-own]', [{transform:'translateY(-6px)'}, {transform:'none'}], 300);
  return change;
}
