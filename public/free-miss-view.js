// "Away — free miss used" (owner, 5 December 2026). In Knockout, Brain Ladder, Way Off and More or Less
// elimination, a player whose phone was away for a whole question, and who did not answer, loses nothing the
// first time in a game. The server decides it (room-presence.js spendFreeMiss); these lines only say so, honestly:
// the TV names who was away, and each of them is told on their own phone that the next miss counts.

/** The TV's line: who kept their place because they were away. `names` are plain names, escaped here. */
export function freeMissTvNote(names, escape) {
  if (!names?.length) return '';
  const one = names.length === 1;
  return `<p class="free-miss-note" role="status"><strong>AWAY — FREE MISS USED</strong> ${names.map(name => escape(name)).join(', ')} ${one ? 'was' : 'were'} away for the whole question, so it cost ${one ? 'nothing' : 'them nothing'} this once.</p>`;
}

/** The phone's line, for the player whose free miss it was. */
export function freeMissPhoneNote() {
  return '<p class="free-miss-note" role="status"><strong>Away — free miss used</strong> Your phone was away for the whole question, so it cost you nothing. From now on a missed question counts as usual.</p>';
}
