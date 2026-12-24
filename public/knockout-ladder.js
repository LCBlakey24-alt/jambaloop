// Knockout's hearts (owner, 23 December 2026). When a question closes, the TV shows everyone who was still in,
// standing under their three pixel hearts. After a held breath one heart shatters for each wrong answer, and
// anyone on their last heart gets an X and a KO jingle. Phones break their own heart at the same moment.
// The answers come on the next page. This view never sees one: the server has not sent it yet.
import { avatarView } from './party-views.js';
import { setMood } from './mascot-life.js';
import { ownMood } from './player-face.js';
import { prefersReducedMotion } from './motion.js';

// 7×6 pixel heart.
const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
const pixels = HEART.flatMap((row, y) => [...row].flatMap((cell, x) => cell === 'X' ? [[x, y]] : []));
// Fixed scatter per pixel so every shatter looks the same on every screen.
const scatter = pixels.map(([x, y], i) => {
  const angle = Math.atan2(y - 2.5, x - 3) + (i % 3 - 1) * .5;
  const reach = 22 + (i * 37 % 19);
  return [Math.round(Math.cos(angle) * reach), Math.round(Math.sin(angle) * reach - 10), (i * 53 % 160) - 80];
});

function pixelHeart(state) {
  const rects = pixels.map(([x, y], i) => {
    const [dx, dy, spin] = scatter[i];
    const shine = x === 1 && y === 1;
    return `<rect x="${x}" y="${y}" width="1" height="1" style="--dx:${dx}px;--dy:${dy}px;--spin:${spin}deg"${shine ? ' class="shine"' : ''}/>`;
  }).join('');
  return `<svg class="pixel-heart" data-heart="${state}" viewBox="0 0 7 6" aria-hidden="true" focusable="false" shape-rendering="crispEdges">${rects}</svg>`;
}

function hearts(row) {
  // A heart lost this round is drawn full and shatters on cue.
  return `<span class="ko-hearts" role="img" aria-label="${row.lives} ${row.lives === 1 ? 'life' : 'lives'} left">${[0, 1, 2]
    .map(i => pixelHeart(i < row.lives ? 'full' : row.lost && i === row.lives ? 'breaking' : 'empty')).join('')}</span>`;
}

/**
 * The scene's beats, in milliseconds, for the TV, the phones and the server alike: a held breath, the hearts breaking
 * one after another (faster when many go at once), a pause before anyone is knocked out, then time to read the result.
 */
export function heartsBeats(lost = 0, out = 0) {
  const hold = 2800, each = lost > 1 ? Math.min(480, 3000 / (lost - 1)) : 0;
  const broken = lost ? hold + (lost - 1) * each + 760 : hold;
  const ko = broken + 700, told = out ? ko + 300 : broken;
  return { hold, each, ko, told, total: Math.round(told + (out ? 4700 : 3800)) };
}

/** What the hearts say once they have settled. */
export function heartsVerdict(state) {
  const {players = [], lostCount = 0, outNowCount = 0} = state.hearts ?? {};
  if (state.knockoutNote === 'spared') return 'That was everyone, so nobody goes out!';
  if (state.knockoutNote === 'noguess') return 'Nobody guessed. Play it again!';
  if (outNowCount) return outNowCount === 1 ? `${players.find(row => row.outNow)?.name ?? 'One player'} is knocked out!` : `${outNowCount} players are knocked out!`;
  if (lostCount) return lostCount === 1 ? `${players.find(row => row.lost)?.name ?? 'One player'} loses a heart` : `${lostCount} hearts broken`;
  return 'Every heart is safe!';
}

/** The TV's hearts scene, between the question and its answers. */
export function heartsShow(state, {escape, footer = ''}) {
  const board = state.hearts;
  if (!board) return '';
  const count = board.players.length;
  const rows = count <= 8 ? 1 : count <= 16 ? 2 : 3;
  return `<section class="game-panel hearts-show" data-rows="${rows}" style="--across:${Math.max(1, Math.ceil(count / rows))};--rows:${rows}">
    <h1 role="status"><span class="hearts-hold" aria-hidden="true">Whose heart will break?</span><span class="hearts-told">${escape(heartsVerdict(state))}</span></h1>
    <ul class="hearts-line">${board.players.map(row => `<li data-player="${escape(row.id)}"${row.lost ? ' data-lost' : ''}${row.outNow ? ' data-out-now' : ''}>
      <span class="ko-name">${escape(row.name)}</span>${hearts(row)}${row.freeMiss ? '<small class="hearts-free">Away: no heart lost</small>' : ''}
      <span class="ko-face">${avatarView(row, escape, row.lost ? 'sad' : board.players.some(other => other.lost) ? '' : 'happy')}<i class="ko-x" aria-hidden="true"></i></span></li>`).join('')}</ul>
    ${board.more ? `<p class="hearts-more">and ${board.more} more still safe</p>` : ''}
    <div class="round-footer">${footer}</div></section>`;
}

