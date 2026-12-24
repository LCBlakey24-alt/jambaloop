// The television presents the shared board. Each phone's topic menu is local:
// only committing a tile or an answer sends a request to the room.
import { categories } from './game-config.js';
import { computerLevel, computerTag, face, ownMood } from './player-face.js';
import { replayButtons } from './game-night.js';
import { winnerBanner } from './result-highlights.js';

let lastMenu;
const score = number => (number ?? 0).toLocaleString('en-GB');
const letters = ['A', 'B', 'C', 'D'];
const topicIcons = new Map(categories.map(([id, , , icon]) => [id, icon]));

function topicMark(category) {
  const icon = topicIcons.get(category) ?? 'layout-grid';
  return `<i class="gg-topic-mark" aria-hidden="true" style="--gg-topic-icon:url('/icons/${icon}.svg')"></i>`;
}

function currentMenu(state) {
  const key = [state.code, state.game, state.party.turn, state.player?.id].join('/');
  if (lastMenu?.key !== key) lastMenu = {key, topic:null};
  return lastMenu;
}

function header(state, host) {
  const party = state.party;
  const final = state.phase === 'finished';
  return `<header class="gg-head">
    <span class="gg-sign"${host ? '' : ' aria-hidden="true"'}><i aria-hidden="true"></i>${host ? '<span>Grid <b>Gambit</b></span>' : ''}</span>
    <span class="gg-readout">${final ? 'Final scores' : `Turn <b>${party.turn}</b>`}</span>
    ${host && !final ? `<span class="gg-readout"><b>${party.remaining}</b> tiles left</span>` : ''}
    ${!host && state.player ? `<span class="gg-personal" aria-label="Your score, ${score(state.player.score)} points">${score(state.player.score)} <small>pts</small></span>` : ''}
  </header>`;
}

function board(party, escape) {
  return `<table class="gg-board" data-gg-board aria-label="Grid Gambit board, six topics and six point values">
    <thead><tr><th scope="col" class="gg-axis">Level</th>${party.board.map(column => `<th scope="col"><span class="gg-column-label">${topicMark(column.category)}<span>${escape(column.name)}</span></span></th>`).join('')}</tr></thead>
    <tbody>${party.board[0].tiles.map((first, index) => `<tr><th scope="row" class="gg-axis"><span class="sr-only">Level </span>${first.level}</th>${party.board.map(column => {
      const tile = column.tiles[index];
      return `<td data-gg-tile="${escape(tile.id)}"${tile.used ? ' data-gg-used' : ''}>
        <span class="gg-square">${tile.used ? '<span aria-hidden="true">×</span><span class="sr-only">Used</span>' : score(tile.points)}</span></td>`;
    }).join('')}</tr>`).join('')}</tbody></table>`;
}

function standings(players, escape, limit) {
  let rank = 0;
  return `<ol class="gg-standings" aria-label="Standings">${players.slice(0,limit).map((player,index) => {
    if (!index || players[index-1].score !== player.score) rank = index+1;
    return `<li value="${rank}"><span class="gg-place" aria-label="Place ${rank}">${rank}</span>${face(player)}<span class="gg-name">${escape(player.name)}${computerTag(player)}</span><strong>${score(player.score)}</strong></li>`;
  }).join('')}</ol>`;
}

function phoneBoard(state, escape, pending) {
  const party = state.party;
  const menu = currentMenu(state);
  const columnIndex = menu.topic;
  const selected = columnIndex !== null && party.board[columnIndex]?.tiles.some(tile=>!tile.used);
  if (!selected) menu.topic = null;
  return `<div class="gg-menu" data-gg-menu data-gg-menu-key="${escape(menu.key)}">
    <section data-gg-topics${selected ? ' hidden' : ''}>
      <div class="gg-turn-call"><h1>Your move</h1><p class="gg-instruction">Choose a topic.</p></div>
      <div class="gg-picks">${party.board.map((column,index) => {
        const left = column.tiles.filter(tile=>!tile.used).length;
        return `<button type="button" class="gg-choice gg-topic" data-action="grid-topic" data-gg-topic="${index}"${!left || pending ? ' disabled' : ''}>
          ${topicMark(column.category)}<strong>${escape(column.name)}</strong><small>${left ? left+' left' : 'Cleared'}</small></button>`;
      }).join('')}</div>
    </section>
    ${party.board.map((column,index) => `<section data-gg-levels="${index}"${!selected || index !== columnIndex ? ' hidden' : ''}>
      <button type="button" class="gg-back" data-action="grid-topics-back" data-gg-topics-back>‹ Topics</button>
      <h1 class="gg-level-heading" tabindex="-1">${topicMark(column.category)}${escape(column.name)}</h1><p class="gg-instruction">Choose a value. Higher levels are harder.</p>
      <div class="gg-picks">${column.tiles.map(tile=>`<button type="button" class="gg-choice gg-value" data-action="grid-pick" data-gg-tile="${escape(tile.id)}" ${tile.used ? 'data-gg-used disabled' : pending ? 'disabled' : ''}>
        <small>Level ${tile.level}</small><strong>${tile.used ? 'Used' : score(tile.points)}</strong></button>`).join('')}</div>
    </section>`).join('')}
  </div>`;
}

