import {ownMood} from './player-face.js';
import { freeMissPhoneNote, freeMissTvNote } from './free-miss-view.js';
import { questionLevelBadge } from './question-level.js';
import {partyFinale} from './party-finale.js';
import {replayButtons} from './game-night.js';

// Group large figures without rounding away a close result or formatting years as counts.
const numbers = new Intl.NumberFormat('en-GB', {maximumFractionDigits:20});
const quantityUnit = (value,unit) => Math.abs(value) === 1 && ['points','hearts','moons','bars','protons'].includes(unit)
  ? unit.slice(0,-1) : unit;

export function comparisonValue(value, unit) {
  if (unit === 'year') return String(value);
  return numbers.format(value) + (unit.startsWith('%') ? '' : ' ') + quantityUnit(value,unit);
}

// The answer projection supplies the source URLs only after voting closes.
// Give the TV a short credit without exposing a long query string or a link.
const sourceNames = new Map([
  ['about.netflix.com', 'Netflix'], ['www.ssa.gov', 'US Social Security'], ['www2.census.gov', 'US Census Bureau'],
  ['api.worldbank.org', 'World Bank'], ['www.alva.org.uk', 'ALVA'], ['www.formula1.com', 'Formula 1'],
  ['nssdc.gsfc.nasa.gov', 'NASA'], ['science.nasa.gov', 'NASA'], ['www.usgs.gov', 'USGS'],
  ['www.paralympic.org', 'IPC'], ['www.uefa.com', 'UEFA'], ['www.expo2025.or.jp', 'Expo 2025'],
  ['www.epa.gov', 'US EPA'], ['www.cslewis.com', 'C. S. Lewis'], ['janeaustens.house', 'Jane Austen’s House'],
  ['d23.com', 'D23'], ['osmaps.com', 'Ordnance Survey'], ['www.royalmint.com', 'The Royal Mint'],
  ['www.ons.gov.uk', 'ONS'], ['official.nba.com', 'NBA'], ['www.theifab.com', 'IFAB'],
  ['www.triathlon.org', 'World Triathlon'], ['worldathletics.org', 'World Athletics'],
  ['physics.nist.gov', 'NIST'], ['www.nist.gov', 'NIST'], ['www.nasa.gov', 'NASA'], ['www.bbc.co.uk', 'BBC'],
  ['www.lakedistrict.gov.uk', 'Lake District National Park'], ['dictionary.cambridge.org', 'Cambridge Dictionary'],
  ['www.gov.uk', 'GOV.UK'], ['www.merriam-webster.com', 'Merriam-Webster'], ['www.nps.gov', 'US National Park Service'],
  ['npgallery.nps.gov', 'US National Park Service'], ['www.nationalarchives.gov.uk', 'The National Archives'],
  ['www.english-heritage.org.uk', 'English Heritage'], ['www.census.gov', 'US Census Bureau'],
  ['www.rmg.co.uk', 'Royal Museums Greenwich'], ['www.london-fire.gov.uk', 'London Fire Brigade'],
  ['passport.world.rugby', 'World Rugby'], ['senedd.wales', 'Senedd'], ['triathlon.org', 'World Triathlon'],
  ['www.whats-on-netflix.com', 'What’s on Netflix'], ['www.theartnewspaper.com', 'The Art Newspaper'], ['www.nhm.ac.uk', 'Natural History Museum'],
  ['www.metoffice.gov.uk', 'Met Office'], ['www.irishtimes.com', 'The Irish Times'], ['irishtimes.com', 'The Irish Times'],
]);

function sourceCredit(source) {
  if (!source) return '';
  // A site without a short name is credited by its own address, never left out.
  const names = [source].flat().map(url => new URL(url).hostname).map(host => sourceNames.get(host) || host.replace(/^www\./, ''));
  return names.length ? ' · ' + [...new Set(names)].slice(0, 2).join(' & ') : '';
}

