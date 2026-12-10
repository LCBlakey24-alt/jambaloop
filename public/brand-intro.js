// Joining a room and restoring a session always take priority over the opening.
import { assetUrl } from './asset-url.js';
export const brandIntroKey = 'jambaloop-brand-intro-v1';

export function shouldShowBrandIntro({search = '', hasSession = false, seen = false, screenCheck = false} = {}) {
  const params = new URLSearchParams(search);
  return !hasSession && !screenCheck && !params.has('join') && !params.has('room')
    && !params.has('device') && params.get('guide') !== 'welcome' && (!seen || params.get('intro') === '1');
}

// Two impressions of the same ribbon, printed in the four controller colours.
// Define the drawing once so both edges stay crisp at phone and television sizes.
const ribbonArt = `<svg class="brand-intro-plates" aria-hidden="true" width="0" height="0">
  <defs>
    <path id="opening-loop" d="M-56 301C41 285 93 110 173 120c73 9 30 121-34 91C65 175 215 38 285-28"/>
    <path id="opening-tail" d="M-39 230C84 213 38 77 124 48c79-27 103 51 150 33 47-18 62-89 125-109"/>
    <g id="opening-print" fill="none">
      <g stroke="currentColor" stroke-width="1.2" opacity=".45">
        <path d="M-35 332C77 313 112 188 175 186m122-153 69-75M-15 157C52 124 5 48 89 9"/>
        <path d="M138 286h14m-7-7v14M329 54h10m-5-5v10M53 11h8m-4-4v8"/>
        <circle cx="83" cy="264" r="3.2"/><circle cx="244" cy="111" r="2.6"/>
      </g>
      <g stroke-linejoin="round">
        <use href="#opening-tail" stroke="var(--ribbon-b-edge)" stroke-width="29"/>
        <use href="#opening-tail" stroke="var(--ribbon-b)" stroke-width="24"/>
        <use href="#opening-tail" stroke="var(--ribbon-b-line)" stroke-width="1.4" stroke-dasharray="7 4"/>
        <use href="#opening-loop" transform="translate(0 7)" stroke="var(--ribbon-a-edge)" stroke-width="43"/>
        <use href="#opening-loop" stroke="var(--ribbon-a)" stroke-width="42"/>
        <use href="#opening-loop" transform="translate(0 -8)" stroke="var(--ribbon-a-line)" stroke-width="1.3"/>
        <use href="#opening-loop" transform="translate(0 5)" stroke="var(--ribbon-a-line)" stroke-width=".8" opacity=".68"/>
      </g>
      <path d="M99 70l3.7 10.3L113 84l-10.3 3.7L99 98l-3.7-10.3L85 84l10.3-3.7z" fill="var(--ribbon-star)"/>
    </g>
  </defs>
</svg>`;

export function showBrandIntro({win = window, hasSession = false, screenCheck = false} = {}) {
  let seen = false;
  try { seen = win.sessionStorage.getItem(brandIntroKey) === 'seen'; } catch {}
  if (!shouldShowBrandIntro({search:win.location.search, hasSession, screenCheck, seen})) return;
  const doc = win.document;
  if (doc.querySelector('dialog.brand-intro')) return;
  const panel = doc.createElement('dialog');
  if (typeof panel.showModal !== 'function') return;
  panel.className = 'brand-intro';
  panel.setAttribute('aria-label','Jambaloop opening');
  panel.innerHTML = `${ribbonArt}
    <svg class="brand-intro-corner brand-intro-mint" viewBox="0 0 430 328" aria-hidden="true"><use href="#opening-print"/></svg>
    <svg class="brand-intro-corner brand-intro-gold" viewBox="0 0 430 328" aria-hidden="true"><use href="#opening-print"/></svg>
    <div class="brand-intro-content">
      <img class="brand-intro-wordmark" src="${assetUrl('/branding/jambaloop-logo-white.webp')}" alt="Jambaloop" width="900" height="161">
      <p class="brand-intro-publisher"><img src="${assetUrl('/branding/rookie-quest-games-symbol.webp')}" width="24" height="24" alt=""> Rookie Quest Games</p>
    </div>
    <button type="button" class="brand-intro-skip" autofocus>Skip intro <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="m3 2 6 5-6 5zm8 0v10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg></button>`;
  const previous = doc.activeElement;
  let timer;
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    win.clearTimeout(timer);
    doc.removeEventListener('visibilitychange', visibility);
    win.removeEventListener('pagehide', close);
    if (panel.open) panel.close();
    panel.remove();
    if (previous?.isConnected && previous !== doc.body) previous.focus?.({preventScroll:true});
  }
  function visibility() { if (doc.visibilityState === 'hidden') close(); }
  panel.querySelector('img').addEventListener('error',close,{once:true});
  panel.querySelector('button').addEventListener('click',close);
  panel.addEventListener('cancel',close);
  panel.addEventListener('close',close);
  doc.body.append(panel);
  // A WebView may expose showModal but reject opening it. Keep the shelf usable.
  try { panel.showModal(); } catch { panel.remove(); return; }
  try { win.sessionStorage.setItem(brandIntroKey,'seen'); } catch {}
  doc.addEventListener('visibilitychange',visibility);
  win.addEventListener('pagehide',close,{once:true});
  const reduced = win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  timer = win.setTimeout(close,reduced ? 450 : 2250);
  return {close};
}