// Native buttons provide keyboard and Fire TV remote activation. Keeping the
// menu step in this module also preserves it across unrelated room updates.
export function handleGridGambitTopic(button) {
  const menu = button.closest('[data-gg-menu]');
  if (!menu || !lastMenu || lastMenu.key !== menu.dataset.ggMenuKey || button.disabled) return false;
  const topics = menu.querySelector('[data-gg-topics]');
  const previous = lastMenu.topic;
  if (button.dataset.action === 'grid-topic') {
    lastMenu.topic = Number(button.dataset.ggTopic);
  } else if (button.dataset.action === 'grid-topics-back') {
    lastMenu.topic = null;
  } else return false;
  topics.hidden = lastMenu.topic !== null;
  for (const levels of menu.querySelectorAll('[data-gg-levels]')) {
    levels.hidden = Number(levels.dataset.ggLevels) !== lastMenu.topic;
    if (!levels.hidden) levels.querySelector('h1').focus({preventScroll:true});
  }
  if (!topics.hidden) topics.querySelector(`[data-gg-topic="${previous}"]`)?.focus({preventScroll:true});
  return true;
}

function ticket(selected, escape) {
  if (!selected) return '';
  return `<div class="gg-ticket" aria-label="${escape(selected.name)}, level ${selected.level}, ${selected.points} points">
    ${topicMark(selected.category)}<span>${escape(selected.name)}</span><small>Level ${selected.level}</small><strong>${score(selected.points)} <i>pts</i></strong></div>`;
}

function choices(party, active, reveal, escape, pending) {
  const q = party.question;
  if (!q) return '';
  return `<div class="gg-questionset"><h1>${escape(q.prompt)}</h1>
    <div class="gg-answers" aria-label="Answer choices">${q.options.map((option,i) => {
      const correct = reveal && party.result?.correct === i;
      const wrong = reveal && party.result?.choice === i && !correct;
      const inside = `<span class="gg-letter" aria-hidden="true">${correct ? '✓' : wrong ? '×' : letters[i]}</span><span>${escape(option)}</span>${correct || wrong ? `<span class="sr-only"> · ${correct ? 'Correct answer' : 'Incorrect choice'}</span>` : ''}`;
      return active && !reveal ? `<button type="button" class="gg-answer" data-action="grid-answer" data-gg-option="${i}"${pending ? ' disabled' : ''}>${inside}</button>`
        : `<div class="gg-answer" ${correct ? 'data-correct' : wrong ? 'data-wrong' : ''}>${inside}</div>`;
    }).join('')}</div></div>`;
}

function sourceLink(reference, escape) {
  if (!reference) return '';
  try {
    const url = new URL(reference);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    return `<a class="gg-source" href="${escape(url.href)}" target="_blank" rel="noopener noreferrer">Source · ${escape(url.hostname.replace(/^www\./,''))} <span aria-hidden="true">↗</span></a>`;
  } catch {
    return '';
  }
}

// Play along: everyone not on turn may lock one private guess. It scores nothing and nobody else sees it.
function playAlong(party, escape, pending) {
  const q = party.question;
  if (!q) return '';
  const mine = party.yourGuess?.option;
  return `<div class="gg-along" data-gg-along><p class="gg-along-head"><b>${escape(party.active.name)}’s question</b><small>Play along · private, scores nothing</small></p>
    <div class="gg-questionset"><h1>${escape(q.prompt)}</h1>
    <div class="gg-answers" aria-label="Play-along choices">${q.options.map((option,i) => {
      const inside = `<span class="gg-letter" aria-hidden="true">${letters[i]}</span><span>${escape(option)}</span>`;
      return party.canGuess ? `<button type="button" class="gg-answer" data-action="grid-along" data-gg-option="${i}"${pending ? ' disabled' : ''}>${inside}</button>`
        : `<div class="gg-answer"${mine === i ? ' data-gg-mine' : ''}>${inside}${mine === i ? '<span class="sr-only"> · your guess</span>' : ''}</div>`;
    }).join('')}</div></div>
    ${mine !== undefined ? `<p class="gg-along-note" role="status">Guess locked: ${letters[mine]}. Watch the TV.</p>` : ''}</div>`;
}

function follow(party, escape) {
  return `<div class="gg-follow" data-gg-follow>
    <span class="gg-player-seal">${face(party.active)}</span>
    <h1>${escape(party.active.name)}’s turn${computerTag(party.active)}</h1>
    <p>${party.selected ? 'Watch the TV for their question.' : 'They’re choosing a tile.'}</p>
  </div>`;
}

