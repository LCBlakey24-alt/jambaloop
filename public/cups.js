import { cupMaxGames, cupModes, cupModeName, cupPresets } from './cup-config.js';
import { nightCup, nightLeaders } from './game-night.js';
import { nightEntryIssue } from './night-settings.js';

export function cupSetup(escape, players) {
  const option = (mode, selected) => {
    const issue = nightEntryIssue(mode, players);
    return `<option value="${mode}" ${selected === mode && !issue ? 'selected' : ''} ${issue ? 'disabled' : ''}>${escape(cupModeName(mode) + (issue ? ' · ' + issue : ''))}</option>`;
  };
  const presets = cupPresets.map(preset => {
    const issue = preset.modes.map(mode => nightEntryIssue(mode,players)).find(Boolean);
    return `<p><b>${escape(preset.name)}</b><br>${escape(preset.modes.map(cupModeName).join(' → '))}</p>
      <button class="button outline" type="submit" name="preset" value="${preset.id}" ${players < 2 || issue ? 'disabled' : ''}>Start ${escape(preset.name)}${issue ? ' · ' + escape(issue) : ''}</button>`;
  }).join('');
  return `<div class="eyebrow">JAMBALOOP CUPS</div><h2>Pick a tournament</h2>
    <p>Same room, fresh standings. The top three places earn 3, 2 and 1 stars in each game. Equal stars and wins share the trophy.</p>
    ${players < 2 ? '<p>Connect at least two players first.</p>' : ''}
    <form id="cup-form">${presets}<h3>Custom Cup</h3><p>Pick two to six games in order. You can play the same game twice.</p>
    ${Array.from({length:cupMaxGames}, (_, i) => `<div><label for="cup-mode-${i}">Game ${i+1}</label><select id="cup-mode-${i}" name="cupMode${i}"><option value="">${i < 2 ? 'Choose a game' : 'No game'}</option>${cupModes.map(mode => option(mode, ['classic','soclose'][i])).join('')}</select></div>`).join('')}
    <p class="error" role="alert"></p>
    <button class="button primary" name="preset" value="custom" type="submit" ${players < 2 ? 'disabled' : ''}>Start Custom Cup</button></form>`;
}

export function cupView(state, {canControl, escape}) {
  const cup = state.cup;
  if (!cup) return canControl ? '<div class="actions"><button class="button outline" data-action="cup-setup">Jambaloop Cups</button></div>' : '';
  const finished = cup.status === 'complete';
  const winners = finished && nightLeaders(cup.standings);
  const slot = cup.slots[cup.current];
  const between = state.phase === 'finished';
  return `<section class="game-panel night-panel" data-cup-standings>
    <div class="night-main"><span class="night-icon">${nightCup}</span><div>
      <div class="eyebrow">${finished ? (winners?.shared ? 'JOINT CUP WINNERS' : 'CUP FINAL RESULTS') : 'GAME ' + (cup.current+1) + ' OF ' + cup.slots.length}</div>
      <h2>${escape(winners ? winners.title : cup.name)}</h2>
      <p>${escape(finished ? cup.name + (winners ? ' · ' + winners.detail : '') : cup.name + ' · ' + cupModeName(slot.mode))}</p></div></div>
    <ol class="night-preview" aria-label="Cup lineup">${cup.slots.map(({mode,complete},i) => `<li${i===cup.current ? ' aria-current="step"' : ''}>${complete?'✓ ':''}${escape(cupModeName(mode))}</li>`).join('')}</ol>
    <div class="night-standings"><small>3 / 2 / 1 stars per game. Ties share stars.</small><ol>${cup.standings.map(p => `<li><b>${p.stars ? p.rank : '–'}</b><span>${escape(p.name)}</span><strong>${p.stars} ★</strong><small>${p.wins} ${p.wins===1?'win':'wins'}</small></li>`).join('')}</ol></div>
    ${canControl ? `<div class="actions">
    ${!finished && between && slot.complete ? '<button class="button primary" data-action="cup-next">Load next Cup game</button>' : ''}
    ${finished ? '<button class="button outline" data-action="cup-setup">Start another Cup</button>' : ['lobby','finished'].includes(state.phase) ? '<button class="button outline small" data-action="cup-leave-ask">Leave Cup</button>' : ''}
    </div>` : ''}</section>`;
}
