// "How to play": an animated explainer on the TV for the game the captain just
// picked. Each spoken line in public/guide-scripts.js names a scene; this
// module draws it as a mock TV and a mock phone in the game's own colours, so
// the guide looks like the screens players are about to use. Original CSS
// artwork; the real game tile and a few recorded sprites are reused.
import { modes, sharedSeats } from './game-config.js';
import { sharedIntros, spoken } from './duo-intros.js';
import { identityVariables } from './game-identities.js';
import { launcherCopy, tileArt } from './home-launcher.js';
import { gameGuides, panelGuide } from './guide-scripts.js';
// The screen reads the scripts through this module, which it loads on demand (public/view-loader.js).
export { gameGuides, panelGuide };
import { playableTake } from './outdated-recordings.js';
import { assetUrl } from './asset-url.js';

const nameOf = mode => modes.find(([id]) => id === mode)?.[1] ?? '';
const many = (count, draw) => Array.from({ length: count }, (_, n) => draw(n)).join('');
const tv = (inner, extra = '') => `<span class="guide-tv ${extra}"><span class="guide-tv-screen">${inner}</span></span>`;
const phone = (inner, extra = '') => `<span class="guide-phone ${extra}"><span class="guide-phone-screen">${inner}</span></span>`;
const pair = (left, right) => `<div class="guide-pair">${left}${right}</div>`;
const solo = inner => `<div class="guide-solo">${inner}</div>`;
const bar = text => `<span class="guide-q">${text}</span>`;
const pads = (picked = 1, labels = ['', '', '', '']) => `<span class="guide-pads">${labels.map((label, n) => `<i class="${n === picked ? 'is-picked' : ''}" style="--n:${n}">${label}</i>`).join('')}</span>`;
const lines = count => `<span class="guide-lines">${many(count, n => `<i style="--n:${n}"></i>`)}</span>`;
const chip = (text, extra = '') => `<b class="guide-chip ${extra}">${text}</b>`;
const faces = (count, extra = '') => `<span class="guide-faces ${extra}">${many(count, n => `<i style="--n:${n}"></i>`)}</span>`;
const heart = (broken = false) => `<img class="guide-icon ${broken ? 'is-broken' : ''}" src="/icons/kenney/${broken ? 'suit-hearts-broken' : 'suit-hearts'}.svg" alt="">`;
const icon = (name, extra = '') => `<img class="guide-icon ${extra}" src="/icons/kenney/${name}.svg" alt="">`;
const die = value => `<span class="guide-die" data-value="${value}">${many(value, () => '<i></i>')}</span>`;
const wheel = '<span class="guide-wheel"><i></i></span><span class="guide-wheel-pin"></span>';
const scale = (out = false) => `<span class="guide-scale">${many(5, n => `<i class="${out && n === 4 ? 'is-out' : ''}" style="--n:${n}"></i>`)}<b></b></span>`;
const board = `<span class="guide-board">${many(12, n => `<i class="${[0, 3, 6, 9].includes(n) ? 'is-corner' : ''}" style="--n:${n}"></i>`)}<b></b></span>`;
const scoreRows = (labels = ['1st', '2nd', '3rd']) => `<span class="guide-rows">${labels.map((label, n) => `<i style="--n:${n}"><u></u><em>${label}</em></i>`).join('')}</span>`;
const ring = text => `<span class="guide-ring"><em>${text}</em></span>`;
const offerLockers = (count, opened = [], kept = -1, extra = '') => `<span class="guide-offer-lockers ${extra}">${many(count, n => `<i class="${opened.includes(n + 1) ? 'is-open' : n + 1 === kept ? 'is-kept' : ''}" style="--n:${n}">${n + 1}</i>`)}</span>`;
// A small side view of the counter tray: shelf, counters and one going over the front edge.
const edgeTray = (small) => `<svg class="guide-edge-tray${small ? ' is-small' : ''}" viewBox="0 0 160 90" aria-hidden="true"><rect x="6" y="54" width="148" height="10" rx="2" fill="#8a5a33"/><rect x="6" y="64" width="148" height="4" fill="#ffd37a"/>`
  + `<rect x="${small ? 10 : 2}" y="38" width="70" height="16" rx="2" fill="#d6a24a"/><path d="M${small ? 84 : 76} 46h14m-5-5 5 5-5 5" stroke="#fff6e3" stroke-width="3" fill="none" stroke-linecap="round"/>`
  + ['#3fb8a7', '#e8574a', '#6f8cf0', '#f2b33d', '#f4ead2', '#e8574a'].map((colour, n) => `<rect x="${86 + n * 11}" y="48" width="10" height="6" rx="2" fill="${colour}"/>`).join('')
  + `<rect x="18" y="32" width="10" height="6" rx="2" fill="#6f8cf0"/><rect x="40" y="32" width="10" height="6" rx="2" fill="#f2b33d"/>`
  + `<g transform="rotate(38 154 74)"><rect x="150" y="70" width="10" height="6" rx="2" fill="#3fb8a7"/></g><path d="M150 80v6" stroke="#fff6e3" stroke-width="2" stroke-dasharray="2 2"/></svg>`;
