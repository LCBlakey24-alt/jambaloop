// "Report a problem" for invited testers (owner approval, 13 December 2026). A short form in its own dialog, opened
// from the phone home, the TV home footer, the room safety panel (in a room) and the Help page. It asks only which
// game, which device, what the tester did, what happened and, optionally, whether they would play again. It never
// asks for or sends names, contact details, room codes, player keys, hidden answers or pictures; the server scrubs
// anything that looks like them as well (tester-feedback.js). If sending fails, the answers stay in the form so the
// tester can try again. Loaded only when opened (view-loader.js, 'tester-feedback').
import { FEEDBACK_TEXT_MAX, feedbackDevices, feedbackGames, playAgainChoices } from './feedback-options.js';
import { hasTouchscreen, isTvScreen } from './device.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
export const PRIVACY_LINE = 'Please don’t include names, contact details or room codes.';
export const THANKS_LINE = 'Thank you. Your report has been sent.';

/** A first guess at the device, from what the browser reports. The tester can change it. */
export function guessDevice(env = globalThis) {
  if (isTvScreen(env)) return 'tv';
  const nav = env.navigator;
  const agent = String(nav?.userAgent ?? '');
  if (/\biPad\b/.test(agent) || (/\bMacintosh\b/.test(agent) && nav?.maxTouchPoints > 1)) return 'tablet';
  if (/\bAndroid\b/.test(agent) && !/\bMobile\b/.test(agent)) return 'tablet';
  if (/\biPhone\b|\biPod\b|\bMobile\b/.test(agent)) return 'phone';
  if (hasTouchscreen(nav, env) && !env.matchMedia?.('(any-pointer: fine)').matches) {
    const shortSide = Math.min(env.screen?.width ?? 0, env.screen?.height ?? 0);
    return shortSide && shortSide < 600 ? 'phone' : 'tablet';
  }
  return 'laptop';
}

// What the tester has typed, kept until a report is sent so closing the form or a failed send loses nothing.
let draft = {};

const options = (items, chosen) => items.map(([id, label]) => `<option value="${escape(id)}"${id === chosen ? ' selected' : ''}>${escape(label)}</option>`).join('');
const pills = (name, items, chosen, required) => items.map(([id, label]) => `<label class="feedback-pill">
      <input type="radio" name="${name}" value="${escape(id)}"${id === chosen ? ' checked' : ''}${required ? ' required' : ''}><span>${escape(label)}</span></label>`).join('');
const textBox = (name, label, value, hint) => `<div class="feedback-field">
    <label for="feedback-${name}">${escape(label)}</label>
    <textarea id="feedback-${name}" name="${name}" rows="3" maxlength="${FEEDBACK_TEXT_MAX}" required aria-describedby="feedback-${name}-hint"
      autocomplete="off" autocapitalize="sentences" spellcheck="true">${escape(value)}</textarea>
    <small class="feedback-hint" id="feedback-${name}-hint">${escape(hint)} <span data-count-for="${name}">${Array.from(value).length} / ${FEEDBACK_TEXT_MAX}</span></small>
  </div>`;

