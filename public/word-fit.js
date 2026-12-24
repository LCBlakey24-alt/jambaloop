/**
 * How much smaller to set a name so that its longest word stays in one piece. `letters` is about how many letters fit
 * the space at full size; the answer is 1 when it already fits, and never less than `least`.
 */
export function wordFit(text, letters, least = .45) {
  const longest = Math.max(0, ...String(text ?? '').split(/[\s-]+/).map(word => word.length));
  return longest > letters ? Math.max(least, Math.round(letters * 105 / longest) / 100) : 1;
}

/** The same as a style attribute for the stylesheet's --word-fit, or nothing when no change is needed. */
export function wordFitStyle(text, letters, least) {
  const fit = wordFit(text, letters, least);
  return fit < 1 ? ` style="--word-fit:${fit}"` : '';
}
