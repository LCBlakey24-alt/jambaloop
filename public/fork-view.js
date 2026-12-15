// TV/phone presenter for original Jambaloop Fork in the Tracks.
// Each track is a single sentence assembled from three position-specific clauses.
import { partyFinale } from './party-finale.js';
import { face } from './player-face.js';
import { tvStepNote } from './captain-controls.js';

const stages=['SET THE SCENE','MAKE THINGS WORSE','ADD THE FINAL TWIST'];
const slotNames=['Opening','Continuation','Final twist'];
const stageCopy=[
  {title:'Set the scene',prompt:'Choose the opening line for your track.'},
  {title:'Make things worse',prompt:'Continue the sentence with a surprising complication.'},
  {title:'Add the final twist',prompt:'Finish the sentence with the most unexpected turn.'}
];
const revealTitles=['THE OPENINGS ARE REVEALED','THE COMPLICATIONS ARE REVEALED','THE FINAL TWISTS ARE REVEALED'];
const trackLetters=['A','B'];

// The illustrated carriage shares its profile with the guide film.
const tram = '<img class="fork-tram" src="/live-art/tracks-tram.webp" alt="" width="346" height="204" decoding="async">';
// Trimmed from scripts/fork-film/art/cab-conductor.webp, the original guide illustration.
const conductor = '<img class="fork-conductor" src="/live-art/tracks-conductor.webp" alt="" width="274" height="228" decoding="async">';

// The junction: a trolley on one rail that forks to Track A and Track B. Each
// track has three square slots, filled one placement at a time.
function trackBoard(state, escape, host) {
  const party=state.party;
  return `<div class="fork-junction" ${party.hit===0||party.hit===1?`data-hit="${party.hit}"`:''}>
    <div class="fork-lead" aria-hidden="true">${host ? tram : ''}</div>
    <div class="fork-tracks" role="group" aria-label="Two trolley tracks">${state.teams.map((team,index)=>{
    const cards=party.placements[index];
    const sentence=`Track ${trackLetters[index]}: ${cards.map((card,slot)=>card
      ? `<span class="fork-sentence-part fork-sentence-part-${slot}">${escape(slot===0?card.replace(/[.!?]+$/,''):card)}</span>`
      : `<span class="fork-sentence-part fork-sentence-part-${slot}">[waiting for ${slotNames[slot].toLowerCase()}]</span>`).join('')}.`;
    const slots=cards.map((card,slot)=>{
      const current=state.phase==='party-build' && slot===party.step;
      return `<li class="fork-slot fork-tile ${card?'filled':'empty'} ${slot===1?'sabotage':'protect'}${card&&party.placed===slot?' is-new':''}" data-station="${slot}"${current?' aria-current="step"':''} style="--order:${index}">
        <small>${slotNames[slot]}</small>${card?`<strong>${escape(card)}</strong>`:'<i class="fork-stage-mark" aria-hidden="true"></i>'}
        ${!card && current && host?'<em>Choosing now</em>':''}</li>`;
    }).join('');
    return `<article class="fork-track" style="--fork-team:${team.color}"${party.hit===index?' data-hit':''}${party.saved===index?' data-saved':''}>
      <header><strong>TRACK ${trackLetters[index]}</strong><span>Team ${escape(team.name)}</span><small class="fork-track-tally">${tally(state,team)}</small>
        ${party.hit===index?'<b class="fork-hit">TROLLEY HIT THIS TRACK</b>':''}${party.saved===index?'<b class="fork-saved">TRACK SPARED</b>':''}</header>
      <ol class="fork-slots">${slots}</ol>
      <p class="fork-track-sentence" aria-label="Complete sentence for Track ${trackLetters[index]}">${sentence}</p>
    </article>`;
  }).join('')}</div></div>`;
}

// Players on the team, or (after the lever) what each of them earned this round.
const tally=(state,team)=>state.phase==='party-reveal'
  ? team.roundPoints+' '+(team.roundPoints===1?'POINT':'POINTS')+' THIS ROUND'
  : team.size+' '+(team.size===1?'PLAYER':'PLAYERS');

// Phones keep this strip; on the TV each track's header carries the same tally (fork-game.css).
function scores(state, escape) {
  return `<div class="fork-score-strip" aria-label="Team points">${state.teams.map(team=>
    `<div style="--fork-team:${team.color}"><span>TEAM ${escape(team.name)}</span><strong>${tally(state,team)}</strong></div>`).join('')}</div>`;
}