/** A phone's own hearts during that scene. */
export function heartsPhone(state, {footer = ''}) {
  const lives = state.player?.lives ?? 0;
  const [verdict, detail] = state.knockedOut ? ['You’re knocked out!', 'Stay and see who wins.']
    : state.lostLife ? ['You lost a heart', `${lives} ${lives === 1 ? 'heart' : 'hearts'} left`]
    : state.freeMiss ? ['No heart lost', 'Your phone was away, so that one is free. Next time it counts.']
    : !lives ? ['Watch the TV', 'You’re out of hearts, but see who’s next.'] : ['You’re safe!', `${lives} ${lives === 1 ? 'heart' : 'hearts'} left`];
  return `<section class="game-panel hearts-phone" data-went="${state.lostLife ? 'lost' : lives ? 'safe' : 'out'}">${ownMood(state.player, state.lostLife ? 'sad' : lives ? 'happy' : '')}${phoneHearts(state)}
    <h1 role="status"><span class="hearts-hold" aria-hidden="true">Is your heart safe?</span><span class="hearts-told">${verdict}</span></h1>
    <p class="hearts-told">${detail}</p>${footer}</section>`;
}

/**
 * Hold the scene for a breath, then break the hearts. Both the TV and the phones run on this clock.
 * Any later redraw shows the result at once, and so does a screen that asks for less motion.
 */
export function playHearts(root, state, {enter, onHold, onHit, onKo, onSafe}) {
  const panel = root.querySelector('.hearts-show, .hearts-phone');
  if (!panel || !enter || state.phase !== 'hearts' || prefersReducedMotion()) return;
  const at = (ms, step) => setTimeout(() => { if (panel.isConnected) step(); }, ms);
  panel.dataset.stage = 'hold';
  onHold?.();
  if (panel.classList.contains('hearts-phone')) {
    const own = panel.querySelector('.own-mood img'), mood = own?.dataset.mood;
    setMood(own);
    at(heartsBeats().hold, () => { panel.dataset.stage = 'told'; setMood(own, mood); shatterPhoneHeart(root, state); });
    return;
  }
  const hits = [...panel.querySelectorAll('li[data-lost]')], outs = hits.filter(row => row.hasAttribute('data-out-now'));
  const beats = heartsBeats(hits.length, outs.length);
  // Nobody's face gives it away before their heart goes.
  const faces = new Map([...panel.querySelectorAll('li img.player-avatar')].map(image => [image, image.dataset.mood]));
  for (const image of faces.keys()) setMood(image);
  hits.forEach((row, i) => at(beats.hold + i * beats.each, () => {
    const heart = row.querySelector('[data-heart="breaking"]');
    heart?.classList.add('is-shattering');
    row.classList.add('is-hit');
    setMood(row.querySelector('img.player-avatar'), 'sad');
    onHit?.(i);
    at(760, () => { heart?.setAttribute('data-heart', 'empty'); heart?.classList.remove('is-shattering'); });
  }));
  if (outs.length) at(beats.ko, () => { outs.forEach(row => row.classList.add('is-ko')); onKo?.(); });
  at(beats.told, () => { panel.dataset.stage = 'told'; for (const [image, mood] of faces) setMood(image, mood); if (!hits.length) onSafe?.(); });
}

/** Your pixel hearts on your phone during Knockout. */
export function phoneHearts(state) {
  const lives = state.player?.lives ?? 0;
  // Only the hearts scene breaks one; on the pages after it, it is simply gone.
  const lost = Boolean(state.lostLife) && state.phase === 'hearts';
  return `<span class="ko-hearts ko-phone-hearts" aria-hidden="true">${[0, 1, 2]
    .map(i => pixelHeart(i < lives ? 'full' : lost && i === lives ? 'breaking' : 'empty')).join('')}</span>`;
}

/** Break your own heart on your phone (after the reveal beat), with a buzz. */
function shatterPhoneHeart(root, state) {
  if (!state.lostLife || prefersReducedMotion()) return;
  const heart = root.querySelector('.ko-phone-hearts [data-heart="breaking"]');
  if (!heart) return;
  heart.classList.add('is-shattering');
  // Browsers only allow a buzz after the player has touched the page.
  if (navigator.userActivation?.hasBeenActive) try { navigator.vibrate?.(state.knockedOut ? [90, 60, 90, 60, 260] : [70, 40, 120]); } catch {}
  setTimeout(() => { heart.setAttribute('data-heart', 'empty'); heart.classList.remove('is-shattering'); }, 760);
}
