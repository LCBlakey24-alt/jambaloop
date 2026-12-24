import { questionLevelBadge } from './question-level.js';
import { replayButtons } from './game-night.js';
import { partyFinale } from './party-finale.js';
import { socialModes, modes } from './game-config.js';
import { gameViews, holdingView } from './view-loader.js';
import { ownMood } from './player-face.js';

// A big room writes more answers than one TV screen can hold, and nobody on a sofa can scroll. The TV turns through
// them a page at a time and says which are showing. Phones keep the whole list.
const pageTurn = {key: '', first: 0, pages: 1, until: 0};
/** Marks a TV answer grid for paging. The same round and stage keep their page while votes redraw the screen. */
export const answerPages = state => ` data-answer-pages="${state.game}-${state.index}-${state.phase}-${state.party?.stage ?? ''}"`;
/** An empty line that showAnswerPage fills in only when there is more than one page. */
export const pageNote = () => '<p class="party-ballot-note" data-answer-page-note hidden></p>';
/** The line above the answers. The TV's is rewritten by showAnswerPage once it knows what fits. */
export const ballotNote = (count, {host, voting}) => host
  ? voting && count > 6 ? `<p class="party-ballot-note" data-answer-page-note>All ${count} entries are included.</p>` : pageNote()
  : voting && count > 6 ? `<p class="party-ballot-note">All ${count} entries are included. Scroll to see every choice before voting.</p>` : '';
/** Which cards share a page: whole rows only, as many as the height holds. `boxes` are {top, bottom} in order.
 * Layout positions, not the painted ones: cards are still sliding in when they are first measured. */
export function pageStarts(boxes, height) {
  const starts = [0];
  let top = boxes[0]?.top ?? 0;
  for (let i = 1; i < boxes.length; i++) {
    if (boxes[i].top <= boxes[i - 1].top + 2) continue;
    let bottom = boxes[i].bottom;
    for (let j = i + 1; j < boxes.length && boxes[j].top <= boxes[i].top + 2; j++) bottom = Math.max(bottom, boxes[j].bottom);
    if (bottom - top > height + 1) { starts.push(i); top = boxes[i].top; }
  }
  return starts;
}
/**
 * Shows the TV's current page of answers. Call with `measure` after a render or a resize, before the screen paints;
 * the clock calls it without, and it does nothing until the page has had its time.
 */
export function showAnswerPage(root, {measure = false, now = Date.now()} = {}) {
  if (!measure && (pageTurn.pages < 2 || now < pageTurn.until)) return;
  const grid = root.querySelector('.host-screen [data-answer-pages]');
  if (!grid) { pageTurn.pages = 1; pageTurn.key = ''; return; }
  const cards = [...grid.children];
  for (const card of cards) card.hidden = false;
  // The cards' shadows need a few pixels of their own at the bottom.
  const measured = () => pageStarts(cards.map(card => ({top: card.offsetTop, bottom: card.offsetTop + card.offsetHeight + 4})),
    grid.clientHeight - parseFloat(getComputedStyle(grid).paddingTop));
  const note = root.querySelector('[data-answer-page-note]');
  let starts = measured();
  // Showing the line above takes room from the cards, so they are measured again beneath it.
  if (note && starts.length > 1 && !note.textContent) {
    note.textContent = 'Showing';
    note.hidden = false;
    starts = measured();
  }
  const same = pageTurn.key === grid.dataset.answerPages;
  const turn = same && now >= pageTurn.until;
  // Remembered by answer, not by page number: when a timer bar comes or goes and the pages change size, the TV stays
  // with the answers people were reading.
  let page = same ? starts.filter(start => start <= pageTurn.first).length - 1 : 0;
  if (turn) page = (page + 1) % starts.length;
  const from = starts[page], to = starts[page + 1] ?? cards.length;
  Object.assign(pageTurn, {key: grid.dataset.answerPages, first: from, pages: starts.length});
  // About a second an answer, between seven and fourteen seconds a page.
  if (!same || turn) pageTurn.until = now + Math.min(14000, Math.max(7000, (to - from) * 1000));
  if (starts.length < 2) return;
  cards.forEach((card, i) => { card.hidden = i < from || i >= to; });
  // The new page fades in; a redraw of the same page does not.
  grid.toggleAttribute('data-turned', turn);
  if (note) {
    note.textContent = `Showing ${from + 1}–${to} of ${cards.length} · page ${page + 1} of ${starts.length}`;
  }
}

