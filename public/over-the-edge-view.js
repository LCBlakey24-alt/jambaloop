// Tumble Tray on the TV and phones. The TV carries the show: the question strip, then the drop order, the tray
// itself (seen from above) and the scoreboard. A phone does one thing at a
// time: answer, see what you earned, choose a chute when it is your drop, or watch. The drop timer's countdown is the
// room clock (#timer, ticked by app.js); in Teams the TV shows team tallies and each phone shows its team.
import {questionLevelBadge} from './question-level.js';
import {avatarView} from './party-views.js';
import {computerLevel, computerTag, ownMood} from './player-face.js';
import {replayButtons} from './game-night.js';
import {traySvg} from './over-the-edge/flat.js';
import {createEdgeStage} from './over-the-edge/stage.js';

const letters = ['A', 'B', 'C', 'D'];
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const ordinal = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
const shapes = {circle: '●', triangle: '▲', square: '■', star: '★'};

const chuteLabel = (party, id) => { const chute = party.chutes.find(entry => entry.id === id); return chute ? `${chute.id} ${chute.symbol}` : String(id); };
// The drop timer: the shared room clock plus what happens when it runs out.
function dropClock(party, {mine = false} = {}) {
  if (!party.dropClock) return '';
  const fallback = chuteLabel(party, party.dropClock.autoChute);
  return `<p class="edge-clock" role="timer"><span class="timer" id="timer"></span><small>${mine ? `If time runs out, your counter drops down chute ${fallback}` : `then it drops down chute ${fallback}`}</small></p>`;
}
const teamBadge = (team, escape) => team ? `<span class="edge-team" style="--seat:${team.colour}">Team ${escape(team.name)}</span>` : '';
function earnLine(party, counters) {
  if (party.teamPlay) return counters === 2 ? 'Hard: half your team right earns 2 counters, all of you 4' : 'Half your team right earns 1 counter, all of you 2';
  return counters === 2 ? 'A hard one: correct earns 2 counters' : 'Correct earns 1 counter';
}

function chip(seat, escape, extra = '') {
  return `<span class="edge-chip" style="--seat:${seat.colour}">${avatarView(seat, escape)}<b>${escape(seat.name)}</b>${computerTag(seat)}${extra}</span>`;
}

// Points alone decide Tumble Tray, so equal points share a place. Nobody who only watched is placed.
const placeOf = (rows, points) => rows.filter(row => row.points > points).length + 1;
const placed = party => party.scores.filter(row => !party.watching?.includes(row.id));

function teamBoard(party, escape, {compact = false} = {}) {
  const rows = party.teams.map(team => `<li class="edge-team-row" style="--seat:${team.colour}"${team.connected ? '' : ' data-away="true"'}>
    <span class="edge-rank">${placeOf(party.teams, team.points)}</span><span class="edge-name">Team ${escape(team.name)}${team.lighthouse ? ' <i class="edge-lh" title="Won the Lighthouse token">★</i>' : ''}</span>
    <strong>${team.points}</strong><small>${team.members.map(member => escape(member.name)).join(', ')}</small></li>`).join('');
  return `<aside class="edge-board${compact ? ' is-compact' : ''}" aria-label="Team scores"><h2>Team points</h2><ol>${rows}</ol>
    <p class="edge-board-note">${party.lighthouse ? `★ ${escape(party.lighthouse.teamName ? 'Team ' + party.lighthouse.teamName : party.lighthouse.by.name)} won the Lighthouse (15)` : '★ Lighthouse token: 15 points'}</p></aside>`;
}

function scoreboard(party, escape, {compact = false} = {}) {
  if (party.teamPlay && party.teams) return teamBoard(party, escape, {compact});
  const ranked = placed(party), watched = party.scores.filter(row => !ranked.includes(row));
  const rows = [...ranked, ...watched].map(row => `<li style="--seat:${row.colour}"${row.connected ? '' : ' data-away="true"'}>
    <span class="edge-rank">${watched.includes(row) ? '–' : placeOf(ranked, row.points)}</span>${avatarView(row, escape)}<span class="edge-name">${escape(row.name)}${row.lighthouse ? ' <i class="edge-lh" title="Won the Lighthouse token">★</i>' : ''}</span>
    <strong>${row.points}</strong><small>${plural(row.dropped, 'drop')}</small></li>`).join('');
  return `<aside class="edge-board${compact ? ' is-compact' : ''}" aria-label="Scores"><h2>Points</h2><ol>${rows}</ol>
    <p class="edge-board-note">${party.lighthouse ? `★ ${escape(party.lighthouse.by.name)} won the Lighthouse (15)` : '★ Lighthouse token: 15 points'}</p></aside>`;
}

