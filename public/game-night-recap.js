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
    <div class="night-recap-summary"><p>${escape(countText)} · ${escape(plural(participants.length, 'person', 'people'))}</p></div>
    ${leaders ? `<details class="night-export"><summary>Results poster</summary>
      <p class="night-recap-note">Includes podium names and scores. Save on your phone or press and hold the picture.</p>
      <div id="night-poster"></div><span class="night-recap-note" role="status"></span></details>` : ''}
    ${rivalryPanel(results, participants, escape)}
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

// Only compare actual individual finishes in games both people played. This
// belongs to the recap, never the championship standings or server scoring.
const individual = result => result.scored && ['individual', 'shared'].includes(result.outcome?.kind);

export function compareFinishes(results, a, b) {
  const comparison = { left: 0, right: 0, ties: 0 };
  if (a === b) return comparison;
  for (const result of results) {
    if (!individual(result)) continue;
    const left = result.participants?.find(player => player.id === a)?.placing;
    const right = result.participants?.find(player => player.id === b)?.placing;
    if (!left || !right) continue;
    if (left === right) comparison.ties++;
    else if (left < right) comparison.left++;
    else comparison.right++;
  }
  return comparison;
}

function rivalryPanel(results, participants, escape) {
  const eligible = new Set();
  let latest;
  for (const result of results) {
    if (!individual(result)) continue;
    const placed = result.participants?.filter(p => p.placing);
    if (!placed || placed.length < 2) continue;
    latest = new Set(placed.map(p => p.id));
    for (const id of latest) eligible.add(id);
  }
  if (!latest) return '';
  // Default to two players with a shared game, even if the top two never met.
  const rows = participants.map(({id, name}, i) => ({id, name, i})).filter(p => eligible.has(p.id));
  const pair = rows.filter(p => latest.has(p.id));
  if (pair.length < 2) return '';
  const pick = (side, selected) => `<select aria-label="${side} player">${rows.map(p =>
    `<option value="${p.i}"${p === selected ? ' selected' : ''}>${escape(p.name)}</option>`).join('')}</select>`;
  return `<details class="night-duel"><summary>Head to head</summary>
    <p class="night-recap-note">Compare finishes in the individual games below. Each player gets a tally for finishing ahead of the other. Ties stay level. No extra stars.</p>
    <div class="night-duel-pair">${pick('First', pair[0])}<b>vs</b>${pick('Second', pair[1])}</div>
    <p role="status"></p></details>`;
}

// Bind only the freshly rendered dialog. No page listeners, stored scores or
// new data requests. A detached recap cannot replace a later room's preview.
export function bindNightPoster(content, night) {
  const duel = content.querySelector('.night-duel');
  if (duel) {
    const [a, b] = duel.querySelectorAll('select');
    const update = () => {
      const roster = night.recap.participants;
      const first = roster[a.value], second = roster[b.value];
      const {left, right, ties} = compareFinishes(night.results, first.id, second.id);
      duel.querySelector('[role=status]').textContent = first === second ? 'Choose two different players.'
        : left + right + ties === 0 ? 'No shared individual games in this recap.'
        : `${first.name} ${left} · ${second.name} ${right} · ${plural(ties, 'tie')}`;
    };
    duel.addEventListener('change', update);
    update();
  }
  const section = content.querySelector('.night-export');
  if (!section) return;
  const panel = section.querySelector('#night-poster');
  const status = section.querySelector('[role=status]');
  section.addEventListener('toggle', async () => {
    if (!section.open || panel.firstChild || panel.hasAttribute('aria-busy')) return;
    panel.setAttribute('aria-busy', 'true');
    status.textContent = 'Making a poster on this device…';
    try {
      const { makePoster } = await import('./game-night-poster.js');
      const image = await makePoster(night);
      if (!section.isConnected) return;
      const download = document.createElement('a');
      download.href = image.src;
      download.download = 'Jambaloop-game-night.png';
      download.className = 'button primary';
      download.textContent = 'Save PNG';
      panel.append(image, download);
      status.textContent = '';
      const summary = section.querySelector('summary');
      summary.textContent = 'Results poster · ready';
      // Keep the keyboard or remote on the disclosure. If the player moved
      // on to the history while images loaded, never pull them back up.
      if (section.open && document.activeElement === summary) panel.scrollIntoView({block:'nearest'});
    } catch {
      status.textContent = 'Poster unavailable. Reopen this section to retry or use another phone.';
    } finally {
      panel.removeAttribute('aria-busy');
    }
  });
}
