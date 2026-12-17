// Relic Riot fights (16 December 2026): what the TV animates, worked out from the public table it already has.
// Presentation only. The server has settled every result before the TV draws anything; this file reads the
// whitelist view (relic-riot-game.js publicView: players, latestEvent and the short public log) and never sees a
// hand, a deck or a card that was lost face down. Pure functions: no DOM, so the unit tests run them in Node.

/** Every card that reaches another player, by its public key, mapped to a whole-body move. Anything else is 'self'. */
export const MOVES = Object.freeze({
  rattle:'strike', bash:'strike', swipe:'strike', hammer:'strike', toll:'strike', boo:'strike', nibble:'strike',
  jab:'jab', loop:'jab', pounce:'jab',
  lunge:'lunge',
  wand:'bolt', marsh:'bolt', cushion:'bolt', splat:'bolt', vanish:'bolt',
  dive:'slam', landslide:'slam',
  brolly:'steal', snatch:'steal',
  pocket:'pinch',
  chains:'chains',
  flash:'sides', stomp:'sides', flutter:'sides', skip:'sides',
  lining:'support', behind:'support',
});
/** Moves where the player's figure leaves its spot. Self-only cards keep a short effect in place. */
export const TRAVELS = Object.freeze(['strike', 'jab', 'lunge', 'slam', 'steal', 'pinch', 'chains', 'support']);
/** How a guard that stops a hit is shown: Whoops slips aside, Madame Moth's lamp glows, anyone else raises a wall. */
export const guardStyle = heroId => heroId === 'ghost' ? 'dodge' : heroId === 'moth' ? 'lamp' : 'wall';

const ownKeys = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const count = value => Number.isFinite(value) && value > 0 ? value : 0;

/** The players a play or storm reached, other than the player who played it. */
export function struckIds(event) {
  if (!event) return [];
  if (event.type === 'storm') return (event.effects ?? []).map(effect => effect.playerId);
  if (event.targetId && event.targetId !== event.playerId) return [event.targetId];
  // Cards that hit both neighbours name no target: the struck seats are the ones with a hit recorded.
  return [...new Set((event.effects ?? []).filter(effect => effect.hit !== undefined && effect.playerId !== event.playerId).map(effect => effect.playerId))];
}

/** The move for a public 'played' or 'storm' event: one of MOVES' values, 'storm' or 'self'. */
export function moveOf(event) {
  if (event?.type === 'storm') return 'storm';
  const key = event?.card?.key;
  const move = typeof key === 'string' && ownKeys(MOVES, key) ? MOVES[key] : 'self';
  // Help aimed at yourself (Silver Lining, Stand Behind Me with no teammate chosen) stays at home.
  if (move === 'support' && (!event.targetId || event.targetId === event.playerId)) return 'self';
  return move;
}

/** The same short change badges the classic TV shows on a seat (public/relic-riot-view.js deltas()), in its order. */
export function changeBadges(event) {
  const badges = [];
  if (!event || !['played', 'storm'].includes(event.type)) return badges;
  for (const effect of event.effects ?? []) {
    const id = effect.playerId;
    const add = (text, kind, late = false) => badges.push({id, text, kind, late});
    if (effect.guarded) add('BLOCKED', 'block');
    if (effect.blocked) add(`◇ −${effect.blocked}`, 'block');
    if (effect.openingPrevented) add(`SAFE ${effect.openingPrevented}`, 'block');
    if (effect.damage) add(`♥ −${effect.damage}`, 'hit');
    if (effect.shieldLost) add(`◇ −${effect.shieldLost}`, 'block');
    if (effect.discarded) add(`▤ −${effect.discarded}`, 'hit');
    if (effect.healed) add(`♥ +${effect.healed}`, 'good', true);
    if (effect.shieldGained) add(`◇ +${effect.shieldGained}`, 'good', true);
    if (effect.guardGained) add('GUARD UP', 'good');
    if (effect.drawn) add(`▤ +${effect.drawn}`, 'good', true);
  }
  if (event.type === 'played' && event.card?.icons?.again) badges.push({id:event.playerId, text:'↻ GO AGAIN', kind:'again', late:true});
  return badges;
}

/** Everything the plates and figures need about one seat, copied from the public view. */
export function seatStats(players = []) {
  return players.map(player => ({id:player.id, health:count(player.health), maxHealth:count(player.maxHealth) || 12, shield:count(player.shield),
    guard:Boolean(player.guard), handCount:count(player.handCount), eliminated:Boolean(player.eliminated)}));
}

/**
 * The seats as they were just before `event`, worked backwards from the seats just after it. Only the event's own
 * public effects are undone, so nothing is guessed: a card drawn at the start of the next turn is not an event and
 * is already in the "after" numbers; the plates show "before" numbers only until the hit lands.
 */
