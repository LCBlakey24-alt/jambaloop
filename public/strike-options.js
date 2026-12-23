// Pinfall Party setup options and lobby lines (bowling stage 2, 13 December 2026). They live in game-config.js with
// the other host settings, so the home screen loads no extra module; this file re-exports them for
// public/strike-modes.js, the server and the game views.
export {strikeFrameOptions, defaultStrikeFrames, strikeModes, strikeModeIds, defaultStrikeMode, strikeModeOf, isStrikeMode, strikeTeamOptions, TEAM_MAX_PLAYERS, strikeTeamPalette, strikeTargetOptions, defaultStrikeTarget, strikeAlleys, strikeAlleyIds, surpriseAlley, strikeAlleyChoices, isStrikeAlley, STORM_THROWS, HEATS_FROM, FINAL_PIN_MARKS, strikeLimits, strikeStartProblem, strikeSetupSummary, strikeGroupingLine, strikeNightParts} from './game-config.js';
