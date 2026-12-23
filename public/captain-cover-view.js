// Stuck rooms (owner, 5 December 2026). While the TV has been gone for longer than the reconnect grace, the
// captain's phone covers the one TV step the room is waiting on. The server decides which step that is
// (`captainCover` in server.js) and checks every request exactly as it checks the TV's; this view only shows
// one clear button for it (two where the step is a choice, such as Board Race's lane). A pass that costs a
// player points asks once more on the same panel before it is sent: no pop-up and no paging.

const coverActions = Object.freeze({
  'bank-pass': 'cover-pass', 'offer-pass': 'cover-pass', 'card-pass': 'cover-pass', 'grid-skip': 'cover-grid-skip',
  'potato-rescue': 'potato-rescue', 'board-roll': 'roll', advance: 'advance', resume: 'clock',
});

/** The captain's cover panel, or '' when there is nothing to cover. `confirming` is true after the first tap of a confirmed step. */
export function captainCoverView(state, { escape, confirming = false } = {}) {
  const cover = state?.captainCover;
  if (!cover) return '';
  const intro = '<p class="captain-cover-lead"><strong>The TV is away.</strong> You are covering for it.</p>';
  let controls;
  if (cover.kind === 'board-path') {
    controls = `<div class="captain-cover-actions">${(cover.options ?? []).map(option =>
      `<button type="button" class="button primary" data-action="board-path" data-path="${escape(option.value)}">${escape(option.label)}</button>`).join('')}</div>`;
  } else if (cover.kind === 'fork-verdict' || cover.kind === 'strike-absent') {
    // The levers are on this screen already (the Fork view gives them to the covering captain; Pinfall Party's
    // Bowl later and Finish without them sit under the scorecard).
    controls = '';
  } else if (cover.confirm && confirming) {
    controls = `<p class="captain-cover-warning" role="alert">${escape(cover.warning ?? '')}</p>
      <div class="captain-cover-actions"><button type="button" class="button primary" data-action="cover-confirm">Yes, ${escape(lowerFirst(cover.label))}</button>
      <button type="button" class="button outline" data-action="cover-cancel">Keep waiting</button></div>`;
  } else {
    const action = cover.confirm ? 'cover-ask' : coverActions[cover.kind];
    controls = `${cover.warning ? `<p class="captain-cover-warning">${escape(cover.warning)}</p>` : ''}
      <div class="captain-cover-actions"><button type="button" class="button primary" data-action="${action}">${escape(cover.label)}</button></div>`;
  }
  return `<section class="captain-cover" role="region" aria-label="Covering for the TV" data-cover-kind="${escape(cover.kind)}">${intro}
    ${cover.kind === 'fork-verdict' ? `<p>${escape(cover.label)}: choose a track below.</p>` : cover.kind === 'strike-absent' ? `<p>${escape(cover.label)}: choose below.</p>` : ''}${controls}</section>`;
}

const lowerFirst = text => String(text).charAt(0).toLowerCase() + String(text).slice(1);

const inPlay = state => Boolean(state) && !['lobby', 'finished', 'waiting'].includes(state.phase);

/**
 * End game early: the TV's control (in its room tools), or the captain's while the TV is gone. The first tap
 * asks once more on the same panel; only the second sends the request (owner, 5 December 2026).
 */
export function endGameView(state, { escape, confirming = false, marble = false } = {}) {
  if (!marble && !inPlay(state)) return '';
  if (!confirming) return `<div class="end-game-row"><button type="button" class="button outline small end-game-open" data-action="end-game-ask">End game early</button></div>`;
  return `<div class="end-game-confirm" role="alertdialog" aria-label="End the game early">
    <p><strong>End this game now?</strong> Everyone goes back to the lobby. No Game Night points are given for it, and nothing secret is shown.</p>
    <div class="end-game-actions"><button type="button" class="button primary" data-action="end-game-confirm">End the game</button>
    <button type="button" class="button outline" data-action="end-game-cancel">Keep playing</button></div></div>`;
}

/**
 * What Home does in a room (owner, 23 December 2026: "clicking home should take you back to the games options without
 * leaving the lobby"). For the TV and the captain it leads the whole party back to the game wall; only the wall itself
 * leads out of the room. For everybody else it asks before they leave. Nobody drops out by accident.
 */
export function homeWay(state, { host = false } = {}) {
  const leads = host || Boolean(state?.isCaptain);
  if (inPlay(state)) return leads ? 'stop' : 'leave';
  if (leads && !state.gathering && (state.phase === 'finished' || !state.picker)) return 'games';
  // A TV nobody has joined yet strands nobody.
  return host && !state.playerCount ? 'out' : 'leave';
}

