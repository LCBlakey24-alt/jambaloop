// This renderer loads on request. Its only inputs are the public Game Night
// podium, the names of the most recent shows and artwork shipped with the site.
import { assetUrl } from './asset-url.js';
import { modes } from './game-config.js';

const gold = '#ffdc75', mint = '#62ffe3', lavender = '#cec4ff';
const colours = [gold, mint, lavender, '#ff869b'];
const count = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

// Keep equal placings together, regardless of table size. No alphabetical
// tie-break and no broken ties at the bottom of the poster.
export function posterData(night) {
  const people = night.recap.participants;
  const podium = [];
  for (const rank of [1, 2, 3]) {
    const group = people.filter(p => p.rank === rank && p.stars > 0);
    if (!group.length) continue;
    const { stars, wins } = group[0];
    podium.push({
      rank, shared: group.length > 1,
      name: group.length > 2 ? `${group.length} players tied` : group.map(p => p.name).join(' & '),
      detail: `${count(stars, 'star')} · ${count(wins, 'win')}${group.length > 1 ? ' each' : ''}`,
    });
  }
  if (podium[0]?.rank !== 1) throw new Error('No scored podium yet');
  // Never construct a URL from room text. Unknown or retired modes are
  // represented by a plain caption and no image request.
  const games = night.results.slice(-3).map(({mode}) => {
    const entry = modes.find(([id]) => id === mode);
    return entry ? { title: entry[1], cover: assetUrl(`/covers/${entry[0]}-small.webp`) } : { title: 'Game' };
  });
  const total = night.recap.completed ?? night.results.length;
  return {
    podium, games,
    played: (night.recap.completedIsLowerBound ? 'At least ' : '') + count(total, 'game'),
    recent: night.recap.completedIsLowerBound || total > games.length,
  };
}

async function image(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

function card(ctx, x, y, width, height, radius) {
  // Older TV browsers can still draw the card with square corners.
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, width, height, radius);
  else ctx.rect(x, y, width, height);
}

function background(ctx) {
  const glow = ctx.createRadialGradient(540, 390, 0, 540, 390, 800);
  glow.addColorStop(0, '#7941cb');
  glow.addColorStop(.55, '#2b2062');
  glow.addColorStop(1, '#101226');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.save();
  ctx.translate(540, 390);
  for (let i = 0; i < 24; i++) {
    ctx.rotate(Math.PI / 12);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-66, -830);
    ctx.lineTo(66, -830);
    ctx.fillStyle = '#ffffff08';
    ctx.fill();
  }
  ctx.restore();
  // Side ribbons and gold inlay leave the score and artwork unobstructed.
  for (const side of [1, -1]) {
    ctx.save();
    if (side < 0) { ctx.translate(1080, 0); ctx.scale(-1, 1); }
    for (let i = 0; i < 24; i++) {
      ctx.save();
      ctx.translate(45 + (i * 139 % 165), 54 + (i * 241 % 338));
      ctx.rotate(i * .72);
      ctx.fillStyle = colours[(i + side + 1) % colours.length];
      ctx.fillRect(0, 0, 9, 17 + i % 12);
      ctx.restore();
    }
    ctx.restore();
  }
  card(ctx, 20, 20, 1040, 1310, 62);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffdc7590';
  ctx.stroke();
}

// Original flat enamel cup. The geometry is fixed and can be repeated without IDs.
export const nightCup = `<svg class="night-cup" viewBox="0 0 72 72" aria-hidden="true" focusable="false">
  <g stroke="#291847" stroke-width="2.5" stroke-linejoin="round">
    <path fill="#ee9b26" fill-rule="evenodd" d="M20 14H5Q5 38 25 38L23 32Q13 32 12 20H21ZM52 14H67Q67 38 47 38L49 32Q59 32 60 20H51Z"/>
    <path fill="#ef9e24" d="M32 40Q34 52 24 54V59H48V54Q38 52 40 40Z"/>
    <path fill="#ffcf50" d="M17 12H55C55 54 17 54 17 12Z"/>
    <path fill="#ef9922" stroke="none" d="M48 14H53C53 37 42 43 34 42Q47 37 48 14Z"/>
    <path fill="#fff3ac" stroke="none" d="M20 14H26Q25 28 31 37Q21 33 20 14Z"/>
    <rect x="14" y="8" width="44" height="7" rx="3" fill="#ffe582"/>
    <path fill="#7e54e9" d="M20 57H52L55 66H17Z"/>
    <path fill="#34224f" stroke="none" d="M36 17L39 23L46 24L41 29L42 36L36 33L30 36L31 29L26 24L33 23Z"/>
    <path stroke="#65f3db" stroke-linecap="round" d="M26 62H46"/>
  </g>
</svg>`;

