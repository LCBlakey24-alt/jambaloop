// Refresh the card-table SVGs and WebP derivatives offline with ImageMagick.
// The painted game sets, move prints and hero WebPs are the source for smaller exports.
import {mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../',import.meta.url));
const art = root + 'public/card-table/';
mkdirSync(art,{recursive:true});
const path = (d,fill,extra='') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const circle = (x,y,r,fill,extra='') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const line = (d,stroke,width=3) => path(d,'none',`stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`);
// Older clients may still request these original vector portraits by URL.
const eyes = (colour='#292238') => circle(68,68,3,colour)+circle(90,68,3,colour)+line('M73 81q7 5 14-1',colour,2.5);
const heroes = {
  lantern: `<ellipse cx="80" cy="143" rx="48" ry="10" fill="#141823" opacity=".5"/>${path('M43 132 48 87 80 64 112 91 119 135Z','#437b75')}${path('M49 89 32 60 55 25 83 15 111 37 121 77 103 95Z','#2b514e')}${path('M48 63Q55 37 81 36T107 71L95 88H59Z','#dfb193')}${eyes()}${path('M51 93 76 109 110 88 106 121 58 125Z','#a9c9a1')}${line('M79 109 76 132','#345851',4)}${path('M55 136v11h23v-12M88 135v12h25l-6-12Z','#2a3542')}${line('M109 101q15 5 21 18','#e5b896',9)}<rect x="115" y="106" width="27" height="31" rx="6" fill="#f0bc69" stroke="#795e47" stroke-width="3"/><rect x="121" y="112" width="15" height="19" rx="3" fill="#fff2af"/>${line('M122 106v-6q7-8 13 0v6','#bf9562',3)}${path('M50 42q4-14 15-17l-6 21Z','#84a785')}`,
  brass: `<ellipse cx="80" cy="143" rx="48" ry="10" fill="#141823" opacity=".5"/><rect x="48" y="81" width="65" height="56" rx="18" fill="#bb9d62" stroke="#695f49" stroke-width="3"/><rect x="43" y="34" width="73" height="56" rx="18" fill="#d2b77d" stroke="#736249" stroke-width="4"/><rect x="51" y="42" width="57" height="38" rx="12" fill="#3c5c56"/>${circle(67,59,7,'#b0ead7')}${circle(94,59,7,'#b0ead7')}${line('M69 74h23','#b0ead7',3)}${line('M80 34V21','#a9b568',5)}${path('M80 27Q51 24 64 10q17 0 16 17M80 25q-1-23 20-20 6 18-20 20','#9bc79c')}${path('M48 97 29 114 37 124 55 111M113 97l19 16-6 13-19-15','#a58f59')}${circle(35,120,8,'#d9c18e')}${circle(129,120,8,'#d9c18e')}<rect x="60" y="95" width="41" height="31" rx="10" fill="#5a7d66"/>${path('M79 118v-15m0 10q-18-4-9-15 11 2 9 15m0-5q4-17 16-9-3 12-16 9','#bde3a6')}${path('M54 134v13h21v-13M88 134v13h22v-13','#655d49')}${circle(51,55,3,'#edd9aa')}${circle(110,55,3,'#edd9aa')}`,
  cloud: `<ellipse cx="80" cy="143" rx="48" ry="10" fill="#141823" opacity=".5"/>${path('M43 132q3-52 38-50t40 51Z','#729bbb')}${path('M44 110q33 18 75-2l3 23q-49 19-83 0Z','#dae7ed')}${circle(79,67,29,'#c28f79')}${circle(51,46,18,'#f1edf1')}${circle(68,34,24,'#faf6f0')}${circle(94,35,21,'#d7e3ed')}${circle(111,49,18,'#eff3f3')}${path('M56 49q18 14 51 0l-3 12-47 1Z','#d7e3ed')}${eyes()}${path('M56 138v9h22v-12M91 137v10h21l-3-11Z','#4b5879')}${line('M113 101 132 120','#cb9b83',9)}${line('M137 142V54q0-18-14-15t-8 17','#d6bd7f',5)}${circle(120,48,5,'#eff4cd')}${path('M34 92q-6-9-17-2 0 12 15 10M30 117q-10-11-19-1 4 12 18 11','#dae7ed')}`,
  spore: `<ellipse cx="80" cy="143" rx="48" ry="10" fill="#141823" opacity=".5"/>${path('M48 136q-7-44 31-53t39 52Z','#5e596d')}${path('M57 89 91 91 105 128 54 128Z','#b77aa2')}${path('M58 54 101 54 109 86q-27 24-57-1Z','#d2bd9c')}${eyes()}${path('M23 60Q28 11 78 12t60 48q-53 27-115 0Z','#b25f8d')}${path('M25 58q55 22 111 0l3 8q-57 26-118-1Z','#e4bdd0')}${circle(59,32,10,'#e5c3bf')}${circle(101,34,13,'#e5c3bf')}${circle(37,50,6,'#e5c3bf')}${circle(121,53,6,'#e5c3bf')}${line('M52 93 111 123','#dbca91',6)}<rect x="86" y="111" width="40" height="27" rx="6" fill="#9d8457" stroke="#d6bc83" stroke-width="2"/>${path('m88 114 18 12 18-12','#c6ad75')}${path('M51 134v12h25v-13M89 135v11h24l-2-12Z','#78b8b3')}${line('M45 104 31 121','#d2bd9c',9)}`,
};
const backdrops = {lantern:'#385d5a',brass:'#49644b',cloud:'#435574',spore:'#674463'};
const portrait = id => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><defs><radialGradient id="${id}-glow"><stop stop-color="${backdrops[id]}"/><stop offset="1" stop-color="#211f31"/></radialGradient></defs><circle cx="80" cy="80" r="77" fill="url(#${id}-glow)" stroke="#ded1b5" stroke-opacity=".4" stroke-width="2"/>${heroes[id]}${line('M24 28l3-5m104 106 4 4','#e8d8b5',2)}</svg>\n`;
for (const id of Object.keys(heroes)) writeFileSync(art+id+'.svg',portrait(id));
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
