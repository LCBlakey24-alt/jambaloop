// The phone layout. Every phone screen is one screen (owner direction, 28 November 2026), locked to the phone's own
// size (23 December 2026: "not disappear underneath"): nothing scrolls and nothing waits below the edge. Screens are
// designed to fit; on a small phone, or with a long question, the whole page is drawn a little smaller until it does.
// This module sizes the layout to the visible part of the screen (which shrinks when the keyboard opens), marks the
// page as a phone layout and does that last fitting.
import { isTvScreen } from './device.js';
const mobileQuery = '(max-width: 680px), (pointer: coarse) and (max-width: 950px)';

/** Smaller than this and the words are too small to read; a page that still does not fit may then be scrolled. */
const SMALLEST = .74;
/** What a thumb presses keeps this height and width on the glass however small the page around it is drawn. */
const THUMB = 44;
/** Buttons, and the answers that stop being buttons once one is locked in: they keep the size they were pressed at. */
const THUMBS = 'button, .answers > .answer, .brain-answer, .moreless-option, .spotlight-choice';
let watched, watcher, fitting;

/** Draw a one-screen phone page at the largest size at which all of it is on the screen. */
export function fitPhone() {
  fitting = undefined;
  const page = document.querySelector('html.mobile-deck #app > .one-screen');
  if (!page) { watcher?.disconnect(); watched = undefined; return; }
  const app = page.parentElement, kept = page.style.getPropertyValue('--fit');
  page.style.removeProperty('--fit');
  delete page.dataset.fit;
  const fits = () => page.scrollHeight <= page.clientHeight + 1;
  for (const button of page.querySelectorAll('[data-thumb]')) { button.style.removeProperty('min-height'); button.style.removeProperty('min-width'); delete button.dataset.thumb; }
  if (!fits()) {
    // Those that are thumb-sized at full size but would not be at the smallest: each grows as the page shrinks.
    const shrinks = size => size >= THUMB - 1 && size * SMALLEST < THUMB;
    let thumbs = [...page.querySelectorAll(THUMBS)].map(button => [button, button.offsetHeight, button.offsetWidth]).filter(([, height]) => shrinks(height));
    for (const [button] of thumbs) button.dataset.thumb = '';
    const draw = size => {
      page.style.setProperty('--fit', String(size));
      const least = `${Math.ceil(THUMB / size)}px`;
      for (const [button, height, width] of thumbs) {
        if (height * size < THUMB) button.style.setProperty('min-height', least, 'important'); else button.style.removeProperty('min-height');
        if (shrinks(width) && width * size < THUMB) button.style.setProperty('min-width', least, 'important'); else button.style.removeProperty('min-width');
      }
      return fits();
    };
    page.dataset.fit = 'smaller';
    let good = draw(SMALLEST) ? SMALLEST : 0;
    if (!good && thumbs.length) {
      // Everything on the screen comes first: on the shortest screens the buttons shrink with the page after all.
      for (const [button] of thumbs) { button.style.removeProperty('min-height'); button.style.removeProperty('min-width'); }
      thumbs = [];
      if (draw(SMALLEST)) good = SMALLEST;
    }
    if (!good) page.dataset.fit = 'scroll';
    else {
      // Close in on the largest size that fits: half the gap each time.
      let bad = 1;
      while (bad - good > .015) {
        const size = Math.round((good + bad) * 500) / 1000;
        if (draw(size)) good = size; else bad = size;
      }
      draw(good);
    }
  }
  if (kept !== page.style.getPropertyValue('--fit')) app.scrollTop = 0;
  // Anything that changes a part's height (a picture, a font, a line that appears) fits the page again.
  if (watched !== page && globalThis.ResizeObserver) {
    watcher?.disconnect();
    watcher ??= new ResizeObserver(refitPhone);
    watched = page;
  }
  if (watcher) for (const part of page.children) watcher.observe(part);
}
/** Ask for another fit on the next frame. */
export function refitPhone() { fitting ??= requestAnimationFrame(fitPhone); }

export function mobileDeck() {
  const media = matchMedia(mobileQuery);
  // A TV is never laid out as a phone, even when its browser reports a small, coarse-pointer screen.
  const phoneLayout = () => media.matches && !isTvScreen();
  const root = document.documentElement;
  let frame;

  function refresh() {
    frame = undefined;
    if (!phoneLayout()) return;
    const height = window.visualViewport?.height ?? innerHeight;
    const top = window.visualViewport?.offsetTop ?? 0;
    root.style.setProperty('--phone-height', `${Math.round(height)}px`);
    root.style.setProperty('--phone-top', `${Math.round(top)}px`);
    root.classList.toggle('mobile-keyboard', height < 365 && Boolean(window.visualViewport && height < innerHeight - 55));
    fitPhone();
  }
  function schedule() {
    if (phoneLayout() && !frame) frame = requestAnimationFrame(refresh);
  }
  function toggle() {
    root.classList.toggle('mobile-deck', phoneLayout());
    if (!phoneLayout()) root.classList.remove('mobile-keyboard');
    schedule();
  }

  // A field the browser flags (a missing name, say) is scrolled into view on this one screen.
  document.addEventListener('invalid', event => {
    if (phoneLayout()) event.target.scrollIntoView?.({ block: 'center' });
  }, true);
  // Typing: keep the field above the keyboard once it has opened.
  document.addEventListener('focusin', event => {
    if (phoneLayout() && event.target.matches?.('input:not([type="checkbox"],[type="radio"],[type="range"]),textarea')) {
      setTimeout(() => event.target.isConnected && event.target.scrollIntoView?.({ block: 'nearest' }), 300);
    }
  });
  for (const event of ['resize', 'orientationchange']) window.addEventListener(event, schedule);
  window.visualViewport?.addEventListener('resize', schedule);
  window.visualViewport?.addEventListener('scroll', schedule);
  // Choosing "This screen is our TV" switches the phone layout off at once.
  globalThis.addEventListener?.('jambaloop-screen', toggle);
  media.addEventListener('change', toggle);
  toggle();
}
