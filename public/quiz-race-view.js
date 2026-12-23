import {defaultRaceAnswerSeconds} from './play-controls.js';
import { questionLevelBadge } from './question-level.js';
import {dashNearMarkup, dashView, nextRace} from './dash-lanes.js';
import { computerTag, face } from './player-face.js';
import { tileMarkup, tileName, tileLabel, symbolGridSize } from './race-symbols.js';
const name = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const percent = (distance, total) => Math.min(100, Math.round(100 * distance / Math.max(total,1)));

/** Symbol Dash: on the TV, a lane for each player (dash-lanes.js); on a phone, the grid to tap, the racers next to you and
    the power buttons. Between races and at the finish, the phone says how its own player did. */
export function quizRaceView(s, {host,canControl,icons,replayButtons,sending,replaying=false}) {
  if (host) return dashView(s, {canControl, icons, replayButtons, replaying});
  const r = s.race;
  const intro = s.phase === 'race-countdown';
  const finished = s.phase === 'finished';
  const raceName = r.style === 'symbols' ? 'Symbol Dash' : 'Quiz Race';
  const leader = r.racers[0];
  const teamRace = s.playStyle === 'teams' && s.raceTeams?.length;
  const winningTeam = teamRace && s.teamWinners?.length === 1
    ? s.teams.find(team=>team.id===s.teamWinners[0]) : undefined;
  // League: three races, points for every place. The table comes from the server.
  const league = s.league;
  const styleName = r.style === 'symbols' ? 'SYMBOL DASH' : 'QUIZ RACE';
  // Watching it again: the TV plays the race back in its lanes and the phones point at the TV.
  // `replaying` comes from the server's own start and end times for the replay.
  const raceNumber = league ? ` · RACE ${league.round} OF ${league.races}` : '';
  const skip = canControl ? `<button type="button" class="button outline small" data-action="replay-skip">Skip replay ${icons('arrow-right')}</button>` : '';
  if (replaying && (finished || s.phase === 'race-standings')) {
    const mine = r.racers.find(p => p.id === s.player?.id);
    return `<section class="game-panel race-phone race-phone-finish race-replay-phone" aria-label="Action replay">
      <div class="eyebrow">${styleName}${raceNumber} · ACTION REPLAY</div>
      <h1>Watch the TV</h1>
      <p>The whole race is being replayed on the big screen. See how close it was!</p>
      ${mine ? `<div class="race-personal-finish"><span>YOU FINISHED</span><strong>#${mine.position} <small>of ${s.playerCount}</small></strong><span>${mine.finishedAt === undefined ? percent(mine.distance, r.length) + '% of the way' : ((mine.finishedAt - 3000) / 1000).toFixed(2) + 's'}</span></div>` : ''}
      <div class="actions">${skip}</div></section>`;
  }
  const leagueRows = () => `<div class="race-results race-league" aria-label="League table"${r.racers.length > 12 ? ' data-crowd' : ''}>${league.table.map(row => {
    const racer = r.racers.find(p => p.id === row.id);
    return `<div style="--racer:${racer?.color ?? '#fff'}"><strong>#${row.position} · ${racer ? face(racer) : ''}${name(row.name)}</strong><span>${row.gained ? `<em>+${row.gained}</em> ` : ''}${row.points} pts</span></div>`;
  }).join('')}</div>`;
  if (league && (finished || s.phase === 'race-standings')) {
    const over = finished;
    const mine = league.table.find(row => row.id === s.player?.id);
    const nextButton = canControl && !over ? `<button class="button primary" data-action="advance">Start race ${league.round + 1} ${icons('play')}</button>` : '';
    return `<section class="game-panel race-phone race-phone-finish" aria-label="Your league position">
      <h1>${over ? (mine?.position === 1 ? 'You won the league!' : 'League complete!') : `Race ${league.round} of ${league.races} done`}</h1>
      <div class="race-personal-finish"><span>YOUR LEAGUE POSITION</span>
        <strong>#${mine?.position ?? '-'} <small>of ${league.table.length}</small></strong>
        <span>${mine ? `${mine.points} points${mine.gained ? ` · +${mine.gained} that race` : ''}` : 'Watching this league'}</span></div>
      <p>${over ? 'See the final table on the TV.' : `Next race: ${nextRace[league.next] ?? 'the last one'}. Boosts, shoves and shields are topped up.`}</p>
      <details class="race-phone-results"><summary>See the league table</summary>${leagueRows()}</details>
      <div class="actions">${over ? (canControl ? replayButtons(s,icons) : '<button class="button outline" data-action="leave">Back to home</button>') : nextButton}</div>
    </section>`;
  }
  if (finished) {
    const personal = r.racers.find(p => p.id === s.player?.id);
    const placing = personal?.position;
    const won = placing === 1;
    const teamWon = teamRace && s.teamWinners?.includes(s.player?.team);
    const result = personal?.finishedAt === undefined
      ? (personal ? percent(personal.distance,r.length)+'% completed' : 'Race complete')
      : ((personal.finishedAt - 3000)/1000).toFixed(2)+'s finish';
    return `<section class="game-panel race-phone race-phone-finish" aria-label="Your ${raceName} result">
      <div class="eyebrow">CHEQUERED FLAG · ${styleName}</div>
      <h1>${teamRace ? teamWon ? 'Your team wins!' : 'Race complete!' : won ? 'You won!' : 'Race complete!'}</h1>
      ${(teamRace ? !teamWon && winningTeam : !won && leader) ? `<p class="race-phone-winner" role="note"><small>${teamRace ? 'WINNING TEAM' : 'RACE WINNER'}</small><strong>${teamRace ? 'Team ' + name(winningTeam.name) : face(leader) + name(leader.name)}</strong></p>` : ''}
      <div class="race-personal-finish"><span>YOUR POSITION</span>
        <strong>#${placing ?? '-'} <small>of ${s.playerCount}</small></strong>
        <span>${name(result)}</span></div>
      <p>See the full leaderboard on the TV.</p>
      <details class="race-phone-results"><summary>View full results without a TV</summary>
        <ol>${r.racers.map(p=>`<li><strong>#${p.position} ${face(p)}${name(p.name)}${computerTag(p)}</strong><span>${p.finishedAt===undefined?percent(p.distance,r.length)+'%':((p.finishedAt-3000)/1000).toFixed(2)+'s'}</span></li>`).join('')}</ol>
      </details>
      <div class="actions">${canControl ? replayButtons(s,icons) : '<button class="button outline" data-action="leave">Back to home</button>'}</div>
    </section>`;
  }
  const own = r.own;
  const player = r.racers.find(p=>p.id===s.player?.id);
  const q=own?.question;
  const feedback=own?.feedback;
  // Symbol Dash: find the target symbol on a grid that reshuffles after every tap.
  const symbols=r.style==='symbols';
  const symbolBoard=!symbols?'':q?.symbols?`<div class="race-question race-symbol-round" data-question-id="${q.id}">
      <div class="race-symbol-target">${q.symbols.target.startsWith('shape:')?`<span>TAP THE</span>${tileMarkup(q.symbols.target)}<strong>${name(tileLabel(q.symbols.target))}</strong>`:`<span>TAP THE</span><strong>${name(tileLabel(q.symbols.target))}</strong>${tileMarkup(q.symbols.target)}<span class="sr-only">${name(tileName(q.symbols.target))}</span>`}<em data-race-deadline></em></div>
      <div class="race-symbol-grid" data-size="${q.symbols.tiles.length}">${q.symbols.tiles.map((id,index)=>`<button class="race-answer race-symbol-tile" data-action="race-answer" data-race-option="${index}" aria-label="${name(tileName(id))}" ${sending?'disabled':''}>${tileMarkup(id)}</button>`).join('')}</div></div>`
    :`<div class="race-symbol-round is-waiting" aria-live="polite"><div class="race-symbol-target"><span>${feedback?.outcome==='correct'?'YES!':feedback?.outcome==='wrong'?'WRONG ONE':feedback?.outcome==='timeout'?'TOO SLOW':'GET READY'}</span></div><div class="race-symbol-grid is-empty" data-size="${symbolGridSize(r.difficulty, (own?.distance ?? 0) / Math.max(1, r.length))}"></div></div>`;
  return `<section class="game-panel race-phone ${symbols?'is-symbols':''}" data-race-round="${league?.round ?? 0}"><div class="race-phone-head"><div><div class="eyebrow">${symbols?'YOUR PLACE':styleName}</div><strong data-race-position>${own?.position??'-'} / ${s.playerCount}</strong></div><div class="race-phone-speed" data-race-speed>READY</div></div>
    ${teamRace ? `<p class="race-team-label">Your team: ${name(s.teams.find(t=>t.id===s.player?.team)?.name || 'Unassigned')}</p>` : ''}
    ${player ? `<div class="dash-near">${dashNearMarkup(r.racers, player.id, r.length)}` : ''}<div class="race-phone-progress" aria-label="Race progress"><i data-race-progress style="width:${percent(own?.distance||0,r.length)}%;background:${player?.color||'#1dd9be'}"></i></div>${player ? '</div>' : ''}
    ${intro?`<div class="race-phone-intro"><h1>Ready, set…</h1><p>${symbols?(r.questionSeconds===0?'Match or pass at your pace; the race keeps moving. The wrong symbol slows you down.':'Tap the match as fast as you can: shapes, numbers and letters. The wrong symbol slows you down.'):r.questionSeconds===0?'Answer or pass at your pace. The race keeps moving.':'Quick, correct answers give you a bigger boost.'}</p><strong data-race-countdown>3</strong></div>`:s.pausedAt?'<div class="race-phone-intro"><h1>Race paused</h1><p>Waiting for the host or captain to resume.</p></div>':symbols?symbolBoard+(r.questionSeconds===0&&own&&player?.finishedAt===undefined?`<button class="button outline race-pass" data-action="race-pass" data-question-id="${q?.id ?? ''}" ${sending||!q?'disabled':''}>Pass · small slowdown</button>`:''):q?`<div class="race-question" data-question-id="${q.id}"><div class="race-question-label"><span>QUESTION ${q.id}</span>${questionLevelBadge(q.difficulty)}<span data-race-deadline>${r.questionSeconds===0?'No timer':(r.questionSeconds??defaultRaceAnswerSeconds(r.style))+'s'}</span></div><h2>${name(q.prompt)}</h2><div class="race-options">${q.options.map((opt,index)=>`<button class="race-answer" data-action="race-answer" data-race-option="${index}" ${sending?'disabled':''}><span>${'ABCD'[index]}</span>${name(opt)}</button>`).join('')}</div><button class="button outline race-pass" data-action="race-pass" ${sending?'disabled':''}>Pass question · small slowdown</button></div>`:`<div class="race-phone-intro"><h2>${feedback?.outcome==='correct'?'Correct! Speed boost!':feedback?.outcome==='wrong'?'Not quite — slowing down':feedback?.outcome==='timeout'?'Time is up!':feedback?.outcome==='pass'?'Question passed':'Next question coming…'}</h2><p>${feedback?.answer?'Correct answer: '+name(feedback.answer):'Keep racing!'}</p></div>`}
    ${intro?'':`<div class="race-powers" data-race-powers><button type="button" class="race-power is-boost" data-action="race-power" data-kind="boost"><b>🚀 Boost</b><small data-power-note></small></button>
      <button type="button" class="race-power is-ram" data-action="race-power" data-kind="ram"><b>💥 Shove</b><small data-power-note></small></button>
      <button type="button" class="race-power is-shield" data-action="race-power" data-kind="shield"><b>🛡 Shield</b><small data-power-note></small></button></div>
      <p class="race-power-alert" data-race-alert role="status"></p>`}
    <div class="race-phone-foot"><div><small>YOUR PROGRESS</small><strong data-race-progress-text>${percent(own?.distance||0,r.length)}%</strong></div><div><small>CURRENT SPEED</small><strong data-race-speed-value>${player?.speed?.toFixed(2)||'1.00'}×</strong></div></div>
    ${s.isCaptain?`<button class="button outline small" data-action="clock">${s.pausedAt?'Resume race':'Pause race'}</button>`:''}</section>`;
}

/** The one line under a phone's power buttons: what has just happened to this kart. */
export function raceAlert(race) {
  const own = race.own;
  const symbols = race.style === 'symbols';
  return own.rammedBy ? `💥 Shoved by ${own.rammedBy}!` : own.blocked ? `🛡 Your shield stopped ${own.blocked}!` : own.missed ? '💨 Nobody there. Shove wasted.' : own.fizzled ? (symbols ? '💨 Boost wasted: that was not a match.' : '💨 Boost wasted: that answer was not right.')
    // What the last tap did to the kart stays up for as long as the server sends it, not just the blink between grids.
    : symbols && own.feedback?.outcome === 'wrong' ? '✖ Wrong symbol: slowing down'
    : symbols && own.feedback?.outcome === 'timeout' ? '⏱ Out of time: slowing down'
    : own.turboEarned ? `🚀 ${own.turboStreak ?? 3} in a row: boost earned!` : own.onFire ? `🔥 On fire! ${own.streak} in a row` : own.sprint ? (symbols ? '🏁 Final sprint: every match counts extra!' : '🏁 Final sprint: right answers count extra!') : '';
}

/** Keep the phone's power-up buttons live without re-rendering the question. */
export function updateRacePowers(root, state) {
  const bar = root.querySelector('[data-race-powers]');
  const own = state.race?.own;
  if (!bar || !own) return;
  const live = state.phase === 'race' && !state.pausedAt && !state.race.finished;
  // Symbol Dash keeps each note to two short lines, count first, so a long name can only lose its own end.
  const set = (kind, enabled, note) => {
    const button = bar.querySelector(`[data-kind="${kind}"]`);
    button.disabled = !enabled || button.dataset.sending === '1';
    button.querySelector('[data-power-note]').textContent = note;
  };
  const symbols = state.race.style === 'symbols';
  const every = own.turboStreak ?? 3;
  const toTurbo = every - (own.streak ?? 0) % every;
  set('boost', live && own.boosts > 0 && !own.armed, own.armed ? (symbols ? 'ARMED · match now!' : 'ARMED · get the next one right!') : own.boosts > 0 ? (symbols ? `${own.boosts} left · ×2` : `Tap, then answer right · ${own.boosts} left`) : symbols ? `${toTurbo} more in a row` : `${toTurbo} right in a row earns one`);
  bar.querySelector('[data-kind="boost"]').toggleAttribute('data-armed', Boolean(own.armed));
  set('shield', live && own.shields > 0 && !own.shieldLeft, own.shieldLeft ? `Up · ${Math.ceil(own.shieldLeft / 1000)}s` : own.shields > 0 ? (symbols ? 'Blocks for 6s' : 'Blocks shoves for 6s') : 'Used');
  // A shove can always be thrown while you have one: at nobody, it is wasted.
  // The strip of racers next to you marks who it would hit.
  const marked = Boolean(root.querySelector('.dash-near'));
  set('ram', live && own.rams > 0, own.rams < 1 ? 'None left' : marked ? `${own.rams} left` : symbols ? `${own.rams} left · ${own.ramTarget ? `hit ${own.ramTarget}` : 'nobody near'}` : own.ramTarget ? `${own.ramTarget} · ${own.rams} left` : `Nobody alongside · ${own.rams} left`);
  bar.querySelector('[data-kind="ram"]').toggleAttribute('data-target', Boolean(own.ramTarget));
  const alert = root.querySelector('[data-race-alert]');
  const text = raceAlert(state.race);
  if (alert && alert.textContent !== text) alert.textContent = text;
  root.querySelector('.race-phone')?.toggleAttribute('data-rammed', Boolean(own.rammedBy));
  root.querySelector('.race-phone')?.toggleAttribute('data-slowed', symbols && ['wrong', 'timeout'].includes(own.feedback?.outcome));
}
