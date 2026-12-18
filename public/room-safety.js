const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[character]);
const reasons = {language:'Offensive language',image:'Inappropriate photo or drawing',bullying:'Bullying or harassment','personal-info':'Personal information',other:'Something else'};

function reportContext(report) {
  const game = Number.isSafeInteger(report?.game) && report.game > 0 ? `Game ${report.game}` : 'Earlier report';
  return Number.isSafeInteger(report?.round) && report.round >= 0 ? `${game} · round ${report.round + 1}` : game;
}

function makeDialog(title, className = '') {
  const dialog = document.createElement('dialog');
  dialog.className = 'room-safety-dialog ' + className;
  const heading = 'safety-title-' + Math.random().toString(36).slice(2);
  dialog.setAttribute('aria-labelledby', heading);
  dialog.innerHTML = `<header class="safety-heading"><div><p class="safety-kicker">JAMBALOOP</p><h2 id="${heading}">${escape(title)}</h2></div><button type="button" class="safety-close" aria-label="Close">×</button></header><div class="safety-content"></div>`;
  dialog.querySelector('.safety-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => dialog.remove(), {once:true});
  document.body.append(dialog);
  return dialog;
}

function confirmChoice({title, explanation, declaration, accept = 'Continue', cancel = 'Go back'}) {
  return new Promise(resolve => {
    const dialog = makeDialog(title, 'safety-confirmation');
    let agreed = false;
    dialog.querySelector('.safety-content').innerHTML = `<p>${escape(explanation)}</p><form class="safety-confirm-form">${declaration ? `<label class="safety-check"><input type="checkbox" required><span>${escape(declaration)}</span></label>` : ''}<div class="safety-actions"><button type="button" class="safety-button" data-safety-cancel>${escape(cancel)}</button><button type="submit" class="safety-button safety-primary">${escape(accept)}</button></div></form>`;
    dialog.querySelector('[data-safety-cancel]').addEventListener('click', () => dialog.close());
    dialog.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      event.stopPropagation();
      if (!event.currentTarget.reportValidity()) return;
      agreed = true;
      dialog.close();
    });
    dialog.addEventListener('close', () => resolve(agreed), {once:true});
    dialog.showModal();
    // Begin on the safe choice. Remote users must deliberately select Continue.
    dialog.querySelector('[data-safety-cancel]').focus();
  });
}

export function confirmAdultAccess(scope) {
  const group = scope === 'group';
  return confirmChoice({title:group ? 'Choose After Hours together' : 'This room uses After Hours',
    explanation:'After Hours includes grown-up prompts and is intended for adults aged 18 and over. Use family prompts when children are playing.',
    declaration:group ? 'I confirm that I and everyone playing are 18 or over, and we all want After Hours prompts.' : 'I am 18 or over and want to join a room with After Hours prompts.',
    accept:group ? 'Use After Hours' : 'Join this room',cancel:group ? 'Keep family prompts' : 'Go back'});
}

export function closeRoomSafety() {
  document.querySelectorAll('dialog.room-safety-dialog[open]').forEach(dialog => dialog.close());
}