function orderStrip(party, escape) {
  if (!party.order?.length) return '<p class="edge-order-empty">Nobody earned a counter this time.</p>';
  return `<ol class="edge-order" aria-label="Drop order">${party.order.map(row => `<li class="${row.current ? 'is-current' : ''}${row.done ? ' is-done' : ''}" style="--seat:${row.colour}">
    ${row.isTeam ? `<i class="edge-team-dot" aria-hidden="true"></i><b>Team ${escape(row.name)}</b>${row.dropperName ? `<small>${escape(row.dropperName)}</small>` : ''}` : `${avatarView(row, escape)}<b>${escape(row.name)}</b>`}<span>×${row.counters}</span>${row.deferred ? '<small>later</small>' : ''}</li>`).join('')}</ol>`;
}

/** How much there is to read on the TV: over-the-edge.css gives a wordy question more room on a small screen. */
export function questionWords(q) {
  const length = q.prompt.length + q.options.join('').length;
  return length > 190 ? 'most' : length > 120 ? 'many' : 'few';
}

function questionStrip(party, escape, {host, reveal}) {
  const q = party.question;
  if (!q) return '';
  const earn = earnLine(party, q.counters);
  return `<header class="edge-strip${reveal ? ' is-reveal' : ''}" data-words="${questionWords(q)}">
    <div class="edge-strip-top"><span class="edge-kicker">QUESTION ${party.round + 1} OF ${party.rounds}</span>${host && !party.teamPlay && q.counters < 2 ? '' : `<span class="edge-earn">${earn}</span>`}</div>
    <h2 class="edge-question">${escape(q.prompt)}</h2>
    <ol class="edge-options">${q.options.map((option, index) => `<li data-option="${index}"${reveal ? ` data-correct="${index === party.correct}"` : ''}><i>${letters[index]}</i><span>${escape(option)}</span></li>`).join('')}</ol>
    ${host && !reveal ? `<p class="edge-count" role="status">${party.answered} of ${party.responseTarget} answered</p>` : ''}</header>`;
}

function chuteButtons(party, escape) {
  return `<div class="edge-chutes" role="group" aria-label="Choose a chute">${party.chutes.map(chute => `<button type="button" class="edge-chute" data-action="edge-drop" data-chute="${chute.id}" style="--chute:${chute.colour}" aria-label="Chute ${chute.id}, ${escape(chute.name)} ${chute.shape}">
    <span class="edge-chute-shape" aria-hidden="true">${shapes[chute.shape] ?? chute.symbol}</span><strong>${chute.id}</strong><small>${escape(chute.name)}</small></button>`).join('')}</div>`;
}

function replaySummary(replay) {
  const result = replayResult(replay);
  return replay.auto ? `Time ran out, so it dropped down chute ${replay.chute}. ${result}` : result;
}
function replayResult(replay) {
  if (replay.points === 0) return replay.gutters ? `${plural(replay.gutters, 'counter')} slipped into the gutter. No points this time.` : 'Nothing fell this time.';
  const lines = [];
  if (replay.counters) lines.push(`${plural(replay.counters, 'counter')} fell`);
  if (replay.lighthouse) lines.push('the Lighthouse token fell (+15)');
  return lines.join(' and ') + `: +${replay.points}`;
}

