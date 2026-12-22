// Layout checks shared by the real-screen harnesses (screen-phases-browser.mjs and
// screen-phases-party-browser.mjs). Each check runs inside the page on the settled screen.
//
// The four original checks: the page scrolls sideways, a heading or control sits outside the screen, text is cut
// off inside its box, and two TV controls overlap.
//
// With `extra` (the party harness), four more:
//  - small text: under 11px on a phone (9px for a short label such as "ROUND 1 OF 5"), or under 16px on a
//    720p TV (the same share of a 1080p screen is 24px);
//  - short buttons: a phone button under 44px tall;
//  - cut off: a box that hides its overflow holds more than fits, so words or cards are sliced off;
//  - no focus ring: the TV control that takes keyboard or remote focus shows no outline, shadow or colour change;
//  - faint text (22 December 2026): words under 3:1 contrast against the flat colour painted behind them.
export async function inspectScreen(page, { kind = 'tv', extra = false } = {}) {
  const report = await page.evaluate(({ kind, extra }) => {
    const root = document.scrollingElement;
    const sideways = root.scrollWidth > innerWidth + 1;
    const visible = element => { const box = element.getBoundingClientRect(); const style = getComputedStyle(element); return box.width > 1 && box.height > 1 && style.clipPath === 'none' && style.visibility !== 'hidden' && !element.closest('[hidden],[aria-hidden="true"]'); };
    const name = element => (typeof element.className === 'string' && element.className ? element.className : element.tagName) + ':' + element.textContent.trim().replace(/\s+/g, ' ').slice(0, 30);
    const offscreen = [...document.querySelectorAll('button, [role="button"], h1, h2, .question, .prompt')].filter(visible)
      .filter(element => { const box = element.getBoundingClientRect(); return box.right > innerWidth + 1 || box.left < -1 || (element.tagName === 'BUTTON' && box.bottom > innerHeight + 1 && !element.closest('.game.player-only')); })
      .map(name);
    const clipped = [...document.querySelectorAll('button, h1, h2, p, li, .question, .prompt, .option')].filter(visible)
      .filter(element => getComputedStyle(element).overflowX !== 'visible' && element.scrollWidth > element.clientWidth + 2 && getComputedStyle(element).textOverflow !== 'ellipsis')
      .map(name);
    const boxes = [...document.querySelectorAll('.host-screen button, .host-screen .tv-clock, .host-screen .response-pill, .host-screen [class*="answer-meter"]')].filter(visible).map(element => [element, element.getBoundingClientRect()]);
    const overlaps = [];
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const [ea, a] = boxes[i], [eb, b] = boxes[j];
      if (ea.contains(eb) || eb.contains(ea)) continue;
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (w > 4 && h > 4) overlaps.push((ea.className || ea.tagName) + ' × ' + (eb.className || eb.tagName));
    }
    const base = { sideways, overlaps: overlaps.slice(0, 5), offscreen: offscreen.slice(0, 5), clipped: clipped.slice(0, 5), phase: document.querySelector('[data-phase]')?.dataset.phase ?? '' };
    if (!extra) return base;

    const game = document.querySelector('section.game') ?? document.body;
    const onScreen = box => box.bottom > 1 && box.top < innerHeight - 1 && box.right > 1 && box.left < innerWidth - 1;
    const shown = element => { for (let node = element; node && node !== document.body; node = node.parentElement) { const style = getComputedStyle(node); if (style.opacity === '0' || style.visibility === 'hidden' || style.display === 'none') return false; } return true; };
    // Small text. A 720p TV is read from across a room: 16px there is the same share of a 1080p screen as 24px.
    const floor = kind === 'phone' ? 11 : kind === 'desktop' ? 12 : Math.round(16 * innerHeight / 720);
    const small = new Map();
    const walker = document.createTreeWalker(game, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent.trim();
      if (text.length < 3) continue;
      const element = node.parentElement;
      if (!element || !visible(element) || !shown(element) || !onScreen(element.getBoundingClientRect())) continue;
      const size = parseFloat(getComputedStyle(element).fontSize);
      // Text set to no size is hidden on purpose (a badge that shows only its icon on a narrow phone).
      if (size === 0) continue;
      // A short tag on a phone ("ROUND 1 OF 5", "TIME LEFT", "pts") is a label, not something to read: 9px is its floor.
      const label = kind === 'phone' && text.length < 20 && !element.matches('button, a, h1, h2, h3, h4, p, li, label, summary, td, th');
      if (size >= (label ? 9 : floor) - 0.25) continue;
      const key = (typeof element.className === 'string' && element.className ? element.tagName.toLowerCase() + '.' + element.className.trim().split(/\s+/).join('.') : element.tagName.toLowerCase())
        + ' in ' + (element.parentElement?.className && typeof element.parentElement.className === 'string' ? '.' + element.parentElement.className.trim().split(/\s+/)[0] : element.parentElement?.tagName.toLowerCase());
      if (!small.has(key)) small.set(key, { where: key, size: Math.round(size * 10) / 10, text: text.replace(/\s+/g, ' ').slice(0, 40) });
    }
    // Short buttons: a thumb needs 44px. Only what a player can press now, inside the game.
    const short = kind !== 'phone' ? [] : [...game.querySelectorAll('button:not([disabled]), [role="button"]:not([aria-disabled="true"]), summary, a[href]')]
      .filter(element => visible(element) && shown(element) && onScreen(element.getBoundingClientRect()))
      .filter(element => element.getBoundingClientRect().height < 43.5)
      .map(element => ({ where: name(element), height: Math.round(element.getBoundingClientRect().height * 10) / 10 }))
      // One finding per kind of button: a board of 480 squares is one problem, not 480.
      .filter((item, index, all) => all.findIndex(other => other.height === item.height && other.where.split(':')[0] === item.where.split(':')[0]) === index);
    // Cut off: a box that hides what does not fit (no scrollbar) and holds more than its height. Line-clamped
    // text is meant to be shortened and ends in an ellipsis, so it does not count.
    const cut = [...game.querySelectorAll('*')].filter(element => {
      if (element.scrollHeight <= element.clientHeight + 6 || element.clientHeight < 24) return false;
      // A closed drawer still reports the size of what is inside it.
      if (element.closest('details:not([open])') && !element.closest('summary')) return false;
      const style = getComputedStyle(element);
      // Nobody scrolls a TV, so a scrolling box that holds more than it shows has cut its contents off there too.
      if (!['hidden', 'clip', ...(kind === 'tv' ? ['auto', 'scroll'] : [])].includes(style.overflowY) || style.webkitLineClamp !== 'none' || style.position === 'fixed') return false;
      // An overflow no bigger than the box's own bottom padding hides nothing when everything drawn still ends inside it.
      const padding = parseFloat(style.paddingBottom) || 0;
      if (element.scrollHeight - element.clientHeight <= padding) {
        const edge = element.getBoundingClientRect().top + element.clientTop + element.clientHeight + 1;
        const words = document.createRange();
        const past = [...element.querySelectorAll('*')].some(child => {
          if (!visible(child)) return false;
          words.selectNodeContents(child);
          return child.getBoundingClientRect().bottom > edge || [...words.getClientRects()].some(rect => rect.bottom > edge);
        });
        if (!past) return false;
      }
      return visible(element) && shown(element) && onScreen(element.getBoundingClientRect()) && element.textContent.trim().length > 0;
    }).filter((element, index, all) => !all.some(other => other !== element && element.contains(other)))
      .map(element => ({ where: name(element), over: element.scrollHeight - element.clientHeight }));
    // Faint text: words whose colour is too close to the flat colour behind them (under 3:1), such as dark ink
    // left on a dark chip. Only a plain painted background can be judged: where a picture or gradient sits behind
    // the words, the check stays quiet rather than guess.
    const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const rgba = colour => { paint.clearRect(0, 0, 1, 1); paint.fillStyle = '#000'; paint.fillStyle = colour; paint.fillRect(0, 0, 1, 1); const [r, g, b, a] = paint.getImageData(0, 0, 1, 1).data; return a ? [r * 255 / a, g * 255 / a, b * 255 / a, a / 255] : [0, 0, 0, 0]; };
    const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
    const faint = new Map();
    const textWalker = document.createTreeWalker(game, NodeFilter.SHOW_TEXT);
    for (let node = textWalker.nextNode(); node; node = textWalker.nextNode()) {
      const text = node.textContent.trim();
      if (text.length < 2) continue;
      const element = node.parentElement;
      if (!element || !visible(element) || !shown(element) || !onScreen(element.getBoundingClientRect())) continue;
      const style = getComputedStyle(element);
      if (parseFloat(style.fontSize) === 0 || style.webkitTextFillColor === 'rgba(0, 0, 0, 0)' || style.textShadow !== 'none' && /\d+px \d+px [1-9]/.test(style.textShadow)) continue;
      let back = null;
      for (let at = element; at; at = at.parentElement) {
        const own = getComputedStyle(at);
        if (own.backgroundImage !== 'none' || own.backdropFilter !== 'none' && own.backdropFilter) break;
        const fill = rgba(own.backgroundColor);
        if (fill[3] >= .95) { back = fill; break; }
        if (fill[3] > .05) break;
      }
      if (!back) continue;
      const fore = rgba(style.color);
      if (fore[3] < .05) continue;
      const mixed = fore.slice(0, 3).map((v, i) => v * fore[3] + back[i] * (1 - fore[3]));
      const [hi, lo] = [lum(mixed), lum(back)].sort((a, b) => b - a);
      const ratio = (hi + .05) / (lo + .05);
      if (ratio >= 3) continue;
      const key = (typeof element.className === 'string' && element.className ? element.tagName.toLowerCase() + '.' + element.className.trim().split(/\s+/).join('.') : element.tagName.toLowerCase())
        + ' in ' + (element.parentElement?.className && typeof element.parentElement.className === 'string' ? '.' + element.parentElement.className.trim().split(/\s+/)[0] : element.parentElement?.tagName.toLowerCase());
      if (!faint.has(key)) faint.set(key, { where: key, ratio: Math.round(ratio * 100) / 100, text: text.replace(/\s+/g, ' ').slice(0, 40) });
    }
    return { ...base, floor, small: [...small.values()], short, cut, faint: [...faint.values()] };
  }, { kind, extra });
  return report;
}