// Each game's own view arrives only when that game is on screen (public/view-loader.js). The screen asks
// `gameViews.need(mode)` before drawing, so by the time these run their module is here.
const lazy = (key, name) => (...args) => gameViews.module(key)[name](...args);
const gridGambitView = lazy('grid-gambit-view', 'gridGambitView');
const moreLessView = lazy('more-less-view', 'moreLessView');
const debateView = lazy('debate-view', 'debateView');
const forkView = lazy('fork-view', 'forkView');
const samePageView = lazy('same-page-view', 'samePageView');
const spotlightView = lazy('spotlight-view', 'spotlightView');
const brainLadderView = lazy('brain-ladder-view', 'brainLadderView');
const topAnswersView = lazy('top-answers-view', 'topAnswersView');
const rareFindView = lazy('rare-find-view', 'rareFindView');
const bluffView = lazy('bluff-view', 'bluffView');
const sketchView = lazy('sketch-view', 'sketchView');
const bloodmoonView = lazy('bloodmoon-view', 'bloodmoonView');
const catchUpView = lazy('catch-up-view', 'catchUpView');
const edgeView = lazy('over-the-edge-view', 'edgeView');
const shadeView = lazy('shade-view', 'shadeView');
const dontLookView = lazy('dont-look-view', 'dontLookView');
const punchlinePresentationToggle = lazy('punchline-show', 'punchlinePresentationToggle');
const punchlineRoundView = lazy('punchline-show', 'punchlineRoundView');
const potatoCircleView = lazy('potato-stage', 'potatoCircleView');
const potatoStanding = lazy('potato-stage', 'potatoStanding');
const standingLine = lazy('potato-stage', 'standingLine');
const potatoSymbolsView = lazy('potato-stage', 'potatoSymbolsView');
/** How many pictures across a wall of this many players should be. */
export const wallColumns = count => count <= 1 ? 1 : count <= 4 ? 2 : count <= 9 ? 3 : count <= 16 ? 4 : count <= 25 ? 5 : count <= 36 ? 6 : 8;

/**
 * TV: everyone in the room as a wall of pictures that light up as each player
 * sends in an answer or vote. Shown while the room waits, in place of a bare count.
 */
export function answerWall(state, escape, label = 'in') {
  const roster = state.roster ?? [];
  if (!Array.isArray(state.whoIsIn) || !roster.length) return '';
  const done = new Set(state.whoIsIn);
  return `<div class="answer-wall" role="status" aria-label="${done.size} of ${roster.length} ${label}">
    <ul class="face-wall" style="--cols:${Math.min(roster.length, Math.max(4, Math.ceil(roster.length / (roster.length > 12 ? 2 : 1))))}">${roster.map(player =>
      `<li class="${done.has(player.id) ? 'is-in' : 'is-waiting'}">${avatarView(player, escape)}<span>${escape(player.name)}</span><b aria-hidden="true">${done.has(player.id) ? '✓' : '…'}</b></li>`).join('')}</ul>
    <p><strong>${done.size}</strong> of ${roster.length} ${label}</p></div>`;
}

/** A player's mascot. `mood` is 'happy' or 'sad', for a result already revealed to this screen. */
export function avatarView(player, escape, mood) {
  const mascot = player.avatar ? ` data-room-avatar="${escape(player.avatar)}"${mood ? ` data-mood="${mood}"` : ''}` : '';
  return `<span class="player-avatar avatar-initial" aria-hidden="true"${mascot}>${escape(Array.from(player.name)[0]?.toUpperCase() ?? '?')}</span>`;
}

