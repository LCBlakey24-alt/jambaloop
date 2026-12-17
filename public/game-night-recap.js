import { nightCup, nightLeaders } from './game-night.js';
import { modes } from './game-config.js';
import { face } from './player-face.js';

const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const plural = (value, singular, many = singular + 's') => `${value} ${value === 1 ? singular : many}`;
const modeName = mode => modes.find(([id]) => id === mode)?.[1] ?? 'Game';

function outcomeText(result) {
  const outcome = result.outcome ?? { kind: 'recorded' };
  const names = outcome.names ?? [];
  switch (outcome.kind) {
    case 'individual': return 'Winner';
    case 'shared': return 'Shared victory';
    case 'team': return names.length ? `${names.join(' and ')} win` : 'Winning team';
    case 'shared-team': return names.length ? `${names.join(' and ')} share victory` : 'Teams share victory';
    case 'faction': return names.length ? `${names[0]} win` : 'Winning faction';
    case 'cooperative': return 'Played together';
    case 'unscored': return outcome.practice ? 'Practice · no stars awarded' : 'No placing recorded';
    default: return result.winners?.length ? 'Recorded winners' : 'Completed game';
  }
}

/** Content for the existing native dialog; its opener, close and focus are owned by app.js. */
export function gameNightRecapView(state, { escape = safe } = {}) {
  const night = state.night ?? {};
  const recap = night.recap ?? {};
  const participants = recap.participants ?? night.standings ?? [];
  const results = night.results ?? [];
  const completed = recap.completed ?? night.completed ?? results.length;
  const names = new Map(participants.map(player => [player.id, player.name]));
  const shared = new Map();
  for (const player of participants) if (player.rank) shared.set(player.rank, (shared.get(player.rank) ?? 0) + 1);
  const countText = `${recap.completedIsLowerBound ? 'At least ' : ''}${plural(completed, 'completed game')}`;
  const leaders = nightLeaders(participants);
  return `${leaders ? `<div class="night-honours">${nightCup}
      <div><span>${leaders.shared ? 'SHARING FIRST PLACE' : 'FIRST PLACE'}</span>
        <strong>${escape(leaders.title)}</strong></div>
      <b>${escape(leaders.detail)}</b>
    </div>` : ''}
    <div class="night-recap-summary"><p>${escape(countText)} · ${escape(plural(participants.length, 'person', 'people'))}</p>
    <p class="night-recap-note">This room’s evening, with the same Game Night stars.</p></div>
    <section class="night-recap-section" aria-labelledby="night-recap-standings-title">
      <h3 id="night-recap-standings-title">Everyone’s Game Night</h3>
      <p class="night-recap-note">Stars first, then wins. Equal stars and wins share a place. Podium places earn 3, 2 or 1 stars.</p>
      ${participants.length ? `<ol class="night-recap-ranking">${participants.map(player => `<li class="night-recap-person" data-night-player="${escape(player.id)}">
        <span class="night-recap-rank" aria-label="${escape(player.rank ? `${shared.get(player.rank) > 1 ? 'Shared ' : ''}place ${player.rank}` : 'No placing')}">${player.rank ? `${shared.get(player.rank) > 1 ? '=' : ''}${player.rank}` : '—'}</span>
        ${face(player)}<span class="night-recap-person-name"><strong>${escape(player.name)}</strong><small>${escape(plural(player.games ?? 0, 'scored game'))}${player.waiting ? ' · Waiting for the next game' : !player.rank ? ' · No placing yet' : ''}</small></span>
        <span class="night-recap-stars"><strong>${escape(plural(player.stars ?? 0, 'star'))}</strong><small>${escape(plural(player.wins ?? 0, 'win'))}</small></span>
      </li>`).join('')}</ol>` : '<p class="night-recap-note">Players will appear here when they join the room.</p>'}
    </section>
    <section class="night-recap-section" aria-labelledby="night-recap-results-title">
      <h3 id="night-recap-results-title">${recap.historyTruncated || recap.completedIsLowerBound ? 'Recent completed games' : 'Completed games'}</h3>
      ${recap.historyTruncated ? `<p class="night-recap-note">Showing the latest ${escape(results.length)} recorded games. Everyone’s accumulated stars stay above.</p>` : ''}
      ${recap.completedIsLowerBound ? '<p class="night-recap-note">This room began before full recaps were available. Older details may be missing, so the completed-game count is a minimum.</p>' : ''}
      ${results.length ? `<ol class="night-recap-history">${[...results].reverse().map(result => {
        const gameNames = new Map((result.participants ?? []).map(player => [player.id, player.name]));
        const winners = (result.winners ?? []).map(id => gameNames.get(id) ?? names.get(id) ?? 'Previous player');
        return `<li class="night-recap-game" data-night-game="${escape(result.game)}"><div class="night-recap-game-heading"><h4>${escape(modeName(result.mode))}</h4><span>Game ${escape(result.game)}</span></div>
          <p class="night-recap-outcome">${escape(outcomeText(result))}</p>
          ${winners.length ? `${result.outcome?.kind === 'cooperative' ? '<p class="night-recap-note">First-place stars</p>' : ''}<ul class="night-recap-winners" aria-label="${result.outcome?.kind === 'cooperative' ? 'First-place stars' : 'Winning players'}">${winners.map(name => `<li>${escape(name)}</li>`).join('')}</ul>` : ''}
          ${result.participants?.length ? `<details class="night-recap-places"><summary>${escape(plural(result.participants.length, 'participant'))} · see stars</summary><ul>${result.participants.map(player => `<li><span>${escape(player.name)}</span><span>${player.placing ? `Place ${escape(player.placing)} · ` : ''}${escape(plural(player.stars, 'star'))}</span></li>`).join('')}</ul></details>` : '<p class="night-recap-note">Only the winning players were saved for this earlier game.</p>'}
        </li>`;
      }).join('')}</ol>` : '<p class="night-recap-note">Finish a game to add its result here.</p>'}
    </section>`;
}