/** The form's HTML. `game` and `device` pre-select a choice when known. */
export function feedbackFormView({ game, device, values = {} } = {}) {
  const chosenGame = values.game ?? game;
  const chosenDevice = values.device ?? device;
  return `<form class="feedback-form" novalidate>
    <p class="feedback-privacy" id="feedback-privacy"><strong>${escape(PRIVACY_LINE)}</strong> No pictures or screenshots either. Reports go to the Jambaloop team’s server log; nothing is shown to the other players.</p>
    <div class="feedback-columns">
      <div class="feedback-column">
        <div class="feedback-field">
          <label for="feedback-game">Which game?</label>
          <select id="feedback-game" name="game" required>
            <option value=""${chosenGame ? '' : ' selected'}>Choose a game</option>${options(feedbackGames, chosenGame)}
          </select>
        </div>
        <fieldset class="feedback-choices">
          <legend>Which device?</legend>
          <div class="feedback-pills">${pills('device', feedbackDevices, chosenDevice, true)}</div>
        </fieldset>
        <fieldset class="feedback-choices">
          <legend>Would you play it again? <small>(optional)</small></legend>
          <div class="feedback-pills">${pills('playAgain', playAgainChoices, values.playAgain, false)}</div>
        </fieldset>
      </div>
      <div class="feedback-column">
        ${textBox('didWhat', 'What did you do?', values.didWhat ?? '', 'For example: pressed Start on the TV.')}
        ${textBox('whatHappened', 'What happened?', values.whatHappened ?? '', 'For example: my phone froze on the question.')}
      </div>
    </div>
    <p class="feedback-error" role="alert" data-feedback-error></p>
    <div class="feedback-actions">
      <button type="submit" class="feedback-button feedback-primary button primary">Send report</button>
      <button type="button" class="feedback-button" data-feedback-close>Cancel</button>
    </div>
  </form>`;
}

/** The form's answers as the server expects them. */
export function readForm(form) {
  const value = name => form.elements[name]?.value ?? '';
  const checked = name => form.querySelector(`input[name="${name}"]:checked`)?.value ?? '';
  return { game: value('game'), device: checked('device'), didWhat: value('didWhat').trim(), whatHappened: value('whatHappened').trim(), playAgain: checked('playAgain') || undefined };
}

/** The first thing missing, as [field name, message], or undefined when the form can be sent. */
export function missingAnswer(answers) {
  if (!answers.game) return ['game', 'Choose which game it was.'];
  if (!answers.device) return ['device', 'Choose which device you were using.'];
  if (!answers.didWhat) return ['didWhat', 'Tell us what you were doing.'];
  if (!answers.whatHappened) return ['whatHappened', 'Tell us what happened.'];
}

/** Sends a report. Resolves with the thanks message or rejects with an error whose message the form shows. */
export async function sendFeedback(answers, { fetcher = globalThis.fetch, online = globalThis.navigator?.onLine } = {}) {
  let response;
  try {
    response = await fetcher('/api/feedback', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(answers), cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout?.(10000),
    });
  } catch {
    throw new Error(online === false
      ? 'You seem to be offline, so the report wasn’t sent. Your answers are still here: connect, then press Send report again.'
      : 'The report couldn’t be sent. Your answers are still here: check the connection, then press Send report again.');
  }
  if (response.ok) return THANKS_LINE;
  const result = await response.json().catch(() => ({}));
  throw new Error(typeof result.error === 'string' && result.error.length < 200 ? result.error
    : 'The report couldn’t be sent just now. Your answers are still here, so please try again in a moment.');
}

let stylesReady;
function loadStyles(doc) {
  if (doc.querySelector('link[data-tester-feedback]')) return stylesReady ?? Promise.resolve();
  const link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/tester-feedback.css';
  link.dataset.testerFeedback = '';
  // Open within a moment even if the stylesheet is slow: the form works unstyled too.
  stylesReady = new Promise(resolve => {
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', resolve, { once: true });
    setTimeout(resolve, 1500);
  });
  doc.head.append(link);
  return stylesReady;
}

function updateCount(form, field) {
  const count = form.querySelector(`[data-count-for="${field.name}"]`);
  if (count) count.textContent = `${Array.from(field.value).length} / ${FEEDBACK_TEXT_MAX}`;
}

function rememberDraft(form) {
  const answers = readForm(form);
  draft = { ...answers, didWhat: form.elements.didWhat.value, whatHappened: form.elements.whatHappened.value };
}

/**
 * Opens the form. `game` pre-selects the game being played (a released game id, 'home' or 'other'); `trigger` gets
 * focus back when the form closes. Returns the dialog.
 */