/** The question Home asks: stop the game for everybody, or leave the room. The safe answer comes with the focus on it. */
export function homeQuestion(state, { escape, host = false }) {
  const stopping = homeWay(state, { host }) === 'stop';
  const stay = inPlay(state) ? 'Keep playing' : 'Stay';
  const captain = !host && !state.isCaptain && inPlay(state) ? ` Only the TV${state.captainName ? ' or ' + escape(state.captainName) : ' or the captain'} can stop the game for everybody.` : '';
  return `<div class="home-choice"><h2 id="dialog-title">${stopping ? 'Stop this game?' : inPlay(state) ? 'Leave this game?' : 'Leave the party?'}</h2>
    <p>${stopping ? `Everybody goes back to the games together. Nobody leaves the room, and this game gives no points.${state.cup?.status === 'active' ? ' It ends the cup too.' : ''}`
      : `The others stay in room <strong>${escape(state.code)}</strong>. ${host ? 'This TV' : 'You'} can come back to it from the front page.${captain}`}</p>
    <div class="home-choice-actions">${stopping ? '<button type="button" class="button primary" data-action="home-games">Back to the games</button>' : ''}
      <button type="button" class="button ${stopping ? 'outline' : 'primary'}" data-action="close" data-home-stay>${stay}</button>
      <button type="button" class="button ${stopping ? 'quiet' : 'outline'}" data-action="leave-now">Leave the room</button></div>
    <p class="error" role="alert"></p></div>`;
}

/** The captain's phone while the TV is gone: the end-game control, on its own panel when there is no step to cover. */
export function captainEndGameView(state, { escape, confirming = false } = {}) {
  if (!state?.tvGone || !inPlay(state)) return '';
  return `<section class="captain-cover captain-end-game" role="region" aria-label="End the game early">
    ${state.captainCover ? '' : '<p class="captain-cover-lead"><strong>The TV is away.</strong> <span>You can end this game for the room.</span></p>'}
    ${endGameView(state, { escape, confirming })}</section>`;
}

/** The lobby after a game was ended early. */
export function endedEarlyView(state, { escape, modeName = mode => mode }) {
  if (!state?.endedEarly) return '';
  return `<p class="ended-early-note" role="status">${escape(modeName(state.endedEarly.mode) || (state.endedEarly.mode === 'marble' ? 'Marble Race' : 'The last game'))} ended early. No points this time.</p>`;
}

/** The lobby, for the TV and captain: seats away for a while, each with "Remove from next game". */
export function awaySeatsView(state, { escape }) {
  const seats = state?.phase === 'lobby' ? state.awaySeats ?? [] : [];
  if (!seats.length) return '';
  return `<section class="away-seats" role="region" aria-label="Phones away for a while">
    <p><strong>Away for a while.</strong> Free a seat for the next game; they can rejoin later as a new player.</p>
    <ul>${seats.map(seat => `<li><span>${escape(seat.name)}</span><button type="button" class="button outline small" data-action="remove-seat" data-player="${escape(seat.id)}" aria-label="Remove ${escape(seat.name)} from the next game">Remove from next game</button></li>`).join('')}</ul></section>`;
}

/** The new captain's short notice, shown once on their phone after the role has moved to them. */
export function captainNoticeView(state, { escape }) {
  const notice = state?.captainNotice;
  if (!notice) return '';
  const why = notice.reason === 'away' ? 'The last captain’s phone has gone.'
    : notice.reason === 'captain' ? `${notice.by ? escape(notice.by) : 'The last captain'} has made you the captain.`
    : 'The TV has made you the captain.';
  return `<section class="captain-notice" role="status" data-captain-notice="${escape(String(notice.version))}">
    <p><strong>You are the captain now.</strong> ${why} You start games and move them on from this phone.</p>
    <button type="button" class="button outline small" data-action="captain-notice-ok">OK</button></section>`;
}

/** The captain's phone: the button that hands the role to somebody else. Nothing to show with nobody to pass it to. */
export function captainPassButton(state, { small = false } = {}) {
  if (!state?.isCaptain || !state.captainChoices?.length) return '';
  return `<button type="button" class="button outline small captain-pass-open" data-action="captain-pass"${small ? ' aria-label="You are the captain. Make someone else captain"' : ''}>${small ? '<span aria-hidden="true">★</span> <span>Captain</span>' : 'Make someone else captain'}</button>`;
}

/** The list the button opens: one tap on a name hands the role over. Phones that are here come first. */
export function captainPassView(state, { escape }) {
  const people = [...state?.captainChoices ?? []].sort((a, b) => Number(b.here) - Number(a.here));
  if (!state?.isCaptain || !people.length) return `<h2 id="dialog-title">Captain</h2><p>${state?.isCaptain ? 'There is nobody else to pass it to yet.' : 'Somebody else is the captain now.'}</p>`;
  return `<div class="eyebrow">CAPTAIN</div><h2 id="dialog-title">Who takes over?</h2>
    <p>They will choose the games and move them on. You stay in the game as a player.</p>
    <div class="captain-pass-list">${people.map(person => `<button type="button" class="button outline" data-action="captain-pass-to" data-player="${escape(person.id)}"><strong>${escape(person.name)}</strong>${person.here ? '' : '<small>Phone away</small>'}</button>`).join('')}</div>
    <p class="error" role="alert"></p>`;
}

/** The TV's room tools during a game: move the captain's role at any time, and end the game early. */
export function roomToolsView(state, { escape, extra = '' }) {
  // A computer player can never be captain.
  const players = (state?.roster ?? state?.players ?? []).filter(player => !player.computer);
  const captain = players.length > 1 ? `<form id="captain-form" class="captain-form"><label>Captain<select name="player">${players.map(player =>
    `<option value="${escape(player.id)}" ${player.id === state.captainId ? 'selected' : ''}>${escape(player.name)}</option>`).join('')}</select></label>
    <button class="button outline small" type="submit">Make captain</button></form>` : '';
  return `<section class="room-tools" role="region" aria-label="Room tools">${captain}${extra}</section>`;
}
