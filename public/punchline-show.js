// Every identity and vote count rendered here has already been released by
// the server. The presentation never hides a secret carried in the payload.
const button = (show, action, label, {primary = false, disabled = false} = {}) =>
  `<button class="button ${primary ? 'primary' : 'outline'}" type="button" data-action="punchline-show" data-show-action="${action}" data-show-version="${show.version ?? 0}"${disabled ? ' disabled' : ''}>${label}</button>`;

export function punchlinePresentationToggle(state, {canControl}) {
  if (!canControl || !['party-write', 'party-vote'].includes(state.phase)) return '';
  const show = state.party.show ?? {enabled: false, version: 0};
  const disable = show.enabled && state.phase === 'party-write';
  return `<div class="punchline-presentation actions">
    ${button(show, disable ? 'disable' : 'enable', disable ? 'Use gallery and instant results' : 'Use TV spotlights')}
    <small>${show.enabled ? 'Staged results are on for this match.' : 'Optional spotlights give each line its own moment.'}</small>
  </div>`;
}

function entryCard(entry, index, {escape, vote, voting, favourite = false, joint = false, votePoints = 100}) {
  const known = entry.name !== undefined && entry.votes !== undefined;
  return `<article class="bluff-card party-vote-card${favourite ? ' punchline-favourite-entry' : ''}" role="listitem">
    <small>${voting || !known ? 'Entry ' + (index + 1) : escape(entry.name)}${joint ? ' · Joint favourite' : ''}</small>
    <p>${escape(entry.text)}</p>
    ${voting ? entry.yours ? '<small>Your entry</small>' : vote(entry.id, 'Vote for entry ' + (index + 1))
      : known ? `<strong>${entry.votes} ${entry.votes === 1 ? 'vote' : 'votes'} · ${entry.votes * votePoints} pts</strong>` : '<small>Result waiting for its reveal</small>'}
  </article>`;
}

function favouritesView(party, escape) {
  const favourites = (party.ballot ?? []).filter(entry => party.favourites?.includes(entry.id));
  if (!favourites.length) return '';
  if (favourites.length > 1) return `<div class="punchline-favourites" role="status"><strong>${favourites.length} joint round favourites</strong><span>Every tied favourite is highlighted below.</span></div>`;
  const favourite = favourites[0];
  return `<div class="punchline-favourites" role="status"><span>Round’s favourite · ${escape(favourite.name)}</span><strong>“${escape(favourite.text)}”</strong></div>`;
}

function spotlightCard(entry, index, count, {escape, results = false, waiting = false, votePoints = 100}) {
  return `<article class="punchline-spotlight" aria-label="${results ? 'Round result' : 'Anonymous answer'}" data-entry="${entry.id}">
    <div class="punchline-entry-number">Entry ${index + 1} of ${count}</div>
    <p class="punchline-line">${escape(entry.text)}</p>
    ${results ? waiting ? '<p class="punchline-result-waiting">Votes are locked in. Ready for the first result?</p>'
      : `<div class="punchline-result"><strong>${entry.votes} ${entry.votes === 1 ? 'vote' : 'votes'}</strong><span>Written by ${escape(entry.name)}</span><small>${entry.votes * votePoints} points</small></div>`
      : '<p class="punchline-spotlight-note">All answers are on your phone. Vote for your favourite.</p>'}
  </article>`;
}

export function punchlineRoundView(state, {host, canControl, escape, vote, next}) {
  const {party, phase, index, total} = state;
  const voting = phase === 'party-vote';
  const show = party.show ?? {enabled: false, version: 0, stage: 'complete'};
  const entries = party.ballot ?? [];
  const staged = !voting && show.stage === 'results';
  const bonus = party.votePoints === 200 ? '<p class="party-final-bonus">Final round · Each vote is worth 200 points</p>' : '';
  const heading = staged ? show.revealed ? 'Revealing the results' : 'The votes are locked in'
    : voting ? 'Vote for your favourite' : 'The votes are in';
  const prompt = `<p class="bluff-prompt">${escape(party.prompt)}</p>`;
  let content;
  let controls = '';
  if (staged) {
    const position = Math.max(0, (show.revealed ?? 0) - 1);
    const entry = entries[position];
    content = entry ? spotlightCard(entry, position, entries.length, {escape, results: true, waiting: !show.revealed, votePoints: party.votePoints}) : '';
    content += `<p class="punchline-progress" role="status">${show.revealed} of ${entries.length} results revealed · Full scores after all results.</p>`;
    if (!host && !canControl) content += '<p class="party-phone-hint">The host or captain is presenting the results.</p>';
    if (canControl) controls = `<div class="punchline-show-controls actions">
      ${button(show, 'reveal', show.revealed ? 'Next result' : 'Reveal first result', {primary: true})}
      ${button(show, 'skip', 'Skip to all results')}
    </div>`;
  } else if (voting && host && show.enabled && !show.gallery && entries.length) {
    const focus = Math.min(entries.length - 1, Math.max(0, show.focus ?? 0));
    content = spotlightCard(entries[focus], focus, entries.length, {escape});
    if (canControl) controls = `<div class="punchline-show-controls actions">
      ${button(show, 'previous', 'Previous entry', {disabled: focus === 0})}
      ${button(show, 'next', 'Next entry', {disabled: focus === entries.length - 1})}
      ${button(show, 'gallery', 'Show all entries')}
    </div>`;
  } else {
    content = `${!voting ? favouritesView(party, escape) : ''}
      ${voting && entries.length > 6 ? `<p class="party-ballot-note">All ${entries.length} entries are included. Scroll to see every choice before voting.</p>` : ''}
      <div class="bluff-replies party-vote-list punchline-gallery" role="list" aria-label="${voting ? 'Choose an entry to vote for' : 'Voting results'}">
        ${entries.map((entry, i) => entryCard(entry, i, {escape, vote, voting, votePoints: party.votePoints, favourite: party.favourites?.includes(entry.id) ?? false, joint: party.favourites?.length > 1 && party.favourites.includes(entry.id)})).join('')}
      </div>${!entries.length ? '<p>No entries were submitted this round.</p>' : ''}`;
    // The captain presents the TV while retaining the complete phone ballot.
    if (voting && !host && canControl && show.enabled && !show.gallery && entries.length) {
      const focus = Math.min(entries.length - 1, Math.max(0, show.focus ?? 0));
      controls = `<div class="punchline-show-controls actions"><small>TV entry ${focus + 1} of ${entries.length}</small>
        ${button(show, 'previous', 'Previous TV entry', {disabled: focus === 0})}
        ${button(show, 'next', 'Next TV entry', {disabled: focus === entries.length - 1})}
        ${button(show, 'gallery', 'Show all entries')}
      </div>`;
    }
  }
  const toggle = voting && (!show.enabled || show.gallery) ? punchlinePresentationToggle(state, {canControl}) : '';
  const progress = voting && host ? `<p class="punchline-progress" role="status">${party.submissions} of ${party.responseTarget} voted</p>` : '';
  const receipt = voting && !host && party.voted
    ? '<div class="party-vote-confirmation" role="status"><strong>Vote locked in</strong><span>Your choice is saved. Watch for the results on the big screen.</span></div>' : '';
  return `<div class="punchline-round${staged ? ' punchline-staged' : ''}"><h1>${heading}</h1>${bonus}${prompt}${content}
    ${progress}${receipt}${controls}${toggle}${staged ? '' : next(voting ? 'Reveal votes' : index + 1 < total ? 'Next round' : 'Final results')}</div>`;
}
