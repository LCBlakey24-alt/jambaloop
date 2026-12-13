// The Offer's host rules, shared by the server (offer-game.js), the setup form and the lobby summary.
// Defaults follow the brief's recommendations (docs/BRIEF_THE_OFFER_2026-12-13.md, built 13 December 2026).
export const OFFER_FORMATS = Object.freeze(['auto', 'everyone', 'teams', 'draw']);
export const DEFAULT_OFFER_RULES = Object.freeze({size:'full', finalSwap:true, ranking:'total', spot:false, format:'auto', teams:3, draw:4});
/** "auto" plays Teams from this many players up (the brief's recommendation for 9+), otherwise everyone plays. */
export const AUTO_TEAMS_FROM = 9;

/** Normalised host rules, or undefined when anything is out of range. Missing keys take their defaults. */
export function readOfferRules(input) {
  if (input === undefined || input === null) return {...DEFAULT_OFFER_RULES};
  if (typeof input !== 'object' || Array.isArray(input)) return undefined;
  if (Object.keys(input).some(key => !Object.hasOwn(DEFAULT_OFFER_RULES, key))) return undefined;
  const rules = {...DEFAULT_OFFER_RULES, ...input};
  if (!['full', 'quick'].includes(rules.size) || typeof rules.finalSwap !== 'boolean' || !['total', 'best'].includes(rules.ranking)
    || typeof rules.spot !== 'boolean' || !OFFER_FORMATS.includes(rules.format)
    || ![2, 3, 4].includes(rules.teams) || !Number.isInteger(rules.draw) || rules.draw < 2 || rules.draw > 6) return undefined;
  return {size:rules.size, finalSwap:rules.finalSwap, ranking:rules.ranking, spot:rules.spot, format:rules.format, teams:rules.teams, draw:rules.draw};
}

/** The format a room of this size actually plays. */
export const resolvedOfferFormat = (rules, playerCount) => rules.format === 'auto'
  ? playerCount >= AUTO_TEAMS_FROM ? 'teams' : 'everyone' : rules.format;

const formatLabel = (rules, players) => {
  const format = resolvedOfferFormat(rules, players ?? 0);
  if (format === 'teams') return `${rules.teams} teams take a turn each`;
  if (format === 'draw') return `${rules.draw} contestants drawn`;
  return rules.format === 'auto' ? `Everyone takes a turn (teams from ${AUTO_TEAMS_FROM} players)` : 'Everyone takes a turn';
};

/** One short lobby line describing the chosen rules. */
export function offerSummary(input, players) {
  const rules = readOfferRules(input) ?? DEFAULT_OFFER_RULES;
  return [rules.size === 'quick' ? 'Quick hall · 12 lockers · 4 offers' : 'Full hall · 20 lockers · 6 offers',
    rules.ranking === 'best' ? 'Best result wins' : 'Result + tips', rules.finalSwap ? 'Final swap on' : 'No final swap',
    formatLabel(rules, players), 'Fictional points only'].join(' · ');
}
