// A declined After Hours declaration pauses recovery without discarding the
// TV's saved copy. Give both TV pages an explicit way to review that choice.
export function clearRoomRecoveryNotice(root = document) {
  root.querySelectorAll('.room-recovery-notice').forEach(notice => notice.remove());
}

export function showRoomRecoveryNotice(root, {onRetry, onHome}) {
  if (root.querySelector('.room-recovery-notice')) return;
  const notice = document.createElement('section');
  notice.className = 'room-recovery-notice';
  notice.setAttribute('aria-label', 'Saved room recovery');
  notice.innerHTML = '<p role="status">Saved room recovery paused. Review the After Hours choice to retry, or return home to start a family room.</p><div class="room-recovery-actions"><button type="button" class="button primary" data-recovery-retry>Review After Hours and retry</button><button type="button" class="button outline" data-recovery-home>Return home</button></div>';
  notice.querySelector('[data-recovery-retry]').addEventListener('click', () => {
    notice.remove();
    onRetry();
  });
  notice.querySelector('[data-recovery-home]').addEventListener('click', () => {
    notice.remove();
    onHome();
  });
  root.prepend(notice);
  // This is the next required action, so make it reachable immediately by a TV
  // remote after the declaration dialog returns focus to the underlying page.
  notice.querySelector('[data-recovery-retry]').focus({preventScroll:true});
}