const bankCard = (id, label) => `<span class="guide-bank-card"><img src="/bank/cards/${id}.svg" alt=""><small>${label}</small></span>`;

// The art comes from this game's shelf variables. These are demonstrations
// with fixed labels, independent of the live controller and its timing.
const illustratedStep = (title, action, demo = '') =>
  `<div class="guide-print"><span class="guide-print-art"></span><div><strong>${title}</strong>${demo}<b>${action}</b></div></div>`;

/** Every scene: (mode, detail) => HTML. Words on screen are labels, not rules text. */
const scenes = {
  laneFrames: () => illustratedStep('Classic', '3, 5 or 10 frames'),
  laneAim: () => illustratedStep('Aim', 'Tap “Stop arrow”', '<span class="guide-aim-arrow">↑</span>'),
  lanePower: () => illustratedStep('Power', 'Stop in the glowing zone',
    '<span class="strike-power live"><span class="zone" style="--lo:.61;--hi:.75"></span><span class="marker" style="--power:.68"></span></span>'),
  laneScore: () => illustratedStep('Bonus pins', 'Strike + next two balls<br>Spare + next ball'),
  laneControls: () => illustratedStep('Your pace', 'Steady · half speed<br>Pick · no timing'),
  laneRace: () => illustratedStep('All at once', 'Pin Storm · most pins<br>Last Pin Standing · first hit'),
  laneFinal: () => illustratedStep('Final Pin', 'Last pin wins the rack'),
  ringTurn: () => illustratedStep('Main Event', 'Pick a target and a move'),
  ringTeams: () => illustratedStep('Tag Team', '4–30 players · last team standing'),
  crewTurn: mode => illustratedStep('Your crew', mode === 'bank' ? 'New caller after each decision' : 'Take turns playing one hand'),
  stableVote: () => illustratedStep('8 stables', 'Vote privately on your phone'),

  cardhand: () => pair(tv(faces(4) + chip('PRIVATE HANDS')), phone(`<span class="guide-hand">${many(4,n=>`<i style="--n:${n}"></i>`)}</span><span class="guide-button">INSPECT · PLAY</span>`)),
  circuitmatch: () => solo(`<span class="guide-circuit-cards"><i>●<b>7</b>CORAL</i><i>▲<b>7</b>TEAL</i><i>▲<b>3</b>TEAL</i></span>${chip('COLOUR · NUMBER · SYMBOL')}`),
  circuitturn: () => solo(`<span class="guide-bank-totals">${chip('SKIP ⊘')}${chip('REVERSE ⇄')}${chip('DRAW +2')}</span>${chip('NO STACKING', 'is-big')}`),
  relicbattle: () => pair(tv('<span class="guide-relic-heroes"><img src="/card-table/lantern-small.webp" alt="Luma Reed, a hero"><img src="/card-table/troll-small.webp" alt="Grumble Gus, a monster"></span>' + chip('♥ HEALTH · ◇ SHIELD')), phone('<span class="guide-button">⚔ HIT</span><span class="guide-button">CHOOSE RIVAL</span>')),
  cardchain: () => solo(`<span class="guide-bank-totals">${chip('1 →')}${chip('2 →')}${chip('3')}</span>${chip('THREE CARDS MAX', 'is-big')}`),
  storm: () => solo(`<span class="guide-bank-totals">${chip('LATER LAPS · −1')}${chip('THEN −2')}${chip('THEN −3')}</span>${chip('EVERYONE STANDING · TOGETHER', 'is-big')}`),
  banksetup: () => solo(`<span class="guide-bank-table">${bankCard('spades-1', 'ACE · 1')}${bankCard('hearts-13', 'KING · 13')}</span><span class="guide-bank-totals">${chip('20')}${chip('30')}${chip('40')}</span>`),
  bankstarter: () => pair(tv(`<span class="guide-bank-table">${bankCard('clubs-7', 'STARTER · 0')}${bankCard('back', 'REPLACE ONCE')}</span>`), phone('<span class="guide-button">HIGHER ↑</span><span class="guide-button">LOWER ↓</span><span class="guide-button">REPLACE ONCE</span>')),
  bankpredict: () => pair(tv(`<span class="guide-bank-table">${bankCard('clubs-7', '7')}${bankCard('hearts-10', '10 · +1')}</span>`), phone('<span class="guide-button">HIGHER ↑</span><span class="guide-button">LOWER ↓</span><span class="guide-tap"></span>')),
  bankrun: () => solo(`<span class="guide-bank-totals">${chip('BANK 12')}${chip('RUN +3')}</span>${chip('BANK OR CONTINUE', 'is-big')}`),
  bankfail: () => solo(`<span class="guide-bank-table">${bankCard('clubs-7', '7')}${bankCard('hearts-7', 'PAIR')}</span><span class="guide-bank-totals">${chip('RUN 0', 'is-bad')}${chip('BANK 12')}</span>`),
  bankjoker: () => solo(`<span class="guide-bank-table">${bankCard('joker-1', 'JOKER')}</span><span class="guide-bank-totals">${chip('BANK 0', 'is-bad')}${chip('RUN 0', 'is-bad')}</span>`),
  bankstretch: () => solo(`<span class="guide-bank-totals">${chip('TARGET 20')}${chip('LAST BANK 15')}</span><span class="guide-bank-track"><b>15</b><i>16</i><i>17</i><i>18</i><i>19</i><strong>20</strong></span>${chip('FINAL FIVE', 'is-big')}`),
  title: mode => solo(`<span class="guide-tile">${tileArt(mode)}</span><span class="guide-kicker">HOW TO PLAY</span><span class="guide-name">${nameOf(mode)}</span>`),
  handover: (mode, who) => solo(`<span class="guide-kicker">OVER TO</span><span class="guide-name is-host">${who ?? ''}</span><span class="guide-mic">${icon('character')}</span>`),
  setup: () => pair(tv(bar('Topic') + lines(3)), phone(`<span class="guide-list">${many(4, n => `<i class="${n === 1 ? 'is-picked' : ''}" style="--n:${n}"></i>`)}</span>`)),
  answer: () => pair(tv(bar('?') + lines(2)), phone(pads(2) + '<span class="guide-tap"></span>')),
  order: () => pair(tv(bar('Put in order') + lines(1)), phone(`<span class="guide-order">${many(4, n => `<i style="--n:${n}">${n + 1}</i>`)}</span>`)),
  speed: () => pair(tv(ring('FAST') + chip('+ MORE', 'is-rise')), phone(pads(0) + '<span class="guide-tap is-quick"></span>')),
  scores: (mode, labels) => solo(scoreRows(labels)),
  win: () => solo(`<span class="guide-trophy">${icon('award')}</span><span class="guide-kicker">WINNER</span>` + faces(5, 'is-podium')),
  go: mode => solo(`<span class="guide-go">${nameOf(mode)}</span><span class="guide-kicker">GET READY</span><span class="guide-burst">${many(18, n => `<i style="--n:${n}"></i>`)}</span>`),
  spin: () => pair(tv(wheel), phone(chip('Category') + lines(2))),
  dice: () => pair(tv(`<span class="guide-dice">${die(5)}${die(3)}</span>`), phone('<span class="guide-button">ROLL</span><span class="guide-tap"></span>')),
  multiplier: () => solo(`<span class="guide-dice">${die(6)}${die(4)}</span>${chip('× POINTS', 'is-big is-rise')}`),
  twists: () => pair(tv(wheel), phone(`<span class="guide-powers">${chip('×2 DOUBLE')}${chip('STRAIGHT')}</span>`)),
  steal: () => solo(`${faces(1)}${chip('STEAL →', 'is-big is-rise')}${faces(1, 'is-podium')}`),
  danger: () => pair(tv(chip('DANGER', 'is-bad is-big')), phone(pads(-1) + chip('NOT SURE? PASS'))),
  // The Night Broker: steel lockers with brass plates; one kept on the trolley; a tipster's private card.
  offerhall: () => pair(tv(offerLockers(12, [], 7)), phone(`${offerLockers(6, [], 3, 'is-small')}<span class="guide-button">KEEP LOCKER 7</span><span class="guide-tap"></span>`)),
  offertip: () => pair(tv(offerLockers(12, [], 7) + chip('THE ROOM KNOWS SOMETHING')), phone(`${chip('ONLY ON YOUR PHONE')}${chip('LOCKER 4 · LOW')}${chip('HELPER', 'is-big')}`)),
  offeropen: () => solo(`${offerLockers(12, [1, 4, 9], 7)}<span class="guide-bank-totals">${chip('25')}${chip('5,000', 'is-bad')}${chip('150')}</span>`),
  offerask: () => pair(tv(`<span class="guide-bank-totals">${chip('LOCKER 4 · LOW')}${chip('LOCKER 9 · HIGH')}</span>${chip('TRUE?  BLUFF?', 'is-big')}`), phone('<span class="guide-button">LOW</span><span class="guide-button">MIDDLE</span><span class="guide-button">HIGH</span><span class="guide-button">NO COMMENT</span>')),
  offerticket: () => pair(tv(`${chip('THE BROKER')}${chip('1,800 PTS', 'is-big')}`), phone('<span class="guide-button">TAKE THE OFFER</span><span class="guide-button">PLAY ON</span><span class="guide-tap"></span>')),
  offerscore: () => solo(`<span class="guide-bank-totals">${chip('HELPER · 10% OF RESULT')}${chip('SPOILER · 10% OF THE MISS')}</span>${chip('FICTIONAL POINTS ONLY', 'is-big')}`),
  bankride: () => pair(tv(`<span class="guide-dice">${die(3)}${die(4)}</span>`), phone('<span class="guide-button">BANK ×1</span><span class="guide-button">RIDE</span><span class="guide-tap"></span>')),
  ride: () => solo(`<span class="guide-dice">${die(5)}${die(6)}</span><span class="guide-powers">${chip('7–10 ×2')}${chip('11–12 ×3', 'is-rise')}</span>`),
  bust: () => solo(`<span class="guide-dice">${die(1)}${die(3)}</span>${chip('6 OR UNDER · ×0', 'is-bad is-big')}`),
  board: () => pair(tv(board), phone(bar('?') + pads(1))),
  powers: () => solo(`${board}<span class="guide-powers">${chip('50/50')}${chip('New Question')}${chip('Double Points')}${chip('Half Points')}</span>`),
  hearts: (mode, count = 3) => solo(`<span class="guide-hearts">${many(count, n => n === count - 1 ? heart(true) : heart())}</span>`),
  out: () => solo(faces(5, 'is-out') + chip('OUT', 'is-bad is-big')),
  levels: () => solo(`<span class="guide-ladder">${many(6, n => `<i style="--n:${n}">${6 - n}</i>`)}<b></b></span>`),
  number: () => pair(tv(bar('How many?') + lines(1)), phone('<span class="guide-number"><i>41</i><i class="is-now">42</i><i>43</i></span><span class="guide-button">LOCK IN</span>')),
  prompt: () => pair(tv(bar('…') + lines(2)), phone(lines(3))),
  write: () => pair(tv(faces(5, 'is-waiting')), phone('<span class="guide-typing"><i></i></span><span class="guide-button">SEND</span>')),
  replies: () => solo(`<span class="guide-cards">${many(4, n => `<i style="--n:${n}">${lines(2)}</i>`)}</span>`),
  vote: () => pair(tv(`<span class="guide-cards is-small">${many(4, n => `<i style="--n:${n}">${lines(1)}</i>`)}</span>`), phone(`<span class="guide-list">${many(4, n => `<i class="${n === 2 ? 'is-picked' : ''}" style="--n:${n}"></i>`)}</span><span class="guide-tap"></span>`)),
  hand: () => pair(tv(bar('The ____') + lines(1)), phone(`<span class="guide-hand">${many(3, n => `<i style="--n:${n}"></i>`)}</span>`)),
  tracks: () => solo(`<span class="guide-fork"><i class="is-a"></i><i class="is-b"></i><img src="/models/sprites/train-tram-round.webp" alt=""></span>`),
  driver: () => solo(`<span class="guide-fork is-still"><i class="is-a"></i><i class="is-b"></i></span><span class="guide-lever"><i></i></span>${chip('DRIVER')}`),
  sabotage: () => pair(tv('<span class="guide-fork is-small"><i class="is-a"></i><i class="is-b is-hit"></i></span>'), phone(`<span class="guide-hand is-bad">${many(3, n => `<i style="--n:${n}"></i>`)}</span>`)),
  debate: () => solo(`<span class="guide-talk">${faces(3)}<b>!</b><b>?</b>${faces(3)}</span>`),
  lever: () => solo(`<span class="guide-fork is-pulled"><i class="is-a"></i><i class="is-b"></i><img src="/models/sprites/train-tram-round.webp" alt=""></span><span class="guide-lever is-pulled"><i></i></span>`),
  secret: () => solo(`<span class="guide-phones">${many(5, n => phone(n === 3 ? '<b class="guide-mystery">?</b>' : lines(2), n === 3 ? 'is-odd' : ''))}</span>`),
  roles: () => solo(`<span class="guide-phones">${many(4, n => phone(n === 1 ? '<img class="guide-sprite" src="/models/sprites/character-vampire.webp" alt="">' : icon(n === 2 ? 'shield' : n === 3 ? 'book-open' : 'structure-house'), 'is-role'))}</span>${chip('SECRET')}`),
  night: () => solo(`<span class="guide-sky is-night"><b></b>${icon('structure-house')}${icon('structure-church')}${icon('structure-house')}</span>`),
  day: () => solo(`<span class="guide-sky is-day"><b></b>${icon('structure-house')}${icon('structure-church')}${icon('structure-house')}</span><img class="guide-sprite is-grave" src="/models/sprites/gravestone-round.webp" alt="">`),
  potato: () => solo(`<span class="guide-circle">${many(6, n => `<i style="--n:${n}"></i>`)}<b></b></span>`),
  timer: (mode, text = '?') => solo(`${ring(text)}<span class="guide-kicker">TICK · TICK · TICK</span>`),
  race: () => solo(`<span class="guide-track">${many(4, n => `<i style="--n:${n}"><b></b></i>`)}</span>`),
  boost: () => pair(tv(`<span class="guide-track is-boost">${many(3, n => `<i style="--n:${n}"><b></b></i>`)}</span>`), phone(`<span class="guide-powerbar">${icon('shield')}${icon('fire')}${icon('arrow-rotate')}</span><span class="guide-tap"></span>`)),
  teams: (mode, count = 3) => solo(`<span class="guide-teams">${many(count, n => `<i style="--n:${n}">${faces(3)}</i>`)}</span>`),
  match: () => solo(`<span class="guide-match"><i>apple</i><i>apple</i><i>apple</i><i class="is-odd">kiwi</i></span>${chip('+100 each', 'is-rise')}`),
  spotlight: () => solo(`<span class="guide-spot"><b></b>${faces(1)}</span>`),
  expert: () => pair(phone(pads(1) + chip('EXPERT'), 'is-left'), phone(pads(1) + chip('YOU'))),
  puzzle: () => pair(tv(`<span class="guide-seq"><i>2</i><i>4</i><i>8</i><i class="is-q">?</i></span>`), phone(pads(3, ['12', '14', '10', '16']))),
  predict: () => pair(tv(bar('Most popular?')), phone(pads(0) + chip('PREDICT'))),
  bars: () => solo(`<span class="guide-bars">${many(4, n => `<i style="--n:${n}"></i>`)}</span>`),
  gem: (mode, label = '+200') => solo(`<span class="guide-match is-gem"><i>Mars</i><i>Mars</i><i>Earth</i><i class="is-rare">Neptune</i></span>${chip(label, 'is-rise')}`),
  closest: () => solo(scale(false) + chip('CLOSEST', 'is-rise')),
  target: () => solo(`<span class="guide-target"><em>7</em><i></i><em class="is-chase">5</em></span>${ring('60')}`),
  freeze: () => solo(`<span class="guide-freeze">${faces(3)}<b>FROZEN</b></span>`),
  palette: () => solo(`<span class="guide-swatches">${many(60, n => `<i style="--h:${(n % 12) * 30};--l:${82 - Math.floor(n / 12) * 13}%"></i>`)}</span>`),
  clue: () => solo(`${faces(1)}<span class="guide-speech">“lagoon”</span>${faces(4, 'is-waiting')}`),
  pick: () => pair(tv(`<span class="guide-swatches is-small">${many(60, n => `<i style="--h:${(n % 12) * 30};--l:${82 - Math.floor(n / 12) * 13}%"></i>`)}</span>`), phone(`<span class="guide-swatches is-zoom">${many(9, n => `<i class="${n === 4 ? 'is-picked' : ''}" style="--h:${170 + (n % 3) * 10};--l:${62 - Math.floor(n / 3) * 8}%"></i>`)}</span><span class="guide-button">PLACE GUESS</span>`)),
  rings: () => solo(`<span class="guide-swatches is-rings">${many(25, n => { const d = Math.max(Math.abs(n % 5 - 2), Math.abs(Math.floor(n / 5) - 2)); return `<i style="--h:${160 + (n % 5) * 8};--l:${70 - Math.floor(n / 5) * 7}%"><b>${3 - d}</b></i>`; })}</span>`),
  turned: () => solo(`<span class="guide-turned">${tv(bar('PENGUIN'))}<i></i></span>`),
  mime: () => solo(`${faces(3, 'is-miming')}<span class="guide-hush">SHHH</span>`),
  mark: () => pair(tv(bar('PENGUIN')), phone('<span class="guide-button is-good">✓ CORRECT</span><span class="guide-button is-pass">PASS</span><span class="guide-tap"></span>')),
  // Tumble Tray: the four chutes on a phone, the moving shelf pushing counters over the front, and the gold token.
  chutes: () => pair(tv(edgeTray(true)), phone(`<span class="guide-edge-chutes">${[['●', '#e8574a'], ['▲', '#f2b33d'], ['■', '#3fb8a7'], ['★', '#6f8cf0']].map(([mark, colour], n) => `<i class="${n === 2 ? 'is-picked' : ''}" style="--chute:${colour}">${mark}<b>${n + 1}</b></i>`).join('')}</span><span class="guide-tap"></span>`)),
  shelf: () => solo(edgeTray(false) + chip('OFF THE FRONT · YOURS', 'is-rise')),
  lighthouse: () => solo(`<svg class="guide-edge-token" viewBox="0 0 80 80" aria-hidden="true"><ellipse cx="40" cy="56" rx="30" ry="12" fill="#9c6f27"/><ellipse cx="40" cy="50" rx="30" ry="12" fill="#f6c945" stroke="#fff3b8" stroke-width="2"/><path d="M34 50 37 22h6l3 28z" fill="#fff6e3"/><path d="M35.5 38h9l.6 5h-10.2z" fill="#e8574a"/><path d="M36 22h8l-4-6z" fill="#e8574a"/><path d="M44 20 70 12v14z" fill="#ffd36b" opacity=".55"/></svg>${chip('+15', 'is-rise')}`),
  draw: () => pair(tv('<svg class="guide-doodle" viewBox="0 0 120 80"><path d="M10 60 Q30 10 50 50 T90 40 Q105 30 110 55"/></svg>'), phone('<svg class="guide-doodle" viewBox="0 0 120 80"><path d="M10 60 Q30 10 50 50 T90 40 Q105 30 110 55"/></svg><span class="guide-tap is-draw"></span>')),
};

