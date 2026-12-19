// The Night Broker's host rules. They live in game-config.js with the other host settings, so the home screen
// does not load a separate module for them; this file re-exports them for the server, the tests and older imports.
export {OFFER_FORMATS, DEFAULT_OFFER_RULES, AUTO_TEAMS_FROM, OFFER_EVERYONE_LIMIT, readOfferRules, resolvedOfferFormat, offerSummary} from './game-config.js';
