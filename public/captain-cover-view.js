// Stuck rooms (owner, 5 December 2026). While the TV has been gone for longer than the reconnect grace, the
// captain's phone covers the one TV step the room is waiting on. The server decides which step that is
// (`captainCover` in server.js) and checks every request exactly as it checks the TV's; this view only shows
// one clear button for it (two where the step is a choice, such as Board Race's lane). A pass that costs a
// player points asks once more on the same panel before it is sent: no pop-up and no paging.

const coverActions = Object.freeze({
  'bank-pass': 'cover-pass', 'card-pass': 'cover-pass', 'grid-skip': 'cover-grid-skip',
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
  } else if (cover.kind === 'fork-verdict') {
    // The levers are on this screen already (the Fork view gives them to the covering captain).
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
    ${cover.kind === 'fork-verdict' ? `<p>${escape(cover.label)}: choose a track below.</p>` : ''}${controls}</section>`;
}

const lowerFirst = text => String(text).charAt(0).toLowerCase() + String(text).slice(1);

/** The new captain's short notice, shown once on their phone after the role has moved to them. */
export function captainNoticeView(state, { escape }) {
  const notice = state?.captainNotice;
  if (!notice) return '';
  const why = notice.reason === 'away' ? 'The last captain’s phone has been away for a while, so the role has passed to you.'
    : 'The TV has made you the captain.';
  return `<section class="captain-notice" role="status" data-captain-notice="${escape(String(notice.version))}">
    <p><strong>You are the captain now.</strong> ${why} You start games and move them on from this phone.</p>
    <button type="button" class="button outline small" data-action="captain-notice-ok">OK</button></section>`;
}

/** The TV's room tools during a game: move the captain's role at any time, and end the game early. */
export function roomToolsView(state, { escape, extra = '' }) {
  const players = state?.roster ?? state?.players ?? [];
  const captain = players.length > 1 ? `<form id="captain-form" class="captain-form"><label>Captain<select name="player">${players.map(player =>
    `<option value="${escape(player.id)}" ${player.id === state.captainId ? 'selected' : ''}>${escape(player.name)}</option>`).join('')}</select></label>
    <button class="button outline small" type="submit">Make captain</button></form>` : '';
  return `<section class="room-tools" role="region" aria-label="Room tools">${captain}${extra}</section>`;
}
