// Over the Edge on the TV and phones. The TV carries the show: the question strip, then the drop order, the tray
// itself (3D, or flat for reduced motion and screens without WebGL) and the scoreboard. A phone does one thing at a
// time: answer, see what you earned, choose a chute when it is your drop, or watch.
import {questionLevelBadge} from './question-level.js';
import {avatarView} from './party-views.js';
import {replayButtons} from './game-night.js';
import {traySvg} from './over-the-edge/flat.js';
import {createEdgeStage} from './over-the-edge/stage.js';

const letters = ['A', 'B', 'C', 'D'];
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const ordinal = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
const shapes = {circle: '●', triangle: '▲', square: '■', star: '★'};

function chip(seat, escape, extra = '') {
  return `<span class="edge-chip" style="--seat:${seat.colour}">${avatarView(seat, escape)}<b>${escape(seat.name)}</b>${extra}</span>`;
}

function scoreboard(party, escape, {compact = false} = {}) {
  const rows = party.scores.map((row, index) => `<li style="--seat:${row.colour}"${row.connected ? '' : ' data-away="true"'}>
    <span class="edge-rank">${index + 1}</span>${avatarView(row, escape)}<span class="edge-name">${escape(row.name)}${row.lighthouse ? ' <i class="edge-lh" title="Won the Lighthouse token">★</i>' : ''}</span>
    <strong>${row.points}</strong><small>${plural(row.dropped, 'drop')}</small></li>`).join('');
  return `<aside class="edge-board${compact ? ' is-compact' : ''}" aria-label="Scores"><h2>Points</h2><ol>${rows}</ol>
    <p class="edge-board-note">${party.lighthouse ? `★ ${escape(party.lighthouse.by.name)} won the Lighthouse (15)` : '★ Lighthouse token: 15 points'}</p></aside>`;
}

function orderStrip(party, escape) {
  if (!party.order?.length) return '<p class="edge-order-empty">Nobody earned a counter this time.</p>';
  return `<ol class="edge-order" aria-label="Drop order">${party.order.map(row => `<li class="${row.current ? 'is-current' : ''}${row.done ? ' is-done' : ''}" style="--seat:${row.colour}">
    ${avatarView(row, escape)}<b>${escape(row.name)}</b><span>×${row.counters}</span>${row.deferred ? '<small>later</small>' : ''}</li>`).join('')}</ol>`;
}

function questionStrip(party, escape, {host, reveal}) {
  const q = party.question;
  if (!q) return '';
  const earn = q.counters === 2 ? 'A hard one: correct earns 2 counters' : 'Correct earns 1 counter';
  return `<header class="edge-strip${reveal ? ' is-reveal' : ''}">
    <div class="edge-strip-top"><span class="edge-kicker">QUESTION ${party.round + 1} OF ${party.rounds}</span> ${questionLevelBadge(q.difficulty)}<span class="edge-earn">${earn}</span></div>
    <h2 class="edge-question">${escape(q.prompt)}</h2>
    <ol class="edge-options">${q.options.map((option, index) => `<li data-option="${index}"${reveal ? ` data-correct="${index === party.correct}"` : ''}><i>${letters[index]}</i><span>${escape(option)}</span></li>`).join('')}</ol>
    ${host && !reveal ? `<p class="edge-count" role="status">${party.answered} of ${party.responseTarget} answered</p>` : ''}</header>`;
}

function chuteButtons(party, escape) {
  return `<div class="edge-chutes" role="group" aria-label="Choose a chute">${party.chutes.map(chute => `<button type="button" class="edge-chute" data-action="edge-drop" data-chute="${chute.id}" style="--chute:${chute.colour}" aria-label="Chute ${chute.id}, ${escape(chute.name)} ${chute.shape}">
    <span class="edge-chute-shape" aria-hidden="true">${shapes[chute.shape] ?? chute.symbol}</span><strong>${chute.id}</strong><small>${escape(chute.name)}</small></button>`).join('')}</div>`;
}

