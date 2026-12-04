// Original Moonmoss character cels. The same figure, clothing and props are drawn
// in a resting pose and at the key frame of that hero's signature move.
import {mkdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const ink = '#30293b';
const line = (d, colour, w = 1.8) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const path = (d, colour, edge = ink, w = 2.6) =>
  `<path d="${d}" fill="${colour}" stroke="${edge}" stroke-width="${w}" stroke-linejoin="round"/>`;
const shape = (d, colour) => `<path d="${d}" fill="${colour}"/>`;
const dot = (x, y, r, colour) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${colour}"/>`;
const group = (transform, cel) => transform ? `<g transform="${transform}">${cel}</g>` : cel;
const metal = 'url(#brass)';
const leaf = 'url(#leaf)';
const cream = '#fff0c4';

function face({skin, cheek, brows, smile, focus}) {
  const dx = focus ? 2 : 0;
  return [
    path('M51 53Q57 33 78 33Q105 33 109 53L104 72Q99 90 79 92Q58 90 53 77Z', skin),
    shape('M54 61Q57 80 71 85Q84 91 98 81Q90 95 74 90Q59 87 54 73Z', cheek),
    line(brows[0], '#684343', 2.8), line(brows[1], '#684343', 2.8),
    group(`translate(${dx} 0)`,
      '<ellipse cx="69" cy="63" rx="3.3" ry="4" fill="#322a37"/><ellipse cx="92" cy="62" rx="3.3" ry="4" fill="#322a37"/>' +
      dot(70, 61.6, 1, '#fff7d7') + dot(93, 60.6, 1, '#fff7d7')),
    line('M80 68l-2 4 4 1', cheek, 1.9), line(smile, '#694044', 2.5),
    dot(61, 73, 1.2, cheek), dot(65, 74, 1.1, cheek), dot(98, 71, 1.3, cheek),
  ].join('');
}

function boots(left, right, colour) {
  return group(left, path('M49 127l21 1 2 13-5 4-25-1q-4-5 6-8Z', colour) +
    line('M43 142l23 1', '#a09884', 1.6)) +
    group(right, path('M87 128l20-3 4 11q10 3 7 8l-24 2-5-5Z', colour) +
    line('M97 143l18-2', '#a09884', 1.6));
}

function lamp() {
  return line('M-7 0v-7q6-11 13-1l1 8', '#d9aa61', 3) +
    path('m-13 1 6-5H7l7 6-3 23-8 4-12-3Z', metal, '#513b36', 2.4) +
    path('m-8 3 8-2 9 3-3 15-5 4-7-3Z', '#ffe8a0', '#ae7948', 1.4) +
    shape('M0 21q-8-3-3-11 1 3 3 2 4-5 2-9 9 10 1 18Z', '#fffbe2') +
    line('M-9 22q9 5 18-1M-1 2v18', '#996241', 1.7);
}

function luma(cast) {
  const hood = [
    path('M33 68Q26 58 36 48L48 27l-7-7q25 1 37-8 33 4 44 46l-8 22-15 12-47-3Z', 'url(#scout)'),
    shape('M42 54q6-19 21-27l-11-1q14-6 26-7-21 14-27 44Z', '#76a58d'),
    shape('M105 31q14 13 16 32l-8 17-15 10q12-20 5-38Z', '#2d5858'),
    path('M43 60q8-25 31-28 29-1 40 27l-3 15q-8-17-32-19-15 0-32 18Z', '#24454a'),
    face({skin:'#eab392', cheek:'#cb8d75', brows:cast ? ['M62 57l12 1','M86 57l12-5'] : ['M62 57q5-3 12-2','M87 55q6-4 12-1'],smile:cast?'M74 78q7 3 13-2':'M73 78q7 7 15 0', focus:cast}),
    path('M46 53q6-21 29-23 20 0 28 9l-4 13-8-7-5 7-9-6-13 8-3-4-14 10Z', '#6e493e'),
    line('M41 57q8-26 30-32', '#c1cea2', 2),
    path('M40 40q0-13 13-16-1 11-13 16', leaf, '#426a61', 1.5),
  ].join('');
  const cloak = path('M46 87q10-7 24-9l27 2q22 7 27 35l-5 15-25-4-10 10-38-7-11-9Z', 'url(#scout)') +
    shape('M47 102l14 8-10 17-10-5Z','#2e5d58') +
    path('M55 85l23 9 23-11 4 5-20 21-14-3-19-15Z', '#c7d2a6', '#41594e', 1.8) +
    path('m78 94 6-5 6 6-6 7Z', metal, '#725747', 1.4) +
    line('M77 107l-4 18m5-5 12 2', '#437267', 2.2) +
    line('M40 120l6 3m3 1 6 2m44-5 5-1m3-1 5-1', '#b2c7a5', 1.7) +
    path('m40 106 12 4-3 15-13-6Z', '#916847', '#574e43', 1.5) + line('m40 112 9 3', '#d6ab70', 1.7);
  const arms = cast
    ? path('M95 90q8-9 20-15l7 14-20 14Z', '#79a590') + path('m114 77 9-7 7 7-9 10Z','#f0bc95') +
      group('translate(130 73) rotate(11)', lamp()) +
      line('M124 51q10 1 16 8m-17-14q13 0 21 9', '#f3c877', 2)
    : path('M96 91q15-3 22 10l-7 10-17-11Z', '#79a590') + path('m113 102 8 1 4 7-6 4-7-5Z','#f0bc95') +
      group('translate(121 111) rotate(-5)', lamp());
  const lanternSweep = cast ? shape('M114 87q35-9 25-39-1-6 1-9 9 12 7 24-1 21-27 29Z','#f2bc6e') +
    line('M139 71q6-9 4-20','#fff1b3',2.2) + shape('m130 38 2 5 4 1-4 2-1 5-2-5-5-1 5-3Z','#ffea9c') : '';
  return lanternSweep + boots(cast?'translate(-4 0)':'', cast?'translate(5 -5)':'', '#41524d') +
    group(cast?'rotate(7 78 122)':'rotate(-3 78 122)', cloak + hood) + arms;
}

function bolt(x, y, r = 3) {
  return dot(x, y, r, '#715948') + dot(x - .5, y - .7, r - .8, '#ebc781') +
    line(`M${x-1.3} ${y+1}l2.3-2`, '#796143', 1);
}

function sprig() {
  return line('M80 32q2-11-3-18', '#566448', 3.4) +
    path('M79 24Q65 24 59 12q15-3 20 12Z', leaf, '#445e4c', 1.8) +
    path('M78 25q-1-15 18-20 0 15-18 20Z', leaf, '#445e4c', 1.8) +
    line('M79 24l-13-9m16 8L91 11', '#71936a', 1.2);
}

function bramble(cast) {
  const head = path('M47 37Q49 27 68 26l34-3q16 0 19 16l2 33q0 13-12 17l-52 5q-15 0-16-16l-3-30Z', metal) +
    line('M48 45q0-10 18-12l32-3', '#fae6a6', 2.3) +
    path('M54 47q2-7 12-8l36-3q11 0 13 9l1 23q0 9-10 11l-41 4q-10 0-11-10Z', 'url(#glass)', '#584a40', 2.2) +
    line('M60 50q9-9 22-9m8-1 10-1', '#81a99a', 1.4) +
    [68,98].map((x,i) => group(`translate(${x} ${i?54:59}) rotate(-8)`,
      '<ellipse rx="8" ry="9" fill="#24453f" stroke="#93ba96" stroke-width="1.4"/>' +
      (cast ? path('M-5 1q5-8 11-4v5Q2 6-5 3Z', '#ccf5ab','none') : dot(0,0,5,'#c8f4aa')) +
      dot(-1.2,-1.7,2.2,'#fff9d0'))).join('') +
    line(cast?'M76 72q11 3 20-4':'M77 72q10 5 18-3', '#b9dfaa', 2.2) +
    bolt(49,40) + bolt(115,32) + bolt(56,86,2.5) + bolt(116,77,2.5) +
    path('M39 48l5-1 1 21-6 1q-4-1-4-5l-1-11q-1-5 5-5Z',metal,ink,2.2) +
    group(cast?'rotate(17 80 30)':'',sprig());
  const chest = path('M53 92q6-13 25-14l22 1q15 2 18 18l-4 26-7 12-45 2-10-12Z',metal) +
    path('m65 94 34-4 6 6-3 25-34 4-6-7Z', 'url(#glass)', '#705b44',1.8) +
    path('M83 117q-12 0-14-12 10-3 14 9 2-13 14-15-1 12-14 18Z',leaf,'#42604c',1.5) +
    line('m61 129 43-4', '#f0cd88',2) + bolt(59,101,2) + bolt(110,97,2);
  const relaxedHand = path('M43 92q-9 0-12 9l7 8 12-8Z',metal) + line('m36 106-5 11', '#687363',9) +
    path('m23 117 9-6 9 5 1 10-5 5-4-6-3 5-8-6Z',metal);
  const reachingArm = cast
    ? path('M99 96q3-10 15-10l6-3 7 9-9 7-18 7Z',metal) +
      line('m113 89 10-5','#71806c',8) + bolt(108,97,2.3)
    : path('M106 97q8-8 14-1l5 8-7 9-12-5Z',metal);
  const hammer = group(cast?'translate(131 84) rotate(-13)':'translate(122 108) rotate(10)',
    line('M-8-7l10 15','#5c6553',11) +
    path('M-8-4q3-11 16-12l12 5 4 12-4 14-17 3-11-8Z',metal) +
    shape('m1 3 16-3 3 7-4 5-14 1Z','#8b8356') + line('m-5-6 16-5', '#f5dc99',2) +
    path('M4-11q-7-10-2-16 9 5 8 14 1-11 10-13 1 9-9 15Z',leaf,'#4e694c',1.5));
  const hedge = cast ? path('M115 87q-2-17 6-25 5 9 1 17 8-21 25-26-1 14-14 25 11-6 20-3-9 13-23 13Z',leaf,'#435f4f',1.7) +
    line('M121 86q4-10 19-25', '#66866b',1.6) : '';
  return hedge + boots('',cast?'translate(5 -1)':'','#666449') + relaxedHand +
    group(cast?'rotate(6 80 117)':'rotate(-2 80 117)',chest+head) + reachingArm + hammer;
}

function nimbus(cast) {
  const curls = path('M49 74q-10 1-14-8-9-3-8-13 0-10 8-14-1-15 15-18 4-13 16-12 10-8 22-1 15-4 22 9 13 0 15 14 12 4 10 18 5 12-6 17-5 10-21 9Z','url(#clouds)') +
    shape('M35 40q4-10 14-9 6-11 16-8 2-9 15-9 9-1 13 5-9-3-15 2-4 5-12 6-8-1-14 9-10-2-17 4Z','#fff8e7') +
    line('M31 57q6 6 12 4m5-34q4-5 10-4m29-9q10 1 13 9m15 13q8 3 6 9','#a7b6c6',2);
  const collar = path('M47 86q17-9 33-5l21-2q16 5 19 23l5 25-22 9-16-5-14 6-31-9-7-8Z','url(#coat)') +
    path('M51 86q12 6 26 5 14-1 25-10l6 10-10 11-9-3-9 9-14-6-8 3-12-10Z','#d4e2e5','#506a86',2.1) +
    shape('M51 114q10 7 23 7 30-1 45-14l2 9q-34 23-73 10Z','#ccdbdf') +
    line('m51 122 8 3m6 1 8 1m24-4 9-4', '#7e9bad',1.5) +
    path('m77 96 5-5 5 5-5 6Z',metal,'#756d65',1.5) +
    line('m81 102 2 15', '#c49f71',1.7) + dot(84,116,2,'#e6cc8c');
  const faceAndFringe = face({skin:'#c99276',cheek:'#a56e62',brows:cast?['M63 56q6-1 11 3','M86 57l10-3']:['M62 57q5-5 12-3','M87 54q6-3 12 2'],smile:cast?'M74 78q8 5 14-1':'M73 79q9 5 15-2',focus:cast}) +
    path('M45 51q-6-12 6-18 1-12 14-11 9-11 21-3 9-4 17 4 12 1 12 13 10 8 5 15-3 8-12 8-9-1-11-11-7 6-14 0-7 5-12 0-4 9-15 6-7 9-12 6Z','url(#clouds)') +
    line('M50 41q3-7 10-6m15-10q7-5 13 1m10 15q7 1 8 8', '#a6b7c5',1.8);
  const staff = group(cast?'translate(7 -8) rotate(14 122 95)':'translate(3 1)',
    line('M123 141l3-86q1-15-10-18-10-2-12 7-2 6 5 8','#3d4053',8) +
    line('M123 141l3-86q1-15-10-18-10-2-12 7-2 6 5 8','#d3ac70',5) +
    line('M125 55q3-18-11-18',cream,1.6) +
    path('M125 67q13 7 19 0l-3 8 5 5q-15 3-21-8Z','#7fa7c9','#485f80',1.6) +
    line('m123 87 5 1m-5 4 5 1','#816346',2.4));
  const hand = path(cast?'M98 92q10-9 18-10l6 10-19 13Z':'M101 94q9 1 18 10l-6 11-18-13Z','#92b7cb') +
    path(cast?'m114 81 7-3 6 3-1 7-8 4Z':'m116 103 8-3 5 4-2 6-10 4Z','#d3a084');
  const puff = cast ? path('M109 43q-4-5 1-10 0-8 7-9 6-5 12 1 9 0 10 8 7 3 4 9-4 6-13 4-12 4-21-3Z','url(#clouds)','#7291a5',1.4) +
    line('M129 49q-3 9-16 7m19-3q-3 6-9 8','#d1e6e6',2.3) : '';
  return puff + boots('',cast?'translate(4 -4)':'','#565978') +
    group(cast?'rotate(-8 80 123)':'rotate(-4 80 123)',collar+curls+faceAndFringe) + staff + hand +
    (cast ? line('M25 95q-11 3-10 10 0 6 13 6m-11-14q-7 1-9 5','#d6eceb',2.8) : '');
}

function mushroomCap(cast) {
  const cap = path('M19 57Q24 32 47 21 66 8 86 11q39 3 57 46l-1 7q-40 21-81 15-23-2-43-12Z','url(#cap)') +
    shape('M25 54q15-32 46-36-20 9-30 28Z','#dc93ac') +
    shape('M90 14q35 7 49 42-13 0-20 4-8-33-29-46Z','#955479') +
    path('M20 56q55 25 121 1l3 7q-56 31-127 3Z','#edc4c8','#633b57',2.3) +
    line('m34 65 8 6m2-4 7 6m8-3 4 4m49-5 7-4m3 3 9-5','#b78594',1.6) +
    '<g fill="#f0cfbb" stroke="#a25e7f" stroke-width="1.5">' +
    '<ellipse cx="58" cy="34" rx="10" ry="6" transform="rotate(-30 58 34)"/>' +
    '<ellipse cx="98" cy="34" rx="10" ry="8" transform="rotate(25 98 34)"/>' +
    '<ellipse cx="37" cy="50" rx="5.5" ry="4"/><ellipse cx="124" cy="49" rx="5" ry="3.5"/>' +
    '</g>' + dot(80,22,2.8,'#f3cebd') + dot(76,46,3.4,'#eab9b6');
  return group(cast?'translate(1 -8) scale(1 .93) rotate(-5 75 74)':'translate(0 -7) scale(1 .95) rotate(-3 75 74)',cap);
}

function mailbag() {
  return path('M-17-7q0-5 6-6l24-2q5 0 5 4l2 18-5 5-29 1-4-5Z','#b98759') +
    path('M-17-9q17 10 25 9l10-9-1-6-26 2Z','#deb984','#715847',1.6) +
    line('m-12 7 4 1m3 0h5m5-1 6-1','#eac99a',1.3) +
    dot(6,0,3.2,'#914965')+dot(5.5,-.8,1,'#e39999');
}

function mox(cast) {
  const ears = path('M54 70q-10-10-15-3 0 11 16 13m48-12q11-10 16-3-1 10-15 14','#e8cba4');
  const faceAndCap = ears + path('M48 61q22-13 55-6l6 15-3 13q-8 13-27 12-22-1-30-16Z','#e5c99f') +
    shape('M50 72q13 15 29 15 17-2 26-11-3 13-16 17-29 7-39-13Z','#c19e81') +
    dot(cast?69:65,75,3.2,ink)+dot(cast?93:89,74,3.2,ink) +
    dot(cast?70:66,74,1,'#fff4d1')+dot(cast?94:90,73,1,'#fff4d1') +
    line(cast?'M72 84q8 6 16-2':'M70 84q7 8 16-1','#764e50',2.4) +
    dot(58,80,1,'#a57469')+dot(62,82,1.4,'#a57469') + mushroomCap(cast);
  const jacket = path('M46 101q5-11 18-15l31-2q18-1 24 17l-4 29-20 8-14-4-12 3-23-4Z','url(#jacket)') +
    path('M53 89q13 4 24 2l16-7 8 5-11 12-11-4-7 7-13-2Z','#d9a3ad','#75546b',1.9) +
    path('M54 100q16 0 26 18l-7 11-17-2Z','#ae7892','#70546d',1.6) +
    line('M53 94q25 6 47 25','#725845',7)+line('M53 94q25 6 47 25','#e0c18b',4.8) +
    path('m79 102 10 6-3 5-10-6Z',metal,'#735342',1.1);
  const arms = cast ? path('M96 98q12-5 19-9l8 8-22 12Z','#a17a96') +
    path('M114 91q11-13 16-9l1 7-10 10Z','#edcda1') +
    group('translate(136 73) rotate(-22) scale(.67)',mailbag()) +
    line('M118 73q10-7 18-7m-18 13 8-4','#f0bd9f',2) +
    path('m140 55 8-6 4 2-2 5-7 2Z','#efd08e','#84645a',1.2)
    : path('M48 101q-8 1-17 10l7 8 14-13Z','#9b708c') + path('m29 111 9-1 5 7-8 6-8-6Z','#edcda1');
  return boots(cast?'translate(-4 -1)':'',cast?'translate(4 -4)':'','#578f88') +
    group(cast?'rotate(5 80 123)':'',jacket + faceAndCap +
      group(cast?'translate(96 124) rotate(17)':'translate(104 122) rotate(-5)', mailbag())) + arms;
}

const heroes = {
  lantern:{label:'Luma Reed', trick:'Lantern Lunge', accent:'#f4cf88', sky:'#668a78', cel:luma},
  brass:{label:'Bramble-8', trick:'Hedge Hammer', accent:'#dfd496', sky:'#6d8271', cel:bramble},
  cloud:{label:'Nimbus Nell', trick:'Cloud Cushion', accent:'#c5d9ed', sky:'#657c9a', cel:nimbus},
  spore:{label:'Mox Cap', trick:'Parcel Pounce', accent:'#edbace', sky:'#926d85', cel:mox},
};

const pigments = [
  ['scout','#8cac8a','#507e70','#2d5456'], ['brass','#f4d798','#c19f6c','#836a50'],
  ['leaf','#dce8a1','#96b68c','#638c74'], ['glass','#547e6d','#35594f','#203c41'],
  ['clouds','#fff6df','#e8e9e6','#abbccc'], ['coat','#a3c4ce','#7395b3','#54668c'],
  ['cap','#df95ad','#bc7396','#9a567a'], ['jacket','#b58ba4','#91738d','#665870'],
];

function portrait(id, cast) {
  const {label, trick, accent, sky, cel} = heroes[id];
  const figure = cel(cast);
  const gradients = pigments.filter(([key]) => figure.includes('url(#'+key+')')).map(([key, light, middle, dark]) =>
    `<linearGradient id="${key}" x2=".8" y2="1"><stop stop-color="${light}"/><stop offset=".47" stop-color="${middle}"/><stop offset="1" stop-color="${dark}"/></linearGradient>`).join('\n');
  // Keep the field as one removable circle for the cut-out actors used by the film compositor.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
<title>${label}${cast?' performs '+trick:''}</title>
<defs>
${gradients}
<radialGradient id="field" cx=".35" cy=".26" r=".86"><stop stop-color="${sky}"/><stop offset=".67" stop-color="#403a4b"/><stop offset="1" stop-color="#252337"/></radialGradient>
<pattern id="medal" width="160" height="160" patternUnits="userSpaceOnUse">
<rect width="160" height="160" fill="url(#field)"/>
<circle cx="80" cy="80" r="69" fill="none" stroke="${accent}" stroke-opacity=".42"/>
<circle cx="80" cy="80" r="64" fill="none" stroke="${accent}" stroke-opacity=".23" stroke-dasharray="1 6"/>
<g fill="${accent}" opacity=".62"><path d="m21 62 1.3 3.5L26 67l-3.7 1.5L21 72l-1.4-3.5L16 67l3.6-1.5Zm110-23 1 2.5 3 1.1-3 1.2-1 2.5-1-2.5-3-1.2 3-1.1Z"/><circle cx="30" cy="82" r="1.5"/><circle cx="139" cy="95" r="1.6"/></g>
</pattern>
</defs>
<circle cx="80" cy="80" r="77" fill="url(#medal)" stroke="${accent}" stroke-width="2.3"/>
<ellipse cx="80" cy="143" rx="42" ry="7" fill="#211f30" opacity=".63"/>
${figure}
</svg>\n`;
}

export function writeRelicPortraits(directory) {
  mkdirSync(directory+'hero-poses/',{recursive:true});
  for (const id of Object.keys(heroes)) {
    writeFileSync(directory+id+'.svg',portrait(id,false));
    writeFileSync(directory+'hero-poses/'+id+'-cast.svg',portrait(id,true));
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeRelicPortraits(fileURLToPath(new URL('../public/card-table/',import.meta.url)));
}
