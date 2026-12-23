import { isEstimateShow, partyModes } from './game-config.js';

export const pointValues = [50, 100, 250, 500, 1000, 2000];
export const boardSpeedValues = [0, 25, 50, 100];
export const bonusValues = [0, 50, 100, 250, 500, 1000];
export const doubleSchedules = [
  ['off', 'Off'],
  ['final', 'Scheduled final question'],
  ['third', 'Every third question'],
];

// Knockout has no points (owner, 23 December 2026): hearts alone decide it.
export const heartsOnly = mode => mode === 'knockout';

export const canSetScore = mode => !heartsOnly(mode) && mode !== 'board' && mode !== 'quizrace' && !isEstimateShow(mode) && !partyModes.includes(mode);
export const defaultScoring = seconds => ({ base: seconds ? 500 : 1000, bonus: seconds ? 500 : 0, doubles: 'off' });

export function roundMultiplier(scoring, index, count) {
  if (scoring?.doubles === 'final' && index === count - 1) return 2;
  if (scoring?.doubles === 'third' && (index + 1) % 3 === 0) return 2;
  return 1;
}

// `stake` is the player's own multiplier (Dice Rally's bank or ride); a Double twist on the wheel doubles too.
export function answerValue(room, question, elapsed, stake = 1) {
  if (heartsOnly(room.mode)) return 0;
  const isEstimate = question.type === 'estimate';
  const scale = Math.max(0, 1 - elapsed / Math.max(1, room.ends - room.opened));
  if (room.mode === 'board') {
    const { points } = room.motion;
    const speed = room.ends && !isEstimate ? points * room.boardSpeed / 100 * scale : 0;
    return Math.round((points + speed) * 100) / 100;
  }
  const { base, bonus } = room.scoring;
  const speedPoints = room.ends && !isEstimate ? Math.round(bonus * scale) : 0;
  const value = isEstimate && room.legacyScoring ? 1000 : base;
  const twist = room.motion?.twist === 'double' ? 2 : 1;
  return (value + speedPoints) * roundMultiplier(room.scoring, room.index, room.count) * (room.motion?.multiplier ?? 1) * twist * stake;
}
