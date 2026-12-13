// The choices on the tester "Report a problem" form (owner approval, 13 December 2026). Shared by the form
// (public/tester-feedback.js) and the server check (tester-feedback.js), so the two can never disagree about
// which answers are allowed. Only these fixed values are accepted; anything else is refused.
import { modes } from './game-config.js';

/** Longest answer to each of the two short questions, in characters. */
export const FEEDBACK_TEXT_MAX = 500;

/** [id, label]: every released game, Marble Race (hosted from the same picker), then the two catch-alls. */
export const feedbackGames = Object.freeze([
  ['home', 'Home / joining'],
  ...modes.map(([id, name]) => [id, name]),
  ['marble', 'Marble Race'],
  ['other', 'Other'],
].map(entry => Object.freeze(entry)));

export const feedbackDevices = Object.freeze([
  ['phone', 'Phone'],
  ['tablet', 'Tablet'],
  ['tv', 'TV or Fire Stick'],
  ['laptop', 'Laptop or computer'],
  ['other', 'Other'],
].map(entry => Object.freeze(entry)));

export const playAgainChoices = Object.freeze([
  ['yes', 'Yes'],
  ['maybe', 'Maybe'],
  ['no', 'No'],
].map(entry => Object.freeze(entry)));

export const feedbackGameIds = Object.freeze(feedbackGames.map(([id]) => id));
export const feedbackDeviceIds = Object.freeze(feedbackDevices.map(([id]) => id));
export const playAgainIds = Object.freeze(playAgainChoices.map(([id]) => id));