/** The scenes a script may name (the tests check every script against this). */
export const guideScenes = Object.keys(scenes);

/** The shared-seat explanations replace the opening rules only. They always use their own
 * playback key so even a script of the same length cannot play the individual recording. */
const sharedGuides = {
  bank: [...sharedIntros.bank, ...gameGuides.bank.slice(1)],
  relicriot: [...sharedIntros.relicriot, ...gameGuides.relicriot.slice(2)],
  colourcircuit: [...sharedIntros.colourcircuit, ...gameGuides.colourcircuit.slice(2)],
  slamdeck: [...sharedIntros.slamdeck, ...gameGuides.slamdeck.slice(1)],
};

// Floor Time draws only connected speakers (debatePlan on the server). A guest in an
// odd-sized crowd must never think their second appearance is a second chance to score.
const crowdDebate = [
  ...gameGuides.debate.slice(0, -1),
  ['poppy', 'Above twelve players, everyone gets one scoring turn. If a speaker returns as a guest, that guest plays for fun.', 'debate'],
  ['poppy', 'The highest score wins. The floor is yours!', 'go'],
];

const legacySlamGuide = [
  ['max', 'You are playing a saved Classic match. A bell question opens each bout.', 'title'],
  ['poppy', 'Answer on your phone. A wrong answer costs 10 on your wrestler for this bout.', 'answer'],
  ['max', 'The fastest correct player chooses the stat. If you share a stable, vote on the bell question and then the stat.', 'stableVote'],
  ['poppy', 'The winner collects the cards. Most cards wins a timed match; take the whole deck to win a title match.', 'win'],
  ['max', 'Listen for the bell.', 'go'],
];

