import { motionInput } from './handset-input.js';

const sensors = typeof window !== 'undefined' && motionInput();
let tiltButton, tiltAvailable, activeTilt, messageTimer;
export const disarm = () => sensors.stop();
export function resetHandset() {
  disarm();
  tiltButton = tiltAvailable = undefined;
  document.getElementById('gesture-status')?.remove();
}

function announce(text) {
  if (!text) return;
  let note = document.getElementById('gesture-status');
  if (!note) {
    note = document.createElement('div');
    note.id = 'gesture-status';
    note.role = 'status';
    document.body.append(note);
  }
  note.textContent = text;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => note.remove(), 2200);
}

function showTilt() {
  if (!tiltButton) return;
  tiltButton.setAttribute('aria-pressed', String(Boolean(activeTilt)));
  tiltButton.textContent = activeTilt === 'ready' ? 'Tilt ✓' : activeTilt ? '…' : 'Tilt';
}

function bindTilt(button, steer, valid) {
  tiltButton = button;
  tiltAvailable = valid;
  showTilt();
  button.onclick = () => {
    if (activeTilt) return disarm();
    if (!valid()) return;
    activeTilt = 'starting';
    showTilt();
    sensors.start('tilt', {
      valid:() => Boolean(tiltButton?.isConnected && tiltAvailable()),
      ready:() => {
        activeTilt = 'ready';
        showTilt();
        steer(0);
        announce('Centred. Tilt left or right to steer.');
      },
      action: direction => steer(direction),
      done:message => {
        if (activeTilt === 'ready') steer(0);
        activeTilt = undefined;
        showTilt();
        announce(message);
      },
    });
  };
}

// Arm exactly one visible action, only for this turn. A new screen, regular
// tap, pause, permission refusal or timeout always leaves tap-to-play intact.
function shake(button, parent, available, name = '') {
  if (!window.DeviceMotionEvent || !window.isSecureContext || !parent) return;
  const arm = document.createElement('button');
  arm.className = 'handset-arm';
  arm.type = 'button';
  parent.append(arm);
  const label = name ? 'Shake · ' + name : 'Shake';
  const valid = () => available() && arm.isConnected && button.isConnected && !button.disabled && !document.hidden
    && button.getClientRects().length > 0;
  function update(on, text) {
    arm.setAttribute('aria-pressed', String(on));
    arm.textContent = text;
    arm.setAttribute('aria-label', on ? 'Cancel shake' : 'Enable shake to ' + (name || 'roll the dice'));
  }
  update(false, label);
  button.addEventListener('click', disarm, {once:true});
  arm.onclick = () => {
    if (arm.getAttribute('aria-pressed') === 'true') return disarm();
    if (!valid()) return;
    update(true, 'Cancel');
    sensors.start('shake', {
      valid,
      ready:() => {
        update(true, 'Cancel');
        announce('Gently shake once to ' + (name || 'roll') + '.');
      },
      done:message => { update(false, label); announce(message); },
      action:() => { if (valid()) button.click(); },
    });
  };
}

export function flickDirection(dx, dy, milliseconds) {
  if (milliseconds > 850 || Math.abs(dy) < 42 || Math.abs(dx) > Math.abs(dy) * .65) return 0;
  return Math.sign(-dy);
}

function flick(surface, commit, valid) {
  let start;
  surface.onpointerdown = e => {
    if (!e.isPrimary || e.button || !valid()) return;
    start = e;
    surface.setPointerCapture(e.pointerId);
  };
  surface.onpointercancel = surface.onlostpointercapture = () => { start = undefined; };
  surface.onpointerup = e => {
    if (!start || start.pointerId !== e.pointerId) return;
    const dx = e.clientX-start.clientX, dy = e.clientY-start.clientY;
    const dir = flickDirection(dx, dy, e.timeStamp-start.timeStamp);
    start = undefined;
    if (Math.hypot(dx, dy) < 14) return;
    // Captured pointers can click their start button on release. Suppress
    // only that click, including for a cancelled sideways drag.
    const suppress = click => {
      if (!click.isTrusted || !click.detail) return;
      click.preventDefault();
      click.stopImmediatePropagation();
      surface.removeEventListener('click', suppress, true);
    };
    surface.addEventListener('click', suppress, true);
    setTimeout(() => surface.removeEventListener('click', suppress, true), 350);
    if (dir && valid() && surface.isConnected) commit(dir);
  };
}

export function bindHandset(screen, steer, valid) {
  const tilt = screen.querySelector('[data-motion="tilt"]');
  if (tilt) return bindTilt(tilt, steer, valid);
  resetHandset();
  const roll = screen.querySelector('.board-turn [data-action="roll"]');
  if (roll) {
    const row = document.createElement('div');
    row.className = 'handset-roll';
    roll.replaceWith(row);
    row.append(roll);
    shake(roll, row, valid);
  }
  const special = screen.querySelector('.me-move.is-finisher:enabled')
    ?? screen.querySelector('.me-move.is-signature:enabled') ?? screen.querySelector('.sd-sig-use:enabled');
  if (special) {
    const name = special.querySelector('.me-move-name')?.textContent ?? 'Signature';
    shake(special, screen.querySelector('.me-target-line') ?? special.parentElement, valid, name);
  }
  const card = screen.querySelector('[data-bank-own-turn] .bank-phone-cardline .bank-card');
  if (card && screen.querySelector('[data-bank-direction]:enabled')) {
    card.classList.add('swipe-card');
    const hint = screen.querySelector('[data-bank-own-turn] .bank-phone-cardline .bank-eyebrow');
    if (hint) hint.textContent = 'Swipe card ↑ or ↓';
    flick(card, dir => screen.querySelector('[data-bank-direction="' + (dir > 0 ? 'higher' : 'lower') + '"]:enabled')?.click(),valid);
  }
  // A flick selects an answer. Only a correct answer can pass the potato.
  for (const choice of screen.querySelectorAll('.potato-choice')) {
    flick(choice, dir => { if (dir === 1 && !choice.disabled) choice.click(); },valid);
  }
}