function tvView(state, party, {canControl, escape, icons}) {
  const phase = state.phase.replace('edge-', '');
  const next = (label, extra = '') => canControl ? `<button type="button" class="button primary" data-action="advance"${extra}>${label}</button>` : '';
  let strip = '';
  let actions = '';
  let banner = '';
  if (phase === 'question') {
    strip = questionStrip(party, escape, {host: true, reveal: false});
    actions = next('Reveal the answer');
  } else if (phase === 'reveal') {
    strip = `${questionStrip(party, escape, {host: true, reveal: true})}<div class="edge-order-row"><span class="edge-kicker">DROP ORDER</span>${orderStrip(party, escape)}</div>`;
    actions = next(party.order?.length ? 'Start the drops' : party.round + 1 < party.rounds ? 'Next question' : 'Final scores');
  } else if (phase === 'drop' || phase === 'watch') {
    const dropper = party.dropper ?? party.replay?.dropper;
    const head = () => `<header class="edge-strip is-drops"><div class="edge-strip-top"><span class="edge-kicker">QUESTION ${party.round + 1} OF ${party.rounds} · DROPS</span></div>
      <div class="edge-drops-row"><div class="edge-order-row">${orderStrip(party, escape)}</div>${banner}</div></header>`;
    if (phase === 'drop') {
      const team = party.dropper.teamName ? `<small class="edge-banner-team">for Team ${escape(party.dropper.teamName)}</small>` : '';
      banner = `<div class="edge-banner" style="--seat:${dropper.colour}" role="status"><span>${chip(dropper, escape)}</span>${team}<strong>${computerLevel(party.dropper) ? 'the computer player is choosing a chute' : party.dropper.connected ? 'choose a chute on your phone' : 'their phone has gone quiet'}</strong><small>${plural(party.dropper.pending, 'counter')} to drop</small>${dropClock(party)}</div>`;
      if (party.canLater) actions = `<button type="button" class="button outline" data-action="edge-later">${party.laterTo ? `Pass the drop to ${escape(party.laterTo)}` : party.laterKeeps ? 'Keep their counters for next round' : 'Let them drop later'}</button>`;
    } else {
      const chute = party.chutes.find(entry => entry.id === party.replay.chute);
      const team = party.replay.teamName ? `<small class="edge-banner-team">for Team ${escape(party.replay.teamName)}</small>` : '';
      banner = `<div class="edge-banner" style="--seat:${dropper.colour}" role="status"><span>${chip(dropper, escape)}</span>${team}<strong>${party.replay.auto ? `ran out of time: chute ${chute.id} ${chute.symbol}` : `drops down chute ${chute.id} ${chute.symbol}`}</strong></div>`;
      actions = next('Skip the replay');
    }
    strip = head();
    banner = '';
  } else if (phase === 'finished') {
    return finishedView(state, party, {host: true, canControl, escape, icons});
  }
  const tallyText = party.replay ? replaySummary(party.replay) : '';
  return `<section class="game-panel edge-game edge-tv" data-edge="${phase}">${strip}
    <div class="edge-main"><div class="edge-stage" data-edge-stage role="img" aria-label="The counter tray: a moving brass shelf pushes counters towards the front edge.">
      ${banner}<p class="edge-tally" data-edge-tally hidden role="status">${tallyText}</p></div>${scoreboard(party, escape)}</div>
    ${actions ? `<div class="actions edge-actions">${actions}</div>` : ''}</section>`;
}

function finishedView(state, party, {host, canControl, escape, icons}) {
  const teamPlay = party.teamPlay && party.teams;
  const winners = teamPlay ? party.teams.filter(row => party.winnerTeams?.includes(row.id)).map(row => ({...row, name: 'Team ' + row.name}))
    : party.scores.filter(row => party.winners?.includes(row.id));
  const title = winners.length > 1 ? `Joint winners: ${winners.map(row => escape(row.name)).join(' and ')}` : winners.length ? `${escape(winners[0].name)} wins!` : 'Game over';
  const mine = party.you;
  const place = teamPlay ? (party.yourTeam ? placeOf(party.teams, party.yourTeam.points) : 0)
    : mine ? placeOf(placed(party), mine.points) : 0;
  const lighthouseBy = party.lighthouse?.teamName ? `${escape(party.lighthouse.by.name)} (Team ${escape(party.lighthouse.teamName)})` : escape(party.lighthouse?.by.name ?? '');
  return `<section class="game-panel edge-game edge-finished" data-edge="finished">
    <header class="edge-final-head"><span class="edge-kicker">TUMBLE TRAY · FINAL SCORES</span><h1>${title}</h1>
      <p>${party.lighthouse ? `★ ${lighthouseBy} tipped the Lighthouse token over in round ${party.lighthouse.round}.` : 'The Lighthouse token held on all game.'}</p></header>
    ${!host && mine ? `<p class="edge-note" role="status">${teamPlay ? (party.yourTeam ? `Team ${escape(party.yourTeam.name)} finished ${ordinal(place)} with ${plural(party.yourTeam.points, 'point')}.` : '')
      : party.watching?.includes(mine.id) ? (party.style === 'pot' ? 'You did not take a turn this game, so you are not placed.' : 'You did not answer this game, so you are not placed.') : `You finished ${ordinal(place)} with ${plural(mine.points, 'point')}.`}</p>` : ''}
    ${!host && party.playAlong?.guessed ? `<p class="edge-note">Playing along you got ${party.playAlong.right} of ${party.playAlong.guessed} right.</p>` : ''}
    ${scoreboard(party, escape, {compact: !host})}
    <div class="actions">${canControl ? replayButtons(state, icons) : '<p>Stay here if the captain starts another game.</p>'}</div></section>`;
}

