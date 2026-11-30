import {isEstimateShow} from './public/game-config.js';
import {revealPlan} from './public/so-close-reveal.js';
import {roomTask} from './room-clock.js';

// The server releases guesses, then the actual answer, then outcomes and scores.
export function estimateStage(room, now = Date.now()) {
  const reveal = room.estimateReveal;
  if (!isEstimateShow(room.mode) || room.phase !== 'reveal' || !reveal || reveal.skipped) return 'results';
  const plan = revealPlan(reveal);
  const elapsed = now - reveal.starts;
  return elapsed >= plan.duration ? 'results' : elapsed >= plan.duration - plan.actual ? 'answer' : 'guesses';
}

export function clearEstimateTimers(room) {
  for (const timer of room.estimateTimers ?? []) clearTimeout(timer);
  room.estimateTimers = undefined;
}

export function scheduleEstimateStages(room, publish) {
  clearEstimateTimers(room);
  const {starts} = room.estimateReveal;
  const plan = revealPlan(room.estimateReveal);
  const {game, index} = room;
  const timers = room.estimateTimers = [];
  const current = () => room.estimateTimers === timers && room.phase === 'reveal'
    && room.game === game && room.index === index && room.estimateReveal?.starts === starts
    && !room.estimateReveal.skipped;
  [plan.duration - plan.actual, plan.duration].forEach((delay, slot) => {
    const at = starts + delay;
    const arm = () => {
      timers[slot] = setTimeout(() => roomTask(room, 'reveal stage', () => {
        if (!current()) return;
        // A timeout can arrive before the wall-clock deadline. Keep waiting
        // until the new stage is available so every connected screen receives it.
        if (Date.now() < at) arm();
        else publish(room);
      }), Math.max(1, at - Date.now()));
    };
    arm();
  });
}
