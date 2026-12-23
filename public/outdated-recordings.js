// Recordings whose words stopped being true when a game's rules changed. The audio and film files stay where
// they are (they are the owner's recordings and nothing here deletes them), but these never play: the TV shows
// the captions and the device voice reads the current, true script instead, and a game without a playable film
// shows its illustrated TV guide. Re-record against the current script, then take the key out of this list.
import { duoRecordings } from './duo-recordings.js';

/**
 * Relic Riot's introduction and guide narration were re-recorded on 5 December 2026 against the current scripts
 * (docs/RELIC_RIOT_REVIEW_2026-12-05.md), so they play again. The game-guide film is still withdrawn: it was cut to
 * the earlier recording, which describes four heroes, two to four players, "Chain" cards, one starting shield and
 * a storm from lap nine. How to play shows the illustrated guide with the new recording instead.
 *
 * PR #209 (Moonmoss art, 4 December 2026) re-cut that film's pictures over the same withdrawn soundtrack. The re-cut
 * was not brought in on 8 December 2026 (docs/ART_PRS_INTEGRATION_2026-12-08.md): it still says the old rules, so the
 * earlier file stays and stays withdrawn. A new film needs a new recording against the current script first.
 */
/**
 * Spin the Wheel and Dice Rally were given rules of their own on 6 December 2026
 * (docs/WHEEL_AND_DICE_TWISTS_2026-12-06.md). Their game guides and films describe the earlier rules (a category
 * spin; a roll that multiplies everyone), and Dice Rally's short introduction says "two dice set the points
 * multiplier for every question", so those are muted until they are re-recorded. Spin the Wheel's short
 * introduction ("we spin for a brand new category") is still true and still plays.
 *
 * Pass on Danger (6 December 2026, same day) changed the wheel guide's Danger line again ("Not sure? Tap Pass"), so
 * `guide-wheel` and the wheel film stay muted until they are recorded against the current script. No other
 * recording mentions Danger; the moment calls that would be untrue after a pass are not played on those rounds
 * (reactionFor in public/show-moments.js). No new audio was recorded.
 *
 * Everyone takes a turn to spin since 22 December 2026. The withdrawn wheel guide and film do not say so either, so
 * they stay muted until they are recorded against the current script. The short introduction is still true.
 */
/**
 * Marble Race became gravity only on 6 December 2026 (docs/MARBLE_RACE_GRAVITY_REDESIGN_2026-12-06.md): no
 * boosts, jumps or gold gates. The film (public/videos/marble.mp4) and its narration (public/audio/duo/
 * guide-marble.mp3, cues in scripts/show-films/marble-audio-source.json) say "three boosts", "three jumps" and
 * "gold track markings", so both are withdrawn and How to play opens the written guide. Cues 4, 5 and 6 are
 * untrue; cue 3 and the course pictures (old long road, boost pedals) also need remaking. Nothing was recorded:
 * voice credits are out until 26 December.
 */
// Guide review, 22 December 2026: these films and their matching narrated guides still teach earlier rules.
// The race guide combines two kinds of race but gives only the question race's streaks (Symbol Dash needs 10/15);
// Grid Gambit omits the non-scoring play-along; Spot the Bluff and Shade omit their large-room scoring caps;
// Hot Potato describes unrestricted random passes/a single catch; Floor Time says everyone speaks twice
// even above 12 players. Keep originals for review. Until re-recorded, serve current written rules instead.
// The short game introductions don't repeat these outdated claims and remain available, except the race's.
// Racing became Symbol Dash only later the same day (docs/SYMBOL_DASH_ONLY_2026-12-22.md): both recorded
// introductions (public/audio/duo/quizrace.mp3 and public/audio/narrator/quizrace.mp3) name the question race and
// talk about right answers, so neither plays and the device voice reads the current script.
// So Close (22 December 2026) now scores the four closest places. Its guide and film mention only 100 for the closest
// and 200 for an exact guess, so they are withdrawn; its short introduction ("Closest wins") is still true and plays.
// Knockout (23 December 2026) is six rounds of five questions. Its guide and film say ten in each, so they are withdrawn;
// its short introduction (three lives, last one standing) is still true and plays.
export const outdatedTakes = Object.freeze(new Set([
  'guide-wheel', 'guide-dice', 'dice', 'guide-marble', 'slamdeck', 'guide-slamdeck',
  'quizrace', 'guide-quizrace', 'guide-gridgambit', 'guide-bluff', 'guide-shade', 'guide-potato', 'guide-debate', 'guide-soclose',
  'guide-knockout',
]));
export const outdatedFilms = Object.freeze(new Set([
  'relicriot', 'wheel', 'dice', 'marble', 'slamdeck',
  'quizrace', 'gridgambit', 'bluff', 'shade', 'potato', 'debate', 'soclose', 'knockout',
]));

/**
 * What a withdrawn film says, and when, so its captions can still be checked against its own soundtrack (the
 * earlier recording, which is no longer the take in public/audio/duo/). Never shown or read aloud.
 */