export function forkView(state, {host,canControl=host,escape,icons,replayButtons}) {
  const party=state.party;
  if(!party || party.type!=='fork')return '';
  const phase=state.phase;
  const finished=phase==='finished';
  const building=phase==='party-build';
  const judge=phase==='party-judge';
  const reveal=phase==='party-reveal';
  const placed=phase==='party-placed';
  const step=party.step;
  const title=finished?'THE FINAL RESULTS':placed?revealTitles[party.placed]??'CARDS REVEALED':judge?'TROLLEY DRIVER: PULL THE LEVER':reveal?'THE TROLLEY HAS SPOKEN':stages[step];
  const scene=escape(party.scene);
  const yourTeam=state.teams.find(team=>team.id===party.team);
  const destination=step===1 ? party.team===0?1:0 : party.team;
  const prompt=building && !host && yourTeam
    ? `TEAM ${escape(yourTeam.name)}: add the ${slotNames[step].toLowerCase()} to Track ${trackLetters[destination]}`
    : '';
  // The captain's phone moves the game on wherever the TV can, except the card vote (see captain-controls.js).
  const captain=canControl && !host;
  const captainNext=label=>captain?`<div class="actions fork-captain-next"><button type="button" class="button primary" data-action="advance">${label} ${icons('arrow-right')}</button></div>`:'';
  const captainNote=captain && !state.captainCover && tvStepNote('tracks',phase) ? `<p class="captain-tv-step" role="note">${escape(tvStepNote('tracks',phase))}</p>` : '';
  const progress=building ? `<div class="fork-vote-status" role="status">Votes locked · ${party.submissions} of ${party.responseTarget}. ${host?'Each team decides by majority vote.':''}</div>` : '';
  const leverChoices = judge && party.canJudge ? state.teams.map((team,index)=>
    `<button type="button" class="fork-judge-choice" data-action="fork-judge" data-track="${index}" style="--fork-team:${team.color}">
      <b>Hit Track ${trackLetters[index]}</b><small>Spare Team ${escape(state.teams[1-index].name)}</small></button>`) : [];
  if (judge && !host && party.canJudge) {
    // Only public placements are shown beside the Driver's levers. Keeping
    // the controls above the cards also leaves them reachable at large zoom.
    return `<section class="game-panel fork-game fork-phone fork-cab-controls" data-fork-phase="${phase}">
      <header class="fork-intro"><div><div class="eyebrow">FORK IN THE TRACKS · ROUND ${state.index+1} OF ${state.total}</div>
        <h1>Pull the lever</h1><p>${scene} The spared team earns one point each.</p></div></header>
      <div class="fork-driver-routes">${state.teams.map((team,index)=>`<section style="--fork-team:${team.color}" aria-label="Track ${trackLetters[index]}">
        ${leverChoices[index]}<ol>${party.placements[index].map((card,slot)=>`<li data-station="${slot}">
          <i class="fork-stage-mark" aria-hidden="true"></i><div><small>${slotNames[slot]}</small> ${escape(card)}</div></li>`).join('')}</ol>
        </section>`).join('')}</div></section>`;
  }
  const controls=building ? host
      ? `<div class="fork-controls"><button class="button primary" data-action="advance">Lock placements and continue ${icons('arrow-right')}</button><small>Or wait for both teams to finish voting.</small></div>`
      : party.driverTurn ? `<div class="fork-cab" role="status">${conductor}<div><strong>You are the Trolley Driver</strong><p>When both tracks are ready, choose which one the trolley hits.</p></div></div>`
      : party.voted ? '<p class="fork-locked" role="status">Your card is locked in. Waiting for your teammates.</p>'
      : `<section class="fork-hand" aria-label="Choose a card"><h2>${escape((party.stage ?? stageCopy[step]).title)}</h2>
         <p>${escape((party.stage ?? forkStages[step]).prompt)} Your team’s most popular choice will be placed.</p>
         <div class="fork-hand-options">${(party.hand??[]).map((card,index)=>
           `<button type="button" class="fork-card-pick ${step===1?'bad':'good'}" data-action="fork-card" data-fork-step="${step}" data-option="${index}"><small>CARD<b>${index+1}</b></small><span>${escape(card)}</span></button>`).join('')}</div></section>`
    : placed ? host
      ? `<div class="fork-controls"><button class="button primary" data-action="advance">${party.placed===2?'Call the Trolley Driver':'Next placement'} ${icons('arrow-right')}</button><small>Moves on by itself in a few seconds.</small></div>`
      : '<p class="fork-locked" role="status">The new cards are on the tracks. Look at the TV.</p>'+captainNext(party.placed===2?'Call the Trolley Driver':'Next placement')
    : judge ? party.canJudge
      ? `<section class="fork-controls fork-judge-controls"><h2>${host?'Host fallback: driver disconnected':'You are the Trolley Driver!'}</h2>
        <p>Choose the funniest track to hit. Players on the spared track each earn one point.</p>
        <div class="fork-choice-buttons">${leverChoices.join('')}</div></section>`
      : `<p class="fork-locked">${escape(party.driver.name)} is deciding which track the trolley hits.</p>`
    : reveal ? `<section class="fork-outcome" role="status"><h2>Track ${trackLetters[party.hit]} gets hit!</h2>
        <p>Players on <strong>Team ${escape(state.teams[party.saved].name)}</strong> save their track and each earn a point.</p>
        ${host ? `<button type="button" class="button primary" data-action="advance">${state.index+1<state.total?'Next round':'Final results'} ${icons('arrow-right')}</button>` : captain ? captainNext(state.index+1<state.total?'Next round':'Final results') : '<small>Waiting for the captain to continue.</small>'}</section>`
    : finished ? `<div class="fork-final">${partyFinale(state,{host,escape,variant:'tracks'})}<h2>${state.players?.length
      ? ((state.players.filter(p=>p.score===state.players[0].score).length===1)
        ? escape(state.players[0].name)+' wins the trolley showdown!'
        : 'It is a tie at the top!')
      : 'The trolley showdown is complete!'}</h2>
      <div class="fork-individual-results" aria-label="Individual player points">${(state.players??[]).map((player,index)=>
        `<div><span>#${index+1} ${face(player)}${escape(player.name)}</span><strong>${Math.round(player.score/100)} points</strong></div>`).join('')}</div>
      ${host?replayButtons(state,icons):captain?`<div class="actions">${replayButtons(state,icons)}</div>`:'<p>Stay here for a rematch or return to the homepage.</p>'}</div>`:'';
  const intro = `<div class="fork-intro"><div><div class="eyebrow">FORK IN THE TRACKS${party.afterDark ? ' · <b class="fork-after-dark">AFTER HOURS 18+</b>' : ''} · ROUND ${state.index+1} OF ${state.total} ${building||placed?'· PLACEMENT '+(step+1)+'/3':''}</div>
      <h1>${building && !host && party.driverTurn ? 'In the driver’s cab' : title}</h1>${host || !building ? `<p>${scene}</p>` : ''}${prompt?`<strong class="fork-your-role">${prompt}</strong>`:''}</div>
      <span class="fork-judge-label">${party.driverTurn?'YOU ARE THE DRIVER':'TROLLEY DRIVER: '+face(party.driver)+escape(party.driver.name)}</span></div>`;
  if (!host && building) {
    const stops = slotNames.map((label, i) => `<li data-station="${i}"${i===step?' aria-current="step"':''}><i class="fork-stage-mark" aria-hidden="true"></i>${label}</li>`).join('');
    // A second voter locking in re-renders the room. Keep the player's public
    // track reading open during the same placement without storing a hand.
    const key = [state.code,state.game,state.index,step].join('-');
    const log = globalThis.document?.querySelector('.fork-track-log');
    const open = log?.dataset.placement === key && log.open;
    const reference = party.placements.some(track=>track.some(Boolean))
      ? `<details class="fork-track-log" data-placement="${escape(key)}"${open?' open':''}><summary>See the cards on both tracks</summary>${trackBoard(state,escape,false)}</details>` : '';
    return `<section class="game-panel fork-game fork-phone fork-signals" data-fork-phase="${phase}">${intro}
      <ol class="fork-route-stops" aria-label="Card placements">${stops}</ol>
      ${controls}${progress}${reference}${captainNote}</section>`;
  }
  return `<section class="game-panel fork-game ${host?'fork-host':'fork-phone'}" data-fork-phase="${phase}">${intro}
    ${scores(state,escape)}${trackBoard(state,escape,host)}${progress}${controls}${captainNote}
  </section>`;
}
