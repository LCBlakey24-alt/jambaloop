import {animateRelicActions} from './relic-action-motion.js';

// Only public, settled results belong on a television or on another player's turn indicator.
export function lastRelicPlay(table) {
  if (table.latestEvent?.type === 'played') return table.latestEvent;
  for (let i=(table.log?.length ?? 0)-1;i>=0;i--) {
    if (table.log[i].type === 'played') return table.log[i];
  }
}

export function relicImpact(event, playerId) {
  if (!event || !['played', 'storm'].includes(event.type)) return;
  const effect = event.effects?.find(effect => effect.playerId === playerId);
  if (!effect) return;
  const labels = [];
  if (effect.blocked) labels.push(effect.blocked + ' blocked');
  if (effect.openingPrevented) labels.push('Opening ward stopped ' + effect.openingPrevented);
  if (effect.damage) labels.push('−' + effect.damage + ' health');
  if (effect.shieldGained) labels.push('+' + effect.shieldGained + ' protection');
  if (effect.healed) labels.push('+' + effect.healed + ' health');
  if (effect.drawn) labels.push('Drew ' + effect.drawn);
  if (!labels.length) return;
  const kind = effect.blocked || effect.shieldGained || effect.openingPrevented ? 'ward'
    : effect.damage ? 'hit' : effect.healed ? 'heal' : 'draw';
  return {kind, text:labels.join(' · ')};
}

export function animateCardTableChange(stage, previous, next, {reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false} = {}) {
  // Hydration, duplicates and catch-up snapshots show the settled table immediately.
  if (!stage || !previous || !next || previous.gameId !== next.gameId || next.revision !== previous.revision + 1) return false;
  const relic = !next.topCard;
  const lastPlay = relic && lastRelicPlay(next);
  const priorPlay = relic && lastRelicPlay(previous);
  const moved = relic ? Boolean(lastPlay && (lastPlay.id ?? lastPlay.card?.id) !== (priorPlay?.id ?? priorPlay?.card?.id))
    : next.latestEvent?.type === 'played' || previous.topCard?.id !== next.topCard?.id;
  if (reducedMotion) return moved;
  const cue = (el,frames,duration) => el?.animate?.(frames, {duration,easing:'cubic-bezier(.18,.72,.32,1)'});
  if (moved) {
    const reverse = next.direction === -1 ? -1 : 1;
    // Stay inside the discard slot: a full sideways sweep covers the draw count at an eight-seat table.
    const start = relic ? 'translateY(-8px) scale(.92)' : 'translateX('+(-2.8 * reverse)+'%) rotate('+(-4 * reverse)+'deg) scale(.82)';
    cue(stage.querySelector('.ct-centre-card, .ct-phone-top'),[{transform:start,opacity:.55},{transform:'none',opacity:1}],300);
  }
  if (relic) {
    animateRelicActions(stage,previous,next);
    for (const stamp of stage.querySelectorAll?.('[data-ct-impact]') ?? []) {
      const hit = stamp.dataset.ctImpact === 'hit';
      cue(stamp,[{transform:'translateY(4px)',opacity:.45},{transform:'none',opacity:1}],280);
      const portrait = stamp.closest?.('.ct-controller')?.querySelector('.ct-phone-status .ct-hero-art');
      cue(portrait,hit ? [{transform:'rotate(0)'},{transform:'rotate(-7deg) translateX(-3px)',offset:.35},{transform:'none'}]
        : [{transform:'scale(.93)'},{transform:'scale(1.055)',offset:.45},{transform:'none'}],310);
    }
  } else if (moved && (previous.activeColour !== next.activeColour || previous.direction !== next.direction)) {
    const degrees = previous.direction !== next.direction ? 65 * next.direction : 0;
    cue(stage.querySelector('.ct-signal-dial'),[{transform:'rotate('+degrees+'deg) scale(.78)'},{transform:'none'}],350);
  }
  // In a two-seat circuit a Reverse gives the same player a fresh turn.
  if (previous.turnId !== next.turnId || previous.currentPlayerId !== next.currentPlayerId) {
    cue(stage.querySelector('.ct-seat.is-active, .ct-phone-status[data-your-turn]'),[{transform:'scale(.965)'},{transform:'none'}],240);
  }
  return moved;
}
