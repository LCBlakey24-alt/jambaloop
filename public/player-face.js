// A player's face: their mascot (mascots.js), with their initial if the picture cannot load.
// Views that only know a player's name or id look the rest up in the room's
// roster, so the same mascot follows a player through every game.
let roster = new Map();
const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

/** Remember who is in the room (id, name, avatar). Called before each render. */
export function setRoster(players) {
  roster = new Map();
  for (const player of players ?? []) { roster.set('id:' + player.id, player); roster.set('name:' + player.name, player); }
}

const knownAs = given => given.avatar ? given : roster.get('id:' + given.id) ?? roster.get('name:' + given.name) ?? given;
/** The address of a player's mascot, for a view that draws its own pictures. */
export const avatarOf = who => knownAs(typeof who === 'string' ? { name: who } : who ?? {}).avatar;
/** The avatar for `who`: a player object, or just a name. `mood` is 'happy' or 'sad', for a result already revealed. */
export function face(who, mood) {
  const given = typeof who === 'string' ? { name: who } : who ?? {};
  const known = knownAs(given);
  const mascot = known.avatar ? ` data-room-avatar="${safe(known.avatar)}"${mood ? ` data-mood="${safe(mood)}"` : ''}` : '';
  return `<span class="player-avatar avatar-initial face" aria-hidden="true"${mascot}>${safe(Array.from(String(known.name ?? given.name ?? '?'))[0]?.toUpperCase() ?? '?')}</span>`;
}

/** This phone's own player beside their result: smiling, a little sad, or as usual when it was neither. */
export const ownMood = (player, mood) => player && avatarOf(player) ? `<span class="own-mood" aria-hidden="true">${face(player, mood)}</span>` : '';

const levelNames = {easy: 'Easy', medium: 'Medium', hard: 'Hard'};
/** The computer player's level for `who` (a player, or just an id or name), or undefined for a person. */
export function computerLevel(who) {
  const given = typeof who === 'string' ? {name: who} : who ?? {};
  const known = given.computer ? given : roster.get('id:' + given.id) ?? roster.get('name:' + given.name) ?? given;
  return known.computer ? levelNames[known.computer.level] ?? 'Medium' : undefined;
}
/** The "Computer · Medium" label shown beside a computer player's name; empty for a person. */
export function computerTag(who) {
  const level = computerLevel(who);
  return level ? `<small class="computer-tag">Computer<span class="sr-only"> player</span> · ${level}</small>` : '';
}