function phoneView(state, party, {canControl, escape, icons}) {
  const phase = state.phase.replace('edge-', '');
  const next = label => canControl ? `<div class="actions edge-actions"><button type="button" class="button primary" data-action="advance">${label}</button></div>` : '';
  const points = party.yourTeam ? `<p class="edge-mine">${teamBadge(party.yourTeam, escape)} has <strong>${plural(party.yourTeam.points, 'point')}</strong></p>`
    : party.you ? `<p class="edge-mine">You have <strong>${plural(party.you.points, 'point')}</strong></p>` : '';
  const badge = teamBadge(party.yourTeam, escape);
  let body = '';
  if (phase === 'question') {
    const q = party.question;
    if (party.canAnswer) {
      body = `<header class="edge-phone-head"><span class="edge-kicker">Q${party.round + 1} OF ${party.rounds}</span> ${questionLevelBadge(q.difficulty)}${badge}<small>${party.teamPlay ? (q.counters === 2 ? 'Hard: worth double for your team' : 'Every right answer helps your team') : q.counters === 2 ? 'Correct earns 2 counters' : 'Correct earns 1 counter'}</small></header>
        <p class="edge-phone-question">${escape(q.prompt)}</p>
        <div class="edge-answers">${q.options.map((option, index) => `<button type="button" class="edge-answer" data-action="edge-answer" data-option="${index}"><i>${letters[index]}</i><span>${escape(option)}</span></button>`).join('')}</div>`;
    } else if (party.selected !== undefined) {
      body = `<header class="edge-phone-head"><span class="edge-kicker">Q${party.round + 1} OF ${party.rounds}</span></header>
        <div class="edge-locked" role="status"><b>${letters[party.selected]}</b><div><strong>Locked in</strong><span>${escape(q.options[party.selected])}</span></div></div>
        <p class="edge-note">Waiting for the others. Speed does not matter.</p>${points}${next('Reveal the answer')}`;
    } else {
      body = `<header class="edge-phone-head"><span class="edge-kicker">Q${party.round + 1} OF ${party.rounds}</span></header><p class="edge-note">You joined after this game started. Watch the TV and play the next one.</p>`;
    }
  } else if (phase === 'reveal') {
    const own = party.results?.find(row => row.id === party.you?.id);
    const teamRow = party.yourTeam && party.teamResults?.find(row => row.id === party.yourTeam.id);
    const position = teamRow ? party.order?.findIndex(row => row.isTeam && row.id === teamRow.id) ?? -1 : party.order?.findIndex(row => row.id === party.you?.id) ?? -1;
    const verdict = !own ? 'Watch the TV.' : teamRow ? (own.right ? 'Correct!' : own.answered ? 'Not this time.' : 'No answer this time.')
      : own.right ? `Correct: you earned ${plural(own.counters - (own.carried ?? 0), 'counter')}.` : own.answered ? 'Not this time.' : 'No answer this time.';
    const teamLine = teamRow ? `<small>Team ${escape(party.yourTeam.name)}: ${teamRow.right} of ${teamRow.here} right, ${plural(teamRow.counters - (teamRow.carried ?? 0), 'counter')}${teamRow.carried ? ` plus ${teamRow.carried} kept from last round` : ''}.</small>` : '';
    const carried = !teamRow && own?.carried ? `<small>Plus ${plural(own.carried, 'counter')} kept from last round.</small>` : '';
    body = `<header class="edge-phone-head"><span class="edge-kicker">Q${party.round + 1} OF ${party.rounds} · ANSWER</span>${badge}</header>
      <div class="edge-verdict" data-right="${Boolean(own?.right)}" role="status">${ownMood(state.player, !own ? '' : own.right ? 'happy' : 'sad')}<strong>${verdict}</strong><span>The answer: ${letters[party.correct]} · ${escape(party.question.options[party.correct])}</span>
      ${teamLine}${carried}</div>
      ${position >= 0 ? `<p class="edge-note">${teamRow ? 'Your team drops' : 'You drop'} ${ordinal(position + 1)} this round.</p>` : ''}${points}${next(party.order?.length ? 'Start the drops' : 'Next question')}`;
  } else if (phase === 'drop' && party.yourDrop) {
    body = `<header class="edge-phone-head is-yours"><span class="edge-kicker">${party.yourTeam ? 'YOUR TEAM’S DROP' : 'YOUR DROP'}</span>${badge}<small>${plural(party.yourCounters, 'counter')} to drop</small></header>
      <p class="edge-phone-prompt">Choose a chute</p>${dropClock(party, {mine: true})}${chuteButtons(party, escape)}
      ${traySvg(party.picture, {label: 'The tray as it stands now. Counters near the front edge fall next.'})}`;
  } else if (phase === 'drop' || phase === 'watch') {
    const dropper = party.dropper ?? party.replay?.dropper;
    const result = party.replay ? `<p class="edge-phone-result" style="animation-delay:${Math.max(0, party.replay.lead + party.replay.run - party.replay.elapsed)}ms" role="status">${escape(dropper.name)}: ${replaySummary(party.replay)}</p>` : '';
    const forTeam = party.teamPlay && (party.dropper?.teamName ?? party.replay?.teamName) ? ` for Team ${escape(party.dropper?.teamName ?? party.replay?.teamName)}` : '';
    body = `<header class="edge-phone-head"><span class="edge-kicker">Q${party.round + 1} OF ${party.rounds} · DROPS</span>${badge}</header>
      <p class="edge-note edge-watch"><strong>Watch the TV.</strong> ${party.replay?.auto ? (party.replay.dropper.id === party.you?.id
        ? `Time ran out, so your counter dropped down chute ${chuteLabel(party, party.replay.chute)} for you.`
        : `Time ran out for ${escape(dropper.name)}${forTeam}: chute ${chuteLabel(party, party.replay.chute)}.`)
        : `${escape(dropper?.name ?? 'A player')} ${phase === 'watch' ? 'is dropping' : 'is choosing a chute'}${forTeam}.`}</p>${phase === 'drop' ? dropClock(party) : ''}${result}
      ${traySvg(party.picture)}${points}${phase === 'watch' ? next('Skip the replay') : ''}`;
  } else if (phase === 'finished') {
    return finishedView(state, party, {host: false, canControl, escape, icons});
  }
  return `<section class="game-panel edge-game edge-phone" data-edge="${phase}">${body}</section>`;
}