function final(state, host, canControl, escape, icons) {
  const players = state.players ?? [];
  const leaders = players.filter(player=>player.score === players[0]?.score);
  const title = host ? leaders.length === 1 ? escape(leaders[0].name)+' wins!' : leaders.length+' joint winners'
    : state.rank === 1 ? 'You finished first!' : 'Your final score';
  const summary = host ? `${score(players[0]?.score)} points` : `${score(state.player?.score)} points · Place ${state.rank} of ${state.playerCount}`;
  return `<div class="gg-final" data-gg-final>
    <div class="gg-finish-head"><span class="gg-trophy" aria-hidden="true">✦</span><div><h1>${title}</h1><p>${summary}</p></div></div>
    ${host ? players.length ? standings(players,escape,players.length) : '' : winnerBanner(state,escape)}
    ${!host && state.party.playAlong?.guessed ? `<p class="gg-along-note">Playing along you got ${state.party.playAlong.right} of ${state.party.playAlong.guessed} right.</p>` : ''}
    ${canControl ? `<div class="gg-actions">${replayButtons(state,icons)}</div>` : ''}
  </div>`;
}

export function gridGambitView(state, {host,canControl,escape,icons,pending=false}) {
  const party = state.party;
  if (party?.type !== 'gridgambit' || !party.board?.length) return '';
  const name = escape(party.active?.name ?? 'Player');
  // A computer player's turn: it chooses and answers on the server, not on a phone.
  const computer = Boolean(computerLevel(party.active));
  const active = !host && party.isActive;
  let content = '';
  let controls = '';
  if (state.phase === 'finished') content = final(state,host,canControl,escape,icons);
  else if (state.phase === 'grid-pick') {
    if (host) {
      content = `<div class="gg-board-intro"><div>${face(party.active)}<h1>${name}’s move${computerTag(party.active)}</h1></div><span>${computer ? 'The computer player is choosing a topic and value' : 'Choose a topic and value on your phone'}</span></div>${board(party,escape)}`;
      if (state.players?.length) content += standings(state.players,escape,4);
    } else content = active ? phoneBoard(state,escape,pending) : follow(party,escape);
  } else if (state.phase === 'grid-question') {
    content = ticket(party.selected,escape);
    if (host || active) {
      content += choices(party,active,false,escape,pending);
      if (host) content += `<p class="gg-turn-note">${face(party.active)}${name} ${computer ? 'is thinking' : 'is answering on their phone'}${party.playingAlong ? ` · <span data-gg-playing>${party.playingAlong} playing along</span>` : ''}</p>`;
    } else content += party.question ? playAlong(party,escape,pending) : follow(party,escape);
  } else if (state.phase === 'grid-reveal') {
    const result = party.result ?? {};
    const verdict = result.timedOut ? 'Time’s up' : result.skipped ? 'Turn skipped' : result.points ? (active ? 'You got it right!' : name+' got it right!') : (active ? 'Your answer missed' : name+' missed this one');
    const room = result.guessers ? `<small class="gg-along-result" data-gg-along-result>${result.guessedRight} of ${result.guessers} playing along got it</small>` : '';
    const own = !host && party.yourGuess ? `<small class="gg-along-result">${party.yourGuess.right ? 'Your play-along guess was right' : 'Your play-along guess missed'}</small>` : '';
    content = ticket(party.selected,escape)+`<div class="gg-verdict" data-gg-verdict role="status">${host ? result.skipped || !party.active ? '' : ownMood(party.active, result.points ? 'happy' : 'sad') : active ? ownMood(state.player, result.skipped ? '' : result.points ? 'happy' : 'sad') : party.yourGuess ? ownMood(state.player, party.yourGuess.right ? 'happy' : 'sad') : ''}<b>${result.points ? '+'+score(result.points) : '0'} <small>pts</small></b><strong>${verdict}</strong>${host ? room : own}</div>`;
    if (host) content += choices(party,false,true,escape,false);
    else if (party.question && Number.isInteger(result.correct)) {
      // The question is already public at the reveal (the TV shows it); a tall phone shows it above the answer.
      content += `<div class="gg-reveal-phone"><small class="gg-reveal-asked">The question</small><p class="gg-reveal-prompt">${escape(party.question.prompt ?? '')}</p><small>Correct answer</small><p>${escape(party.question.options[result.correct])}</p></div>`;
    }
    if (host) controls = sourceLink(party.question?.source,escape);
    if (canControl) controls += `<button type="button" class="gg-next" data-action="advance">${party.remaining ? 'Next turn' : 'Final scores'} <span aria-hidden="true">→</span></button>`;
  } else return '';
  if (host && ['grid-question','grid-pick'].includes(state.phase)) {
    if (party.canSkip) controls = `<div class="gg-disconnected"><span>${name} disconnected</span><button type="button" class="gg-next" data-action="grid-skip">Skip turn</button></div>`;
    else if (party.canPass) controls = '<button type="button" class="gg-back" data-action="grid-pass">Pass turn</button>';
  }
  return `<section class="game-panel gg-stage ${host ? 'gg-tv' : 'gg-phone'}" data-gg-phase="${escape(state.phase)}" data-gg-turn="${party.turn}" data-gg-selected="${escape(party.selected?.id ?? '')}" aria-label="Grid Gambit">${header(state,host)}
    <div class="gg-body">${content}</div>${controls ? `<footer class="gg-controls">${controls}</footer>` : ''}</section>`;
}