export async function makePoster(night) {
  const { podium, games, played, recent } = posterData(night);
  const [leader, ...runners] = podium;
  const cup = nightCup.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" ');
  const [logo, trophy, covers] = await Promise.all([
    image(assetUrl('/branding/jambaloop-logo-white.webp')),
    image(assetUrl('/branding/champion.webp')).catch(() => image('data:image/svg+xml,' + encodeURIComponent(cup))),
    Promise.all(games.map(g => g.cover && image(g.cover).catch(() => null))),
    document.fonts.load('700 36px "House Sans"').catch(() => {}),
    document.fonts.load('700 92px "Club Classic"').catch(() => {}),
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  background(ctx);
  const label = (text, x, y, max, size, ink, align = 'center') => {
    ctx.fillStyle = ink;
    ctx.textAlign = align;
    ctx.font = `700 ${size}px "${size > 48 ? 'Club Classic' : 'House Sans'}", sans-serif`;
    ctx.fillText(text, x, y, max);
  };
  ctx.drawImage(logo, 300, 66, 480, 480 * logo.naturalHeight / logo.naturalWidth);
  label('GAME NIGHT', 540, 225, 640, 56, '#ffffff');
  ctx.drawImage(trophy, 416, 246, 248, 248);
  label(leader.shared ? 'JOINT FIRST' : 'FIRST PLACE', 540, 538, 800, 32, gold);
  label(leader.name, 540, 640, 924, 98, '#ffffff');
  label(leader.detail, 540, 710, 850, 44, gold);
  runners.forEach(({rank, name, detail}, i) => {
    const y = runners.length === 1 ? 837 : 790 + i * 100;
    ctx.fillStyle = '#101226c9';
    card(ctx, 80, y - 51, 920, 84, 26);
    ctx.fill();
    label('#' + rank, 150, y + 5, 90, 40, colours[rank - 1]);
    label(name, 212, y + 5, 435, 39, '#ffffff', 'left');
    label(detail, 954, y + 3, 280, 29, colours[rank - 1], 'right');
  });
  const start = runners.length ? 1018 : 904;
  label(played.toUpperCase() + (recent ? '   /   LATEST ' + games.length : '   /   THE LINEUP'), 540, start, 870, 30, mint);
  games.forEach(({title}, i) => {
    const x = 540 + 320 * (i - (games.length - 1) / 2);
    const size = runners.length ? 170 : 227;
    ctx.save();
    card(ctx, x - size / 2, start + 28, size, size, 29);
    ctx.clip();
    ctx.fillStyle = '#392868';
    ctx.fill();
    if (covers[i]) ctx.drawImage(covers[i], x - size / 2, start + 28, size, size);
    else label(String(i + 1), x, start + size / 2 + 60, 120, 78, lavender);
    ctx.restore();
    label(title, x, start + size + 77, 287, 31, '#ffffff');
  });

  // A data URL stays inside this dialog. No room URL, object-URL lifetime,
  // upload, photo, player key or background download.
  const poster = await image(canvas.toDataURL('image/png'));
  poster.alt = 'Game Night. ' + podium.map(p => `Place ${p.rank}, ${p.name}, ${p.detail}.`).join(' ') +
    ' ' + played + '. ' + (recent ? 'Latest games. ' : '') + games.map(g => g.title).join(', ');
  return poster;
}
