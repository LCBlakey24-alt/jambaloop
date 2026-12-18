// The handheld print sits over a matching hand-drawn SVG fallback. The ring uses
// the larger print, or the SVG alone when an illustration fails to load.

const K = '#22172e';
const line = `stroke="${K}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"`;
const thin = `stroke="${K}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;

const backdrop = (id, a, b) => `<defs><radialGradient id="sd-bg-${id}" cx="50%" cy="38%" r="70%">
  <stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>
</defs>
  <circle cx="100" cy="100" r="96" fill="url(#sd-bg-${id})"/>
  <g opacity=".22" fill="#fff">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path d="M100 100 L${100 + 140 * Math.cos(i * Math.PI / 4)} ${100 + 140 * Math.sin(i * Math.PI / 4)} L${100 + 140 * Math.cos(i * Math.PI / 4 + .2)} ${100 + 140 * Math.sin(i * Math.PI / 4 + .2)} Z"/>`).join('')}</g>`;

// Shoulders in a costume colour, with an optional trim colour along the neckline.
const shoulders = (fill, trim, extra = '') => `<path d="M18 214 C22 168 52 150 100 150 C148 150 178 168 182 214 Z" fill="${fill}" ${line}/>
  ${trim ? `<path d="M74 152 C84 170 116 170 126 152" fill="none" stroke="${trim}" stroke-width="7" stroke-linecap="round"/>` : ''}${extra}`;
const neck = skin => `<path d="M86 128 L86 156 C94 162 106 162 114 156 L114 128 Z" fill="${skin}" ${line}/>`;
const head = (skin, {rx = 36, ry = 40, cy = 96} = {}) => `<ellipse cx="100" cy="${cy}" rx="${rx}" ry="${ry}" fill="${skin}" ${line}/>
  <ellipse cx="${100 - rx * .55}" cy="${cy + ry * .28}" rx="7" ry="4.5" fill="#ff8fa3" opacity=".55"/>
  <ellipse cx="${100 + rx * .55}" cy="${cy + ry * .28}" rx="7" ry="4.5" fill="#ff8fa3" opacity=".55"/>`;
const ears = (skin, cy = 98) => `<ellipse cx="63" cy="${cy}" rx="7" ry="10" fill="${skin}" ${line}/><ellipse cx="137" cy="${cy}" rx="7" ry="10" fill="${skin}" ${line}/>`;
const eyes = ({y = 92, gap = 15, kind = 'dot', colour = K} = {}) => {
  if (kind === 'happy') return `<path d="M${100 - gap - 6} ${y + 2} q6 -7 12 0 M${100 + gap - 6} ${y + 2} q6 -7 12 0" fill="none" ${line}/>`;
  if (kind === 'closed') return `<path d="M${100 - gap - 6} ${y} q6 5 12 0 M${100 + gap - 6} ${y} q6 5 12 0" fill="none" ${line}/>`;
  if (kind === 'wide') return `<circle cx="${100 - gap}" cy="${y}" r="7" fill="#fff" ${thin}/><circle cx="${100 + gap}" cy="${y}" r="7" fill="#fff" ${thin}/>
    <circle cx="${100 - gap + 1}" cy="${y + 1}" r="3.4" fill="${colour}"/><circle cx="${100 + gap + 1}" cy="${y + 1}" r="3.4" fill="${colour}"/>`;
  return `<ellipse cx="${100 - gap}" cy="${y}" rx="3.6" ry="4.6" fill="${colour}"/><ellipse cx="${100 + gap}" cy="${y}" rx="3.6" ry="4.6" fill="${colour}"/>
    <circle cx="${100 - gap + 1.3}" cy="${y - 1.6}" r="1.3" fill="#fff"/><circle cx="${100 + gap + 1.3}" cy="${y - 1.6}" r="1.3" fill="#fff"/>`;
};
const brows = ({y = 80, gap = 15, tilt = 0, colour = K, w = 11} = {}) => `<path d="M${100 - gap - w / 2} ${y + tilt} L${100 - gap + w / 2} ${y - tilt} M${100 + gap - w / 2} ${y - tilt} L${100 + gap + w / 2} ${y + tilt}" stroke="${colour}" stroke-width="4.4" stroke-linecap="round"/>`;
const mouth = (kind = 'smile', y = 114) => ({
  smile:`<path d="M88 ${y} q12 10 24 0" fill="none" ${line}/>`,
  grin:`<path d="M84 ${y - 2} q16 18 32 0 Z" fill="#fff" ${line}/><path d="M86 ${y + 1} h28" stroke="${K}" stroke-width="1.6"/>`,
  open:`<path d="M86 ${y - 3} q14 20 28 0 Z" fill="#7a1f3d" ${line}/><path d="M92 ${y + 5} q8 5 16 0" fill="#ff7b9c"/>`,
  o:`<ellipse cx="100" cy="${y}" rx="5" ry="6" fill="#7a1f3d" ${line}/>`,
  smirk:`<path d="M90 ${y + 1} q12 6 22 -4" fill="none" ${line}/>`,
  shush:`<path d="M92 ${y} h16" fill="none" ${line}/>`,
})[kind];
const nose = (y = 104) => `<path d="M100 ${y - 8} q-5 8 0 10" fill="none" ${thin}/>`;
const sparkle = (x, y, s = 1, fill = '#fff8b0') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -9 L2.4 -2.4 L9 0 L2.4 2.4 L0 9 L-2.4 2.4 L-9 0 L-2.4 -2.4 Z" fill="${fill}" stroke="${K}" stroke-width="1.4"/>`;
const belt = (y = 182) => `<g transform="translate(100 ${y})"><rect x="-26" y="-9" width="52" height="18" rx="6" fill="#ffd23f" ${thin}/><circle r="6" fill="#ff5a36" ${thin}/></g>`;