export function partyView(state, { host, canControl, escape, reply, icons, pauseButton = '' }) {
  // Not yet here (the screen normally waits for it first): a neutral frame, never a half-drawn game.
  if (!gameViews.need(state.mode)) return holdingView({ name: modes.find(([id]) => id === state.mode)?.[1],
    failed: gameViews.status(state.mode) === 'failed', escape });
  if (state.mode === 'gridgambit') return gridGambitView(state,{host,canControl,escape,icons});
  if(state.mode==='moreless')return moreLessView(state,{host,canControl,escape,icons});
  if(state.mode==='debate')return debateView(state,{host,canControl,escape,icons});
  if(state.mode==='bloodmoon')return bloodmoonView(state,{host,canControl,escape,icons,pauseButton});
  if(state.mode==='catchup')return catchUpView(state,{host,canControl,escape,icons});
  if(state.mode==='edge')return edgeView(state,{host,canControl,escape,icons});
  if(state.mode==='shade')return shadeView(state,{host,canControl,escape,icons});
  if(state.mode==='dontlook')return dontLookView(state,{host,canControl,escape,icons});
  if(state.mode==='sketch')return sketchView(state,{host,canControl,escape,icons});
  if (state.mode === 'rare') return rareFindView(state,{host,canControl,escape,icons,reply});
  if (state.mode === 'topanswers') return topAnswersView(state,{host,canControl,escape,icons});
  if (state.mode === 'brain') return brainLadderView(state,{host,canControl,escape,icons});
  if (state.mode === 'spotlight') return spotlightView(state,{host,canControl,escape,icons});
  if (state.mode === 'samepage') return samePageView(state,{host,canControl,escape,icons,reply});
  if (state.mode === 'tracks') return forkView(state,{host,canControl,escape,icons,replayButtons,reply});
  if (socialModes.includes(state.mode)) return socialView(state, { host, canControl, escape, reply, icons });
  const party = state.party;
  const finished = state.phase === 'finished';
  const next = label => `<button class="button primary" data-action="advance">${label}</button>`;
  const replay = canControl ? replayButtons(state, icons)
    : '<p>Stay here if the captain starts another game.</p>';
  if (state.mode === 'potato') {
    if(party.practice && (finished||state.phase==='potato-break'))return `<section class="game-panel results party-results"><div class="eyebrow">HOT POTATO · UNTIMED PRACTICE</div><h1>${finished?'Practice complete':'Potato practice ended'}</h1><p>${party.passes} successful passes. No caught penalty, winner or Game Night stars in practice.</p><div class="actions">${finished?replay:canControl?next('Start next practice potato'):'Waiting for the next practice potato.'}</div></section>`;
    const heat = party.practice ? 'UNTIMED PRACTICE' : party.match ? `POTATO ${state.index + 1} OF ${state.total}` : 'SHARED COUNTDOWN';
    if (state.phase === 'potato-break' || (finished && party.match)) {
      const caught = escape(party.holder.name);
      // A seat that was away when the match started only watched it: never in the standings or named a winner.
      const seats = party.seats.filter(seat => !seat.watching);
      const minimum = Math.min(...seats.map(seat => seat.catches));
      const leaders = seats.filter(seat => seat.catches === minimum);
      const own = party.seats.find(seat => seat.id === state.player?.id);
      const watching = own?.watching === true;
      const ownCatch = !finished && party.holder.id === state.player?.id;
      const caption = n => n === 1 ? '1 catch' : `${n} catches`;
      const heading = finished ? (host ? (leaders.length === 1 ? escape(leaders[0].name) + ' wins!' : 'Shared victory!') :
        !watching && own?.catches === minimum ? (leaders.length === 1 ? 'You won!' : 'You share first place!') : 'Match complete')
        : ownCatch ? 'You got caught!' : caught + ' got caught!';
      // The TV shows whoever was caught, and at the end whoever won. A phone shows its own player.
      const faces = host ? (finished ? (leaders.length <= 3 ? leaders : []) : [party.holder]).map(seat => avatarView(seat, escape, finished ? 'happy' : 'sad')).join('')
        : watching ? '' : ownMood(state.player, ownCatch || (finished && own?.catches !== minimum) ? 'sad' : 'happy');
      // With at most five potatoes there are at most six distinct catch totals. A TV cannot open a folded list,
      // so every name is written out up to twelve on one total; only a bigger crowd folds the rest away.
      const groups = [...new Set(seats.map(seat => seat.catches))].sort((a,b) => a-b);
      const leaderboard = host ? `<ol class="potato-catch-table"${groups.length > 3 ? ' data-many' : ''} aria-label="Standings by fewest catches">${groups.map(total => {
        const held = seats.filter(seat => seat.catches === total), names = held.map(seat => escape(seat.name));
        return `<li><strong>${caption(total)}</strong>${names.length > 12
          ? `<details><summary>${names.slice(0,10).join(', ')} and ${names.length - 10} more</summary><p>${names.slice(10).join(', ')}</p></details>`
          : `<span>${seats.length <= 8 ? held.map(seat => `<span class="potato-catcher">${avatarView(seat, escape)}${escape(seat.name)}</span>`).join('') : names.join(', ')}</span>`}</li>`;
      }).join('')}</ol>` : '';
      // The last catch of the match is still news on the final screen, and the break says what comes next.
      const story = finished ? `Last potato: ${caught} got caught${host ? '' : '.'}` : `Next: potato ${state.index + 2} of ${state.total}`
        + (state.potatoSeconds ? ` · ${state.potatoSeconds % 60 ? state.potatoSeconds + ' seconds' : state.potatoSeconds / 60 + (state.potatoSeconds === 60 ? ' minute' : ' minutes')}` : '');
      const standing = standingLine(potatoStanding(seats, state.player?.id));
      return `<section class="game-panel party-panel potato-panel potato-match-result">
        <div class="eyebrow">HOT POTATO · ${heat}</div>${host ? `<div class="potato-caught"${Array.from(party.holder.name).length > 12 || leaders.length === 1 && Array.from(leaders[0].name).length > 12 ? ' data-long' : ''}>${faces}<h1>${heading}</h1></div>` : `${faces}<h1>${heading}</h1>`}
        <p class="potato-match-story">${story}${host ? ' · Fewest catches wins' : ''}</p>
        ${host ? '' : `<p>${watching ? 'You watched this match. You’re in the next game.' : `You have ${caption(own?.catches ?? 0)}.${standing ? ' ' + standing + '.' : ''}`}</p>`}
        ${leaderboard}<div class="actions">${finished ? replay : canControl ? next('Start next potato') : 'Watch the TV for the next potato.'}</div></section>`;
    }
    if (finished) {
      // The TV tells the full story; a player needs only their own outcome.
      const caught = partyFinale(state, { host, escape, variant: 'potato' });
      if (!host) return `<section class="game-panel results party-results party-phone-finish">
        <div class="eyebrow">HOT POTATO · TIME’S UP</div>${caught}
        <p class="party-phone-hint">Watch the TV for the final reveal.</p><div class="actions">${replay}</div>
      </section>`;
      return `<section class="game-panel results party-results"><div class="eyebrow">TIME’S UP</div>
        <h1>${escape(party.holder.name)} got caught with the potato!</h1>${caught}
        <div class="party-holder">${avatarView(party.holder, escape, 'sad')}<p>${party.passes} successful ${party.passes === 1 ? 'pass' : 'passes'}</p></div>
        <div class="actions">${replay}</div></section>`;
    }
    const holder = escape(party.holder.name);
    const ownCatches = party.seats?.find(seat => seat.id === state.player?.id)?.catches ?? 0;
    const symbols = state.potatoStyle === 'symbols', right = symbols ? 'Got it!' : 'Correct!';
    // Find the symbol says a tap was wrong on the covered grid itself, so nothing above it moves.
    const feedback = party.last && party.last.id === state.player?.id ? { miss: symbols ? '' : 'Incorrect. You still have the potato.', skip: 'Question skipped. You still have the potato.', pass: right + ' You passed the potato.', alone: right + ' Waiting for someone else to reconnect before you can pass.', rescue: 'The host moved the potato when your connection dropped. You can rejoin the next turn.' }[party.last.result] : '';
    const rescue = host && party.holderConnected === false ? `<div class="potato-rescue" role="status">
        <strong>${escape(party.holder.name)} appears disconnected.</strong>
        <p>Once their reconnection grace period has passed, you can move the potato to an online player. ${party.practice?'Untimed practice continues.':'The countdown keeps running.'}</p>
        ${party.canRescue ? '<button type="button" class="button outline" data-action="potato-rescue">Move potato to another player</button>'
          : '<small>No other players are currently connected.</small>'}
      </div>` : '';
    // The TV seats everyone in a circle with the potato in front of the holder.
    if (host) return `<section class="game-panel party-panel potato-panel potato-circle-stage">
      <div class="eyebrow">HOT POTATO · ${heat}</div>
      ${potatoCircleView(party, escape, avatarView)}${rescue}</section>`;
    return `<section class="game-panel party-panel potato-panel potato-handset"${party.holding ? ' data-holding' : ''}>
      <div class="eyebrow">HOT POTATO · ${heat}${party.match ? ` · ${ownCatches} ${ownCatches === 1 ? 'CATCH' : 'CATCHES'}` : ''}</div>
      <div class="potato-service">
        <div class="phone-potato" aria-hidden="true"><div class="hot-potato-pulse">${gameViews.module('potato-stage').potatoArt}</div></div>
        <div class="potato-ticket">
          ${party.holding ? '' : avatarView(party.holder, escape)}
          <h1>${party.holding ? 'You have the potato!' : holder + ' has the potato'}</h1>
          <p>${party.passes} successful ${party.passes === 1 ? 'pass' : 'passes'}${party.match && state.index > 0 && !party.holding ? ' · ' + standingLine(potatoStanding(party.seats, state.player?.id)) : ''}</p>
        </div>
      </div>
      ${feedback ? `<p class="party-feedback" role="status">${feedback}</p>` : ''}
      ${party.holding && party.symbols ? potatoSymbolsView(party, escape) : party.holding ? `<div class="potato-question">${questionLevelBadge(party.question.difficulty)}<h2>${escape(party.question.prompt)}</h2>
        <div class="answers">${party.question.options.map((option, index) => `<button class="answer potato-choice" style="--answer:var(--pink)" data-action="potato-answer" data-option="${index}"><strong>${'ABCD'[index]}</strong><span>${escape(option)}</span></button>`).join('')}</div>
        <button class="button outline" data-action="potato-skip">Skip question</button><p>Tap or flick an answer up. Only a correct answer passes it.</p></div>`
        : party.seats?.find(seat => seat.id === state.player?.id)?.watching ? '<p>You’re watching this one: you were away when it started. You’re in the next game.</p>'
        : `<p>Watch the TV. ${symbols ? 'Your symbols appear' : 'Your question appears'} here when the potato reaches you.</p>`}
    </section>`;
  }

  return bluffView(state,{host,canControl,escape,reply,icons});
}

