// Recordings whose words stopped being true when a game's rules changed. The audio and film files stay where
// they are (they are the owner's recordings and nothing here deletes them), but these never play: the TV shows
// the captions and the device voice reads the current, true script instead, and a game without a playable film
// shows its illustrated TV guide. Re-record against the current script, then take the key out of this list.
import { duoRecordings } from './duo-recordings.js';

/**
 * Relic Riot, rules original-2026-12-05 (docs/RELIC_RIOT_REVIEW_2026-12-05.md): the recorded introduction,
 * guide and film describe four heroes, two to four players, "Chain" cards, one starting shield and a storm
 * from lap nine, none of which is true any more.
 */
export const outdatedTakes = Object.freeze(new Set(['relicriot', 'guide-relicriot']));
export const outdatedFilms = Object.freeze(new Set(['relicriot']));

/**
 * The words the outdated takes actually say, kept so their captions can still be checked against the audio
 * and so whoever re-records them can see exactly what changed. Never shown or read aloud.
 */
export const recordedWords = Object.freeze({
  relicriot: [
    ['max', '[excited] Welcome to Relic Riot. Meet your hero, and keep your hand on your phone.'],
    ['poppy', '[playfully] Attack, protect or heal. Chain cards let you play again, up to three cards in a turn.'],
    ['max', '[dramatic] The last hero standing wins. A growing storm keeps long battles moving.'],
    ['poppy', '[mischievously] Ready for a little trouble?'],
  ],
  'guide-relicriot': [
    ['max', 'Welcome to Relic Riot. A small hand, a curious hero, and a little trouble in the Moonmoss Arena.', 'title'],
    ['poppy', 'Two to four players. Your hero starts with twelve health. Your hand stays private on your phone.', 'cardhand'],
    ['max', 'Seats and heroes are shuffled. In a two-player duel, the second player begins with one protection.', 'relicbattle'],
    ['max', 'Draw one each turn. Tap a card to read it, then choose a rival if it attacks. Press Play when you are ready.', 'relicbattle'],
    ['poppy', 'Attack, add protection, or heal. Health stops at twelve and protection at five. Protection absorbs attacks first.', 'relicbattle'],
    ['max', 'Chain cards give another play. You can play at most three cards in a turn, or finish early after your first.', 'cardchain'],
    ['poppy', 'On the first lap, a rival can lose only two health in one turn. Everybody gets a chance to play.', 'relicbattle'],
    ['max', 'From lap nine, the storm hits every survivor together. It grows by one damage each lap and ignores protection.', 'storm'],
    ['poppy', 'The last hero standing wins. If the final heroes fall together, they share the victory. Let the riot begin!', 'go'],
  ],
});

/** A recording's caption timings if it may play, otherwise undefined (so the device voice reads the script). */
export const playableTake = (key, recordings = duoRecordings) => outdatedTakes.has(key) ? undefined : recordings[key];
