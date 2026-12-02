// Broadcast stings for the TV: a short intro in the show's own identity when a
// game starts (its name, the aim in one line, what to do on your phone), and
// a "final round" band before the last question or round. Decorative only
// (aria-hidden, no pointer events, never blocks or delays a timer); skipped
// for reduced motion, phones and mid-game reloads, and never repeated for a
// game once it has played.
import { identityVariables } from './game-identities.js';
import { launcherCopy } from './home-launcher.js';
import { phaseKind } from './phase-motion.js';

const roundPhases = ['moreless-vote','debate-first','question', 'ready', 'spotlight-ready', 'brain-question', 'top-poll', 'rare-write', 'party-write', 'party-build', 'sketch-draw', 'party-judge'];
const played = new Set();

/**
 * The two lines after the title card: the aim, then the phone's one job.
 * Short enough to read in a second and a half from the sofa. The full rules
 * stay in the lobby guide; these never mention a secret or a player.
 */
export const introLines = Object.freeze({
  classic:       ['Score the most points.', 'Tap your answer to each question.'],
  wheel:         ['Score the most points, whatever the wheel lands on.', 'Tap your answer to each question.'],
  board:         ['Be first round the board to the finish.', 'Roll for your side, then answer the square’s question.'],
  dice:          ['Score the most points. The dice set the multiplier.', 'Tap your answer to each question.'],
  knockout:      ['Be the last player with a life left.', 'Tap your answer. A wrong one costs a life.'],
  punchline:     ['Write the reply that wins the most votes.', 'Type your reply, then vote for your favourite.'],
  cards:         ['Finish the prompt with the funniest card.', 'Pick a card from your hand, then vote.'],
  tracks:        ['Persuade the Driver to spare your track.', 'Choose one of three cards each time.'],
  bluff:         ['Catch the one player who never saw the prompt.', 'Write your answer, then vote for the bluff.'],
  bloodmoon:     ['Find the vampires before they outnumber the village.', 'Open your private brief and choose in secret.'],
  potato:        ['Don’t be holding the potato when time runs out.', 'Answer correctly to pass it on.'],
  quizrace:      ['Cross the finish line first.', 'Answer fast. Correct answers speed you up.'],
  showdown:      ['Win the most rounds as a team.', 'Everyone answers. Your team’s average counts.'],
  samepage:      ['Match as many other players’ answers as you can.', 'Type the answer you think the others will give.'],
  spotlight:     ['Score in the spotlight, with help from your expert.', 'The expert advises. The contestant decides.'],
  brain:         ['Climb the ladder without losing both lives.', 'Solve each puzzle and tap your answer.'],
  topanswers:    ['Predict the room’s most popular choice.', 'Pick your favourite, then predict the winner.'],
  rare:          ['Give a correct answer few people thought of.', 'Type one answer to each question.'],
  soclose:       ['Get closest to the real number.', 'Scroll to your best estimate and lock it in.'],
  wayoff:        ['Don’t be furthest from the answer.', 'Scroll to your best guess each round.'],
  catchup:       ['Beat the other side’s score against the clock.', 'Answer for your side as fast as you can.'],
  shade:         ['Find the secret colour from one-word clues.', 'Tap the square you think it is.'],
  dontlook:      ['Get your guesser to say the word.', 'Tap Correct or Pass for your team.'],
  sketch:        ['Guess the drawing before anyone else.', 'The artist draws. Everyone else types guesses.'],
  moreless:      ['Call each comparison right.', 'Pick one of the two answers.'],
  gridgambit:    ['Score the most before the board runs out.', 'On your turn, choose a square and answer.'],
  debate:        ['Win the room over to your side.', 'Speakers speak. Everyone else votes.'],
  bank:          ['Reach the target before anyone else.', 'On your turn, call Higher or Lower, or bank.'],
  relicriot:     ['Be the last hero standing.', 'Play cards from your hand on your turn.'],
  colourcircuit: ['Empty your hand first.', 'Match the centre card, or draw.'],
});

/** How long each intro layout lasts. show-sting.css runs to the same clock. */
export const INTRO_CARDS_MS = 5200;
export const INTRO_STRIP_MS = 5400;

/**
 * 'cards': three full-screen cards, used only while no clock is running, so
 * nothing timed is ever covered. 'strip': the usual 1.6 second title card,
 * then the two lines as a small pill on the top edge, clear of the stage,
 * when a deadline is already counting or a turn is already open.
 * Undefined: title card only.
 */
export function introLayout(s) {
  if (!s || !Object.hasOwn(introLines, s.mode)) return undefined;
  const clockRunning = (s.ends > 0 && !s.pausedAt) || ['race-countdown', 'race', 'party-potato'].includes(s.phase);
  // Bank and the card tables play many turns inside one phase, so the table
  // must be in view the moment the first player is asked to choose.
  const playInsidePhase = ['bank', 'relicriot', 'colourcircuit'].includes(s.mode);
  return clockRunning || playInsidePhase ? 'strip' : 'cards';
}