// ---------- Pot mode (15 December 2026): drop first, then answer for the pot ----------

const pts = n => plural(n, 'point');
const potOwner = (pot, escape) => `${escape(pot.player.name)}${pot.teamName ? ` <small>for Team ${escape(pot.teamName)}</small>` : ''}`;
function potClock(party, {mine = false} = {}) {
  if (!party.potClock) return '';
  return `<p class="edge-clock" role="timer"><span class="timer" id="timer"></span><small>${mine ? 'If time runs out, the pot goes back on the tray' : 'then the pot goes back on the tray'}</small></p>`;
}
// During a replay the pot shows its amount before this drop until the counters land (the stage swaps the numbers on
// the TV; phones swap them with a CSS delay timed to the replay).
function potAmount(pot, replay, {phone = false} = {}) {
  if (!replay || pot.before === pot.points) return `<b class="edge-pot-number">${pot.points}</b>`;
  const delay = phone ? ` style="animation-delay:${Math.max(0, replay.lead + replay.run - replay.elapsed)}ms"` : '';
  return `<b class="edge-pot-number" data-edge-before${phone ? ` data-phone-swap="out"${delay}` : ''}>${pot.before}</b><b class="edge-pot-number" data-edge-after${phone ? ` data-phone-swap="in"${delay}` : ' hidden'}>${pot.points}</b>`;
}
function potPanel(party, escape, {big = false} = {}) {
  const pot = party.pot;
  if (!pot) return '';
  const dots = Array.from({length: pot.dropsTotal}, (_, index) => `<i class="${index < pot.drops ? 'is-done' : index === pot.drops && party.dropper ? 'is-now' : ''}"></i>`).join('');
  return `<div class="edge-pot-panel${big ? ' is-big' : ''}" style="--seat:${pot.player.colour}" role="status">
    <span class="edge-pot-label">${avatarView(pot.player, escape)}<span><b>${potOwner(pot, escape)}</b> is playing for</span></span>
    <span class="edge-pot-amount">${potAmount(pot, party.replay)}<small>points</small></span>
    ${pot.lighthouse ? '<span class="edge-pot-lh">★ Lighthouse in the pot</span>' : ''}
    <span class="edge-pot-dots" aria-label="${pot.drops} of ${pot.dropsTotal} drops">${dots}</span></div>`;
}
function potOrder(party, escape) {
  if (!party.order?.length) return '';
  return `<ol class="edge-order" aria-label="Turn order">${party.order.map(row => `<li class="${row.current ? 'is-current' : ''}${row.done ? ' is-done' : ''}" style="--seat:${row.colour}">
    ${row.isTeam ? `<i class="edge-team-dot" aria-hidden="true"></i><b>Team ${escape(row.name)}</b>` : `${avatarView(row, escape)}<b>${escape(row.name)}</b>`}${row.counters > 1 ? `<span>×${row.counters}</span>` : ''}${row.deferred ? '<small>later</small>' : ''}</li>`).join('')}</ol>`;
}
const potKicker = party => `ROUND ${party.round + 1} OF ${party.rounds} · POT MODE`;
function verdictLine(verdict, escape, {mine = false} = {}) {
  const who = mine ? 'You' : escape(verdict.player.name);
  if (verdict.empty) return mine ? 'Nothing fell, so there is no question this turn.' : `Nothing fell for ${who}, so there is no question this turn.`;
  if (verdict.noQuestion) return `${who} ${mine ? 'bank' : 'banks'} ${pts(verdict.points)}.`;
  if (verdict.right) return `${mine ? 'Correct! You bank' : `${who} banks`} ${pts(verdict.points)}!`;
  const what = [verdict.returned ? plural(verdict.returned, 'counter') : '', verdict.lighthouse ? 'the Lighthouse token' : ''].filter(Boolean).join(' and ');
  const single = verdict.returned + (verdict.lighthouse ? 1 : 0) === 1;
  const why = verdict.timedOut ? 'Time ran out!' : verdict.answered ? 'Not this time!' : 'No answer!';
  return `${why} The ${what} in ${mine ? 'your' : escape(verdict.player.name) + '’s'} pot ${single ? 'goes' : 'go'} back on the tray.`;
}
function potOptions(party, escape, {reveal}) {
  const q = party.question;
  const chose = party.verdict?.choice;
  return `<ol class="edge-options">${q.options.map((option, index) => `<li data-option="${index}"${reveal ? ` data-correct="${index === party.correct}"` : ''}${reveal && index === chose ? ' data-chosen="true"' : ''}><i>${letters[index]}</i><span>${escape(option)}</span></li>`).join('')}</ol>`;
}

