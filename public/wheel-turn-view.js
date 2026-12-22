// Spin the Wheel's own screen while a spin is waited for, turning and landed (owner, 22 December 2026). The server
// decides whose turn it is (`state.wheelTurn`), when the wheel stops and where; this draws it. The wheel itself is
// turned by wheel-spin.js, which also uncovers the result when it stops.
import { avatarView } from './party-views.js';
import { categories } from './game-config.js';
import { wheelView } from './game-views.js';
import { wheelTwist } from './quiz-twists.js';
import { twistCard, twistLive, wheelLegend } from './quiz-twists-view.js';

export const listed = names => names.length < 2 ? names[0] ?? '' : names.slice(0, -1).join(', ') + ' and ' + names.at(-1);
const strength = force => force < 0.25 ? 'a gentle spin' : force < 0.7 ? 'a good spin' : 'a mighty spin';

/** When this spin stops, by the server's clock (an older server only sent when the question opens). */
export const landsAt = motion => motion?.lands ?? motion?.ends ?? 0;

/** "Ada", "Ada and Bo", or for a big crew "Ada, Bo and 7 more". */
function crewNames(turn, rows = turn.spinners) {
  const names = rows.map(row => row.name);
  const more = turn.size - turn.spinners.length;
  if (rows === turn.spinners && names.length + more > 3) return listed([...names.slice(0, 2), `${turn.size - 2} more`]);
  return listed(names);
}

function crewList(turn, escape) {
  const more = turn.size - turn.spinners.length;
  return `<ul class="wheel-crew">${turn.spinners.map(row => `<li class="${row.flicked ? 'has-flicked' : ''}">${avatarView(row, escape)}<span>${escape(row.name)}</span><b>${row.flicked ? '✓' : ''}<i class="sr-only">${row.flicked ? 'has flicked' : 'to flick'}</i></b></li>`).join('')}${more > 0 ? `<li class="wheel-crew-more">+${more} more</li>` : ''}</ul>`;
}

/** The words beside the wheel while everyone waits for the spin. */
function waitingCopy(s, { host, escape }) {
  const turn = s.wheelTurn;
  if (!turn?.size) return { title: 'Spin the wheel', status: 'Ready when you are.' };
  const crew = turn.size > 1;
  const names = escape(crewNames(turn));
  if (turn.mine === 'now') {
    const others = turn.spinners.filter(row => row.id !== s.player?.id).map(row => escape(row.name));
    const more = turn.size - turn.spinners.length;
    return { title: 'Your turn to spin!', status: crew ? `Flick together with ${listed(more > 0 ? [...others, `${more} more`] : others)}.` : 'Flick the wheel with your thumb.' };
  }
  if (turn.mine === 'done') {
    const slow = turn.spinners.filter(row => !row.flicked).map(row => escape(row.name));
    return { title: 'Nice flick!', status: slow.length ? `Waiting for ${listed(slow)}.` : 'Waiting for the rest of your crew.' };
  }
  if (host) return { title: crew ? 'Spin it together!' : `${names}, give it a spin!`,
    status: crew ? `Flick the wheel on your phones. ${turn.flicked} of ${turn.size} ready.` : 'Flick the wheel on your phone.' };
  return { title: `${names} ${crew ? 'are' : 'is'} up`, status: 'Everyone gets a turn at the wheel.' };
}

/** The topic and twist, held up large once the wheel has stopped. */
function result(s) {
  const topic = categories.find(([id]) => id === s.motion?.category);
  if (!topic) return '';
  return `<div class="wheel-result"><div class="eyebrow">THE WHEEL SAYS</div><h1>${topic[1]}</h1>${twistLive(s) ? twistCard(s) : ''}</div>`;
}

export function wheelTurnView(s, { host, escape, icons, now, team = '' }) {
  const rolling = s.phase === 'rolling';
  const turn = s.wheelTurn;
  const mine = turn?.mine;
  const landed = rolling && now >= landsAt(s.motion);
  const crew = turn?.size > 1;
  const wait = rolling ? { title: 'Round it goes…',
    status: turn?.flicked ? `${escape(crewNames(turn))} gave it ${strength(s.motion?.force ?? 0.5)}!` : 'Where will it stop?' } : waitingCopy(s, { host, escape });
  // The TV and the captain may spin for someone who is away or has not spun; nobody else sees this.
  const cover = !rolling && turn?.cover;
  const who = turn ? escape(crewNames(turn)) : '';
  const button = mine === 'now' && !rolling ? `<button class="button primary" data-action="roll">${icons('disc-3')} Spin</button>`
    : cover ? `<p class="wheel-cover">${turn.away ? `${who} ${crew ? 'are' : 'is'} away.` : 'No spin yet?'}</p><button class="button primary" data-action="roll">${icons('disc-3')} Spin for ${crew ? 'them' : who}</button>` : '';
  const faces = !host || !turn?.size || rolling ? '' : crew ? crewList(turn, escape) : `<div class="wheel-spinner-face">${avatarView(turn.spinners[0], escape)}</div>`;
  const said = landed ? spoken(s) : '';
  return `<div class="game-panel turn-panel wheel-turn"${mine ? ` data-mine="${mine}"` : ''}${landed ? ' data-landed' : ''}>
    ${wheelView(s, { handset: !host, labels: host || Boolean(mine) })}
    <div class="turn-copy wheel-copy">
      <div class="wheel-wait"><div class="eyebrow">QUESTION ${s.index + 1} OF ${s.total}</div>
        ${faces}<h1>${wait.title}</h1>${team}
        <p role="status" class="turn-status" data-wheel-hint>${wait.status}</p>
        ${host && !rolling && twistLive(s) && s.index === 0 && !cover ? wheelLegend() : ''}
        ${button}</div>
      ${rolling ? result(s) : ''}
      <p class="sr-only" role="status" data-wheel-say>${said}</p>
    </div></div>`;
}

/** What a screen reader is told when the wheel stops. */
export function spoken(s) {
  const topic = categories.find(([id]) => id === s.motion?.category)?.[1] ?? '';
  const twist = twistLive(s) && wheelTwist(s.twist?.twist);
  return topic + (twist ? '. ' + twist.name + '.' : '.');
}