export function undoEvent(after, event) {
  const before = after.map(seat => ({...seat}));
  const byId = new Map(before.map(seat => [seat.id, seat]));
  for (const effect of event?.effects ?? []) {
    const seat = byId.get(effect.playerId);
    if (!seat) continue;
    seat.health += count(effect.damage) - count(effect.healed);
    seat.shield += count(effect.blocked) + count(effect.shieldLost) - count(effect.shieldGained);
    if (effect.guarded) seat.guard = true;
    if (effect.guardGained) seat.guard = false;
    seat.handCount += count(effect.discarded) - count(effect.drawn) - count(effect.returned);
  }
  for (const id of event?.eliminatedIds ?? []) { const seat = byId.get(id); if (seat) seat.eliminated = false; }
  // The card that was played came out of the player's hand.
  if (event?.type === 'played') { const seat = byId.get(event.playerId); if (seat) seat.handCount += 1; }
  for (const seat of before) {
    seat.health = Math.max(0, Math.min(seat.maxHealth, seat.health));
    seat.shield = Math.max(0, seat.shield);
    seat.handCount = Math.max(0, seat.handCount);
  }
  return before;
}

/** One fight: what moves, who is reached, what each of them sees, and the badges. */
export function describeFight(event, players = []) {
  const move = moveOf(event);
  const heroOf = id => players.find(player => player.id === id)?.hero?.id ?? players.find(player => player.id === id)?.heroId ?? null;
  const targets = struckIds(event).filter(id => players.some(player => player.id === id));
  const effects = {};
  for (const effect of event.effects ?? []) Object.assign(effects[effect.playerId] ??= {}, effect);
  const guards = {};
  for (const id of targets) if (effects[id]?.guarded) guards[id] = guardStyle(heroOf(id));
  return {
    id:event.id, type:event.type, move, actor:event.type === 'played' ? event.playerId ?? null : null, targets,
    // A hit that ignores shield (Marsh Light, Sticky Splat) passes through the bubble: shown when the target had shield.
    pierce:move === 'bolt' && ['marsh', 'splat'].includes(event.card?.key),
    guards, effects, knockedOut:[...(event.eliminatedIds ?? [])], badges:changeBadges(event),
    again:Boolean(event.type === 'played' && event.card?.icons?.again), card:event.card ?? null, round:event.round ?? null,
    message:typeof event.message === 'string' ? event.message : '', damage:event.type === 'storm' ? count(event.damage) : 0,
  };
}

/** The first sentence of the engine's message ("Sam plays Lantern Lunge."), shown until the hit lands. */
export function openingLine(fight) {
  if (fight.type === 'storm') return `The lap ${fight.round ?? ''} storm gathers…`.replace('  ', ' ');
  const match = /^[^.!?]*[.!?]/.exec(fight.message);
  return match ? match[0] : fight.message;
}

/**
 * Turns the newest unseen events into fights, each with the seats before and after it. The seats after the last
 * one are the table as the server sends it now; earlier ones are worked backwards, one event at a time.
 */
export function fightSteps(events, players) {
  const steps = [];
  let after = seatStats(players);
  for (const event of [...events].reverse()) {
    const before = undoEvent(after, event);
    steps.unshift({fight:describeFight(event, players), before, after});
    after = before;
  }
  return steps;
}

export const FIGHT_EVENT_TYPES = Object.freeze(['played', 'storm']);
/** At most this many fights play from one update; any older ones in the same update are jumped to their end. */
export const MAX_QUEUED = 2;
/** A gap of more revisions than this (a TV that was away) shows the table as it is, with no fight. */
export const MAX_REVISION_GAP = 4;

/**
 * Remembers which events this TV has already shown, so each play animates at most once on this TV.
 * observe(table) returns {steps, skipped, settle}: settle is true for the first table seen (a load, a reload, a
 * reconnect after a long gap or a new game), which is drawn as it stands with no fight. Presence and count updates
 * carry no new event, so they return no steps and never restart or replay anything.
 */
export function createFightTracker({maxQueued = MAX_QUEUED, maxGap = MAX_REVISION_GAP} = {}) {
  let gameId = null, revision = -1;
  const seen = new Set();
  return {
    observe(table) {
      if (!table || typeof table.gameId !== 'string') return {steps:[], skipped:0, settle:true};
      const log = (Array.isArray(table.log) ? table.log : []).filter(event => event && typeof event.id === 'string');
      const fresh = gameId !== table.gameId || !Number.isInteger(table.revision) || table.revision - revision > maxGap || table.revision < revision;
      if (fresh) {
        gameId = table.gameId; revision = table.revision; seen.clear();
        for (const event of log) seen.add(event.id);
        if (table.latestEvent?.id) seen.add(table.latestEvent.id);
        return {steps:[], skipped:0, settle:true};
      }
      revision = Math.max(revision, table.revision);
      const unseen = log.filter(event => !seen.has(event.id));
      for (const event of unseen) seen.add(event.id);
      if (table.latestEvent?.id) seen.add(table.latestEvent.id);
      const fights = unseen.filter(event => FIGHT_EVENT_TYPES.includes(event.type));
      const play = fights.slice(-maxQueued);
      return {steps:play.length && table.phase === 'playing' ? fightSteps(play, table.players ?? []) : [], skipped:fights.length - (table.phase === 'playing' ? play.length : 0), settle:false};
    },
    /** For tests: has this event been seen? */
    has:id => seen.has(id),
    get gameId() { return gameId; },
  };
}