const art = {
  'granite-gran':() => `${backdrop('gran', '#ffe9a8', '#e0a43a')}
    ${shoulders('#7d8597', '#f2c14e', `<path d="M100 152 L100 214" stroke="${K}" stroke-width="2.4"/><circle cx="92" cy="176" r="3" fill="#f2c14e" ${thin}/><circle cx="92" cy="194" r="3" fill="#f2c14e" ${thin}/>
      <path d="M40 182 q-6 -26 16 -32 l10 30 Z" fill="#9aa1ad" ${line}/><path d="M160 182 q6 -26 -16 -32 l-10 30 Z" fill="#9aa1ad" ${line}/>`)}
    ${neck('#f2cfb3')}${ears('#f2cfb3')}${head('#f2cfb3')}
    <path d="M66 86 C64 50 136 50 134 86 C128 70 116 62 100 62 C84 62 72 70 66 86 Z" fill="#d9dde3" ${line}/>
    <circle cx="100" cy="50" r="15" fill="#d9dde3" ${line}/>
    <path d="M64 80 C80 72 120 72 136 80" fill="none" stroke="#ff5a36" stroke-width="7" stroke-linecap="round"/>
    <circle cx="85" cy="93" r="10" fill="#ffffff55" ${thin}/><circle cx="115" cy="93" r="10" fill="#ffffff55" ${thin}/><path d="M95 93 h10" ${thin}/>
    ${eyes({y:93, kind:'happy'})}${nose(106)}${mouth('grin', 116)}
    <path d="M78 122 q-4 4 0 8 M122 122 q4 4 0 8" fill="none" ${thin} opacity=".6"/>`,

  'polite-yeti':() => `${backdrop('yeti', '#e3f6ff', '#5aa9e6')}
    <path d="M10 214 C12 150 50 128 100 128 C150 128 188 150 190 214 Z" fill="#f4fbff" ${line}/>
    ${[30, 52, 74, 126, 148, 170].map((x, i) => `<path d="M${x} ${168 + (i % 2) * 8} q6 -10 12 0" fill="none" ${thin} opacity=".5"/>`).join('')}
    <path d="M54 98 C40 40 160 40 146 98 C156 120 140 146 100 146 C60 146 44 120 54 98 Z" fill="#f4fbff" ${line}/>
    ${[60, 74, 88, 102, 116, 130, 142].map((x, i) => `<path d="M${x} ${62 - (i % 3) * 3} q4 -10 8 0" fill="#f4fbff" ${thin}/>`).join('')}
    <ellipse cx="100" cy="104" rx="30" ry="28" fill="#8ecae6" ${line}/>
    ${brows({y:88, tilt:4, gap:13, colour:'#3d5a80'})}${eyes({y:99, gap:13})}<path d="M128 84 q-5 8 0 11 q5 -3 0 -11 Z" fill="#caf0f8" ${thin}/>
    <ellipse cx="100" cy="110" rx="6" ry="4" fill="#3d5a80"/>
    <path d="M90 118 q10 6 20 0" fill="none" ${line}/>
    <path d="M136 156 q14 -10 22 2 q-4 14 -18 10 Z" fill="#8ecae6" ${line}/>`,

  'dot-dynamo':() => `${backdrop('dot', '#ffe3ef', '#ff5d8f')}
    ${shoulders('#ff5d8f', '#ffe66d', `<path d="M100 158 l7 14 h15 l-12 9 l5 15 l-15 -9 l-15 9 l5 -15 l-12 -9 h15 Z" fill="#ffe66d" ${thin}/>`)}
    ${[44, 156].map(x => `<g transform="translate(${x} 182)"><circle r="34" fill="none" stroke="${K}" stroke-width="13"/><circle r="34" fill="none" stroke="#4a4e69" stroke-width="8"/>
      <circle r="27" fill="none" stroke="#c0c4cf" stroke-width="3"/>${[0, 60, 120].map(a => `<path d="M0 0 L${27 * Math.cos(a * Math.PI / 180)} ${27 * Math.sin(a * Math.PI / 180)} M0 0 L${-27 * Math.cos(a * Math.PI / 180)} ${-27 * Math.sin(a * Math.PI / 180)}" stroke="#c0c4cf" stroke-width="2"/>`).join('')}
      <circle r="6" fill="#ffe66d" ${thin}/></g>`).join('')}
    <path d="M18 150 Q44 136 70 150 M182 150 Q156 136 130 150" fill="none" stroke="#ffe66d" stroke-width="5" stroke-linecap="round"/>
    ${neck('#a8693f')}${ears('#a8693f')}${head('#a8693f')}
    <path d="M62 92 C58 44 142 44 138 92 L130 78 C122 64 78 64 70 78 Z" fill="#ffe66d" ${line}/>
    <path d="M70 68 C80 54 120 54 130 68" fill="none" stroke="#ff5d8f" stroke-width="6"/>
    <rect x="72" y="66" width="56" height="16" rx="8" fill="#2ec4b6" ${line}/><circle cx="88" cy="74" r="5" fill="#cffaf5"/><circle cx="112" cy="74" r="5" fill="#cffaf5"/>
    <path d="M64 96 q-10 18 -2 32 M136 96 q10 18 2 32" fill="none" stroke="#2b1a10" stroke-width="7" stroke-linecap="round"/>
    ${brows({y:86, tilt:2})}${eyes({y:96})}${nose(108)}${mouth('grin', 117)}`,

  'marmalade-max':() => `${backdrop('max', '#fff1d6', '#2ec4b6')}
    ${shoulders('#2ec4b6', '#ff9f1c', `<path d="M60 168 l10 -8 10 8 10 -8 10 8 10 -8 10 8 10 -8 10 8" fill="none" stroke="#ffffff" stroke-width="3"/>`)}
    <path d="M62 70 L58 26 L92 56 Z" fill="#ff9f1c" ${line}/><path d="M138 70 L142 26 L108 56 Z" fill="#ff9f1c" ${line}/>
    <path d="M66 62 L63 38 L82 56 Z M134 62 L137 38 L118 56 Z" fill="#ffc8a2"/>
    <ellipse cx="100" cy="100" rx="44" ry="42" fill="#ff9f1c" ${line}/>
    <path d="M100 58 l-6 16 M86 62 l2 12 M114 62 l-2 12" stroke="#c45f00" stroke-width="5" stroke-linecap="round"/>
    <path d="M58 100 l14 2 M58 112 l14 -2 M142 100 l-14 2 M142 112 l-14 -2" stroke="#c45f00" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="100" cy="116" rx="22" ry="16" fill="#fff1d6" ${thin}/>
    <ellipse cx="84" cy="95" rx="8" ry="10" fill="#c7f464" ${thin}/><ellipse cx="116" cy="95" rx="8" ry="10" fill="#c7f464" ${thin}/>
    <ellipse cx="85" cy="96" rx="2.6" ry="7" fill="${K}"/><ellipse cx="117" cy="96" rx="2.6" ry="7" fill="${K}"/>
    <path d="M94 108 h12 l-6 6 Z" fill="#ff7b9c" ${thin}/><path d="M100 114 v4 q-6 6 -11 1 M100 118 q6 6 11 1" fill="none" ${thin}/>
    <path d="M70 116 L44 112 M70 122 L46 126 M130 116 L156 112 M130 122 L154 126" stroke="${K}" stroke-width="1.8"/>`,

  'turbo-tortoise':() => `${backdrop('tort', '#f2e8cf', '#6a994e')}
    <path d="M14 214 C14 140 54 118 100 118 C146 118 186 140 186 214 Z" fill="#a7c957" ${line}/>
    ${[[60, 160], [100, 146], [140, 160], [80, 190], [120, 190]].map(([x, y]) => `<path d="M${x - 16} ${y} l8 -12 h16 l8 12 l-8 12 h-16 Z" fill="#6a994e" ${thin}/>`).join('')}
    ${shoulders('#f2e8cf', '#bc4749', `<circle cx="100" cy="184" r="15" fill="#fff" ${thin}/><path d="M95 178 h8 l-6 13" fill="none" stroke="#bc4749" stroke-width="3.5"/>`)}
    <path d="M82 124 L82 156 L118 156 L118 124 Z" fill="#90be6d" ${line}/>
    <ellipse cx="100" cy="94" rx="34" ry="40" fill="#90be6d" ${line}/>
    <path d="M66 78 C80 68 120 68 134 78 L134 88 C120 80 80 80 66 88 Z" fill="#bc4749" ${line}/><path d="M134 82 l16 -8 l-4 14 Z" fill="#bc4749" ${line}/>
    <path d="M84 98 q-4 -6 -10 0 M116 98 q4 -6 10 0" fill="none" ${line}/>
    ${eyes({y:100, gap:14})}
    <path d="M86 116 q14 8 28 0" fill="none" ${line}/>
    <circle cx="94" cy="108" r="1.6" fill="${K}"/><circle cx="106" cy="108" r="1.6" fill="${K}"/>`,

  'masked-librarian':() => `${backdrop('lib', '#f3e8ff', '#5e548e')}
    ${shoulders('#9f86c0', '#e0b1cb', `<path d="M86 152 l14 26 l14 -26" fill="#fff" ${thin}/><circle cx="76" cy="182" r="3" fill="#e0b1cb"/><circle cx="124" cy="182" r="3" fill="#e0b1cb"/>
      <rect x="132" y="168" width="30" height="38" rx="3" fill="#bc4b51" ${line}/><path d="M138 176 h18 M138 182 h18" stroke="#ffe8d6" stroke-width="2"/>`)}
    ${neck('#c98b5e')}${ears('#c98b5e')}${head('#c98b5e')}
    <path d="M62 94 C56 46 144 46 138 94 C132 74 120 64 100 64 C80 64 68 74 62 94 Z" fill="#3c2a21" ${line}/>
    <circle cx="100" cy="52" r="14" fill="#3c2a21" ${line}/><path d="M88 40 L116 62" stroke="#ffd166" stroke-width="4" stroke-linecap="round"/>
    <path d="M68 88 C78 80 92 82 100 88 C108 82 122 80 132 88 C130 100 118 104 108 98 C104 96 96 96 92 98 C82 104 70 100 68 88 Z" fill="#5e548e" ${line}/>
    ${eyes({y:92, gap:16})}${brows({y:78, tilt:3, gap:16})}${nose(108)}${mouth('shush', 118)}
    <rect x="91" y="126" width="18" height="20" rx="7" fill="#c98b5e" ${line}/><rect x="96" y="110" width="8" height="20" rx="4" fill="#c98b5e" ${line}/>`,

  'glitter-goliath':() => `${backdrop('glit', '#ffe6ff', '#9d4edd')}
    <path d="M6 214 L30 140 C60 126 140 126 170 140 L194 214 Z" fill="#7b2cbf" ${line}/>
    ${Array.from({length:22}, (_, i) => `<circle cx="${20 + (i * 37) % 160}" cy="${150 + (i * 23) % 60}" r="2.6" fill="#ffd6ff"/>`).join('')}
    <path d="M40 150 L52 92 L80 140 Z M160 150 L148 92 L120 140 Z" fill="#7b2cbf" ${line}/>
    ${shoulders('#c77dff', '#ffd23f')}
    ${neck('#6b4226')}${ears('#6b4226')}${head('#6b4226', {rx:38})}
    <path d="M62 86 C56 52 76 34 104 36 C128 22 162 34 156 58 C146 50 132 50 124 54 C136 62 140 74 138 86 C126 70 82 66 62 86 Z" fill="#1b1b1b" ${line}/>
    <path d="M104 40 C120 32 140 34 150 44" fill="none" stroke="#5a5a5a" stroke-width="3" stroke-linecap="round"/>
    <path d="M70 90 l10 -8 l10 8 l-4 10 h-12 Z M110 90 l10 -8 l10 8 l-4 10 h-12 Z" fill="#ffd23f" ${line}/><path d="M90 90 h20" ${thin}/>
    ${nose(108)}${mouth('grin', 118)}${sparkle(52, 56, 1.2)}${sparkle(152, 120, .9)}${sparkle(160, 60, .7)}`,

  'neon-nightjar':() => `${backdrop('night', '#4cc9f0', '#14005c')}
    ${Array.from({length:12}, (_, i) => `<circle cx="${(i * 53) % 190 + 5}" cy="${(i * 31) % 90 + 10}" r="1.6" fill="#fff"/>`).join('')}
    ${shoulders('#3a0ca3', '#4cc9f0', `<path d="M40 180 L80 160 M160 180 L120 160" stroke="#f72585" stroke-width="4" stroke-linecap="round"/>`)}
    ${neck('#e8b48f')}${head('#e8b48f')}
    <path d="M100 54 C86 30 90 18 100 10 C110 18 114 30 100 54 Z M92 58 C70 40 66 30 70 20 C84 30 92 42 92 58 Z M108 58 C130 40 134 30 130 20 C116 30 108 42 108 58 Z" fill="#7209b7" stroke="#4cc9f0" stroke-width="3"/>
    <path d="M64 82 C76 60 124 60 136 82 L134 108 C122 116 112 106 100 112 C88 106 78 116 66 108 Z" fill="#3a0ca3" stroke="#4cc9f0" stroke-width="3.6" stroke-linejoin="round"/>
    <path d="M100 96 L94 112 L106 112 Z" fill="#ffbe0b" ${thin}/>
    <ellipse cx="84" cy="92" rx="9" ry="7" fill="#fff" ${thin}/><ellipse cx="116" cy="92" rx="9" ry="7" fill="#fff" ${thin}/>
    <circle cx="85" cy="92" r="3.6" fill="${K}"/><circle cx="117" cy="92" r="3.6" fill="${K}"/>
    ${mouth('smirk', 122)}`,

  'hailstorm-hattie':() => `${backdrop('hail', '#caf0f8', '#0077b6')}
    ${[[30, 50], [160, 40], [170, 110], [26, 120]].map(([x, y]) => `<g transform="translate(${x} ${y})" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M0 -9 V9 M-8 -5 L8 5 M-8 5 L8 -5"/></g>`).join('')}
    ${shoulders('#ef476f', '#ffffff', `<path d="M74 152 L88 200 M126 152 L112 200" stroke="${K}" stroke-width="2.4"/><rect x="58" y="172" width="18" height="6" rx="3" fill="#ffd166"/>`)}
    ${neck('#f6d2b8')}
    <path d="M58 100 C40 60 70 30 110 34 C150 30 172 70 150 110 C164 80 150 60 130 58 C150 76 146 96 140 104 Z" fill="#e85d04" ${line}/>
    ${ears('#f6d2b8')}${head('#f6d2b8')}
    <path d="M64 86 C66 56 98 50 120 58 C140 64 144 84 136 92 C130 74 116 68 98 70 C80 72 70 80 64 86 Z" fill="#e85d04" ${line}/>
    <path d="M140 92 q20 -4 26 -22 q-12 6 -20 4" fill="#e85d04" ${line}/>
    ${brows({y:82, tilt:-2})}${eyes({y:94})}${nose(106)}${mouth('open', 116)}
    <path d="M137 108 l6 8 l-4 0 l5 9" fill="none" stroke="#ffd166" stroke-width="2.6"/>`,

  'iron-pudding':() => `${backdrop('pud', '#fefae0', '#dda15e')}
    <ellipse cx="100" cy="206" rx="86" ry="18" fill="#f8f4e3" ${line}/>
    <path d="M30 200 C26 120 54 70 100 70 C146 70 174 120 170 200 Z" fill="#bc6c25" ${line}/>
    <path d="M44 150 C70 160 130 160 156 150" fill="none" stroke="#8a4a14" stroke-width="3" opacity=".6"/>
    <path d="M40 116 C46 82 72 70 100 70 C128 70 154 82 160 116 C150 108 150 128 140 120 C134 112 128 132 118 122 C112 114 104 136 96 122 C90 112 82 132 74 120 C66 112 62 128 54 118 C48 112 46 126 40 116 Z" fill="#ffe08a" ${line}/>
    <circle cx="100" cy="58" r="13" fill="#d00000" ${line}/><path d="M100 46 q4 -14 16 -18" fill="none" ${line}/>
    ${eyes({y:140, gap:20})}${brows({y:128, gap:20, tilt:-2})}
    <path d="M84 162 q16 12 32 0" fill="none" ${line}/>
    <ellipse cx="70" cy="154" rx="8" ry="5" fill="#ff8fa3" opacity=".6"/><ellipse cx="130" cy="154" rx="8" ry="5" fill="#ff8fa3" opacity=".6"/>
    ${belt(186)}`,

  'jetpack-juno':() => `${backdrop('juno', '#edf2f4', '#ef233c')}
    <g transform="translate(14 -4) scale(.84)">
    <rect x="24" y="122" width="28" height="64" rx="12" fill="#8d99ae" ${line}/><rect x="148" y="122" width="28" height="64" rx="12" fill="#8d99ae" ${line}/>
    <path d="M28 188 q10 28 20 0 Z M152 188 q10 28 20 0 Z" fill="#ffbe0b" ${thin}/>
    ${shoulders('#ef233c', '#edf2f4', `<path d="M60 160 L76 214 M140 160 L124 214" stroke="#2b2d42" stroke-width="7"/><circle cx="100" cy="186" r="9" fill="#ffbe0b" ${thin}/>`)}
    ${neck('#5a3620')}${ears('#5a3620')}${head('#5a3620')}
    <path d="M60 96 C52 46 148 46 140 96 C134 72 120 62 100 62 C80 62 66 72 60 96 Z" fill="#1b1b1b" ${line}/>
    <path d="M62 92 q-10 26 -4 46 M138 92 q10 26 4 46" fill="none" stroke="#1b1b1b" stroke-width="8" stroke-linecap="round"/>
    <circle cx="58" cy="140" r="4" fill="#ffbe0b"/><circle cx="142" cy="140" r="4" fill="#ffbe0b"/>
    <rect x="68" y="64" width="64" height="18" rx="9" fill="#2b2d42" ${line}/><circle cx="86" cy="73" r="6" fill="#8ecae6" ${thin}/><circle cx="114" cy="73" r="6" fill="#8ecae6" ${thin}/>
    ${brows({y:86, tilt:1})}${eyes({y:96})}${nose(108)}${mouth('grin', 117)}
    </g>
    <path d="M172 214 L134 156 C128 146 140 136 150 142 L196 200 Z" fill="#ef233c" ${line}/>
    <rect x="124" y="140" width="24" height="18" rx="6" fill="#8d99ae" ${line} transform="rotate(-30 136 149)"/>
    <path d="M128 158 C108 164 96 182 100 198 C102 206 116 210 132 206 L130 198 C120 200 112 198 110 192 C108 182 118 170 134 166 Z" fill="#2b2d42" ${line}/>
    <path d="M114 176 C110 182 109 188 111 192" fill="none" stroke="#8ecae6" stroke-width="2"/>`,

  'banjo-bouncer':() => `${backdrop('banjo', '#fdf0d5', '#283618')}
    ${shoulders('#1b1b1b', null, `<path d="M84 152 l16 10 l16 -10 l-4 16 l-12 -6 l-12 6 Z" fill="#dda15e" ${thin}/>`)}
    ${neck('#7a4a2a')}${ears('#7a4a2a')}${head('#7a4a2a', {rx:38, ry:40})}
    <path d="M136 92 q10 2 8 16" fill="none" stroke="#3a86ff" stroke-width="3"/><circle cx="143" cy="110" r="3" fill="#3a86ff"/>
    <path d="M66 104 C70 140 130 140 134 104 C126 120 116 124 100 124 C84 124 74 120 66 104 Z" fill="#2b1a10" ${line}/>
    <path d="M88 116 q12 6 24 0" fill="none" stroke="#fdf0d5" stroke-width="3" stroke-linecap="round"/>
    ${brows({y:82, tilt:-3, w:13})}${eyes({y:93, kind:'happy'})}${nose(108)}
    <path d="M70 66 q30 -12 60 0" fill="none" stroke="#ffffff" stroke-width="3" opacity=".45"/>`,

  'captain-compost':() => `${backdrop('comp', '#e9f5db', '#588157')}
    ${shoulders('#a3b18a', null, `<path d="M58 160 L58 214 M142 160 L142 214" stroke="#3a5a40" stroke-width="10"/><rect x="74" y="176" width="52" height="40" rx="6" fill="#3a5a40" ${line}/>
      <path d="M130 172 l22 -24" stroke="#fb8500" stroke-width="9" stroke-linecap="round"/><path d="M152 148 l6 -10 M152 148 l10 -4 M152 148 l2 -12" stroke="#52b788" stroke-width="3" stroke-linecap="round"/>`)}
    ${neck('#e8b48f')}${ears('#e8b48f')}${head('#e8b48f')}
    <path d="M60 84 C60 52 140 52 140 84 Z" fill="#3a5a40" ${line}/><path d="M60 84 C80 92 150 92 168 84 C156 80 140 80 140 84" fill="#3a5a40" ${line}/>
    <path d="M94 66 q6 -10 12 0 q-6 6 -12 0 Z" fill="#95d5b2" ${thin}/>
    <path d="M68 110 C72 132 128 132 132 110 C122 122 78 122 68 110 Z" fill="#8d6e63" opacity=".55"/>
    ${brows({y:88, tilt:-2})}${eyes({y:98})}${nose(110)}${mouth('smile', 118)}
    <circle cx="80" cy="128" r="2.4" fill="#6b4f3a"/><circle cx="122" cy="76" r="2" fill="#6b4f3a"/>`,

  'pixel-pirate':() => `${backdrop('pix', '#d8fff1', '#06d6a0')}
    <path d="M150 210 L182 120 L192 124 L162 212 Z" fill="#c9a26b" ${line}/><path d="M146 196 h28" stroke="${K}" stroke-width="7" stroke-linecap="round"/>
    ${shoulders('#073b4c', '#06d6a0', `${[0, 1, 2, 3, 4].map(i => `<rect x="${70 + i * 12}" y="182" width="8" height="8" fill="${i % 2 ? '#ffd166' : '#ef476f'}"/>`).join('')}`)}
    ${neck('#c98b5e')}${ears('#c98b5e')}${head('#c98b5e')}
    <path d="M62 86 C60 56 140 56 138 86 L130 74 C112 66 88 66 70 74 Z" fill="#ef476f" ${line}/><path d="M136 78 l20 6 l-16 8 Z" fill="#ef476f" ${line}/>
    ${[0, 1, 2].map(i => `<circle cx="${84 + i * 16}" cy="72" r="3" fill="#fff"/>`).join('')}
    <path d="M58 98 C56 76 66 66 76 64" fill="none" stroke="#2b2d42" stroke-width="5"/><path d="M60 96 q-6 18 14 24" fill="none" stroke="#2b2d42" stroke-width="4"/><circle cx="76" cy="121" r="4" fill="#2b2d42"/>
    <rect x="102" y="84" width="22" height="18" fill="#1b1b1b" ${thin}/><path d="M102 88 L66 80 M124 88 L136 84" stroke="${K}" stroke-width="2.6"/>
    <rect x="106" y="88" width="5" height="5" fill="#06d6a0"/><rect x="115" y="93" width="5" height="5" fill="#06d6a0"/>
    <ellipse cx="85" cy="94" rx="3.6" ry="4.6" fill="${K}"/><circle cx="86.3" cy="92.4" r="1.3" fill="#fff"/>
    ${nose(108)}${mouth('smirk', 117)}`,

  'duchess-drizzle':() => `${backdrop('duch', '#f1faee', '#457b9d')}
    <path d="M30 70 C40 22 160 22 170 70 Z" fill="#1d3557" ${line}/>
    ${[50, 75, 100, 125, 150].map(x => `<path d="M${x} 70 v-30" stroke="#a8dadc" stroke-width="2"/>`).join('')}
    <path d="M100 24 v-12" ${line}/>
    ${[40, 160, 60, 140].map((x, i) => `<path d="M${x} ${100 + i * 14} q-3 6 0 9 q3 -3 0 -9 Z" fill="#a8dadc" ${thin}/>`).join('')}
    ${shoulders('#e63946', null, `<path d="M70 154 L84 200 M130 154 L116 200" stroke="${K}" stroke-width="2.4"/>
      ${[0, 1, 2, 3, 4, 5, 6].map(i => `<circle cx="${76 + i * 8}" cy="${158 + Math.sin(i / 6 * Math.PI) * 10}" r="3.6" fill="#fff" ${thin}/>`).join('')}`)}
    ${neck('#8d5a3b')}${ears('#8d5a3b')}${head('#8d5a3b')}
    <path d="M60 100 C48 60 80 52 100 58 C120 52 152 60 140 100 C150 76 132 68 120 72 C110 66 90 66 80 72 C68 68 50 76 60 100 Z" fill="#e5e5e5" ${line}/>
    ${[64, 76, 124, 136].map(x => `<circle cx="${x}" cy="${x < 100 ? 80 : 80}" r="7" fill="#e5e5e5" ${thin}/>`).join('')}
    <path d="M80 66 L86 54 L93 62 L100 50 L107 62 L114 54 L120 66 Z" fill="#ffd23f" ${line}/><circle cx="100" cy="58" r="3" fill="#e63946"/>
    ${brows({y:84, tilt:2})}${eyes({y:95})}${nose(107)}${mouth('smirk', 117)}
    <circle cx="66" cy="112" r="3.6" fill="#fff" ${thin}/><circle cx="134" cy="112" r="3.6" fill="#fff" ${thin}/>`,

  'professor-pretzel':() => `${backdrop('pret', '#fff3e6', '#e76f51')}
    ${['M44 170 C26 120 30 70 62 44 C82 28 116 22 132 40', 'M156 170 C174 120 170 70 138 44 C118 28 84 22 68 40'].map(d => `<path d="${d}" fill="none" stroke="${K}" stroke-width="21" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#e0a96d" stroke-width="14" stroke-linecap="round"/>`).join('')}
    <path d="M44 170 C34 146 30 126 32 110 M156 170 C166 146 170 126 168 110" fill="none" stroke="#2a9d8f" stroke-width="15" stroke-linecap="butt"/>
    <circle cx="134" cy="44" r="10" fill="#e0a96d" ${line}/><circle cx="66" cy="44" r="10" fill="#e0a96d" ${line}/>
    ${shoulders('#2a9d8f', '#f4a261')}
    ${neck('#f1c27d')}${ears('#f1c27d')}${head('#f1c27d', {cy:100})}
    <path d="M64 96 C60 62 140 62 136 96 C128 80 116 74 100 74 C84 74 72 80 64 96 Z" fill="#6d4c41" ${line}/>
    <path d="M64 86 C80 78 120 78 136 86" fill="none" stroke="#f4a261" stroke-width="7" stroke-linecap="round"/>
    <circle cx="86" cy="100" r="11" fill="none" ${thin}/><circle cx="114" cy="100" r="11" fill="none" ${thin}/><path d="M97 100 h6" ${thin}/>
    ${eyes({y:100, gap:14, kind:'closed'})}${nose(112)}${mouth('smile', 121)}`,

  'thunderwool':() => `${backdrop('wool', '#f8f9fa', '#6c757d')}
    <path d="M14 214 C14 160 40 140 100 140 C160 140 186 160 186 214 Z" fill="#f1f3f5" ${line}/>
    ${Array.from({length:16}, (_, i) => `<circle cx="${28 + (i % 8) * 20}" cy="${160 + Math.floor(i / 8) * 22}" r="12" fill="#f8f9fa" ${thin}/>`).join('')}
    <path d="M78 150 L100 214 L122 150" fill="#4a6fa5" ${line}/>
    ${neck('#f6d2b8')}${ears('#f6d2b8')}${head('#f6d2b8')}
    <path d="M66 98 C60 104 64 124 74 126 L74 104 Z M134 98 C140 104 136 124 126 126 L126 104 Z" fill="#e9ecef" ${line}/>
    <path d="M58 82 C60 52 140 52 142 82 C150 84 156 88 156 92 C120 84 80 84 44 92 C44 88 50 84 58 82 Z" fill="#495057" ${line}/>
    <path d="M70 80 h60" stroke="#343a40" stroke-width="2"/>
    ${brows({y:90, tilt:-1, colour:'#adb5bd', w:13})}${eyes({y:100})}${nose(112)}
    <path d="M78 116 C84 124 116 124 122 116 C118 130 82 130 78 116 Z" fill="#e9ecef" ${line}/>
    ${mouth('smile', 124)}
    <path d="M38 52 l10 -14 l-2 12 l10 -2 l-12 16" fill="#ffd23f" ${thin}/>`,

  'kettlebell-kai':() => `${backdrop('kai', '#ffe8cc', '#f77f00')}
    ${shoulders('#003049', '#f77f00', `<path d="M64 156 L54 214 M136 156 L146 214" stroke="#fcbf49" stroke-width="5"/><path d="M100 160 v26" stroke="#d62828" stroke-width="3"/><circle cx="100" cy="190" r="6" fill="#c0c4cf" ${thin}/>`)}
    <g transform="translate(152 120) rotate(-12)"><path d="M-12 -10 C-12 -26 12 -26 12 -10" fill="none" ${line} stroke-width="5"/><circle r="20" cx="0" cy="10" fill="#2b2d42" ${line}/><text x="0" y="16" text-anchor="middle" font-size="14" font-weight="700" fill="#fcbf49" font-family="sans-serif">16</text></g>
    ${neck('#d9a066')}${ears('#d9a066')}${head('#d9a066')}
    <path d="M62 90 C56 54 144 54 138 90 C132 70 116 62 100 62 C84 62 68 70 62 90 Z" fill="#1b1b1b" ${line}/>
    <path d="M64 80 C80 72 120 72 136 80" fill="none" stroke="#d62828" stroke-width="8" stroke-linecap="round"/>
    ${brows({y:86, tilt:-3})}${eyes({y:97})}${nose(109)}${mouth('open', 118)}`,

  'moonbeam-mabel':() => `${backdrop('mab', '#4a4e69', '#22223b')}
    ${Array.from({length:16}, (_, i) => `<circle cx="${(i * 47) % 186 + 7}" cy="${(i * 29) % 186 + 7}" r="${1 + (i % 3) * .6}" fill="#f2e9e4"/>`).join('')}
    <path d="M160 40 a22 22 0 1 0 0 34 a17 17 0 1 1 0 -34 Z" fill="#ffd23f" ${thin}/>
    <path d="M58 132 C50 170 66 196 82 206 C90 196 92 210 100 212 C108 210 110 196 118 206 C134 196 150 170 142 132 Z" fill="#2d1e2f" ${line}/>
    <g transform="rotate(180 100 108)">
      ${shoulders('#c9ada7', '#f2e9e4', `${sparkle(76, 182, .8)}${sparkle(124, 186, .6)}`)}
      ${neck('#a8693f')}${ears('#a8693f')}${head('#a8693f')}
      <path d="M62 96 C56 52 144 52 138 96 C132 74 118 66 100 66 C82 66 68 74 62 96 Z" fill="#2d1e2f" ${line}/>
      ${brows({y:84, tilt:2})}${eyes({y:95})}${nose(107)}${mouth('grin', 116)}
    </g>
    ${sparkle(40, 150, .8)}${sparkle(160, 156, .7)}`,

  'sir-scone':() => `${backdrop('scone', '#fff3b0', '#9d0208')}
    ${shoulders('#adb5bd', '#ffba08', `<path d="M60 168 h80" stroke="#6c757d" stroke-width="3"/><path d="M84 180 h32 l-4 20 h-24 Z" fill="#fff" ${thin}/><path d="M116 184 q10 2 6 10 q-4 4 -8 2" fill="none" ${thin}/><path d="M92 176 q4 -8 0 -12 M104 176 q4 -8 0 -12" fill="none" stroke="#adb5bd" stroke-width="2"/>`)}
    <path d="M58 104 C52 50 148 50 142 104 L142 138 L58 138 Z" fill="#ced4da" ${line}/>
    <path d="M72 84 h56 v38 c0 12 -56 12 -56 0 Z" fill="#f2cfb3" ${line}/>
    <path d="M60 84 C60 66 140 66 140 84 L128 84 C120 74 80 74 72 84 Z" fill="#adb5bd" ${line}/>
    <path d="M64 86 h72" stroke="#6c757d" stroke-width="3"/>
    <path d="M100 52 C96 34 120 22 132 30 C118 32 110 40 112 54 Z" fill="#d00000" ${line}/>
    <ellipse cx="100" cy="54" rx="14" ry="8" fill="#e9c46a" ${line}/><path d="M88 52 q12 -8 24 0" fill="#d00000" stroke="none"/>
    ${eyes({y:98, gap:13})}${brows({y:89, gap:13, tilt:2})}
    <path d="M84 112 q8 -6 16 0 q8 -6 16 0" fill="#7f5539" ${thin}/>
    ${mouth('smile', 118)}`,
};

/**
 * Turnbuckle Tussle's Hall of Fame (17 December 2026): six original veterans for the Main Event's top tier, in the same
 * medallion style. Kept apart from `art` so Slam Deck's own roster (portraitIds) is unchanged.
 */
const legends = {
  'lighthouse-lionel':() => `${backdrop('lionel', '#fff3c4', '#1d3557')}
    <path d="M150 40 l10 0 l6 50 l-22 0 Z" fill="#fff" ${thin}/><path d="M151 52 h12 M149 66 h16" stroke="#e63946" stroke-width="6"/><path d="M146 40 h18 l-9 -10 Z" fill="#ffd23f" ${thin}/>
    <path d="M158 34 l30 -10 l0 20 Z" fill="#fff8b0" opacity=".7"/>
    ${shoulders('#e63946', '#ffffff', `<path d="M30 190 h140 M26 204 h148" stroke="#fff" stroke-width="7"/>`)}
    ${neck('#e8b48a')}${ears('#e8b48a')}${head('#e8b48a', {rx:38, ry:42})}
    <path d="M62 96 C58 120 74 146 100 146 C126 146 142 120 138 96 C132 116 120 122 100 122 C80 122 68 116 62 96 Z" fill="#f1f3f5" ${line}/>
    <path d="M62 74 C62 44 138 44 138 74 Z" fill="#1d3557" ${line}/><path d="M56 76 h88 l-6 8 h-76 Z" fill="#0b1a30" ${line}/><circle cx="100" cy="62" r="7" fill="#ffd23f" ${thin}/>
    ${eyes({y:96, gap:15})}${brows({y:84, gap:15, tilt:2, colour:'#f1f3f5', w:14})}${nose(110)}
    <path d="M86 124 q14 -8 28 0" fill="none" ${line}/>`,

  'clockwork-clara':() => `${backdrop('clara', '#ffe8cc', '#b5651d')}
    <g transform="translate(152 52)"><circle r="20" fill="#d4a373" ${line}/><circle r="8" fill="#ffe8cc" ${thin}/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="-4" y="-27" width="8" height="9" fill="#d4a373" ${thin} transform="rotate(${i * 60})"/>`).join('')}</g>
    ${shoulders('#6f4518', '#d4a373', `<circle cx="100" cy="184" r="12" fill="#fff8e7" ${thin}/><path d="M100 184 v-8 M100 184 h6" stroke="${K}" stroke-width="2.4" stroke-linecap="round"/>`)}
    ${neck('#f5d0b5')}${ears('#f5d0b5')}${head('#f5d0b5')}
    <path d="M62 92 C56 48 144 48 138 92 C134 72 118 62 100 62 C82 62 66 72 62 92 Z" fill="#7f5539" ${line}/>
    <circle cx="100" cy="44" r="16" fill="#7f5539" ${line}/><path d="M84 44 h32" stroke="#d4a373" stroke-width="4"/>
    <circle cx="116" cy="94" r="13" fill="#ffffff66" stroke="#b08968" stroke-width="5"/><path d="M129 96 q10 10 4 30" fill="none" stroke="#b08968" stroke-width="2.4"/>
    ${eyes({y:94, gap:16})}${brows({y:80, gap:16, tilt:-1})}${nose(108)}${mouth('smirk', 118)}`,

  'volcano-vera':() => `${backdrop('vera', '#ffd6a5', '#9d0208')}
    <path d="M44 120 C30 70 50 30 74 46 C72 20 104 10 108 36 C118 14 150 24 140 52 C166 48 172 90 156 120 Z" fill="#e85d04" ${line}/>
    <path d="M60 110 C54 80 66 56 82 64 C86 44 110 40 112 60 C124 46 144 60 134 80 C150 82 148 104 142 112 Z" fill="#ffba08" ${line}/>
    ${shoulders('#370617', '#f48c06', `<path d="M60 196 l14 -20 l12 14 l14 -22 l14 22 l12 -14 l14 20" fill="none" stroke="#f48c06" stroke-width="4" stroke-linejoin="round"/>`)}
    ${neck('#8d5524')}${ears('#8d5524')}${head('#8d5524')}
    <path d="M64 78 C80 70 120 70 136 78 L134 88 C118 80 82 80 66 88 Z" fill="#dc2f02" ${line}/>
    ${eyes({y:98, gap:15})}${brows({y:87, gap:15, tilt:4, w:13})}${nose(110)}${mouth('grin', 122)}`,

  'stormchaser-sid':() => `${backdrop('sid', '#e0fbfc', '#3d5a80')}
    <path d="M30 60 C30 44 52 40 60 50 C64 34 92 34 94 52 C104 46 116 54 110 64 Z" fill="#98c1d9" ${thin}/>
    <path d="M150 40 l-14 26 h12 l-10 24 l24 -32 h-12 l10 -18 Z" fill="#ffd23f" ${thin}/>
    ${shoulders('#293241', '#ee6c4d', `<path d="M90 176 l12 -10 l-4 12 l12 -4 l-14 18 l4 -12 Z" fill="#ffd23f" ${thin}/>`)}
    ${neck('#f1c6a8')}${ears('#f1c6a8')}${head('#f1c6a8')}
    <path d="M62 86 C58 54 90 46 112 52 C130 46 150 58 146 74 C138 66 128 66 124 72 C110 62 84 64 62 86 Z" fill="#dee2e6" ${line}/>
    <path d="M60 92 C70 80 130 80 140 92 L140 104 C130 96 70 96 60 104 Z" fill="#ee6c4d" ${line}/>
    <path d="M66 68 h68" stroke="#495057" stroke-width="6"/><circle cx="84" cy="68" r="10" fill="#98c1d9" ${thin}/><circle cx="116" cy="68" r="10" fill="#98c1d9" ${thin}/>
    ${eyes({y:98, gap:15, colour:'#fff'})}${nose(112)}${mouth('open', 122)}`,

  'barnacle-bea':() => `${backdrop('bea', '#d8f3dc', '#1b4332')}
    <g transform="translate(152 150) rotate(-15)"><path d="M0 -26 v44 M-14 -14 h28 M-20 10 q20 22 40 0" fill="none" stroke="#adb5bd" stroke-width="6" stroke-linecap="round"/><circle cy="-30" r="6" fill="none" stroke="#adb5bd" stroke-width="5"/></g>
    ${shoulders('#14213d', '#fca311', `<circle cx="78" cy="180" r="4" fill="#fca311" ${thin}/><circle cx="78" cy="198" r="4" fill="#fca311" ${thin}/><circle cx="122" cy="180" r="4" fill="#fca311" ${thin}/><circle cx="122" cy="198" r="4" fill="#fca311" ${thin}/>`)}
    ${neck('#d4a373')}${ears('#d4a373')}${head('#d4a373')}
    <path d="M60 96 C52 120 58 140 66 148 C70 130 68 112 70 98 Z" fill="#ced4da" ${line}/><path d="M140 96 C148 120 142 140 134 148 C130 130 132 112 130 98 Z" fill="#ced4da" ${line}/>
    <path d="M58 80 C60 44 140 44 142 80 Z" fill="#fff" ${line}/><path d="M50 80 h100 l-8 10 h-84 Z" fill="#14213d" ${line}/><path d="M86 64 h28" stroke="#fca311" stroke-width="5"/>
    ${eyes({y:100, gap:14, kind:'happy'})}${brows({y:90, gap:14, tilt:-2, colour:'#ced4da'})}${nose(112)}${mouth('grin', 122)}
    <path d="M76 110 l-6 4 M124 110 l6 4" stroke="${K}" stroke-width="2" opacity=".5"/>`,

  'the-headmistress':() => `${backdrop('head', '#f8edeb', '#6d2e46')}
    <g transform="translate(150 150) rotate(12)"><rect x="-8" y="-40" width="16" height="64" rx="3" fill="#e9c46a" ${line}/><path d="M-8 -30 h16 M-8 -20 h16" stroke="${K}" stroke-width="1.6"/></g>
    ${shoulders('#6d2e46', '#d5bdaf', `<circle cx="100" cy="176" r="7" fill="#d5bdaf" ${thin}/><circle cx="100" cy="176" r="3" fill="#a26769"/>`)}
    ${neck('#f3d3bd')}${ears('#f3d3bd')}${head('#f3d3bd')}
    <path d="M62 92 C56 52 144 52 138 92 C132 76 120 66 100 66 C80 66 68 76 62 92 Z" fill="#dee2e6" ${line}/>
    <ellipse cx="100" cy="48" rx="20" ry="14" fill="#dee2e6" ${line}/><path d="M86 46 q14 8 28 0" fill="none" ${thin}/>
    ${eyes({y:94, gap:16})}${brows({y:82, gap:16, tilt:-4, w:14})}
    <path d="M72 100 h20 a10 6 0 0 1 -20 0 Z M108 100 h20 a10 6 0 0 1 -20 0 Z" fill="#ffffff55" ${thin}/><path d="M92 100 h16" ${thin}/>
    ${nose(112)}${mouth('shush', 122)}`,
};

