// A short original publisher ident on a fresh home visit. Joining, restoring a
// room and deliberate device setup always go straight to their requested flow.
export const brandIntroKey = 'jambaloop-brand-intro-v1';

export function shouldShowBrandIntro({search = '', hasSession = false, seen = false, screenCheck = false} = {}) {
  const params = new URLSearchParams(search);
  return !hasSession && !screenCheck && !params.has('join') && !params.has('room')
    && !params.has('device') && (!seen || params.get('intro') === '1');
}

export function showBrandIntro({win = window, hasSession = false, screenCheck = false} = {}) {
  let seen = false;
  try { seen = win.sessionStorage.getItem(brandIntroKey) === 'seen'; } catch {}
  if (!shouldShowBrandIntro({search:win.location.search, hasSession, screenCheck, seen})) return;
  const doc = win.document;
  const panel = doc.createElement('dialog');
  if (typeof panel.showModal !== 'function') return;
  try { win.sessionStorage.setItem(brandIntroKey,'seen'); } catch {}
  panel.className = 'brand-intro';
  panel.setAttribute('aria-label','Rookie Quest presents Jambaloop');
  panel.innerHTML = `<div class="brand-intro-orbit" aria-hidden="true"></div>
    <div class="brand-intro-content">
      <p class="brand-intro-publisher">Rookie Quest <span>presents</span></p>
      <img class="brand-intro-wordmark" src="/branding/jambaloop-logo-white.webp" alt="Jambaloop" width="1561" height="324">
      <p class="brand-intro-tagline">One screen. Everyone in.</p>
    </div>
    <button type="button" class="brand-intro-skip" autofocus>Skip intro <span aria-hidden="true">→</span></button>`;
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
  panel.querySelector('button').addEventListener('click',close);
  panel.addEventListener('cancel',close);
  panel.addEventListener('close',close);
  doc.addEventListener('visibilitychange',visibility);
  win.addEventListener('pagehide',close,{once:true});
  doc.body.append(panel);
  panel.showModal();
  const reduced = win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  timer = win.setTimeout(close,reduced ? 700 : 2250);
  return {close};
}