// The TV is driven by a keyboard or a remote, so whatever takes focus has to show it. Tab to the first control,
// then compare how it looks focused with how it looks after losing focus.
export async function inspectFocus(page) {
  await page.evaluate(() => document.activeElement?.blur?.());
  // A remote's first arrow press highlights the main button (public/tv-remote.js); Tab is the keyboard's way in.
  await page.keyboard.press('ArrowDown');
  if (await page.evaluate(() => !document.activeElement || document.activeElement === document.body)) await page.keyboard.press('Tab');
  // Read each look once any colour transition has finished.
  await page.waitForTimeout(260);
  const read = blur => page.evaluate(blur => {
    const element = blur ? window.__focusProbe : document.activeElement;
    if (!element || element === document.body || !element.closest?.('section.game')) return null;
    const style = getComputedStyle(element);
    const look = { outline: style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth) || 0,
      all: [style.outlineStyle, style.outlineWidth, style.outlineColor, style.boxShadow, style.borderColor, style.backgroundColor].join('|') };
    const box = element.getBoundingClientRect();
    // Measured on the second look: the TV's control bar slides in over the first few hundred milliseconds.
    const onScreen = box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
    if (blur) { delete window.__focusProbe; return { ...look, onScreen }; }
    window.__focusProbe = window.__focusProbed = element;
    return { ...look, where: (typeof element.className === 'string' && element.className ? element.className : element.tagName) + ':' + element.textContent.trim().replace(/\s+/g, ' ').slice(0, 30) };
  }, blur);
  const focused = await read(false);
  if (!focused) return { none: true };
  await page.waitForTimeout(260);
  // Second look: where the control has settled; then let go of it and look a third time for the unfocused style.
  const settled = await read(true);
  if (!settled) return { none: true };
  await page.evaluate(() => document.activeElement?.blur?.());
  await page.waitForTimeout(260);
  const blurred = await page.evaluate(() => { const element = window.__focusProbed; delete window.__focusProbed; if (!element?.isConnected) return null; const style = getComputedStyle(element); return [style.outlineStyle, style.outlineWidth, style.outlineColor, style.boxShadow, style.borderColor, style.backgroundColor].join('|'); });
  return { where: focused.where, onScreen: settled.onScreen, outline: focused.outline, ring: focused.outline >= 2 || blurred === null || focused.all !== blurred };
}