// Only a cleared roster ID can resolve a file. Keep the Classic indexes separate.
const portraits = new Map(Object.entries({...art, ...legends}));
export const portraitPath = (id, small = false) => portraits.has(id)
  ? '/ink/turnbuckle/' + id + (small ? '-small' : '') + '.webp' : null;

/** Inline medallion fallback under the handheld print, or a neutral silhouette for an unknown ID. */
export function portraitSvg(id, {label = '', illustrated = true} = {}) {
  const draw = portraits.get(id);
  const title = label ? `<title>${label.replace(/[<&>"]/g, '')}</title>` : '';
  const body = draw ? draw() : `${backdrop('none', '#eee', '#999')}<circle cx="100" cy="90" r="34" fill="#666"/>${shoulders('#666')}`;
  const clipId = 'sd-c-' + (draw ? id : 'none');
  return `<svg class="sd-portrait" viewBox="0 0 200 200" role="img" aria-label="${label.replace(/[<&>"]/g, '')}" xmlns="http://www.w3.org/2000/svg">${title}
    <defs><clipPath id="${clipId}"><circle cx="100" cy="100" r="96"/></clipPath></defs>
    <g clip-path="url(#${clipId})">${body}</g><circle cx="100" cy="100" r="96" fill="none" stroke="${K}" stroke-width="5"/>
    ${illustrated && draw ? `<image href="${portraitPath(id,true)}" x="0" y="0" width="200" height="200" preserveAspectRatio="xMidYMid slice"/>` : ''}</svg>`;
}

export const portraitIds = Object.freeze(Object.keys(art));
/** The Main Event Hall of Fame portraits (not part of Slam Deck's roster). */
export const legendPortraitIds = Object.freeze(Object.keys(legends));