// The server projects the post-round survivor list. Even a wrong answer
// can earn a reprieve or a shared win. A player with no pick may be watching.
function moreLessVerdict(p, player) {
  const picked = p.ownVote === 0 || p.ownVote === 1;
  const right = picked && p.ownVote === p.correct;
  const answer = p.correct === 0 ? 'A' : 'B';
  if (p.freeMiss) return freeMissPhoneNote();
  let message;
  const mood = right || p.style !== 'points' && !p.watching ? 'happy' : picked || !p.watching ? 'sad' : '';
  if (!picked && p.watching) message = 'Watching · ' + answer + ' is correct';
  else if (p.style === 'points') message = right ? 'Correct · +100 points'
    : (picked ? 'Incorrect' : 'No answer') + ' · 0 points';
  else if (p.watching) message = 'You’re out · ' + answer + ' is correct';
  else if (p.sharedFinish) message = 'You share the win!';
  else if (p.reprieve) message = 'Everyone missed · You’re still in!';
  else if (p.lastRound) message = 'You’re the last one standing!';
  else message = 'Correct · You’re still in!';
  return `<p class="moreless-status moreless-verdict has-mood" role="status">${ownMood(player, mood)}${message}</p>`;
}

export function moreLessView(state,{host,canControl,escape,icons}) {
  const p=state.party;
  if (!p || p.type !== 'moreless') return '';
  const finished=state.phase==='finished';
  const reveal=state.phase==='moreless-reveal';
  const action=label=>canControl?`<div class="moreless-actions"><button class="button primary" data-action="advance">${label} ${icons('arrow-right')}</button></div>`:'';
  if (finished) return `<section class="game-panel moreless-stage"><p class="moreless-kicker">MORE OR LESS</p><h1>Final results</h1>${partyFinale(state,{host,escape,winner:true})}${canControl?replayButtons(state,icons):'<p>Stay here for the next game.</p>'}</section>`;
  const options=p.options.map((label,index)=>{
    const winner=reveal && p.correct===index;
    const body=`<span class="moreless-letter">${index===0?'A':'B'}</span><strong>${escape(label)}</strong>${reveal?`<span class="moreless-value">${escape(comparisonValue(p.values[index], p.unit))}</span>`:''}${winner?'<span class="moreless-correct">CORRECT</span>':''}`;
    if (!host && !p.locked && !p.watching && !reveal) return `<button type="button" class="moreless-option" data-action="moreless-vote" data-option="${index}">${body}</button>`;
    return `<div class="moreless-option ${winner?'is-correct':''} ${!host && p.ownVote===index?'is-selected':''}">${body}</div>`;
  }).join('');
  const status=reveal && !host ? moreLessVerdict(p, state.player) : reveal
    ? `<p class="moreless-status" role="status">${p.style==='elimination' ? p.reprieve ? 'Everyone missed — everyone still in gets another question.' : p.sharedFinish ? 'The remaining players share the win.' : p.lastRound ? 'One player remains.' : 'Survivors continue.' : '100 points for a correct answer.'}${escape(sourceCredit(p.source))}</p>`
    + freeMissTvNote(p.freeMisses, escape)
    : host ? `<p class="moreless-status" role="status">${p.count} of ${p.target} answers locked</p>`
    : p.watching ? '<p class="moreless-status" role="status">You are watching this round.</p>'
    : p.locked ? `<p class="moreless-status moreless-locked" role="status">Answer locked · ${'AB'.charAt(p.ownVote ?? -1) || 'Watch the TV'}</p>`
    : '<p class="moreless-status">Choose your answer.</p>';
  return `<section class="game-panel moreless-stage">
    ${host ? '' : '<div class="moreless-scale" aria-hidden="true"></div>'}
    <header><p class="moreless-kicker">MORE OR LESS${host?'':` · ${p.style==='elimination'?'ELIMINATION':'POINTS'}`}</p><span>ROUND ${state.index+1} / ${state.total}</span>${host?'':questionLevelBadge(p.difficulty)}</header>
    <h1>${escape(p.prompt)}</h1><div class="moreless-options">${options}</div>
    ${status}${action(reveal?(p.lastRound||state.index+1>=state.total?'Final results':'Next question'):'Reveal answer')}
  </section>`;
}