function potTv(state, party, {canControl, escape, icons}) {
  const phase = state.phase.replace('edge-', '');
  const next = label => canControl ? `<button type="button" class="button primary" data-action="advance">${label}</button>` : '';
  let head = '';
  let actions = '';
  let banner = '';
  if (phase === 'drop' || phase === 'watch') {
    const dropper = party.dropper ?? party.replay?.dropper;
    if (phase === 'drop') {
      banner = `<div class="edge-banner" style="--seat:${dropper.colour}" role="status"><span>${chip(dropper, escape)}</span><strong>${party.dropper.connected ? `drop ${party.pot.dropNumber} of ${party.pot.dropsTotal}: choose a chute` : 'their phone has gone quiet'}</strong>${dropClock(party)}</div>`;
      if (party.canLater) actions = `<button type="button" class="button outline" data-action="edge-later">${party.laterTo ? `Pass the turn to ${escape(party.laterTo)}` : party.laterSkips ? 'Skip to their question' : party.laterKeeps ? 'Keep their turn for next round' : 'Let them go later'}</button>`;
    } else {
      const chute = party.chutes.find(entry => entry.id === party.replay.chute);
      banner = `<div class="edge-banner" style="--seat:${dropper.colour}" role="status"><span>${chip(dropper, escape)}</span><strong>${party.replay.auto ? `ran out of time: chute ${chute.id} ${chute.symbol}` : `drops down chute ${chute.id} ${chute.symbol}`}</strong></div>`;
      actions = next('Skip the replay');
    }
    head = `<header class="edge-strip is-drops"><div class="edge-strip-top"><span class="edge-kicker">${potKicker(party)}</span>${potOrder(party, escape)}</div>
      <div class="edge-drops-row">${potPanel(party, escape)}${banner}</div></header>`;
  } else if (phase === 'pot') {
    const q = party.question;
    head = `<header class="edge-strip is-pot" data-words="${questionWords(q)}"><div class="edge-strip-top"><span class="edge-kicker">${potKicker(party)} · FOR THE POT</span>${potClock(party)}</div>
      ${potPanel(party, escape, {big: true})}
      <h2 class="edge-question">${escape(q.prompt)}</h2>${potOptions(party, escape, {reveal: false})}
      <p class="edge-count" role="status">Only ${escape(party.pot.player.name)} answers.${party.playingAlong ? ` ${plural(party.playingAlong, 'player')} playing along.` : ''}</p></header>`;
    if (canControl && !state.ends) actions = next('Close the question');
  } else if (phase === 'verdict') {
    const verdict = party.verdict;
    const q = party.question;
    head = `<header class="edge-strip is-verdict${verdict.right ? ' is-banked' : ''}"${q && !verdict.empty ? ` data-words="${questionWords(q)}"` : ''}><div class="edge-strip-top"><span class="edge-kicker">${potKicker(party)} · ${verdict.empty ? 'EMPTY POT' : verdict.right ? 'BANKED' : 'BACK ON THE TRAY'}</span></div>
      ${q && !verdict.empty ? `<h2 class="edge-question is-small">${escape(q.prompt)}</h2>${potOptions(party, escape, {reveal: true})}` : ''}
      <p class="edge-verdict-line" data-right="${Boolean(verdict.right)}" role="status">${verdictLine(verdict, escape)}</p>
      ${verdict.guessers ? `<p class="edge-count">Playing along: ${verdict.guessedRight} of ${verdict.guessers} got it.</p>` : ''}</header>`;
    actions = next('Next turn');
  } else if (phase === 'finished') {
    return finishedView(state, party, {host: true, canControl, escape, icons});
  }
  const tallyText = party.replay ? replaySummary(party.replay) : '';
  return `<section class="game-panel edge-game edge-tv is-pot-mode" data-edge="${phase}">${head}
    <div class="edge-main"><div class="edge-stage" data-edge-stage role="img" aria-label="The counter tray: a moving brass shelf pushes counters towards the front edge.">
      <p class="edge-tally" data-edge-tally hidden role="status">${tallyText}</p></div>${scoreboard(party, escape)}</div>
    ${actions ? `<div class="actions edge-actions">${actions}</div>` : ''}</section>`;
}

