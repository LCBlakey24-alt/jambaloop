
import { assetUrl } from './asset-url.js';
import { boardMap } from './board-maps.js';// The settings page (owner, 22 December 2026): choosing a game opens that game's settings, full screen, on the
// device that chose it. The game is only chosen by the big button at the end; Back changes nothing.
//
// This is a way of showing the ordinary setup form (openDialog in app.js), not a second one. The form keeps its
// fields, names, rules and server calls. This file moves the fields into one readable order, shows short lists as
// big buttons that work the same select, and puts the rarely used options under "More options". A field it has never
// heard of still appears, after the ones it knows, so a new game setting needs no change here.
//
// It is fetched on demand (view-loader.js, 'settings-page'): the home screen does not need it. If it cannot be
// fetched, the setup form opens in its plain layout and works the same. What the other screens show meanwhile, and
// when an open page must close, is in lobby-picker.js.

/** Topic, difficulty, how many, time, teams; then the game's own rules. */
const firstFields = ['#category-field', '#question-band-field', '#moreless-difficulty-field', '[data-sketch-difficulty]',
  '[name="count"]', '[data-group-tip="bluff"]', '#potato-match', '#race-setup', '#bank-setup', '#strike-setup', '#offer-setup', '#slam-setup', '#relic-setup',
  '[name="timerEnabled"]', '[name="seconds"]', '[data-phase-controls]',
  '#team-play-setup', '#team-count-field', '#private-field', '#board-planner',
  '#moreless-style-field', '#twist-rules-field', '#edge-style-field', '#rare-scoring-field', '#bluff-discussion-field'];
const lastFields = ['#after-dark-field'];
// "No timer" is one of the times, so the timer's own On/Off list is not shown as well.
const timerPairs = [['timerEnabled', 'seconds'], ['potatoTimerEnabled', 'potatoSeconds']];
const moreFields = ['#difficulty-field', '#quiz-source', '#format-field', '#christmas-field', '#score-interval-field', '.setup-presets', '#quiz-scoring',
  '#phone-view-field', '.advanced-setting', '#scoring-note'];

/** Up to about six choices are buttons; a longer list of very short ones (12, 18, 24…) still is. */
export function buttonsFit(labels) {
  return labels.length > 0 && (labels.length <= 6 || labels.length <= 10 && labels.every(label => label.length <= 8));
}

/** "Easy · objects and places" is a big word with a small line under it. */
export function choiceParts(label) {
  const [main, ...rest] = String(label).split(/ · |: /);
  return rest.length ? [main, label.slice(main.length).replace(/^( · |: )/, '')] : [label, ''];
}

/** The picture on a button: a photograph of an alley, or the painted board that goes with that many spaces. */
const pictureOf = (kind, value) => assetUrl(kind === 'boards' ? `/boards/${boardMap(value).id}.svg` : `/${kind}/${value}.webp`);
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
const visibleOptions = select => [...select.options].filter(option => !option.hidden);

/** Keep every short list's buttons in step with its select: its choices, which are possible, and the one picked. */
export function syncChoices(form) {
  for (const [toggle, time] of timerPairs) {
    const switched = form.elements[toggle]?.closest('label'), shown = form.elements[time]?.closest('label');
    if (!switched?.classList.contains('is-merged')) continue;
    // The setup form hides the time while its timer is off; here the time list is where it is turned back on.
    shown.hidden = switched.hidden;
  }
  // What an off timer means is only worth reading when one is off.
  const untimed = form.querySelector('[data-phase-controls] > small');
  if (untimed) untimed.hidden = ![...form.querySelectorAll('[data-phase-field] select')].some(select => select.name.endsWith('-enabled') && select.value === 'off');
  // Teams are explained once Teams is picked; "Every player competes individually" only repeats the button.
  form.querySelector('#team-play-setup')?.classList.toggle('is-solo', form.elements.playStyle?.value !== 'teams');
  for (const select of form.querySelectorAll('.settings-groups select')) {
    if (select.closest('.is-merged')) continue;
    const options = visibleOptions(select);
    // A choice that is about looks (Pinfall Party's alleys, Board Race's boards) shows a picture of each, however many there are.
    const pictures = select.dataset.pictures;
    const fits = Boolean(pictures) || buttonsFit(options.map(option => option.textContent.trim()));
    let row = select.nextElementSibling?.matches('.setting-choices') ? select.nextElementSibling : undefined;
    if (!row) {
      row = document.createElement('span');
      row.className = 'setting-choices';
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', select.closest('label')?.querySelector('.setting-name')?.textContent.trim() ?? select.name);
      select.after(row);
    }
    row.hidden = !fits;
    select.classList.toggle('is-buttons', fits);
    // The buttons are the control now: the select stays only to hold the value and its rules.
    select.tabIndex = fits ? -1 : 0;
    if (fits) select.setAttribute('aria-hidden', 'true'); else select.removeAttribute('aria-hidden');
    const heldFocus = document.activeElement === select || row.contains(document.activeElement);
    const key = fits ? JSON.stringify(options.map(option => [option.value, option.textContent])) : '';
    if (row.dataset.key !== key) {
      row.dataset.key = key;
      row.dataset.count = String(options.length);
      row.innerHTML = fits ? options.map(option => {
        const [main, detail] = choiceParts(option.textContent.trim());
        return `<button type="button" class="setting-choice" data-setting-value="${escapeHtml(option.value)}">${pictures ? `<img src="${escapeHtml(pictureOf(pictures, option.value))}" alt="" width="240" height="${pictures === 'boards' ? 186 : 135}">` : ''}<b>${escapeHtml(main)}</b>${detail ? `<small>${escapeHtml(detail)}</small>` : ''}</button>`;
      }).join('') : '';
      row.classList.toggle('has-pictures', Boolean(pictures));
      row.classList.toggle('has-detail', Boolean(row.querySelector('small')));
      row.classList.toggle('is-short', options.every(option => option.textContent.trim().length <= 4));
    }
    if (!fits) continue;
    options.forEach((option, index) => {
      const button = row.children[index];
      const off = option.disabled || select.disabled;
      if (button.disabled !== off) button.disabled = off;
      button.setAttribute('aria-pressed', String(option.value === select.value));
    });
    if (heldFocus && !row.contains(document.activeElement)) row.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }
  const bare = form.querySelector('.settings-none');
  if (bare) bare.hidden = [...bare.parentElement.children].some(field => field !== bare && !field.matches('[hidden], .settings-more, .no-choice, .big-group-tip'));
}