// Hot Potato when the host picks Find the symbol. Nobody answers a question, so the recorded script does not fit.
const symbolPotato = [
  ['poppy', 'This is Hot Potato. Do not be holding it at the end.', 'title'],
  ['max', 'If you have the potato, your phone names a symbol above a grid of symbols. Only yours.', 'answer'],
  ['poppy', 'Tap the match and the potato flies to someone else.', 'potato'],
  ['max', 'A wrong tap freezes your grid for a moment, and you still have the potato.', 'freeze'],
  ['poppy', 'The grid grows as the potato is passed: 6 symbols, then 9, then 12.', 'speed'],
  ['max', 'Each time the timer runs out, the holder gets a catch. Fewest catches wins.', 'out'],
  ['poppy', 'Eyes on your phone!', 'go'],
];

export function guideForRoom({mode, playerCount, connected, rareScoring, slamFormat, potatoStyle}) {
  if (mode === 'potato' && potatoStyle === 'symbols') return {script:symbolPotato, recordingKey:'guide-potato-symbols', illustrated:true};
  if (mode === 'slamdeck' && slamFormat === 'classic') {
    return {script:legacySlamGuide, recordingKey:'guide-slamdeck-classic', illustrated:true};
  }
  if (mode === 'debate' && (connected ?? playerCount) > 12) {
    return {script:crowdDebate, recordingKey:'guide-debate-crowd', illustrated:true};
  }
  if (mode === 'rare' && rareScoring === 'panel') return {script:panelGuide, recordingKey:'guide-panel'};
  if (sharedGuides[mode] && sharedSeats(mode, playerCount)) {
    return {script:sharedGuides[mode], recordingKey:'guide-' + mode + '-shared', illustrated:true};
  }
  return {script:gameGuides[mode], recordingKey:'guide-' + mode};
}