function socialView(state, { host, canControl, escape, reply, icons }) {
  const { party, phase, mode, index, total } = state;
  const title = modes.find(([id]) => id === mode)[1];
  const tracks = party.tracks.length > 0;
  const writing = phase === 'party-write';
  const voting = phase === 'party-vote';
  const finished = phase === 'finished';
  const next = label => canControl ? `<div class="actions"><button class="button primary" data-action="advance">${label}</button></div>` : '';
  const vote = (id, label) => !host && voting && !party.voted
    ? `<button class="button primary small party-vote-button" type="button" data-action="bluff-vote" data-id="${id}" aria-label="${label}">Vote</button>` : '';
  const prompt = `<p class="bluff-prompt">${escape(party.prompt)}</p>`;

  let body;
  if (finished) {
    const best = state.players[0]?.score ?? 0;
    const winners = state.players.filter(player => player.score === best);
    const teamWinners = state.playStyle === 'teams' ? state.teams.filter(team => state.teamWinners?.includes(team.id)) : [];
    const headline = state.playStyle === 'teams'
      ? teamWinners.length === 1 ? 'Team ' + escape(teamWinners[0].name) + ' wins!' : 'The teams are tied!'
      : winners.length === 1 ? escape(winners[0].name) + ' wins!' : 'It’s a tie!';
    const outro = canControl ? `<div class="actions">${replayButtons(state, icons)}</div>`
      : '<p class="party-phone-hint">Stay here if the captain starts another game.</p>';
    if (!host) {
      const scoreList = state.players.map(player =>
        `<li><span>${escape(player.name)}</span><strong>${player.score.toLocaleString('en-GB')} pts</strong></li>`).join('');
      const teamList = state.playStyle === 'teams'
        ? `<h3>Team scores</h3><ol class="party-phone-score-list">${[...state.teams].sort((a,b)=>b.score-a.score)
            .map(team=>`<li><span>Team ${escape(team.name)}</span><strong>${team.score.toLocaleString('en-GB')} pts</strong></li>`).join('')}</ol>`
        : '';
      body = `${partyFinale(state, { host, escape, winner: true })}
        <p class="party-phone-hint">See the final celebration and leaderboard on the TV.</p>
        <details class="party-phone-scores"><summary>View all scores without a TV</summary>
          ${teamList}<ol class="party-phone-score-list">${scoreList}</ol>
        </details>${outro}`;
    } else {
      body = `${partyFinale(state, { host, escape })}<h1>${tracks ? 'All tracks explored' : headline}</h1>
        ${tracks ? '<p>Play again for another set of dilemmas.</p>' : `<ol class="ranking">${state.players.map(player => `<li><span>${avatarView(player, escape)}${escape(player.name)}</span><strong>${player.score.toLocaleString()} pts</strong></li>`).join('')}</ol>`}
        ${outro}`;
    }
  } else if (writing) {
    // Phone look, third batch: the phone's own "sent" screen is a clear status card, like "Vote locked in".
    const waiting = party.wrote ? `<div class="party-vote-confirmation party-entry-locked" role="status"><strong>Entry locked in.</strong><span>${mode === 'cards' ? 'Your card is in.' : 'Your line is in.'} Watch the TV while everyone else finishes.</span></div>` : '';
    const editor = party.hand ? `<div class="bluff-replies">${party.hand.map((card, option) => `<button class="button outline play-card" data-action="social-card" data-option="${option}" data-hand-version="${party.handVersion ?? 0}">${escape(card)}</button>`).join('')}</div>
        <div class="party-hand-options">${party.redrawAvailable ? '<button class="button outline" type="button" data-action="social-redraw">Refresh my six cards</button><small>One free hand refresh each round, before you lock in.</small>' : '<small>Hand refresh already used for this round.</small>'}</div>`
      : `<form id="bluff-form"><label>Your reply<textarea name="reply" rows="3" maxlength="100" required>${escape(reply ?? '')}</textarea></label><button class="button primary" type="submit">Lock in reply</button></form>`;
    const captainVote = mode === 'punchline' && !host && canControl;
    // The captain writes too: their button shares the heading's line, so it does not push the reply off a small phone.
    const heading = `<h1>${mode === 'cards' ? 'Complete the sentence' : 'Write a punchline'}</h1>`;
    body = `${captainVote ? `<div class="punchline-captain-write">${heading}${next('Open voting')}</div>` : heading}${party.votePoints === 200 ? '<p class="party-final-bonus" role="status">Final round · Every vote earns double points</p>' : ''}${prompt}
      ${host ? answerWall(state, escape, 'answers in') || `<p role="status">${party.submissions} of ${party.responseTarget} entered</p>` : waiting || editor}
      ${mode === 'punchline' ? punchlinePresentationToggle(state, {canControl}) : ''}${captainVote ? '' : next('Open voting')}`;
  } else if (mode === 'punchline') {
    body = punchlineRoundView(state, {host, canControl, escape, vote, next});
  } else {
    const votes = party.trackVotes;
    const leader = votes && votes[0] !== votes[1] ? (votes[0] > votes[1] ? 'Track A' : 'Track B') : '';
    body = `<h1>${voting ? tracks ? 'Which track?' : 'Vote for your favourite' : tracks ? leader ? leader + ' wins the vote' : 'The vote is tied' : 'The votes are in'}</h1>
      ${party.votePoints === 200 ? '<p class="party-final-bonus">Final round · Each vote is worth 200 points</p>' : ''}${prompt}
      ${!tracks ? ballotNote(party.ballot.length, {host, voting}) : ''}
      <div class="bluff-replies party-vote-list ${tracks ? 'tracks-grid' : ''}"${host && !tracks ? answerPages(state) : ''} role="list" aria-label="${voting ? 'Choose an entry to vote for' : 'Voting results'}">
      ${tracks ? party.tracks.map((track, i) => `<article class="bluff-card party-vote-card" role="listitem"><small>Track ${'AB'[i]}</small><p>${escape(track)}</p>
        ${voting ? vote(i, 'Vote Track ' + 'AB'[i]) : `<strong>${votes[i]} ${votes[i] === 1 ? 'vote' : 'votes'}</strong>`}</article>`).join('')
        : party.ballot.map((entry, i) => `<article class="bluff-card party-vote-card${!voting && entry.votes > 0 && entry.votes === Math.max(...party.ballot.map(other => other.votes ?? 0)) ? ' party-top-entry' : ''}" role="listitem"><small>${voting ? 'Entry ' + (i + 1) : escape(entry.name)}</small>
          <p>${escape(entry.text)}</p>${voting ? entry.yours ? '<small>Your entry</small>' : vote(entry.id, 'Vote for entry ' + (i + 1))
            : `<strong>${entry.votes} ${entry.votes === 1 ? 'vote' : 'votes'} · ${entry.votes * (party.votePoints ?? 100)} pts</strong>`}</article>`).join('')}
      </div>
      ${!tracks && party.shortlisted ? `<p class="shortlist-note">${party.shortlisted} entries weren't available for voting.</p>` : ''}
      ${voting && !tracks && !party.ballot.length ? '<p>No entries were submitted.</p>' : ''}
      ${voting && host ? `<p role="status">${party.submissions} of ${party.responseTarget} voted</p>` : ''}
      ${voting && !host && party.voted ? '<div class="party-vote-confirmation" role="status"><strong>Vote locked in</strong><span>Your choice is saved. Watch for the results on the big screen.</span></div>' : ''}
      ${next(voting ? 'Reveal votes' : index + 1 < total ? 'Next round' : 'Final results')}`;
  }
  const teamScores = state.playStyle === 'teams' && state.teams.length && ((finished && host) || phase === 'party-reveal')
    ? `<div class="party-team-scores" aria-label="Team standings">${[...state.teams].sort((a,b)=>b.score-a.score).map(team=>
      `<div style="--team:${team.color}"><strong>Team ${escape(team.name)}</strong><span>${team.score.toLocaleString()} pts</span></div>`).join('')}</div>`
    : '';
  return `<section class="game-panel party-panel ${finished ? 'results' : ''}">
    <div class="eyebrow">${title} · Round ${index + 1} of ${total}</div>${teamScores}${body}</section>`;
}
