// Shared deterministic reveal clock. The server owns the start, version and
// skip state. A room kept from an older version finishes on its own timing.
export const estimateRevealVersion = 3;
const within = (low, value, high) => Math.max(low, Math.min(high, value));
export function revealPlan(reveal){
  const count = Math.max(0, typeof reveal === 'number' ? reveal : reveal?.count ?? 0);
  const version = typeof reveal === 'object' ? reveal?.version ?? 1 : 1;
  if (version >= 3) {
    // Slow enough to follow (owner, 23 December 2026): each player slides along the ruler on their own and
    // stops for a moment; then a held breath, and the marker runs the length of the ruler to the answer.
    // A big room goes faster, one player at a time, so 300 guesses still finish in about 40 seconds.
    const step = count <= 12 ? within(1300, Math.floor(15600 / Math.max(1, count)), 1900) : within(100, Math.floor(18000 / count), 1100);
    // The curtain between two scenes takes the first second of the opening.
    const opening = 2600, suspense = 3000, sweep = 2600, actual = sweep + 1900;
    return {batch:1, groups:count, opening, step, travel:Math.min(1250, step * .7), suspense, actual, sweep, fromEdge:true,
      duration:opening + count * step + suspense + actual};
  }
  const batch = version === 2 ? 1 : Math.max(1, Math.ceil(count / 10));
  const groups = Math.ceil(count / batch);
  const step = version === 2 ? count <= 12 ? 1200 : Math.max(120, Math.min(1000, Math.floor(20000 / count))) : 900;
  return {batch,groups,opening:1000,step,travel:Math.min(850,step*.7),suspense:1800,actual:1700,sweep:1050,
    duration:1000+groups*step+1800+1700};
}
export function revealFrame(reveal,now){
  const plan=revealPlan(reveal);
  const elapsed=Math.max(0,now-reveal.starts);
  if(reveal.skipped || elapsed>=plan.duration)return {kind:'winner',shown:reveal.count};
  if(elapsed<plan.opening)return {kind:'opening',shown:0};
  const afterOpening=elapsed-plan.opening;
  if(afterOpening<plan.groups*plan.step){
    const group=Math.floor(afterOpening/plan.step);
    return {kind:'guesses',shown:Math.min(reveal.count,(group+1)*plan.batch),from:group*plan.batch};
  }
  const afterGuesses=afterOpening-plan.groups*plan.step;
  return {kind:afterGuesses<plan.suspense?'suspense':'actual',shown:reveal.count};
}
// The server releases the actual value, then the results, at fixed stages.
// A client whose clock runs slightly ahead holds the previous frame until the
// matching state arrives, so it never shows an empty answer or winner.
export function stageFrame(frame,reveal){
  const stage=reveal?.stage??'results';
  if(stage==='guesses'&&(frame.kind==='actual'||frame.kind==='winner'))return {kind:'suspense',shown:reveal.count};
  if(stage==='answer'&&frame.kind==='winner')return {kind:'actual',shown:reveal.count};
  return frame;
}

/** Reduced motion shows the permitted static stage, without racing through
 * individual cards. It cannot jump ahead of the server's answer/result gate. */
export function presentationFrame(reveal, now, reduced = false) {
  if (!reduced) return stageFrame(revealFrame(reveal, now), reveal);
  const stage = reveal?.stage ?? 'results';
  return {kind:stage === 'guesses' ? 'suspense' : stage === 'answer' ? 'actual' : 'winner',
    shown:reveal.count, static:true};
}

/** Position within an individual sweep, shared by the visual needle and its
 * tick tracker. A clock ahead of the server never starts the actual sweep. */
export function needleBeat(reveal, now) {
  const frame = stageFrame(revealFrame(reveal, now), reveal);
  const plan = revealPlan(reveal);
  if (frame.kind === 'guesses') {
    const start = reveal.starts + plan.opening + Math.floor(frame.from / plan.batch) * plan.step;
    return {...frame, segment:'guess/' + (frame.shown - 1), progress:Math.min(1, Math.max(0, (now - start) / plan.travel))};
  }
  if (frame.kind === 'actual') {
    const start = reveal.starts + plan.duration - plan.actual;
    return {...frame, segment:'actual', progress:Math.min(1, Math.max(0, (now - start) / plan.sweep))};
  }
  return {...frame, segment:frame.kind, progress:1};
}

/** How long from now until the marker on the TV reaches the answer: the fanfare and every phone wait for it.
 * Rooms kept from an older version do not wait. */
export function untilAnswer(reveal, now) {
  const plan = revealPlan(reveal);
  return plan.fromEdge && !reveal.skipped ? Math.max(0, reveal.starts + plan.duration - plan.actual + plan.sweep - now) : 0;
}

/** What a phone shows: the same stages, but never the answer while the marker is still on its way to it on the TV. */
export function phoneFrame(reveal, now, reduced = false) {
  const frame = presentationFrame(reveal, now, reduced);
  return frame.kind === 'actual' && untilAnswer(reveal, now) > 0 ? {...frame, kind:'suspense'} : frame;
}