export const hasRecordedGuide = (recordingKey, script) =>
  Boolean(script?.length && playableTake(recordingKey)?.length === script.length);

/** Unrecorded rules stay readable without a silent timed show. */
export function openWrittenGuide(root, mode, { onSkip, script } = {}) {
  const overlay = document.createElement('section');
  overlay.className = 'guide-show guide-quick-rules';
  overlay.dataset.mode = mode;
  overlay.setAttribute('aria-label', 'How to play ' + nameOf(mode));
  overlay.innerHTML = `<header class="guide-head"><span class="guide-head-tile" aria-hidden="true">${tileArt(mode)}</span>
    <span><small>QUICK RULES</small><strong>${nameOf(mode)}</strong></span>
    <button type="button" class="button primary guide-skip">Back to lobby</button></header>
    <ol class="guide-quick-steps"></ol>`;
  const steps = overlay.querySelector('ol');
  const lines = script ? script.filter(([, , scene]) => !['title', 'go', 'handover'].includes(scene)).map(([, text]) => spoken(text)) : launcherCopy(mode).steps;
  // The full narration has room for scene-setting. On a 720p TV keep the
  // written version short enough to read without scrolling the rule list.
  const quickSteps = mode === 'offer' ? [
    'On your turn, choose one sealed locker to keep.',
    'Tipsters secretly see another locker. Helpers help; Spoilers can bluff.',
    'Open other lockers to remove their values. Ask the room: Low, Middle, High or No comment.',
    'Take the Broker’s offer or play on. At the end, keep or swap.',
    'Helpers earn a tenth of the result. Spoilers earn a tenth of what was missed.',
    'Your own result plus tipster points is your score. Highest total wins.',
  ] : lines;
  for (const text of quickSteps) {
    const li = document.createElement('li');
    li.textContent = text;
    steps.append(li);
  }
  if (script) steps.tabIndex = 0;
  const back = overlay.querySelector('.guide-skip');
  back.addEventListener('click', () => onSkip?.());
  root.append(overlay);
  back.focus({preventScroll: true});
  return { close: () => overlay.remove() };
}

