// Moving around the TV screen with a remote: up, down, left and right move between the buttons on screen,
// and OK presses the one that is highlighted. Only on a screen recognised as the TV (see device.js); keys a
// page already uses (the game carousel's left and right) are left to it.
const focusable = 'button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
const directions = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

/**
 * The best next box from `from` in a direction: the nearest one whose centre lies that way, preferring
 * boxes in line with it. Boxes are {left, top, width, height}; returns the index, or -1 if there is none.
 */
export function nextInDirection(from, direction, boxes) {
  const centre = box => [box.left + box.width / 2, box.top + box.height / 2];
  const [fx, fy] = centre(from);
  let best = -1, bestScore = Infinity;
  boxes.forEach((box, index) => {
    const [cx, cy] = centre(box);
    const along = direction === 'right' ? cx - fx : direction === 'left' ? fx - cx : direction === 'down' ? cy - fy : fy - cy;
    if (along <= 4) return;
    // Up and down: anything partly under (or over) this button is in line with it, however its middle lies.
    const sideways = direction === 'left' || direction === 'right', offset = sideways ? Math.abs(cy - fy) : Math.abs(cx - fx);
    const apart = Math.max(0, offset - (from.width + box.width) / 2);
    const score = along + (sideways ? offset * 2.5 : Math.min(offset * 2.5, apart * 2.5 + offset * .5));
    if (score < bestScore) { bestScore = score; best = index; }
  });
  return best;
}

const middle = box => box.top + box.height / 2;
/** In a list of rows, up or down goes to the very next row, however wide its buttons are, and then to the nearest in it. */
export function nextRow(from, direction, boxes) {
  const along = box => (direction === 'down' ? 1 : -1) * (middle(box) - middle(from));
  const ahead = boxes.map((box, index) => ({ index, along: along(box), across: Math.abs(box.left + box.width / 2 - from.left - from.width / 2) }))
    .filter(box => box.along > 12);
  const nearest = Math.min(...ahead.map(box => box.along));
  return ahead.filter(box => box.along <= nearest + 12).sort((a, b) => a.across - b.across)[0]?.index ?? -1;
}

// Reject parked shelf cards and closed panels before requesting layout.
// A single key press scores the same boxes it already measured for visibility.
function visibleBox(element) {
  if (element.closest('[hidden], [inert], [aria-hidden="true"]')) return;
  const box = element.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const style = getComputedStyle(element);
  if (style.visibility !== 'hidden' && style.display !== 'none') return box;
}

/** Listen for the remote. `isTv` is checked on every key press, so choosing "This is our TV" takes effect at once. */
export function enableRemote(isTv, win = globalThis.window) {
  if (!win) return;
  // On the window, so it runs after the page's own key handlers and can see whether they used the key.
  win.addEventListener('keydown', event => {
    if (!event.defaultPrevented && !event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey
      && isTv() && (event.key === 'MediaPlayPause' || event.keyCode === 179)) {
      const dialogs = [...win.document.querySelectorAll('dialog[open]')];
      const scope = dialogs[dialogs.length - 1] ?? win.document;
      // Use the visible control, so the shared server clock behaves exactly as it does for a button press.
      const control = [...scope.querySelectorAll('[data-action="clock"]')]
        .find(element => !element.disabled && visibleBox(element));
      if (control) { event.preventDefault(); control.click(); }
      return;
    }
    // OK with nothing highlighted yet (a page that has just been drawn) highlights the main button, as an arrow
    // does, so the next OK presses it. It used to do nothing at all, as if the remote had stopped (23 December 2026).
    const waking = event.key === 'Enter' && !event.repeat && [null, win.document.body].includes(win.document.activeElement);
    const direction = waking ? 'ok' : directions[event.key];
    if (!direction || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || !isTv()) return;
    const doc = win.document;
    const typing = event.target?.closest?.('input, textarea, select, [contenteditable="true"]');
    if (typing && (direction === 'left' || direction === 'right')) return;
    const dialogs = [...doc.querySelectorAll('dialog[open]')];
    const scope = dialogs[dialogs.length - 1] ?? doc;
    const highlight = element => {
      event.preventDefault();
      element.focus();
      element.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    };
    // The first press highlights the centre game or primary action. No need
    // to measure the rest of the page until a direction has an origin.
    const start = scope.querySelector(':is(.carousel-card, .picker-tile)[aria-current="true"]') ?? scope.querySelector('.button.primary')
      ?? scope.querySelector('[data-action="advance"]');
    if ((waking || doc.activeElement === doc.body) && start?.matches(focusable) && visibleBox(start)) return highlight(start);
    const boxes = new Map();
    for (const element of scope.querySelectorAll(focusable)) {
      const box = visibleBox(element);
      if (box) boxes.set(element, box);
    }
    if (!boxes.size) return;
    const items = [...boxes.keys()];
    if (!boxes.has(doc.activeElement)) return highlight(boxes.has(start) ? start : items[0]);
    const current = doc.activeElement;
    // A long scrolling list goes row by row to its end before the button under it: what is still below the fold
    // sits behind that button, which is often the nearer of the two.
    // Left and right stay in the row.
    const list = current.closest('[data-remote-list]'), from = boxes.get(current);
    if (list) {
      const sideways = direction === 'left' || direction === 'right';
      const rows = items.filter(item => list.contains(item) && (!sideways || Math.abs(middle(boxes.get(item)) - middle(from)) < from.height));
      const next = (sideways ? nextInDirection : nextRow)(from, direction, rows.map(item => boxes.get(item)));
      if (next >= 0) return highlight(rows[next]);
      if (sideways) return event.preventDefault();
    }
    const index = nextInDirection(from, direction, [...boxes.values()]);
    if (index >= 0) highlight(items[index]);
  });
}