function potPhone(state, party, {canControl, escape, icons}) {
  const phase = state.phase.replace('edge-', '');
  const next = label => canControl ? `<div class="actions edge-actions"><button type="button" class="button primary" data-action="advance">${label}</button></div>` : '';
  const points = party.yourTeam ? `<p class="edge-mine">${teamBadge(party.yourTeam, escape)} has <strong>${pts(party.yourTeam.points)}</strong></p>`
    : party.you ? `<p class="edge-mine">You have <strong>${pts(party.you.points)}</strong></p>` : '';
  const badge = teamBadge(party.yourTeam, escape);
  const kicker = `R${party.round + 1} OF ${party.rounds} · POT`;
  const pot = party.pot;
  let body = '';
  if (phase === 'drop' && party.yourDrop) {
    body = `<header class="edge-phone-head is-yours"><span class="edge-kicker">${party.yourTeam ? 'YOUR TEAM’S TURN' : 'YOUR TURN'}</span>${badge}<small>Drop ${pot.dropNumber} of ${pot.dropsTotal}</small></header>
      <p class="edge-phone-pot">In your pot: <b>${pts(pot.points)}</b>${pot.lighthouse ? ' <span class="edge-lh">★</span>' : ''}</p>
      <p class="edge-phone-prompt">Choose a chute</p>${dropClock(party, {mine: true})}${chuteButtons(party, escape)}
      <p class="edge-note">After your last drop you answer one question for the whole pot.</p>
      ${traySvg(party.picture, {label: 'The tray as it stands now. Counters near the front edge fall next.'})}`;
  } else if (phase === 'drop' || phase === 'watch') {
    const mine = pot?.yours;
    const result = party.replay ? `<p class="edge-phone-result" style="animation-delay:${Math.max(0, party.replay.lead + party.replay.run - party.replay.elapsed)}ms" role="status">${mine ? 'Your drop' : escape(party.replay.dropper.name)}: ${replaySummary(party.replay)}</p>` : '';
    body = `<header class="edge-phone-head${mine ? ' is-yours' : ''}"><span class="edge-kicker">${mine ? 'YOUR TURN' : kicker}</span>${badge}</header>
      <p class="edge-note edge-watch"><strong>Watch the TV.</strong> ${mine ? (party.replay?.auto ? `Time ran out, so your counter dropped down chute ${chuteLabel(party, party.replay.chute)}.` : 'Your counter is dropping.')
        : `${escape(pot?.player.name ?? 'A player')} is ${phase === 'watch' ? 'dropping' : 'choosing a chute'} (drop ${pot?.dropNumber ?? 1} of ${pot?.dropsTotal ?? 3}).`}</p>
      ${pot ? `<p class="edge-phone-pot">${mine ? 'In your pot' : 'In the pot'}: ${potAmount(pot, party.replay, {phone: true})} <small>points</small></p>` : ''}
      ${phase === 'drop' ? dropClock(party) : ''}${result}${traySvg(party.picture)}${points}${phase === 'watch' ? next('Skip the replay') : ''}`;
  } else if (phase === 'pot') {
    const q = party.question;
    const buttons = `<div class="edge-answers">${q.options.map((option, index) => `<button type="button" class="edge-answer" data-action="edge-answer" data-option="${index}"><i>${letters[index]}</i><span>${escape(option)}</span></button>`).join('')}</div>`;
    if (party.canAnswer) {
      body = `<header class="edge-phone-head is-yours"><span class="edge-kicker">FOR ${pts(pot.points).toUpperCase()}</span> ${questionLevelBadge(q.difficulty)}${badge}</header>
        <p class="edge-phone-question">${escape(q.prompt)}</p>${buttons}${potClock(party, {mine: true})}
        <p class="edge-note">Right banks the pot. Wrong puts it back on the tray.</p>`;
    } else if (party.canGuess) {
      body = `<header class="edge-phone-head"><span class="edge-kicker">${kicker}</span>${badge}<small>Play along</small></header>
        <p class="edge-note"><strong>${escape(pot.player.name)}</strong> is answering for <strong>${pts(pot.points)}</strong>. Lock your own guess: it stays private and scores nothing.</p>
        <p class="edge-phone-question">${escape(q.prompt)}</p>${buttons}${potClock(party)}`;
    } else if (party.selected !== undefined) {
      body = `<header class="edge-phone-head"><span class="edge-kicker">${kicker}</span>${badge}</header>
        <div class="edge-locked" role="status"><b>${letters[party.selected]}</b><div><strong>Your play-along guess</strong><span>${escape(q.options[party.selected])}</span></div></div>
        <p class="edge-note">Waiting for ${escape(pot.player.name)} to answer for ${pts(pot.points)}.</p>${potClock(party)}${points}`;
    } else {
      body = `<header class="edge-phone-head"><span class="edge-kicker">${kicker}</span>${badge}</header>
        <p class="edge-note edge-watch"><strong>Watch the TV.</strong> ${escape(pot.player.name)} is answering for ${pts(pot.points)}.</p>${points}`;
    }
  } else if (phase === 'verdict') {
    const verdict = party.verdict;
    const own = verdict.yours;
    const guess = verdict.yourGuess;
    body = `<header class="edge-phone-head"><span class="edge-kicker">${kicker} · RESULT</span>${badge}</header>
      <div class="edge-verdict" data-right="${Boolean(verdict.right)}" role="status">${ownMood(state.player, own && !verdict.empty ? verdict.right || verdict.noQuestion ? 'happy' : 'sad' : guess ? guess.right ? 'happy' : 'sad' : '')}<strong>${verdictLine(verdict, escape, {mine: own})}</strong>
      ${party.question && !verdict.empty ? `<span>The answer: ${letters[party.correct]} · ${escape(party.question.options[party.correct])}</span>` : ''}
      ${guess ? `<small>Your play-along guess was ${guess.right ? 'right' : 'wrong'}.</small>` : ''}</div>${points}${next('Next turn')}`;
  } else if (phase === 'finished') {
    return finishedView(state, party, {host: false, canControl, escape, icons});
  }
  return `<section class="game-panel edge-game edge-phone is-pot-mode" data-edge="${phase}">${body}</section>`;
}

export function edgeView(state, {host, canControl, escape, icons}) {
  const party = state.party;
  if (party?.type !== 'edge') return '';
  if (party.style === 'pot') return host ? potTv(state, party, {canControl, escape, icons}) : potPhone(state, party, {canControl, escape, icons});
  return host ? tvView(state, party, {canControl, escape, icons}) : phoneView(state, party, {canControl, escape, icons});
}

let stage = null;
let stageKey = '';
/** After each render: put the persistent tray canvas into this render's stage and give it the latest state. */
export function syncEdgeStage(app, state, {host, reducedMotion = false} = {}) {
  const container = host && state?.mode === 'edge' ? app.querySelector('[data-edge-stage]') : null;
  const key = state ? state.code + '/' + state.game + '/' + reducedMotion : '';
  if (!container) { if (stage && (!state || state.mode !== 'edge' || state.phase === 'lobby')) { stage.dispose(); stage = null; stageKey = ''; } else stage?.detach(); return; }
  if (stage && stageKey !== key) { stage.dispose(); stage = null; }
  if (!stage) { stage = createEdgeStage({reducedMotion}); stageKey = key; }
  stage.attach(container);
  stage.update(state.party);
}