export async function openTesterFeedback({ game, trigger, doc = globalThis.document } = {}) {
  const existing = doc.querySelector('dialog.tester-feedback-dialog[open]');
  if (existing) { existing.querySelector('select, input, textarea, button')?.focus(); return existing; }
  await loadStyles(doc);
  const returnTo = trigger ?? doc.activeElement;
  const dialog = doc.createElement('dialog');
  dialog.className = 'tester-feedback-dialog';
  dialog.setAttribute('aria-labelledby', 'tester-feedback-title');
  dialog.setAttribute('aria-describedby', 'feedback-privacy');
  dialog.innerHTML = `<header class="feedback-heading"><div><p class="feedback-kicker">FOR TESTERS</p><h2 id="tester-feedback-title">Report a problem</h2></div>
    <button type="button" class="feedback-close" data-feedback-close aria-label="Close">×</button></header><div class="feedback-body"></div>`;
  const body = dialog.querySelector('.feedback-body');
  const knownGame = feedbackGames.some(([id]) => id === game) ? game : undefined;

  function showForm() {
    body.innerHTML = feedbackFormView({ game: knownGame, device: guessDevice(), values: draft });
    const form = body.querySelector('form');
    form.addEventListener('input', event => {
      if (event.target.matches('textarea')) updateCount(form, event.target);
      rememberDraft(form);
    });
    form.addEventListener('change', () => rememberDraft(form));
    // On the TV the two text boxes sit in a column to the right. The shared remote handler would send Right from
    // Cancel (the last button) up to the nearest choice, which is barely to the right, so take Right from it
    // straight to "What happened?" when that really is beside it. Send → Cancel is left to the shared handler.
    form.addEventListener('keydown', event => {
      if (event.key !== 'ArrowRight' || event.defaultPrevented) return;
      const buttons = [...form.querySelectorAll('.feedback-actions button')];
      if (event.target !== buttons.at(-1)) return;
      const box = form.elements.whatHappened;
      if (box.getBoundingClientRect().left < event.target.getBoundingClientRect().right) return;
      event.preventDefault();
      box.focus();
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      event.stopPropagation();
      const error = form.querySelector('[data-feedback-error]');
      const answers = readForm(form);
      const missing = missingAnswer(answers);
      for (const field of form.querySelectorAll('[aria-invalid]')) field.removeAttribute('aria-invalid');
      if (missing) {
        const [name, message] = missing;
        error.textContent = message;
        const field = form.elements[name] instanceof RadioNodeList ? form.querySelector(`input[name="${name}"]`) : form.elements[name];
        field?.setAttribute('aria-invalid', 'true');
        field?.focus();
        return;
      }
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      button.textContent = 'Sending…';
      error.textContent = '';
      try {
        const thanks = await sendFeedback(answers);
        draft = {};
        if (dialog.open) showThanks(thanks);
      } catch (failure) {
        rememberDraft(form);
        if (!dialog.open) return;
        error.textContent = failure.message;
        button.disabled = false;
        button.textContent = 'Send report';
        button.focus();
      }
    });
    return form;
  }

  function showThanks(message) {
    body.innerHTML = `<div class="feedback-thanks" data-feedback-thanks>
      <p class="feedback-thanks-title" role="status">${escape(message)}</p>
      <p>The team reads every report after the test night. You can carry on playing.</p>
      <div class="feedback-actions">
        <button type="button" class="feedback-button feedback-primary button primary" data-feedback-close>Close</button>
        <button type="button" class="feedback-button" data-feedback-again>Report something else</button>
      </div></div>`;
    body.querySelector('[data-feedback-close]').focus();
  }

  dialog.addEventListener('click', event => {
    if (event.target.closest('[data-feedback-close]')) dialog.close();
    else if (event.target.closest('[data-feedback-again]')) showForm().elements.game.focus();
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (returnTo?.isConnected) returnTo.focus({ preventScroll: true });
  }, { once: true });
  doc.body.append(dialog);
  const form = showForm();
  dialog.showModal();
  // Start on the first question. Not a text box: on a phone that would open the keyboard over the privacy note.
  form.elements.game.focus();
  return dialog;
}