function replaySummary(replay) {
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
      banner = `<div class="edge-banner" style="--seat:${dropper.colour}" role="status"><span>${chip(dropper, escape)}</span><strong>${party.dropper.connected ? 'choose a chute on your phone' : 'their phone has gone quiet'}</strong><small>${plural(party.dropper.pending, 'counter')} to drop</small></div>`;
      if (party.canLater) actions = `<button type="button" class="button outline" data-action="edge-later">${party.laterKeeps ? 'Keep their counters for next round' : 'Let them drop later'}</button>`;
    } else {
      const chute = party.chutes.find(entry => entry.id === party.replay.chute);
      banner = `<div class="edge-banner" style="--seat:${dropper.colour}" role="status"><span>${chip(dropper, escape)}</span><strong>drops down chute ${chute.id} ${chute.symbol}</strong></div>`;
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
  const winners = party.scores.filter(row => party.winners?.includes(row.id));
  const title = winners.length > 1 ? `Joint winners: ${winners.map(row => escape(row.name)).join(' and ')}` : winners.length ? `${escape(winners[0].name)} wins!` : 'Game over';
  const mine = party.you;
  const place = mine ? party.scores.findIndex(row => row.id === mine.id) + 1 : 0;
  return `<section class="game-panel edge-game edge-finished" data-edge="finished">
    <header class="edge-final-head"><span class="edge-kicker">OVER THE EDGE · FINAL SCORES</span><h1>${title}</h1>
      <p>${party.lighthouse ? `★ ${escape(party.lighthouse.by.name)} tipped the Lighthouse token over in round ${party.lighthouse.round}.` : 'The Lighthouse token held on all game.'}</p></header>
    ${!host && mine ? `<p class="edge-note" role="status">${party.watching?.includes(mine.id) ? 'You did not answer this game, so you are not placed.' : `You finished ${ordinal(place)} with ${plural(mine.points, 'point')}.`}</p>` : ''}
    ${scoreboard(party, escape, {compact: !host})}
    <div class="actions">${canControl ? replayButtons(state, icons) : '<p>Stay here if the captain starts another game.</p>'}</div></section>`;
}

function phoneView(state, party, {canControl, escape, icons}) {
  const phase = state.phase.replace('edge-', '');
  const next = label => canControl ? `<div class="actions edge-actions"><button type="button" class="button primary" data-action="advance">${label}</button></div>` : '';
  const points = party.you ? `<p class="edge-mine">You have <strong>${plural(party.you.points, 'point')}</strong></p>` : '';
  let body = '';
  if (phase === 'question') {
    const q = party.question;
    if (party.canAnswer) {
      body = `<header class="edge-phone-head"><span class="edge-kicker">Q${party.round + 1} OF ${party.rounds}</span> ${questionLevelBadge(q.difficulty)}<small>${q.counters === 2 ? 'Correct earns 2 counters' : 'Correct earns 1 counter'}</small></header>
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
    const position = party.order?.findIndex(row => row.id === party.you?.id) ?? -1;
    const verdict = !own ? 'Watch the TV.' : own.right ? `Correct: you earned ${plural(own.counters - (own.carried ?? 0), 'counter')}.` : own.answered ? 'Not this time.' : 'No answer this time.';
    body = `<header class="edge-phone-head"><span class="edge-kicker">Q${party.round + 1} OF ${party.rounds} · ANSWER</span></header>
      <div class="edge-verdict" data-right="${Boolean(own?.right)}" role="status"><strong>${verdict}</strong><span>The answer: ${letters[party.correct]} · ${escape(party.question.options[party.correct])}</span>
      ${own?.carried ? `<small>Plus ${plural(own.carried, 'counter')} kept from last round.</small>` : ''}</div>
      ${position >= 0 ? `<p class="edge-note">You drop ${ordinal(position + 1)} this round.</p>` : ''}${points}${next(party.order?.length ? 'Start the drops' : 'Next question')}`;
  } else if (phase === 'drop' && party.yourDrop) {
    body = `<header class="edge-phone-head is-yours"><span class="edge-kicker">YOUR DROP</span><small>${plural(party.yourCounters, 'counter')} to drop</small></header>
      <p class="edge-phone-prompt">Choose a chute</p>${chuteButtons(party, escape)}
      ${traySvg(party.picture, {label: 'The tray as it stands now. Counters near the front edge fall next.'})}`;
  } else if (phase === 'drop' || phase === 'watch') {
    const dropper = party.dropper ?? party.replay?.dropper;
    const result = party.replay ? `<p class="edge-phone-result" style="animation-delay:${Math.max(0, party.replay.lead + party.replay.run - party.replay.elapsed)}ms" role="status">${escape(dropper.name)}: ${replaySummary(party.replay)}</p>` : '';
    body = `<header class="edge-phone-head"><span class="edge-kicker">Q${party.round + 1} OF ${party.rounds} · DROPS</span></header>
      <p class="edge-note edge-watch"><strong>Watch the TV.</strong> ${escape(dropper?.name ?? 'A player')} ${phase === 'watch' ? 'is dropping' : 'is choosing a chute'}.</p>${result}
      ${traySvg(party.picture)}${points}${phase === 'watch' ? next('Skip the replay') : ''}`;
  } else if (phase === 'finished') {
    return finishedView(state, party, {host: false, canControl, escape, icons});
  }
  return `<section class="game-panel edge-game edge-phone" data-edge="${phase}">${body}</section>`;
}

export function edgeView(state, {host, canControl, escape, icons}) {
  const party = state.party;
  if (party?.type !== 'edge') return '';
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
  if (!stage) { stage = createEdgeStage({reducedMotion, forceFlat: new URLSearchParams(location.search).has('flat')}); stageKey = key; }
  stage.attach(container);
  stage.update(state.party);
}
