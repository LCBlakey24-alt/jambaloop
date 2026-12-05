// Which recorded Relic Riot host calls are still true at this moment (rules original-2026-12-05).
// The calls were recorded when every character was a hero. Some still fit any battle; a few say "hero" or
// "heroes", which is only true when the characters they talk about are heroes. A call that would be untrue
// is skipped and the next true variant plays instead: every pool keeps at least one call that always fits.
// Reads only the TV's public view: characters, sides, who was knocked out and how the game ended.

const heroAddress = new Set(['react-relic-start-1', 'react-relic-start-4', 'react-finale-relicriot-3', 'react-finale-relicriot-5']);
const heroDown = new Set(['react-relic-down-1', 'react-relic-down-2', 'react-relic-down-4', 'react-relic-down-5', 'react-relic-down-6']);
const survivors = new Set(['react-finale-relicriot-2']);

/** True when the recorded call `key` describes this TV table truthfully. Calls for other games are untouched. */
export function relicTakeAllowed(key, table) {
  if (!/^react-(relic|finale-relicriot)-/.test(key)) return true;
  const players = table?.players ?? [];
  if (heroAddress.has(key)) return players.length > 0 && players.every(player => player.side === 'heroes');
  if (heroDown.has(key)) {
    const out = table?.latestEvent?.eliminatedIds ?? [];
    return out.length > 0 && out.every(id => players.find(player => player.id === id)?.side === 'heroes');
  }
  // "Let's see who survived" is untrue after a storm that knocked out everyone left.
  if (survivors.has(key)) return !String(table?.finishReason ?? '').startsWith('storm-');
  return true;
}

/** The variant numbers (0-based) of a call pool that may play now. */
export const relicAllowedVariants = (prefix, count, table) =>
  Array.from({length:count}, (_, index) => relicTakeAllowed(`${prefix}-${index + 1}`, table));