/** Lay the setup form out as the settings page. `extra` is anything else that belongs under More options. */
export function dressSettingsPage(form, { extra } = {}) {
  const groups = document.createElement('div');
  groups.className = 'settings-groups';
  groups.dataset.remoteList = '';
  const more = document.createElement('section');
  more.className = 'settings-more';
  more.innerHTML = '<button type="button" class="button outline" data-more-settings aria-expanded="false" aria-controls="settings-more-body">More options</button><div class="settings-more-body" id="settings-more-body"></div>';
  const moreBody = more.lastElementChild;
  const foot = document.createElement('div');
  foot.className = 'settings-foot';
  const submit = form.querySelector('[type="submit"]');
  foot.append(form.querySelector('.error[role="alert"]'), submit);
  const take = (selectors, into) => {
    for (const selector of selectors) for (const found of form.querySelectorAll(selector)) {
      // A selector may name the control itself: the setting is the label around it.
      const field = selector.startsWith('[name=') ? found.closest('label') : found;
      if (!groups.contains(field) && !moreBody.contains(field)) into.append(field);
    }
  };
  take(moreFields, moreBody);
  take(firstFields, groups);
  const last = document.createDocumentFragment();
  for (const selector of lastFields) last.append(...form.querySelectorAll(selector));
  // Everything left that is a real setting, in the form's own order.
  for (const row of form.querySelectorAll(':scope > .form-row')) row.replaceWith(...row.childNodes);
  for (const field of form.querySelectorAll(':scope > :is(label, fieldset, div, p):not(.mode-options, .explainer-slot)')) groups.append(field);
  groups.append(last);
  if (extra) moreBody.append(extra);
  const none = document.createElement('p');
  none.className = 'settings-none';
  none.textContent = 'This game has nothing to set up. Press play when you’re ready.';
  none.hidden = true;
  groups.prepend(none);
  groups.append(more);
  form.append(groups, foot);
  form.classList.add('settings-form');
  // (No :has() in here: an older Fire TV browser would refuse the whole page for it.)
  for (const control of groups.querySelectorAll('label > select, label > input[type="number"]')) {
    const label = control.parentElement;
    if (label.querySelector('.setting-name')) continue;
    const text = [...label.childNodes].find(node => node.nodeType === 3 && node.textContent.trim()) ?? label.querySelector(':scope > span');
    if (!text) continue;
    const name = document.createElement('span');
    name.className = 'setting-name';
    text.replaceWith(name);
    name.append(text);
    label.classList.add('has-name');
  }
  for (const [toggle, time] of timerPairs) {
    const off = [...form.elements[time].options].some(option => option.value === '0');
    if (!off) continue;
    const label = form.elements[toggle].closest('label');
    label.classList.add('is-merged');
    label.setAttribute('aria-hidden', 'true');
    form.elements[toggle].tabIndex = -1;
  }
  // A game without question levels keeps its question mix with the first settings: it is that game's difficulty.
  const mix = form.querySelector('#difficulty-field');
  if (mix && !mix.hidden && form.elements.questionDifficulty.closest('label').hidden) form.querySelector('#category-field').after(mix);
  syncChoices(form);
  form.addEventListener('click', event => {
    const choice = event.target.closest('.setting-choice');
    if (choice) {
      const select = choice.parentElement.previousElementSibling;
      if (select.value !== choice.dataset.settingValue) {
        select.value = choice.dataset.settingValue;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
      syncChoices(form);
      return;
    }
    // Pressing a setting's name must not press its first button or open the hidden list.
    if (!event.target.closest('button, input, select, a, summary, .play-style-options, .format-picks, .switch-row')) event.preventDefault();
    // More options opens below the fold on a small screen: bring it up.
    if (event.target.closest('[data-more-settings]')) setTimeout(() => { if (form.classList.contains('show-more')) groups.scrollTop += more.getBoundingClientRect().top - groups.getBoundingClientRect().top - 12; });
    queueMicrotask(() => syncChoices(form));
  });
  form.addEventListener('change', () => syncChoices(form));
  // The question-supply check answers later and can change which counts and difficulties are possible.
  const watch = new MutationObserver(() => { if (form.isConnected) syncChoices(form); else watch.disconnect(); });
  for (const select of groups.querySelectorAll('select')) watch.observe(select, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden', 'selected'] });
}
