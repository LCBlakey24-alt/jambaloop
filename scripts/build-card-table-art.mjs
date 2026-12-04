// Refresh the card-table SVGs and WebP derivatives offline with ImageMagick.
// The painted game sets, move prints and hero WebPs are the source for smaller exports.
import {mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {writeRelicPortraits} from './relic-portraits.mjs';

const root = fileURLToPath(new URL('../',import.meta.url));
const art = root + 'public/card-table/';
mkdirSync(art,{recursive:true});
const path = (d,fill,extra='') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const circle = (x,y,r,fill,extra='') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const line = (d,stroke,width=3) => path(d,'none',`stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`);
writeRelicPortraits(art);
const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 180"><rect x="10" y="10" width="120" height="160" rx="16" fill="#332839" stroke="#dabb7e" stroke-width="3"/>${path('M70 34 83 72 111 88 83 103 70 143 57 103 29 88 57 72Z','#e4c38b')}${circle(70,88,12,'#403345')}${line('M29 25h25m34 129h23','#acaa85',2)}</svg>\n`;
writeFileSync(art+'arena-mark.svg',mark);
const arena = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><defs><radialGradient id="glow"><stop stop-color="#554252"/><stop offset="1" stop-color="#191b29"/></radialGradient></defs><rect width="1600" height="900" fill="url(#glow)"/>${Array.from({length:14},(_,i)=>line(`M${i*130-40} 0q-50 300 0 900`,'#293631',18)).join('')}<ellipse cx="800" cy="510" rx="620" ry="272" fill="#403947" stroke="#ac9d7a" stroke-width="7"/><ellipse cx="800" cy="510" rx="565" ry="225" fill="#302d40" stroke="#d3bf8b" stroke-opacity=".4" stroke-width="2"/>${Array.from({length:15},(_,i)=>circle(50+(i*107)%1530,70+(i*177)%760,3+(i%3),'#dacb91','opacity=".5"')).join('')}${path('M0 775q120-145 265 0 165-130 334 15 153-105 318 0 159-138 353-9 191-106 330-10v130H0Z','#273c36')}</svg>\n`;
writeFileSync(art+'arena.svg',arena);
const circuitSet = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><defs><radialGradient id="glow"><stop stop-color="#316f79"/><stop offset="1" stop-color="#091d2b"/></radialGradient></defs><rect width="1600" height="900" fill="url(#glow)"/>${Array.from({length:11},(_,i)=>line(`M0 ${i*100}h${240+i*50}l70 70h1600`,'#64bfb1',2)).join('')}<ellipse cx="800" cy="450" rx="630" ry="310" fill="#102e3d" stroke="#78cbbb" stroke-width="7"/><ellipse cx="800" cy="450" rx="590" ry="275" fill="none" stroke="#e5be83" stroke-opacity=".35" stroke-width="2"/>${circle(240,450,30,'#ff998e')}${path('m800 120 28 28-28 28-28-28Z','#ffd477')}${path('m1350 420 32 58h-64Z','#79e4ce')}<rect x="775" y="710" width="48" height="48" rx="5" fill="#c9adff"/></svg>\n`;
writeFileSync(art+'circuit-table.svg',circuitSet);

function convert(input, args, output) {
  execFileSync('convert', [input, ...args, output]);
}

const modes = ['relicriot', 'colourcircuit'];
for (const mode of modes) {
  const master = root + 'scripts/card-table-art/masters/' + mode + '.webp';
  for (const [suffix, size, targetBytes] of [['', 800, 82000], ['-small', 360, 22500]]) {
    convert(master, [
      '-filter', 'Lanczos', '-resize', `${size}x${size}`, '-strip', '-define', 'webp:method=6',
      '-define', `webp:target-size=${targetBytes}`, '-define', 'webp:pass=6', '-quality', '80'
    ], root + 'public/covers/' + mode + suffix + '.webp');
  }
  // Each crop follows a landmark in the play set, away from the TV's readout.
  const crop = mode === 'relicriot' ? '740x740+0+35' : '740x740+700+35';
  convert(root + 'public/live-art/' + mode + '-set.webp', [
    '-gravity', 'NorthWest', '-crop', crop, '+repage', '-filter', 'Lanczos', '-resize', '400x400',
    '-strip', '-define', 'webp:method=6', '-quality', '76'
  ], root + 'public/live-art/phone/' + mode + '.webp');
}

function thumbnail(stem, size) {
  convert(art + stem + '.webp', [
    '-resize', size, '-strip', '-define', 'webp:method=6', '-quality', '76'
  ], art + stem + '-small.webp');
}

const heroes = ['lantern', 'brass', 'cloud', 'spore'];
for (const hero of heroes) {
  thumbnail(hero, '144x144');
  thumbnail('hero-poses/' + hero + '-cast', '144x144');
}
for (const move of [...heroes, 'jab', 'ward', 'mend', 'idea', 'rattle']) {
  thumbnail('relic-moves/' + move, '256x192');
}

console.log('Refreshed card-table vector assets, shelf covers, phone backgrounds and Moonmoss thumbnails.');
