// Pinfall Party scorecard: standard ten-pin scoring applied to a match of 3, 5 or 10 frames.
//
// Checked against the USBC Playing Rules, Chapter 2 (General Playing Rules), Rules 2a and 3a–3f: two balls a
// frame unless a strike is scored; the last frame gets three balls when a strike or spare is scored there; a
// strike counts 10 plus the next two deliveries, a spare 10 plus the next delivery, an open frame its pins.
// The build record (docs/STRIKE_NIGHT_BUILD_2026-12-13.md) names the copy that was read. A match shorter than
// ten frames treats its own last frame as the tenth.

import {defaultStrikeFrames, strikeFrameOptions} from './game-config.js';

export {defaultStrikeFrames, strikeFrameOptions};

const markFor = (pins, standingBefore) => pins === standingBefore && standingBefore === 10 ? 'X'
  : pins === 0 ? '-' : String(pins);

/**
 * Split a list of pinfalls into frames and score them.
 * Returns {frames:[{rolls, marks, kind, score, complete}], total, complete, next}. `score` is the running total
 * and stays null while any bonus it depends on (or any earlier frame's bonus) is still to come: a strike reads
 * "X" with its total blank until the next two balls are known. `next` describes the next ball, or is null when
 * the card is complete: {frame (1-based), ball (1–3), fullRack, standing (pins up before it)}.
 */
export function scoreCard(rolls, frameCount = defaultStrikeFrames) {
  const frames = [];
  let index = 0;
  for (let number = 1; number <= frameCount; number++) {
    const last = number === frameCount;
    const start = index;
    const own = [];
    const marks = [];
    let standing = 10;
    let complete = false;
    let kind = 'open';
    while (index < rolls.length) {
      const pins = rolls[index];
      own.push(pins);
      index++;
      const ball = own.length;
      if (!last) {
        if (ball === 1 && pins === 10) { marks.push('X'); kind = 'strike'; complete = true; break; }
        if (ball === 1) { marks.push(markFor(pins, 10)); standing = 10 - pins; continue; }
        if (own[0] + pins === 10) { marks.push('/'); kind = 'spare'; } else marks.push(pins === 0 ? '-' : String(pins));
        complete = true;
        break;
      }
      // The last frame: a strike or spare earns the extra balls, with the pins reset after each strike or spare.
      if (ball === 1) {
        marks.push(markFor(pins, 10));
        if (pins === 10) kind = 'strike';
        standing = pins === 10 ? 10 : 10 - pins;
      } else if (ball === 2) {
        if (own[0] === 10) {
          marks.push(markFor(pins, 10));
          standing = pins === 10 ? 10 : 10 - pins;
        } else if (own[0] + pins === 10) {
          marks.push('/'); kind = 'spare'; standing = 10;
        } else {
          marks.push(pins === 0 ? '-' : String(pins));
          complete = true;
          break;
        }
      } else {
        const fresh = standing === 10;
        marks.push(fresh ? markFor(pins, 10) : own[1] + pins === 10 ? '/' : pins === 0 ? '-' : String(pins));
        complete = true;
        break;
      }
    }
    frames.push({rolls: own, marks, kind, start, complete, standing: complete ? 0 : standing});
    if (!complete) break;
  }
  // Running totals, held back while a bonus is still unknown.
  let total = 0;
  let known = true;
  for (const frame of frames) {
    let value;
    const last = frames.indexOf(frame) === frameCount - 1;
    if (!frame.complete) value = undefined;
    else if (last) value = frame.rolls.reduce((sum, pins) => sum + pins, 0);
    else if (frame.kind === 'strike') value = rolls.length >= frame.start + 3 ? 10 + rolls[frame.start + 1] + rolls[frame.start + 2] : undefined;
    else if (frame.kind === 'spare') value = rolls.length >= frame.start + 3 ? 10 + rolls[frame.start + 2] : undefined;
    else value = frame.rolls[0] + frame.rolls[1];
    if (value === undefined) known = false;
    if (known) total += value;
    frame.score = known ? total : null;
    frame.pending = frame.complete && value === undefined;
  }
  // What a casual player expects to see: every pin knocked down so far, before a strike's or spare's bonus is known.
  const soFar = total + frames.filter(frame => frame.score === null).reduce((sum, frame) => sum + frame.rolls.reduce((pins, roll) => pins + roll, 0), 0);
  const complete = frames.length === frameCount && frames[frameCount - 1].complete;
  let next = null;
  if (!complete) {
    const open = frames.find(frame => !frame.complete);
    const number = open ? frames.indexOf(open) + 1 : frames.length + 1;
    const ball = open ? open.rolls.length + 1 : 1;
    const standing = open ? open.standing : 10;
    next = {frame: number, ball, fullRack: standing === 10, standing};
  }
  // The settled total: only frames whose bonuses are known.
  const settled = frames.reduce((sum, frame) => frame.score ?? sum, 0);
  return {frames: frames.map(({start, standing, ...frame}) => frame), total: settled, soFar, complete, next};
}

/** The highest possible score for a match length: 30 a frame. */
export const perfectScore = frameCount => 30 * frameCount;
