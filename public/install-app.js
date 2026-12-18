// Installing Jambaloop on a phone, from the browser: no app store. Chrome, Edge and Samsung Internet
// offer it through their own install prompt, which this keeps until the player taps "Install Jambaloop";
// on an iPhone or iPad it is Safari's Share button, then Add to Home Screen, so the button explains that.
// Never offered on the TV (the Fire TV has its own app) or when Jambaloop is already running as an app.
import { assetUrl } from './asset-url.js';

let deferred;
let installed = false;
let helpOpen = false;
const listeners = new Set();
const notify = () => listeners.forEach(listener => listener());

export const runningAsApp = (win = globalThis) => Boolean(win.matchMedia?.('(display-mode: standalone)').matches || win.navigator?.standalone);
export const isAppleMobile = (nav = globalThis.navigator) => /iPhone|iPad|iPod/.test(nav?.userAgent ?? '')
  || (nav?.platform === 'MacIntel' && nav?.maxTouchPoints > 1);

/** Native install prompt when available; otherwise helpful phone-browser steps. */
export function installKind({ win = globalThis, isTv = () => false } = {}) {
  if (installed || isTv() || runningAsApp(win)) return '';
  if (deferred) return 'prompt';
  if (isAppleMobile(win.navigator)) return 'ios';
  return /Android/i.test(win.navigator?.userAgent ?? '') ? 'android' : '';
}

/** Register the service worker and listen for the browser's install offer. Call once at start-up. */
export function setUpInstall({ win = globalThis, isTv = () => false } = {}) {
  // Keep optional instructions open through normal lobby/presence redraws.
  win.document?.addEventListener('toggle', event => {
    if (event.target?.matches?.('details.install-offer-help')) helpOpen = event.target.open;
  }, true);
  win.addEventListener?.('beforeinstallprompt', event => {
    event.preventDefault();
    deferred = event;
    notify();
  });
  win.addEventListener?.('appinstalled', () => {
    installed = true;
    deferred = undefined;
    notify();
  });
  // The TV app shows its own offline screen, so the TV does not need the service worker.
  if (isTv() || !win.navigator?.serviceWorker || !win.isSecureContext) return;
  const register = () => win.navigator.serviceWorker.register('/sw.js').catch(() => {});
  if (win.document?.readyState === 'complete') register();
  else win.addEventListener('load', register, { once: true });
}

export function onInstallChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// The offer shows the real app icon (the current emblem on navy, PR #230), so players see what will land on their
// home screen. Decorative: the words beside it already say "Jambaloop".
const appIcon = () => `<img class="install-offer-icon" src="${assetUrl('/app-icons/icon-192.png')}" alt="" width="32" height="32">`;

/** The phone home's install offer, or '' when there is nothing to offer on this device. */
export function installOfferView(kind) {
  if (kind === 'prompt') return `<div class="install-offer"><button type="button" class="button outline install-app" data-action="install-app">${appIcon()} Install Jambaloop</button>
    <small>Optional: open from your home screen next time. You can keep playing here.</small></div>`;
  if (kind === 'ios') return `<details class="install-offer install-offer-help install-offer-ios" ${helpOpen ? 'open' : ''}><summary>${appIcon()} Add Jambaloop to your home screen</summary>
    <p>In Safari, tap the Share button <span aria-hidden="true">(the square with an arrow)</span>, then <strong>Add to Home Screen</strong>. Leave <strong>Open as Web App</strong> on if it is shown.</p><p>Keep this page open to play now. Live games still need an internet connection.</p></details>`;
  if (kind === 'android') return `<details class="install-offer install-offer-help" ${helpOpen ? 'open' : ''}><summary>${appIcon()} Add Jambaloop to your home screen</summary>
    <p>Open your browser menu <span aria-hidden="true">(⋮)</span> and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>. If your QR scanner opened its own browser, choose <strong>Open in browser</strong> first.</p><p>Installation is optional. Keep this page open to play now; live games still need an internet connection.</p></details>`;
  return '';
}

/** Show the browser's own install question. Resolves true if the player installed. */
export async function promptInstall() {
  const event = deferred;
  if (!event) return false;
  deferred = undefined;
  notify();
  try {
    await event.prompt();
    const choice = await event.userChoice.catch(() => ({ outcome: 'dismissed' }));
    if (choice.outcome === 'accepted') installed = true;
    return choice.outcome === 'accepted';
  } catch {
    // The one-use browser offer may have expired; menu instructions remain.
    return false;
  } finally { notify(); }
}
