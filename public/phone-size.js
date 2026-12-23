// How much of a phone's screen a page may use (owner, 23 December 2026: the page must know the size of the screen it
// is on, allow for the browser's own address bar, and never go past what can be seen).
//
// Browsers do not agree about their bars. Some iPhone browsers report the taller, bar-hidden height while the bar is
// showing, and may leave the page pushed down after the keyboard closes. So no single number is trusted: the page is
// never taller than the "small" screen (100svh, the space left when every bar is showing), the window or the part
// that is visible, whichever is least. Jambaloop's phone pages do not scroll, so the bars stay and that is the space.

/** A smaller drop than this is a bar or a rounding, not a keyboard. */
const KEYBOARD = 60;

/**
 * The page's height, how far down the screen it starts, and whether a keyboard is open.
 * small: 100svh in pixels (0 where the browser does not know it); inner: innerHeight; visual: the visual viewport.
 */
export function phoneRoom({ small = 0, inner = 0, visual } = {}) {
  // Zooming in with two fingers is looking closer, not a smaller screen: the page keeps its size.
  const zoomed = (visual?.scale ?? 1) > 1.01;
  const page = Math.min(...[small, zoomed && small ? 0 : inner].filter(Boolean));
  if (zoomed || !visual?.height) return { height: Math.floor(page), top: 0, below: Math.max(0, Math.ceil(inner - page)), keyboard: false };
  const top = Math.max(0, Math.round(visual.offsetTop ?? 0));
  const keyboard = page - visual.height > KEYBOARD;
  // With no keyboard a page that starts lower must also end sooner, or its last button is under the bar.
  const height = Math.floor(keyboard ? visual.height : Math.min(visual.height, page - top));
  return { height, top, below: Math.max(0, Math.round(inner - top - height)), keyboard };
}

let probe;
/** The height of 100svh on this phone, measured: 0 on a browser too old to know it. */
export function smallScreen(doc = document) {
  if (!probe?.isConnected) {
    probe = doc.createElement('i');
    probe.ariaHidden = 'true';
    probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none';
    probe.style.height = '100svh';
    doc.documentElement.append(probe);
  }
  return probe.style.height === '100svh' ? probe.getBoundingClientRect().height : 0;
}
/** The measured element itself, to be told when it changes. */
export const smallScreenProbe = () => probe;

/** What this phone reports and what the page uses, in words, for the screen check (?device). */
export function roomReport(env = globalThis) {
  const visual = env.visualViewport, small = env.document?.documentElement ? Math.round(smallScreen(env.document)) : 0;
  const room = phoneRoom({ small, inner: env.innerHeight, visual });
  return `page ${room.height} from ${room.top} · bars showing ${small || 'unknown'} · window ${env.innerHeight} · visible ${Math.round(visual?.height ?? 0)} from ${Math.round(visual?.offsetTop ?? 0)}`;
}
