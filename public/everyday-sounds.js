// The everyday sounds (owner direction, 22 December 2026: "sounds on all pages", "it was too quiet"). Every press and
// remote move on the TV, everyone who joins, readies up or locks an answer in, and every result. Pure functions: what
// each moment is owed, as [effect, volume, delaySeconds]. They read only what the TV already shows. Phones stay silent.

/** The recorded effects these sounds use, fetched when Sound comes on. */
export const everydaySfx = Object.freeze(['ui-click', 'ui-tap', 'ui-switch', 'sketch-ding', 'lockin', 'reveal', 'correct', 'wrong', 'whoosh', 'drumroll', 'card-place-1', 'bank-coins']);

const switches = 'select, summary, input[type="checkbox"], input[type="radio"], [role="switch"], [aria-pressed]';
const presses = 'button, a[href], label, [role="button"], [data-action]';

/** What a press on `target` sounds like, or undefined for the page itself and for Sound's own button. */
export function pressSound(target) {
  if (!target?.closest || target.closest('[data-action="sound"], [data-action="home-sound"], :disabled')) return undefined;
  if (target.closest(switches)) return ['ui-switch', 0.45];
  return target.closest(presses) ? ['ui-click', 0.5] : undefined;
}

// The stages in which a party game shows its answer.
const results = new Set(['moreless-reveal', 'brain-reveal', 'rare-reveal', 'grid-reveal', 'spotlight-reveal', 'edge-reveal', 'edge-verdict']);

/** How many answers the TV says are in, for the party games. The quizzes stamp each face instead (show-moments.js). */
export function answersIn(s) {
  const party = s?.party;
  if (!party) return 0;
  const count = party.submissions ?? (party.type === 'moreless' ? party.count : undefined) ?? party.answered;
  return typeof count === 'number' ? count : 0;
}

/** Whether the room did well on this result, where the TV shows it: true, false, or undefined when it isn't that sort of result. */
export function resultWent(s) {
  const party = s?.party ?? {};
  switch (s?.phase) {
    case 'brain-reveal': return party.outcomes?.length ? party.outcomes.some(row => row.correct ?? row.gained > 0) : undefined;
    case 'moreless-reveal': return party.counts?.length ? party.counts[party.correct] > 0 : undefined;
    case 'edge-reveal': return party.results?.length ? party.results.some(row => row.right) : undefined;
    case 'grid-reveal': return party.result ? party.result.points > 0 : undefined;
    case 'spotlight-reveal': return party.points === undefined ? undefined : party.points > 0;
    default: return undefined;
  }
}

/** Everything owed for the move from one TV state to the next. */
export function everydaySounds(before, next) {
  if (!before || !next || before.code !== next.code) return [];
  if (before.phase === 'lobby' && next.phase === 'lobby') {
    if (before.game === next.game && (next.playerCount ?? 0) > (before.playerCount ?? 0)) return [['sketch-ding', 0.5, 0]];
    if ((next.readyCount ?? 0) > (before.readyCount ?? 0)) return [['lockin', 0.4, 0]];
    if (before.picker && !next.picker || before.mode !== next.mode) return [['ui-switch', 0.5, 0]];
    return [];
  }
  if (before.game !== next.game || before.mode !== next.mode) return [];
  const moved = before.phase !== next.phase || before.index !== next.index;
  if (!moved) {
    if (next.mode === 'catchup' && next.phase === 'catch-leg' && next.party?.step > before.party?.step && next.party.last)
      return [next.party.last.correct ? ['correct', 0.4, 0] : ['wrong', 0.4, 0]];
    return answersIn(next) > answersIn(before) ? [['lockin', 0.45, 0]] : [];
  }
  if (results.has(next.phase)) {
    const went = resultWent(next);
    return [['reveal', 0.5, 0], ...(went === undefined ? [] : [[went ? 'correct' : 'wrong', 0.4, 0.45]])];
  }
  if (next.phase === 'score-break') return [['drumroll', 0.4, 0], ['reveal', 0.45, 1.1]];
  if (next.phase === 'edge-watch') return [['card-place-1', 0.6, 0], ...(next.party?.replay?.points > 0 ? [['bank-coins', 0.55, 2.4]] : [])];
  // A fresh question or turn sweeps in. The very first arrives under the title sting, and the quizzes have their own.
  if (next.party && before.phase !== 'lobby' && next.phase !== 'finished' && /-(question|vote|write|pick|ready|leg|expert)$/.test(next.phase)) return [['whoosh', 0.35, 0]];
  return [];
}

/** The seconds that tick aloud: the last ten of any clock on the TV, the last five sharper. Untimed play never ticks. */
export function clockTick(s, remainingMs) {
  if (!s?.ends || s.pausedAt || !(remainingMs > 0) || remainingMs > 10000 || s.phase === 'party-potato' || s.phase === 'lobby') return undefined;
  if ((s.opened ?? 0) && s.ends - s.opened < 12000) return remainingMs < 5000 ? 'urgent' : undefined;
  return remainingMs < 5000 ? 'urgent' : 'soft';
}