/** Which sting (if any) the change from `previousKey` to state `s` deserves. */
export function stingFor(previousKey, s, host) {
  if (!host || !previousKey || !s) return null;
  const [code, game, index, phase] = previousKey.split('/');
  if (code !== s.code || Number(game) !== s.game) return null;
  if (['lobby', 'waiting'].includes(phase) && !['lobby', 'waiting', 'finished'].includes(s.phase)) return 'title';
  if (s.mode !== 'knockout' && s.total > 1 && s.index === s.total - 1 && Number(index) !== s.index && roundPhases.includes(s.phase)) return 'final';
  return null;
}

const escape = value => String(value).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);

export function stingView(kind, mode, finalLabel = 'Final round', layout) {
  const { lines, strap } = launcherCopy(mode);
  const title = kind === 'title' ? lines : finalLabel.split(' ');
  const intro = kind === 'title' && layout && Object.hasOwn(introLines, mode) ? introLines[mode] : null;
  const card = (step, kicker, line) => `<div class="sting-card intro-card" data-step="${step}"><span class="sting-kicker">${kicker}</span>
      <span class="intro-line">${escape(line)}</span></div>`;
  return `<div class="show-sting" data-kind="${kind}" data-mode="${mode}"${intro ? ` data-layout="${layout}"` : ''} style="${identityVariables(mode)}" aria-hidden="true">
    <i class="sting-bar"></i><i class="sting-bar"></i><i class="sting-bar"></i>
    <div class="sting-card"${intro ? ' data-step="1"' : ''}><span class="sting-kicker">${kind === 'title' ? 'Now playing' : 'Last one'}</span>
      <span class="sting-title">${title.map(line => `<span>${escape(line)}</span>`).join('')}</span>
      ${kind === 'title' ? `<span class="sting-strap">${escape(strap)}</span>` : ''}</div>${intro ? `
    ${card(2, 'The aim', intro[0])}${card(3, 'On your phone', intro[1])}
    <span class="intro-pips"><i></i><i></i><i></i></span><span class="intro-skip">Any button skips</span>` : ''}</div>`;
}

let current;

function endCurrent() {
  if (!current) return;
  const { sting, timer, skip } = current;
  current = undefined;
  clearTimeout(timer);
  document.removeEventListener('keydown', skip, true);
  document.removeEventListener('pointerdown', skip, true);
  sting.remove();
}

/**
 * Called when the TV reaches a new phase without a sting of its own. A full
 * intro steps aside the moment the game moves on (so the captain's next tap
 * is never waited on); the small strip is clear of the stage and may finish,
 * unless the game itself is over or has gone back to the lobby.
 */
export function settleSting(s) {
  if (!current) return;
  const left = !s || s.code !== current.code || s.game !== current.game || ['lobby', 'waiting', 'finished'].includes(s.phase);
  const moved = s && (s.phase !== current.phase || s.index !== current.index);
  // The strip belongs to the opening prompt: a reveal or leaderboard retires it.
  const stripMayStay = current.layout === 'strip' && s?.index === current.index && ['prompt', 'stage'].includes(phaseKind(s.phase));
  if (left || (moved && !stripMayStay)) endCurrent();
}

/** Play a sting once per game; returns true when one starts. */
export function playSting(kind, s, { reducedMotion, onStart } = {}) {
  if (!kind || reducedMotion) return false;
  const key = `${s.code}/${s.game}/${kind}`;
  if (played.has(key)) return false;
  played.add(key);
  endCurrent();
  document.querySelector('.show-sting')?.remove();
  const holder = document.createElement('div');
  const finalLabel = ['question', 'ready'].includes(s.phase) && s.mode !== 'board' ? 'Final question' : 'Final round';
  const layout = kind === 'title' ? introLayout(s) : undefined;
  holder.innerHTML = stingView(kind, s.mode, finalLabel, layout);
  const sting = holder.firstElementChild;
  document.body.append(sting);
  // The TV host skips with any remote button, key, click or tap. The input is
  // not swallowed: the control underneath still receives it.
  const skip = () => endCurrent();
  sting.addEventListener('animationend', event => {
    if (event.target !== sting) return;
    if (current?.sting === sting) endCurrent(); else sting.remove();
  });
  const life = kind !== 'title' ? 1600 : layout === 'cards' ? INTRO_CARDS_MS + 300 : layout === 'strip' ? INTRO_STRIP_MS + 300 : 2000;
  current = { sting, skip, layout, code:s.code, game:s.game, phase:s.phase, index:s.index, timer:setTimeout(() => endCurrent(), life) };
  document.addEventListener('keydown', skip, true);
  document.addEventListener('pointerdown', skip, true);
  onStart?.();
  return true;
}