/** Open the guide on the TV. Returns { line(index), close() }. */
export function openGuide(root, mode, {
  onSkip, script = gameGuides[mode] ?? [],
  recordingKey = mode === 'rare' && script === panelGuide ? 'guide-panel' : 'guide-' + mode,
} = {}) {
  root.querySelector('.guide-show')?.remove();
  const overlay = document.createElement('section');
  overlay.className = 'guide-show';
  overlay.dataset.mode = mode;
  overlay.setAttribute('style', identityVariables(mode));
  overlay.setAttribute('aria-label', 'How to play ' + nameOf(mode));
  const voiceNote = playableTake(recordingKey) ? '' : '<small class="guide-device-voice">Device voice</small>';
  overlay.innerHTML = `<header class="guide-head"><span class="guide-head-tile">${tileArt(mode)}</span>
      <span><small>HOW TO PLAY</small><strong>${nameOf(mode)}</strong>${voiceNote}</span>
      <span class="guide-steps" aria-hidden="true">${script.map(() => '<i></i>').join('')}</span>
      <button type="button" class="button outline guide-skip">Skip · we know this one</button></header>
    <div class="guide-stage" aria-hidden="true"></div>`;
  overlay.querySelector('.guide-skip').addEventListener('click', () => onSkip?.());
  root.append(overlay);
  const stage = overlay.querySelector('.guide-stage');
  const dots = [...overlay.querySelectorAll('.guide-steps i')];
  let shown;
  return {
    line(index) {
      const [, , scene, detail] = script[index] ?? [];
      dots.forEach((dot, n) => { dot.classList.toggle('is-done', n < index); dot.classList.toggle('is-now', n === index); });
      overlay.dataset.line = index;
      if (!scenes[scene] || scene === shown) return;
      shown = scene;
      stage.dataset.scene = scene;
      let visual;
      if (mode === 'gridgambit') {
        const file = index === 0 || index === script.length - 1
          ? '/videos/gridgambit.jpg' : '/videos/gridgambit-stills/' + index + '.webp';
        visual = `<img class="guide-gambit-plate" src="${assetUrl(file)}" alt="">`;
      } else {
        visual = scenes[scene](mode, detail);
      }
      stage.innerHTML = `<div class="guide-scene" data-scene="${scene}">${visual}</div>`;
    },
    close() {
      overlay.classList.add('is-closing');
      setTimeout(() => overlay.remove(), 450);
    },
  };
}
