// Shared deterministic reveal clock. The server owns the start, version and
// skip state. Versionless kept rooms finish with their original timing.
export const estimateRevealVersion = 2;
export function revealPlan(reveal){
  const count = Math.max(0, typeof reveal === 'number' ? reveal : reveal?.count ?? 0);
  const individual = typeof reveal === 'object' && reveal?.version === 2;
  const batch = individual ? 1 : Math.max(1, Math.ceil(count / 10));
  const groups = Math.ceil(count / batch);
  // Twelve guests each get a clear travel-and-settle beat. Bigger rooms reveal
  // every player separately, faster: even 300 guesses finish in about 40s.
  const step = individual ? count <= 12 ? 1200 : Math.max(120, Math.min(1000, Math.floor(20000 / count))) : 900;
  return {batch,groups,opening:1000,step,travel:Math.min(850,step*.7),suspense:1800,actual:1700,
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
    return {...frame, segment:'actual', progress:Math.min(1, Math.max(0, (now - start) / Math.min(1050, plan.actual)))};
  }
  return {...frame, segment:frame.kind, progress:1};
}
