import { enableRemote } from './tv-remote.js';
import { isTvScreen, prepareTvScreen } from './device.js';

// Only connection/recovery records are cleared. The quiz library, preferences,
// question history and other sites' storage are deliberately left in place.
export const connectionStorageKeys = Object.freeze([
  'quizmas-session',
  'quiz-club-room-history',
  'jambaloop-tv-app-room',
  'jambaloop-room-keep',
]);

export function forgetSavedConnections(getStores) {
  let complete = true;
  for (const getStore of getStores) {
    try {
      const storage = getStore();
      for (const key of connectionStorageKeys) storage.removeItem(key);
    } catch { complete = false; }
  }
  return complete;
}

const safeEmail = value => typeof value === 'string'
  && value.length <= 254
  && /^[A-Z0-9.!#$%&'*+/=_`{|}~^-]+@[A-Z0-9](?:[A-Z0-9.-]*[A-Z0-9])?\.[A-Z]{2,}$/i.test(value);

function showContact(doc, type, email, tv) {
  if (!safeEmail(email)) return;
  for (const block of doc.querySelectorAll(`[data-contact="${type}"]`)) {
    const address = block.querySelector('[data-contact-address]');
    const link = block.querySelector('[data-contact-email]');
    if (address) address.textContent = email;
    if (link && !tv) {
      link.href = 'mailto:' + email.split('@').map(encodeURIComponent).join('@');
      link.hidden = false;
    }
    block.hidden = false;
  }
  for (const fallback of doc.querySelectorAll(`[data-contact-unavailable="${type}"]`)) fallback.hidden = true;
}

export function renderPublicInfo(info, doc = document, tv = isTvScreen()) {
  if (!info || typeof info !== 'object') return;
  showContact(doc, 'support', info.supportEmail, tv);
  showContact(doc, 'privacy', info.privacyContactEmail, tv);
  if (typeof info.operatorName === 'string' && info.operatorName.trim()) {
    for (const node of doc.querySelectorAll('[data-operator-name]')) {
      node.textContent = info.operatorName;
      node.closest('[data-operator]')?.removeAttribute('hidden');
    }
  }
  if (Number.isFinite(info.roomIdleMinutes) && info.roomIdleMinutes > 0) {
    const minutes = info.roomIdleMinutes;
    const hours = minutes / 60;
    const time = Number.isInteger(hours) && hours >= 1
      ? hours + (hours === 1 ? ' hour' : ' hours')
      : minutes + (minutes === 1 ? ' minute' : ' minutes');
    for (const node of doc.querySelectorAll('[data-room-retention]')) {
      node.textContent = 'On this service, a room is removed after about ' + time + ' without activity once everyone has disconnected.';
      node.hidden = false;
    }
  }
  if (typeof info.recoveryEnabled === 'boolean') {
    for (const node of doc.querySelectorAll('[data-recovery-status]')) {
      node.textContent = info.recoveryEnabled
        ? 'Room recovery is enabled on this service.'
        : 'Room recovery is not enabled on this service; a server restart ends active rooms.';
      node.hidden = false;
    }
  }
}

function setUpForgetControl(doc) {
  const start = doc.querySelector('[data-forget-start]');
  const confirmation = doc.querySelector('[data-forget-confirmation]');
  const accept = doc.querySelector('[data-forget-accept]');
  const cancel = doc.querySelector('[data-forget-cancel]');
  const status = doc.querySelector('[data-forget-status]');
  if (!start || !confirmation || !accept || !cancel || !status) return;
  start.addEventListener('click', () => {
    confirmation.hidden = false;
    start.hidden = true;
    status.textContent = '';
    cancel.focus();
  });
  const close = () => {
    confirmation.hidden = true;
    start.hidden = false;
    start.focus();
  };
  cancel.addEventListener('click', close);
  accept.addEventListener('click', () => {
    const complete = forgetSavedConnections([() => localStorage, () => sessionStorage]);
    close();
    status.textContent = complete
      ? 'Saved room connections have been forgotten on this device. Your custom quizzes and preferences are unchanged. Other open game tabs may still be connected.'
      : 'This browser did not allow all saved connections to be cleared. You can remove this site’s data in your browser settings.';
  });
}

function setUpTvReading(doc, win = window) {
  if (!isTvScreen()) return;
  const sections = [...doc.querySelectorAll('.service-section')];
  for (const section of sections) section.tabIndex = 0;
  for (const hint of doc.querySelectorAll('[data-tv-reading-hint]')) hint.hidden = false;
  // Long information pages need a reading mode as well as spatial button focus.
  // Selecting a contents link focuses its section: up/down then scroll the text,
  // right selects a control, and left returns to the matching contents link.
  doc.addEventListener('click', event => {
    const anchor = event.target.closest?.('a[href^="#"]');
    const section = anchor && doc.getElementById(anchor.getAttribute('href').slice(1));
    // Finish focus during activation. Deferring it can steal focus back from a
    // control reached by the next remote press before the animation frame runs.
    // The anchor's default action still updates the hash and scrolls its target.
    if (sections.includes(section)) section.focus({preventScroll: true});
  });
  win.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const section = doc.activeElement?.closest('.service-section');
    if (!section) return;
    if (doc.activeElement !== section) {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        section.focus({preventScroll: true});
      }
      return;
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      win.scrollBy(0, (event.key === 'ArrowDown' ? 1 : -1) * Math.max(160, Math.round(win.innerHeight * .6)));
      const atReadingLine = sections.find(item => {
        const box = item.getBoundingClientRect();
        return box.top <= 120 && box.bottom > 120;
      });
      atReadingLine?.focus({preventScroll: true});
    } else if (event.key === 'ArrowRight') {
      const control = [...section.querySelectorAll('a[href], button:not([disabled]), summary')]
        .find(item => !item.closest('[hidden]') && item.getBoundingClientRect().width > 0 && item.getBoundingClientRect().height > 0);
      if (control) {
        event.preventDefault();
        control.focus();
        control.scrollIntoView({block: 'nearest'});
      }
    } else if (event.key === 'ArrowLeft') {
      const link = [...doc.querySelectorAll('.service-toc a')].find(item => item.getAttribute('href') === '#' + section.id);
      if (link) { event.preventDefault(); link.focus(); link.scrollIntoView({block: 'nearest'}); }
    }
  });
}

// Report a problem (tester-feedback.js): the buttons stay hidden without scripts, since the form needs them.
function setUpProblemReport(doc) {
  for (const row of doc.querySelectorAll('[data-report-problem-row]')) row.hidden = false;
  for (const button of doc.querySelectorAll('[data-report-problem]')) {
    button.hidden = false;
    button.addEventListener('click', () => import('./tester-feedback.js')
      .then(form => form.openTesterFeedback({trigger: button}))
      .catch(() => { button.textContent = 'Report a problem (check the connection, then try again)'; }));
  }
}

if (typeof document !== 'undefined') {
  prepareTvScreen();
  setUpProblemReport(document);
  setUpTvReading(document);
  enableRemote(() => isTvScreen());
  setUpForgetControl(document);
  // Page content and self-help work even if the service is temporarily offline.
  fetch('/api/public-info', { cache: 'no-store', headers: { Accept: 'application/json' } })
    .then(response => response.ok ? response.json() : undefined)
    .then(info => renderPublicInfo(info))
    .catch(() => {});
}