/** Authenticated room-local reporting. `api` is bound to the current room/session. */
export function openRoomSafety({api, onChange = () => {}}) {
  const existing = document.querySelector('dialog.room-safety-panel[open]');
  if (existing) { existing.querySelector('.safety-close').focus(); return; }
  const dialog = makeDialog('Room safety', 'room-safety-panel');
  const content = dialog.querySelector('.safety-content');
  // Keep this control outside the re-rendered content so refresh never removes
  // the focused button, including after an error or an empty report list.
  const refresh = document.createElement('button');
  refresh.type = 'button';
  refresh.className = 'safety-button';
  refresh.dataset.safetyRefresh = '';
  refresh.setAttribute('aria-label', 'Refresh room safety');
  refresh.textContent = 'Refresh';
  refresh.style.marginBottom = '1rem';
  content.before(refresh);
  content.innerHTML = '<p role="status">Opening room controls…</p>';
  dialog.showModal();
  let details;
  let request = 0;

  function render(message = '') {
    const safety = details.contentSafety ?? {};
    const players = Array.isArray(details.players) ? details.players : [];
    const ownReports = Array.isArray(safety.ownReports) ? safety.ownReports.length : Number(safety.ownReports) || 0;
    const options = [['room','Something in this game'],...players.map(player => ['player:' + player.id,player.name]),
      ...(details.targets?.drawing ? [['drawing','The current drawing']] : []),
      ...(details.targets?.customQuiz ? [['custom-quiz','The custom quiz']] : [])];
    const reports = safety.canManage && Array.isArray(safety.reports) ? safety.reports : [];
    content.innerHTML = `<p>Reports go to this room’s TV host and captain. They can remove a photo or clear the game’s content. Reports are not sent to an outside moderation team.</p>
      <p class="safety-problem">Something not working, like a frozen screen or a game that won’t start? <button type="button" class="safety-link-button" data-action="report-problem">Report a problem</button></p>
      <p class="safety-message" role="status">${escape(message || (ownReports ? 'Your report has been shared with the room controllers.' : ''))}</p>
      <form class="safety-report-form"><label>What would you like to report?<select name="target">${options.map(([value,label]) => `<option value="${escape(value)}">${escape(label)}</option>`).join('')}</select></label>
      <label>Reason<select name="reason">${Object.entries(reasons).map(([value,label]) => `<option value="${value}">${label}</option>`).join('')}</select></label>
      <button type="submit" class="safety-button safety-primary">Report to room controllers</button></form>
      ${safety.canManage ? `<section class="safety-review"><h3>Reports to review <span>${reports.length}</span></h3>${reports.length ? `<ul class="safety-reports">${reports.map(report => {
        const player = players.find(item => item.id === report.playerId);
        const target = report.target === 'player' ? player?.name ?? 'A player who has left' : report.target === 'drawing' ? 'Reported drawing' : report.target === 'custom-quiz' ? 'Reported custom quiz' : 'Reported game content';
        const context = reportContext(report) + (report.game !== details.game ? ` · Earlier game; current game: ${details.game}` : '');
        return `<li><strong>${escape(target)}</strong><p class="safety-small" data-report-context>${escape(context)}</p><p>${escape(reasons[report.reason] ?? 'Something else')}</p><div class="safety-actions" data-report-id="${escape(report.id)}">${report.target === 'player' && player?.hasPhoto ? '<button type="button" class="safety-button" data-safety-action="remove-photo">Remove current photo</button>' : ''}${report.target === 'player' && player ? '<button type="button" class="safety-button" data-safety-action="remove-player">Remove player and reset</button>' : ''}<button type="button" class="safety-button" data-safety-action="clear-game">Clear current game</button><button type="button" class="safety-button" data-safety-action="dismiss">Dismiss report</button></div></li>`;
      }).join('')}</ul>` : '<p>No open reports in this room.</p>'}<p class="safety-small">Clearing the current game or removing a player ends the game now running and clears the current Game Night’s scores, lineup and recap. Everyone else returns to a family lobby.</p></section>` : ''}
      <p class="safety-error" role="alert"></p><nav class="safety-links" aria-label="Help and privacy"><a href="/support.html">Help and support</a><a href="/privacy.html">Privacy</a><a href="/terms">Terms</a></nav>`;
  }

  function showError(error) {
    if (!dialog.open) return;
    const output = content.querySelector('.safety-error');
    if (output) output.textContent = error.message || 'Please try again.';
    else content.innerHTML = `<p role="alert">${escape(error.message || 'Could not open room controls.')} Use Refresh to try again.</p>`;
  }

  async function load(message = '') {
    const generation = ++request;
    const restoreFocus = document.activeElement === refresh;
    refresh.disabled = true;
    refresh.textContent = 'Refreshing…';
    try {
      const next = await api('/content-safety');
      if (!dialog.open || request !== generation) return;
      details = next;
      render(message);
    } catch (error) { if (request === generation) showError(error); }
    finally {
      if (request === generation && dialog.open) {
        refresh.disabled = false;
        refresh.textContent = 'Refresh';
        const openDialogs = document.querySelectorAll('dialog[open]');
        if (restoreFocus && openDialogs[openDialogs.length - 1] === dialog) refresh.focus({preventScroll:true});
      }
    }
  }

  dialog.addEventListener('submit', async event => {
    if (!event.target.matches('.safety-report-form')) return;
    event.preventDefault();
    event.stopPropagation();
    const form = event.target;
    const button = form.querySelector('[type="submit"]');
    const choice = form.elements.target.value;
    const player = choice.startsWith('player:');
    button.disabled = true;
    try {
      await api('/content-report', {game:details.game,target:player ? 'player' : choice, ...(player ? {playerId:choice.slice(7)} : {}),reason:form.elements.reason.value});
      await onChange();
      await load('Reported to this room’s TV host and captain.');
    } catch (error) { showError(error); }
    finally { if (button.isConnected) button.disabled = false; }
  });

  dialog.addEventListener('click', async event => {
    if (event.target.closest('[data-safety-refresh]')) return refresh.disabled ? undefined : load('Room safety refreshed.');
    const button = event.target.closest('[data-safety-action]');
    if (!button || button.disabled) return;
    const action = button.dataset.safetyAction;
    const reportId = button.closest('[data-report-id]').dataset.reportId;
    const game = details.game;
    button.disabled = true;
    try {
      if (['clear-game','remove-player'].includes(action)) {
        const report = details.contentSafety?.reports?.find(item => item.id === reportId);
        const context = `Report context: ${reportContext(report)}. `;
        const accepted = await confirmChoice({title:action === 'remove-player' ? 'Remove this player and reset?' : 'Clear the current game?',
          explanation:context + (action === 'remove-player' ? `This removes the player and their photo, ends current game ${game}, and clears the current Game Night’s scores, lineup and recap. Other players return to a family lobby. The removed player could join again using the room code.` : `This ends current game ${game} and clears its submitted answers, drawing, custom quiz, and the current Game Night’s scores, lineup and recap. Players stay together in a family lobby; their photos are kept.`),
          accept:action === 'remove-player' ? 'Remove player and reset' : 'Clear current game and reset',cancel:'Keep playing'});
        if (!accepted || !dialog.open) return;
      }
      await api('/content-resolve', {game,reportId,action});
      await onChange();
      await load(action === 'remove-photo' ? 'The player’s photo was removed.' : action === 'dismiss' ? 'Report dismissed.' : 'Game content cleared. The room is back in a family lobby.');
    } catch (error) { showError(error); }
    finally { if (button.isConnected) button.disabled = false; }
  });
  void load();
}