export const hasProblem = report => Boolean(report.sideways || report.overlaps.length || report.offscreen.length || report.clipped.length);

// The TV's host controls slide down over the top of the screen when a remote key is pressed or the mouse moves.
// On a finale they must not hide the winner: every heading and name on screen is checked against the bar.
export async function inspectCovered(page) {
  return page.evaluate(() => {
    const bar = document.querySelector('section.game > .game-top');
    if (!bar || parseFloat(getComputedStyle(bar).opacity) < 0.5) return [];
    const b = bar.getBoundingClientRect();
    if (b.bottom <= 0) return [];
    const shown = element => { for (let node = element; node && node !== document.body; node = node.parentElement) { const style = getComputedStyle(node); if (parseFloat(style.opacity) < 0.1 || style.visibility === 'hidden' || style.display === 'none') return false; } return true; };
    return [...bar.parentElement.querySelectorAll('h1, h2, h3, .eyebrow, strong, b, [class*="winner"], [class*="champion"], [class*="name"]')]
      .filter(element => !bar.contains(element) && element.textContent.trim() && shown(element))
      .filter(element => {
        const r = element.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return false;
        // Under the bar, or pushed up past it (a panel that scrolled to show the focused button).
        return Math.min(r.right, b.right) - Math.max(r.left, b.left) > 4 && r.top < b.bottom - 4;
      })
      .filter((element, index, all) => !all.some(other => other !== element && other.contains(element)))
      .map(element => (typeof element.className === 'string' && element.className ? element.className : element.tagName) + ':' + element.textContent.trim().replace(/\s+/g, ' ').slice(0, 40))
      .slice(0, 5);
  });
}