export const withdrawnFilmCaptions = Object.freeze({
  relicriot: Object.freeze({
    words: [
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
    timings: [[0, 7.19], [7.19, 12.96], [12.96, 18.81], [18.81, 26.67], [26.67, 34.96], [34.96, 41.93], [41.93, 48], [48, 56.07], [56.07, 63.26]],
  }),
  // The earlier rules, as recorded in public/audio/duo/guide-wheel.mp3 and cut into the wheel film.
  wheel: Object.freeze({
    words: [
      ['poppy', '[excited] Roll up, roll up! This is Spin the Wheel.', 'title'],
      ['max', '[cheerfully] Before every single question, the big wheel spins and lands on a category.', 'spin'],
      ['poppy', '[playfully] It might be your best subject. It might be your worst. Nobody gets to choose.', 'spin'],
      ['max', '[conversational] The question comes up on the TV, and you tap your answer on your phone.', 'answer'],
      ['poppy', 'Right answers score. If speed bonuses are on, faster answers can earn more.', 'speed'],
      ['max', '[mock serious] Then the wheel spins again. A whole new category, a whole new chance to look clever.', 'spin'],
      ['poppy', '[warmly] Highest score after the last spin wins the night.', 'win'],
      ['max', "[excited] Let's give it a spin!", 'go'],
    ],
    timings: [[0, 2.67], [2.67, 7.63], [7.63, 12.74], [12.74, 17.33], [17.33, 22.43], [22.97, 29.56], [29.56, 32.82], [32.82, 34.6]],
  }),
  // The earlier rules, as recorded in public/audio/duo/guide-dice.mp3 and cut into the dice film.
  dice: Object.freeze({
    words: [
      ['poppy', '[smoothly] Welcome to Dice Rally, where a little luck goes a long way.', 'title'],
      ['max', '[cheerfully] Before each question, two dice are rolled up here on the TV.', 'dice'],
      ['poppy', '[playfully] Add them up. Seven or more doubles the points, and eleven or twelve makes it triple.', 'multiplier'],
      ['max', '[conversational] Then it is a normal question. Read it on the TV, tap your answer on your phone.', 'answer'],
      ['poppy', '[cheerfully] Get it right and your points are multiplied. Get it wrong and the lucky roll is wasted.', 'speed'],
      ['max', '[mock serious] So the big rolls are the ones to concentrate on. No pressure at all.', 'multiplier'],
      ['poppy', '[warmly] Most points when the dice stop rolling wins.', 'win'],
      ['max', '[excited] Let them roll!', 'go'],
    ],
    timings: [[0, 3.63], [3.63, 7.19], [7.19, 12.37], [12.37, 17.48], [17.48, 23.11], [23.11, 27.48], [27.48, 30.67], [30.67, 32.3]],
  }),
  // Racing as it was recorded in public/audio/duo/guide-quizrace.mp3 and cut into the film: two kinds of race.
  quizrace: Object.freeze({
    words: [
      ["max", "[excited] This is Quiz Race! Brains on the starting grid.", "title"],
      ["poppy", "[cheerfully] And up in the commentary box, here is Vince to tell you how it works.", "handover", "Vince"],
      ["vince", "[excited] Cheers, Poppy! Right then. Every player gets a kart, and everyone races at the same time.", "race"],
      ["vince", "In quiz play, answer your own questions on your phone. In symbol play, match the target instead. Get it right to speed up.", "answer"],
      ["vince", "[excited] The faster you answer, the bigger the boost. A wrong answer slams the brakes on.", "speed"],
      ["vince", "[fast] Tap Boost before your next question. Get it right and that answer is worth double speed. Get it wrong and the boost is gone.", "boost"],
      ["vince", "[playfully] You get three nudges a race. Tap Nudge when a rival is alongside to slow them down. Nobody there? It is wasted. And one Shield blocks a nudge.", "boost"],
      ["vince", "[excited] Three right in a row earns another boost. Five in a row, and your kart is on fire!", "speed"],
      ["vince", "[excited] There is a sprint at the end, so nobody is safe until the chequered flag. First across wins!", "win"],
      ["vince", "[shouting] Lights out, and away we go!", "go"],
    ],
    timings: [[0,3.19],[3.19,7.26],[7.26,12.81],[12.81,21.33],[21.89,27],[27,34.86],[34.86,44.41],[44.41,50.26],[50.26,56.19],[56.19,59.08]],
  }),
  // The earlier scoring, as recorded in public/audio/duo/guide-soclose.mp3 and cut into the So Close film.
  soclose: Object.freeze({
    words: [
        ['poppy', '[cheerfully] This is So Close. Nobody knows the answer. You just have to be nearest.', 'title'],
        ['max', '[conversational] Every question has a number for an answer. How tall, how many, how far.', 'prompt'],
        ['poppy', '[playfully] Your phone has a number wheel. Scroll it to your best guess. Check the unit first.', 'number'],
        ['max', '[cheerfully] When you are happy, lock it in. The TV shows the guesses, but other phones never do.', 'number'],
        ['poppy', '[excited] Then the TV lines every guess up along a scale and brings in the real answer.', 'closest'],
        ['max', '[conversational] The closest guess wins a hundred points.', 'scores'],
        ['poppy', '[excited] And if you hit it exactly, that is two hundred.', 'scores'],
        ['max', '[warmly] Most points at the end wins. Trust your gut!', 'go'],
    ],
    timings: [[0, 4.59], [4.59, 9.63], [9.63, 14.96], [14.96, 20.67], [20.67, 25.93], [25.93, 28.67], [28.67, 31.85], [31.85, 35.19]],
  }),
});

/** A recording's caption timings if it may play, otherwise undefined (so the device voice reads the script). */
export const playableTake = (key, recordings = duoRecordings) => outdatedTakes.has(key) ? undefined : recordings[key];
