// Pack the five four-panel original illustrations, in Classic roster order.
// Example: node scripts/pack-wrestler-art.mjs sheet-1.png ... sheet-5.png
import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {ROSTER} from '../public/slam-deck-roster.js';
const sheets = process.argv.slice(2);
if (sheets.length * 4 !== ROSTER.length) throw Error('Supply one 2 x 2 sheet for every four wrestlers');
const out = 'public/ink/turnbuckle';
mkdirSync(out, {recursive:true});
for (const [n, sheet] of sheets.entries()) {
  const size = execFileSync('magick', ['identify', '-format', '%wx%h', sheet], {encoding:'utf8'});
  if (size !== '1254x1254') throw Error('Expected a 1254px square atlas');
  for (let panel = 0; panel < 4; panel++) {
    const id = ROSTER[n * 4 + panel].id;
    const x = panel % 2 * 627 + 5, y = Math.floor(panel / 2) * 627 + 5;
    for (const [size, suffix] of [[512,''],[224,'-small']]) execFileSync('magick', [sheet, '-crop', '617x617+'+x+'+'+y, '+repage', '-strip', '-resize', size+'x'+size,
      '-quality', '84', out+'/'+id+suffix+'.webp']);
  }
}
