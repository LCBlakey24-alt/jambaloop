// The eight Relic Riot characters added on 2 December 2026, drawn in the Moonmoss print style (kit.mjs).
// Each character has: a scene (their own place at night), a figure in two poses ('portrait': a friendly
// head-and-shoulders, 'cast': mid-move) and an effect for their signature card print.
// Their look follows the roster text in relic-riot-game.js and the vector portraits they replace.
import {INK, shape, ellipsePath, circlePath, line, dot, flat, eye, sleepyEye, brow, blush, freckles, twinkle, rng,
  fern, leaf, lantern, bokeh, stringLights, moon, cloudBand, swoosh, sparkles, stars, uid} from './kit.mjs';

const sky = (w, h, top, bottom, id = uid('sky')) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient><rect width="${w}" height="${h}" fill="url(#${id})"/>`;
const stripes = (clipD, colour, step, width, angle, box = [0, 0, 400, 400]) => {
  const clip = uid('clip');
  const rows = [];
  for (let y = box[1] - box[3]; y < box[1] + box[3] * 2; y += step) rows.push(`<rect x="${box[0] - box[2]}" y="${y}" width="${box[2] * 3}" height="${width}" fill="${colour}"/>`);
  return `<clipPath id="${clip}"><path d="${clipD}"/></clipPath><g clip-path="url(#${clip})"><g transform="rotate(${angle} ${box[0] + box[2] / 2} ${box[1] + box[3] / 2})">${rows.join('')}</g></g>`;
};
// Inked shape with stripes laid in before the shading, so the stripes take the same light.
const stripedShape = (d, base, stripe, step, width, angle, options = {}, box) => {
  const {sw = 5, light = 'tl'} = options;
  return `<g>${flat(d, base)}${stripes(d, stripe, step, width, angle, box)}${shape(d, 'none', {sw, light, hatch:options.hatch ?? true})}</g>`;
};

/* ------------------------------------------------------------------ Pip Thimble, Sock Wizard (#c9a6ff) */
const pip = {
  id:'wizard', name:'Pip Thimble',
  scene(w, h) {
    // A tower library after hours: tall shelves, floating candles, a round window full of stars.
    const random = rng(11);
    const shelves = [];
    for (let i = 0; i < 6; i++) {
      const x = i * w / 5 - 40;
      shelves.push(shape(`M${x} ${h}V${h * .18 + (i % 2) * 30}h${w / 6}V${h}Z`, '#2e2546', {sw:3, hatch:true, light:'tr'}));
      for (let row = 0; row < 7; row++) {
        let bx = x + 8;
        const by = h * .24 + (i % 2) * 30 + row * h * .11;
        while (bx < x + w / 6 - 12) {
          const bw = 7 + random() * 9, bh = h * .07 + random() * h * .02;
          shelves.push(`<rect x="${bx.toFixed(1)}" y="${(by + h * .09 - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${['#5b3f78', '#7c5b3c', '#3f5a6d', '#7a3f55', '#6b6a3a'][Math.floor(random() * 5)]}" stroke="${INK}" stroke-width="1.6" opacity=".8"/>`);
          bx += bw + 1;
        }
        shelves.push(line(`M${x} ${by + h * .09}h${w / 6}`, '#1a1428', 4));
      }
    }
    const candles = [[w * .12, h * .2], [w * .86, h * .16], [w * .74, h * .42], [w * .2, h * .55], [w * .93, h * .62]].map(([x, y]) =>
      `<circle cx="${x}" cy="${y}" r="34" fill="url(#lampGlow)" opacity=".7"/>${shape(`M${x - 6} ${y}h12v22h-12Z`, '#efe2c6', {sw:2.4, hatch:false})}<path d="M${x} ${y - 14}q6 8 0 13q-6-5 0-13Z" fill="#ffd35c" stroke="${INK}" stroke-width="1.6"/>`).join('');
    return sky(w, h, '#2b2047', '#140f22') + `<circle cx="${w * .5}" cy="${h * .2}" r="${h * .2}" fill="#1d2142" stroke="#c9a66b" stroke-width="7"/>${stars(5, 40, [w * .5 - h * .18, h * .04, h * .36, h * .32])}`
      + shelves.join('') + candles + sparkles(4, 16, [0, 0, w, h * .7], '#d8c2ff');
  },
  figure(pose) {
    const cast = pose === 'cast';
    const skin = '#eab48f';
    // The hat is a giant striped sock: the cuff on his head, the heel bend, and the toe flopping over.
    const hat = cast ? 'M122 168C112 120 120 64 152 34C178 10 230 6 262 22C292 36 312 62 304 90C296 112 270 110 262 92C254 74 238 66 224 72C206 82 222 128 280 166Z'
      : 'M124 168C120 118 132 70 164 40C190 16 238 14 266 34C292 52 300 84 286 104C272 122 248 112 244 94C240 78 228 72 218 80C200 96 228 134 278 166Z';
    const robe = 'M54 410C60 340 92 300 140 288Q200 312 262 288C310 300 342 340 348 410Z';
    const arm = cast ? 'M276 320C300 296 318 262 334 226L352 236C340 276 318 316 292 340Z' : 'M262 330C282 326 300 318 312 304L322 322C306 342 282 352 262 350Z';
    const wand = cast ? 'M338 232L358 186L352 170L372 128' : 'M312 316L330 266L322 248L338 204';
    const tip = cast ? [372, 124] : [338, 200];
    return `<g${cast ? ' transform="rotate(-6 200 300) translate(-6 6)"' : ''}>
    ${shape(robe, '#5d4596', {light:'tl'})}
    ${line('M112 300q20 40 10 110M288 300q-20 40-10 110', '#3e2d6b', 4)}
    ${twinkle(96, 370, 9, '#f2d27a', 2)}${twinkle(316, 360, 7, '#f2d27a', 2)}${twinkle(150, 392, 6, '#f2d27a', 2)}
    ${shape('M124 292Q200 336 276 292L288 312Q200 362 112 312Z', '#c9a6ff', {light:'down', hatch:false})}
    ${shape(ellipsePath(138, 214, 14, 20), skin, {sw:4, hatch:false})}${shape(ellipsePath(262, 214, 14, 20), skin, {sw:4, hatch:false})}
    ${shape(ellipsePath(200, 210, 62, 64), skin)}
    ${freckles(166, 232, 10, '#b06a4a')}${freckles(236, 232, 10, '#b06a4a')}
    ${shape('M140 238C132 268 150 316 200 330C250 316 268 268 260 238C246 256 226 262 200 258C174 262 154 256 140 238Z', '#f3eee6', {light:'down', sw:4.5})}
    ${line('M168 276q6 20 2 34M200 282v34M232 276q-6 20-2 34', '#c9c2b8', 2.5)}
    ${shape(ellipsePath(200, 226, 13, 11), '#e58f7f', {sw:3.5, hatch:false})}
    ${shape('M200 240C186 236 170 244 162 256C176 254 190 252 200 246C210 252 224 254 238 256C230 244 214 236 200 240Z', '#f6f2ea', {sw:3.5, hatch:false})}
    ${cast ? shape(ellipsePath(200, 262, 10, 9), '#6e2a3a', {sw:3.5, hatch:false}) : line('M186 262q14 9 28 0', INK, 3.5)}
    ${eye(178, 200, 12, {iris:'#6a4bb0', look:cast ? [1, -.4] : [.2, 0]})}${eye(224, 200, 12, {iris:'#6a4bb0', look:cast ? [1, -.4] : [.2, 0]})}
    <circle cx="177" cy="200" r="19" fill="#bfe3ff" fill-opacity=".14" stroke="#c99a48" stroke-width="4.5"/><circle cx="225" cy="202" r="19" fill="#bfe3ff" fill-opacity=".14" stroke="#c99a48" stroke-width="4.5"/>
    ${line('M196 200q5-4 10 0', '#c99a48', 3.5)}${line('M159 196l-18-6M244 198l17-4', '#c99a48', 3)}
    ${shape('M152 176q20-16 42-2q-20 2-42 2Z', '#f3eee6', {sw:3.2, hatch:false})}${shape('M206 174q22-14 44 4q-24-2-44-4Z', '#f3eee6', {sw:3.2, hatch:false})}
    ${stripedShape(hat, '#8f6fd1', '#c9a6ff', 30, 14, -24)}
    ${shape('M116 168Q200 186 284 164L290 182Q200 208 110 186Z', '#efe6ff', {light:'down', hatch:false})}
    ${line('M126 176l6 6M146 180l5 7M168 183l4 7M192 185l3 8M216 184l2 8M240 182l1 8M262 178l1 7', '#b7a3d8', 2.4)}
    ${shape(cast ? 'M196 52l26-4 4 24-26 4Z' : 'M206 58l26-2 2 24-26 2Z', '#f2c46d', {sw:3, hatch:false})}
    ${line(cast ? 'M199 58l20-3M200 64l21-3M201 70l20-3' : 'M209 64l20-1M209 70l21-1M210 76l20-1', '#9b6e2c', 1.8)}
    ${twinkle(cast ? 150 : 158, cast ? 120 : 124, 11, '#ffe08a', 2.6)}
    ${shape(arm, '#5d4596', {sw:4.5})}
    ${line(wand, '#3a2414', 10)}${line(wand, '#a5753d', 5.5)}
    ${line(cast ? 'M341 222l10 5M345 212l10 5' : 'M314 306l10 4M317 296l10 4', '#f08a7a', 3.5)}
    ${shape(cast ? ellipsePath(342, 238, 16, 14) : ellipsePath(316, 318, 15, 13), skin, {sw:4, hatch:false})}
    <circle cx="${tip[0]}" cy="${tip[1]}" r="40" fill="url(#lampGlow)"/>${twinkle(tip[0], tip[1], cast ? 22 : 16, '#fff2b0', 3)}
    ${cast ? sparkles(21, 14, [230, 40, 150, 120], '#fff2b0') : sparkles(22, 6, [300, 160, 80, 60], '#fff2b0')}
    </g>`;
  },
  // Wonky Wand: a looping, slightly lost bolt that still finds its rival, plus the card it fetches.
  effect(w, h) {
    return swoosh(`M${w * .5} ${h * .3}C${w * .62} ${h * .05} ${w * .8} ${h * .45} ${w * .7} ${h * .55}C${w * .6} ${h * .65} ${w * .76} ${h * .2} ${w * .92} ${h * .5}`, '#d9c2ff', 9)
      + `<g transform="translate(${w * .86} ${h * .62}) rotate(14)">${shape('M-26 -36h52v72h-52Z', '#f6ead0', {sw:4, hatch:false})}${twinkle(0, 0, 16, '#8f6fd1', 2.5)}</g>`
      + sparkles(31, 18, [w * .5, h * .1, w * .45, h * .6], '#fff2b0');
  },
};

/* --------------------------------------------------------------- Captain Marigold, Kite Pilot (#ffb37a) */
const marigold = {
  id:'kite', name:'Captain Marigold', frame:'translate(200 236) scale(1.16) translate(-200 -236)',
  scene(w, h) {
    // Dusk over the rooftops: chimneys, a weather vane and a sky still warm at the bottom.
    const random = rng(23);
    const roofs = [];
    let x = -20;
    while (x < w + 20) {
      const rw = 60 + random() * 70, rh = h * (.18 + random() * .16);
      roofs.push(shape(`M${x} ${h}V${h - rh}l${rw / 2} ${-rh * .35}l${rw / 2} ${rh * .35}V${h}Z`, random() > .5 ? '#3b2b3e' : '#2f2537', {sw:3, light:'tr'}));
      if (random() > .4) roofs.push(shape(`M${x + rw * .65} ${h - rh - rh * .2}h14v${rh * .2}h-14Z`, '#4a3445', {sw:2.6, hatch:false}));
      for (let i = 0; i < 2; i++) if (random() > .4) roofs.push(`<rect x="${(x + 12 + random() * (rw - 30)).toFixed(1)}" y="${(h - rh + 20 + random() * 30).toFixed(1)}" width="10" height="13" fill="#ffcf73" stroke="${INK}" stroke-width="2"/>`);
      x += rw - 4;
    }
    return sky(w, h, '#273457', '#a65a4a') + moon(w * .2, h * .2, h * .07) + stars(9, 28, [0, 0, w, h * .4])
      + cloudBand(w * .45, h * .34, w * .5, '#4f4a6e', .8) + cloudBand(-w * .1, h * .52, w * .5, '#6d4f63', .7) + roofs.join('');
  },
  figure(pose) {
    const cast = pose === 'cast';
    const skin = '#b97b55';
    const scarfTail = cast ? 'M150 300C110 290 70 300 30 280C50 300 40 312 20 318C70 330 110 318 150 320Z' : 'M150 296C128 318 112 352 120 400L156 400C150 360 160 330 172 308Z';
    const kite = cast ? 'M290 22L356 70L322 156L262 92Z' : 'M300 120L352 160L330 230L282 178Z';
    return `<g${cast ? ' transform="rotate(8 200 260) translate(0 8)"' : ''}>
    ${cast ? swoosh('M40 380C120 330 180 260 300 100', '#ffd6a0', 6, .6) : ''}
    ${line(cast ? 'M300 104Q250 200 230 300' : 'M312 190Q290 260 268 320', '#fff1c9', 2.4)}
    ${shape(kite, '#ff9d5c', {sw:4.5})}${shape(cast ? 'M290 22L356 70L309 89Z' : 'M300 120L352 160L317 175Z', '#ffe0a8', {sw:3.5, hatch:false})}
    ${line(cast ? 'M290 22L322 156M262 92L356 70' : 'M300 120L330 230M282 178L352 160', '#7a3a1e', 3)}
    ${line(cast ? 'M322 156q-10 30 4 52q-8 16 2 34' : 'M330 230q-10 24 2 44', '#fff1c9', 2.4)}${cast ? `<path d="M318 190l-10 6 10 4ZM330 224l-10 6 10 4Z" fill="#ff9d5c" stroke="${INK}" stroke-width="2"/>` : ''}
    ${shape('M48 410C56 338 96 296 150 286Q200 300 250 286C304 296 344 338 352 410Z', '#2f5560', {light:'tl'})}
    ${shape('M118 296C130 320 168 334 200 334C232 334 270 320 282 296L262 282Q200 304 138 282Z', '#f1e2c2', {light:'down', dots:true})}
    ${line('M200 334V410M182 352h-8M182 374h-8M226 352h-8M226 374h-8', '#1a3740', 3.5)}${dot(178, 352, 4, '#e0b45a')}${dot(178, 374, 4, '#e0b45a')}
    ${shape(scarfTail, '#f08a3a', {sw:4.5})}${line(cast ? 'M140 306C100 300 70 306 40 296' : 'M150 312C138 336 132 360 134 392', '#c3601f', 3)}
    ${shape('M140 266C150 300 250 300 260 266L268 296C240 322 160 322 132 296Z', '#ffb37a', {sw:4.5, light:'down'})}
    ${shape(ellipsePath(200, 206, 64, 70), skin)}
    ${shape(ellipsePath(136, 218, 12, 18), skin, {sw:4, hatch:false})}${shape(ellipsePath(264, 218, 12, 18), skin, {sw:4, hatch:false})}
    ${shape('M132 206C126 150 156 116 200 114C244 116 274 150 268 206C260 184 244 168 232 162C214 154 186 154 168 162C156 168 140 184 132 206Z', '#7a4a2a', {sw:5})}
    ${shape('M130 196C120 220 118 250 128 274C140 270 148 252 150 232C146 216 140 204 130 196Z', '#7a4a2a', {sw:4.5})}${shape('M270 196C280 220 282 250 272 274C260 270 252 252 250 232C254 216 260 204 270 196Z', '#7a4a2a', {sw:4.5})}
    ${line('M150 140q50-22 100 0', '#a26a3e', 3)}${line('M160 128q40-18 80 0', '#a26a3e', 2.4)}
    ${freckles(170, 236, 11, '#7b4a30')}${freckles(230, 236, 11, '#7b4a30')}
    ${eye(176, 216, 11, {iris:'#4a2a18', look:cast ? [.8, -.6] : [.3, 0]})}${eye(224, 216, 11, {iris:'#4a2a18', look:cast ? [.8, -.6] : [.3, 0]})}
    ${brow('M162 198q14-8 28 0', 4.5)}${brow('M210 198q14-8 28 0', 4.5)}
    ${line('M200 222q-4 12 2 16', '#7b4a30', 3)}
    ${cast ? shape('M180 250Q200 268 222 250Q214 272 200 272Q186 272 180 250Z', '#7a2f2a', {sw:3.5, hatch:false}) + flat('M186 252q14 6 30 0v4q-15 5-30 0Z', '#fff') : line('M182 252q18 14 36 0', INK, 4)}
    ${blush(160, 244, 10, '#d8584a')}${blush(240, 244, 10, '#d8584a')}
    ${shape('M126 168Q200 134 274 168L276 184Q200 152 124 184Z', '#5a321a', {sw:4, hatch:false})}
    <g transform="translate(0 ${cast ? -6 : 0})">${shape(circlePath(170, 160, 22), '#c9973e', {sw:4.5, hatch:false})}${shape(circlePath(230, 160, 22), '#c9973e', {sw:4.5, hatch:false})}
    ${shape(circlePath(170, 160, 15), '#8fd3ea', {sw:3, hatch:false})}${shape(circlePath(230, 160, 15), '#8fd3ea', {sw:3, hatch:false})}
    ${line('M162 152l8-4M222 152l8-4', '#ffffff', 3)}${line('M192 160h16', '#c9973e', 5)}</g>
    <g transform="translate(118 300) rotate(-20)">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-11" rx="7" ry="12" transform="rotate(${a})" fill="#ffb02e" stroke="${INK}" stroke-width="2.4"/>`).join('')}${dot(0, 0, 7, '#c8571c', {stroke:INK, 'stroke-width':2.4})}</g>
    ${cast ? shape('M288 300C300 270 300 240 296 214L318 210C324 242 322 276 310 308Z', '#2f5560', {sw:4.5}) + shape(ellipsePath(306, 206, 14, 12), skin, {sw:4, hatch:false}) : ''}
    </g>`;
  },
  // Loop the Loop: a kite trail drawing a loop, with a second swoop already starting.
  effect(w, h) {
    return swoosh(`M${w * .45} ${h * .7}C${w * .6} ${h * .2} ${w * .95} ${h * .25} ${w * .8} ${h * .5}C${w * .68} ${h * .7} ${w * .6} ${h * .3} ${w * .9} ${h * .15}`, '#ffcf8a', 10)
      + `<g transform="translate(${w * .9} ${h * .15}) rotate(30) scale(.7)">${shape('M0 -40L34 0L0 52L-34 0Z', '#ff9d5c', {sw:4})}${line('M0 -40V52M-34 0H34', '#7a3a1e', 3)}</g>` + sparkles(41, 12, [w * .5, h * .1, w * .45, h * .6], '#ffe2b0');
  },
};

/* ------------------------------------------------------------------ Grumble Gus, Bridge Troll (#b9c27a) */
const gus = {
  id:'troll', name:'Grumble Gus',
  scene(w, h) {
    // Under his bridge: a mossy stone arch, black water with moon ripples, reeds.
    const random = rng(37);
    const stones = [];
    for (let i = 0; i < 13; i++) {
      const a = Math.PI + i * Math.PI / 12, a2 = Math.PI + (i + 1) * Math.PI / 12;
      const cx = w * .5, cy = h * .62, r1 = w * .44, r2 = w * .62;
      const p = (r, t) => `${(cx + Math.cos(t) * r).toFixed(1)} ${(cy + Math.sin(t) * r * .9).toFixed(1)}`;
      stones.push(shape(`M${p(r1, a)}L${p(r2, a)}L${p(r2, a2)}L${p(r1, a2)}Z`, i % 2 ? '#4c5250' : '#5a5f58', {sw:3.5, light:'tr'}));
    }
    const moss = Array.from({length:22}, () => { const x = random() * w, y = h * .02 + random() * h * .22; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(8 + random() * 14).toFixed(1)}" ry="${(4 + random() * 6).toFixed(1)}" fill="#6f8a3e" stroke="${INK}" stroke-width="2"/>`; }).join('');
    const reeds = Array.from({length:14}, (_, i) => { const x = (i < 7 ? 0 : w * .78) + random() * w * .22; return line(`M${x.toFixed(1)} ${h}q${(random() * 20 - 10).toFixed(1)} ${-h * .2} ${(random() * 16 - 8).toFixed(1)} ${(-h * (.3 + random() * .15)).toFixed(1)}`, '#3f5a2e', 4); }).join('');
    return sky(w, h, '#1d2b2c', '#0e1718') + `<ellipse cx="${w * .5}" cy="${h * .6}" rx="${w * .44}" ry="${h * .4}" fill="#28393f"/>`
      + moon(w * .5, h * .38, h * .06) + `<rect y="${h * .72}" width="${w}" height="${h * .28}" fill="#102225"/>`
      + Array.from({length:8}, (_, i) => line(`M${w * .5 - 40 + i * 8 - i * i * 3} ${h * (.76 + i * .03)}h${30 + i * 14}`, '#e9cf88', 2.5, {opacity:.6})).join('')
      + stones.join('') + moss + reeds;
  },
  figure(pose) {
    const cast = pose === 'cast';
    const green = '#8f9a55';
    return `<g${cast ? ' transform="translate(-10 10) rotate(-5 200 300)"' : ''}>
    ${shape('M20 410C24 320 80 276 200 270C320 276 376 320 380 410Z', '#6a5a3a', {light:'tl'})}
    ${stripedShape('M96 300C140 330 260 330 304 300L320 330C262 366 138 366 80 330Z', '#b0503e', '#e6b45a', 22, 10, 90, {light:'down'})}
    ${shape('M84 178L28 142C30 184 52 214 96 226Z', green, {sw:5})}${shape('M316 178L372 142C370 184 348 214 304 226Z', green, {sw:5})}
    ${shape('M72 196C66 112 124 62 200 60C276 62 334 112 328 196C324 262 270 304 200 306C130 304 76 262 72 196Z', green)}
    ${[[110, 120, 7], [282, 132, 6], [130, 250, 5], [270, 254, 6], [248, 98, 5]].map(([x, y, r]) => shape(circlePath(x, y, r), '#a4ae66', {sw:2.6, hatch:false})).join('')}
    ${shape('M150 92C170 70 230 70 250 92C232 84 214 82 200 84C186 82 168 84 150 92Z', '#6f8a3e', {sw:3.5, hatch:false})}
    ${shape('M196 64q4-22 16-26q10 8 4 26Z', '#d36b4c', {sw:3, hatch:false})}${dot(208, 48, 3, '#fbe9d0')}${line('M204 64v10', '#efe2c6', 4)}
    ${cast ? sleepyEye(158, 172, 20, {lidColour:'#7b8546', look:[.6, 0]}) + sleepyEye(242, 172, 20, {lidColour:'#7b8546', look:[.6, 0]}) : sleepyEye(158, 172, 20, {lidColour:'#7b8546'}) + sleepyEye(242, 172, 20, {lidColour:'#7b8546'})}
    ${shape(cast ? 'M126 142Q160 132 190 154L186 164Q158 148 128 154Z' : 'M124 148Q156 136 188 150L186 160Q156 150 126 160Z', '#5e6a33', {sw:4, hatch:false})}
    ${shape(cast ? 'M274 142Q240 132 210 154L214 164Q242 148 272 154Z' : 'M276 148Q244 136 212 150L214 160Q244 150 274 160Z', '#5e6a33', {sw:4, hatch:false})}
    ${shape('M200 168C226 168 240 196 238 218C236 238 220 248 200 248C180 248 164 238 162 218C160 196 174 168 200 168Z', '#b9c27a')}
    ${dot(188, 234, 5, '#4d5a2a')}${dot(212, 234, 5, '#4d5a2a')}${dot(218, 200, 4, '#d8dca0')}
    ${cast ? shape('M150 266Q200 296 250 266Q246 292 200 294Q154 292 150 266Z', '#3d2420', {sw:4.5, hatch:false}) : line('M148 272Q200 252 252 272', INK, 5)}
    ${shape(cast ? 'M164 276l10-26 12 28Z' : 'M164 270l8-22 12 20Z', '#f4efd8', {sw:3.5, hatch:false})}${shape(cast ? 'M236 276l-10-26-12 28Z' : 'M236 270l-8-22-12 20Z', '#f4efd8', {sw:3.5, hatch:false})}
    ${cast ? '' : line('M120 260q-8 6-4 14M282 262q8 6 4 14', '#5e6a33', 3)}
    <g transform="translate(${cast ? '300 200' : '322 300'}) rotate(${cast ? -12 : 6})">${line('M0 30V130', '#4a3520', 12)}${line('M0 30V130', '#7a5a34', 6)}
    ${shape('M-46 -30h92v62h-92Z', '#c9a66b', {sw:5})}${line('M-40 -14h80M-40 4h80M-40 20h80', '#9a7a48', 2)}
    ${shape(circlePath(0, 2, 18), '#f0c95a', {sw:4, hatch:false})}${shape(circlePath(0, 2, 11), '#e2b23e', {sw:2.6, hatch:false})}</g>
    ${shape(cast ? ellipsePath(298, 240, 26, 22) : ellipsePath(318, 340, 26, 22), green, {sw:4.5})}
    ${cast ? sparkles(53, 8, [250, 120, 120, 80], '#ffe08a') : ''}
    </g>`;
  },
  // Toll, Please: the toll board slams down and a card shakes loose from the rival's hand.
  effect(w, h) {
    return `${Array.from({length:7}, (_, i) => line(`M${w * .72} ${h * .58}l${Math.cos(i * .9 - 2.6) * 70} ${Math.sin(i * .9 - 2.6) * 70}`, '#ffe08a', 5, {opacity:.85})).join('')}
    <g transform="translate(${w * .86} ${h * .3}) rotate(-24)">${shape('M-24 -34h48v68h-48Z', '#f6ead0', {sw:4, hatch:false})}${line('M-12 -16h24M-12 0h24M-12 16h16', '#c9a66b', 3)}</g>
    ${sparkles(61, 14, [w * .55, h * .15, w * .4, h * .55], '#ffe08a')}`;
  },
};

/* ------------------------------------------------------------------- Fizzwick, Soda Slime (#7fe0c3) */
const fizzwick = {
  id:'slime', name:'Fizzwick',
  scene(w, h) {
    // A grotto spring: violet rock, glowing mint pools and little cave mushrooms, like the Relic Rattle print.
    const random = rng(47);
    const rocks = [];
    for (let i = 0; i < 9; i++) {
      const x = random() * w, y = random() * h * .6, r = 40 + random() * 60;
      rocks.push(shape(ellipsePath(x, y, r, r * .8), i % 2 ? '#3a2446' : '#2e1d3a', {sw:3, light:'tr'}));
    }
    const shrooms = [[w * .1, h * .86, 1], [w * .18, h * .9, .7], [w * .86, h * .84, 1.1], [w * .93, h * .9, .7]].map(([x, y, s]) =>
      `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="-26" r="34" fill="#9ff0d6" opacity=".2" filter="url(#softGlow)"/>${shape('M-5 0V-24h10V0Z', '#efe2c6', {sw:2.6, hatch:false})}${shape('M-24 -22Q0 -52 24 -22Z', '#d08ab8', {sw:3, hatch:false})}${dot(-8, -32, 3, '#fbe9f0')}${dot(8, -30, 2.5, '#fbe9f0')}</g>`).join('');
    return sky(w, h, '#221532', '#120b1c') + rocks.join('')
      + `<ellipse cx="${w * .5}" cy="${h * .9}" rx="${w * .6}" ry="${h * .16}" fill="#2f8c7c" opacity=".55"/><ellipse cx="${w * .5}" cy="${h * .9}" rx="${w * .5}" ry="${h * .11}" fill="#7fe0c3" opacity=".25" filter="url(#glow)"/>`
      + Array.from({length:18}, () => { const x = random() * w, y = random() * h; const r = 2 + random() * 6; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="none" stroke="#b8f5e2" stroke-width="1.8" opacity=".6"/>`; }).join('') + shrooms;
  },
  figure(pose) {
    const cast = pose === 'cast';
    const body = cast ? 'M50 400C40 300 70 190 160 150C250 112 330 160 350 260C362 320 360 370 356 400Z' : 'M44 400C40 290 90 170 200 160C310 170 360 290 356 400Z';
    const clip = uid('slime');
    const bubbles = rng(71);
    return `<g>
    ${shape(cast ? 'M232 152L264 52L300 36' : 'M222 166L252 66L290 52', 'none', {sw:0, hatch:false, shade:false})}
    ${line(cast ? 'M232 156L264 56L304 40' : 'M222 170L252 70L292 56', INK, 20)}${line(cast ? 'M232 156L264 56L304 40' : 'M222 170L252 70L292 56', '#ff8fa3', 13)}
    ${line(cast ? 'M238 136l6-20M248 106l6-20' : 'M228 150l6-20M238 120l6-20', '#fff0f3', 5)}
    <clipPath id="${clip}"><path d="${body}"/></clipPath>
    ${flat(body, '#4fc3a5')}
    <g clip-path="url(#${clip})"><ellipse cx="200" cy="420" rx="200" ry="120" fill="#2f9c83"/>
    ${Array.from({length:16}, () => { const x = 80 + bubbles() * 240, y = 220 + bubbles() * 170, r = 4 + bubbles() * 12; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#c8f7ea" fill-opacity=".25" stroke="#e6fff7" stroke-width="2.2"/>${dot((x - r * .35).toFixed(1), (y - r * .35).toFixed(1), (r * .25).toFixed(1), '#fff', {opacity:.8})}`; }).join('')}
    <rect width="400" height="400" fill="url(#dotsLight)" opacity=".6"/></g>
    ${shape(body, 'none', {light:'tl', hatch:true})}
    ${line(cast ? 'M100 260q10-60 60-86' : 'M92 262q18-64 72-90', '#e6fff7', 9)}${line(cast ? 'M86 300q0-14 4-24' : 'M80 300q0-14 4-24', '#e6fff7', 7)}
    ${eye(cast ? 196 : 162, cast ? 236 : 262, 26, {iris:'#16342d', look:cast ? [.8, -.3] : [0, 0], white:'#f4fff9'})}${eye(cast ? 262 : 238, cast ? 236 : 262, 26, {iris:'#16342d', look:cast ? [.8, -.3] : [0, 0], white:'#f4fff9'})}
    ${cast ? shape('M210 290Q236 320 266 290Q260 322 236 324Q214 322 210 290Z', '#16342d', {sw:4, hatch:false}) + flat('M222 308q14 8 28 0q-2 12-14 12t-14-12Z', '#ff8fa3') : shape('M176 312Q200 334 224 312Q218 332 200 334Q182 332 176 312Z', '#16342d', {sw:4, hatch:false})}
    ${blush(cast ? 172 : 132, cast ? 280 : 300, 13, '#ff8fa3')}${blush(cast ? 290 : 268, cast ? 280 : 300, 13, '#ff8fa3')}
    ${[[70, 130, 9], [110, 90, 6], [320, 120, 11], [350, 80, 6], [290, 60, 5], [60, 60, 5]].map(([x, y, r]) => `<circle cx="${cast ? x + 20 : x}" cy="${y}" r="${r}" fill="#c8f7ea" fill-opacity=".2" stroke="#e6fff7" stroke-width="2.6"/>${dot((cast ? x + 20 : x) - r * .35, y - r * .35, r * .28, '#fff')}`).join('')}
    ${cast ? Array.from({length:9}, (_, i) => `<path d="M${330 + i * 6} ${240 + i * 12}q14 -4 24 4" fill="none" stroke="#b8f5e2" stroke-width="3" stroke-linecap="round" opacity=".8"/>`).join('') + sparkles(81, 10, [300, 180, 90, 140], '#c8f7ea') : ''}
    </g>`;
  },
  // Sticky Splat: a mint splat that slides straight past a shield and sticks.
  effect(w, h) {
    const cx = w * .78, cy = h * .5;
    return `<g transform="translate(${w * .62} ${h * .52})" opacity=".85">${shape('M-30 -50Q0 -60 26 -46L30 50Q0 62 -28 50Z', '#e6d29a', {sw:4})}${line('M0 -48V54', '#a8894c', 3)}</g>
    ${shape(`M${cx - 60} ${cy}C${cx - 70} ${cy - 40} ${cx - 40} ${cy - 30} ${cx - 30} ${cy - 56}C${cx - 10} ${cy - 40} ${cx + 10} ${cy - 70} ${cx + 22} ${cy - 44}C${cx + 50} ${cy - 50} ${cx + 44} ${cy - 18} ${cx + 66} ${cy - 6}C${cx + 50} ${cy + 16} ${cx + 70} ${cy + 40} ${cx + 36} ${cy + 44}C${cx + 22} ${cy + 70} ${cx - 10} ${cy + 46} ${cx - 30} ${cy + 58}C${cx - 40} ${cy + 30} ${cx - 76} ${cy + 30} ${cx - 60} ${cy}Z`, '#7fe0c3', {sw:4.5})}
    ${dot(cx + 90, cy - 50, 9, '#7fe0c3', {stroke:INK, 'stroke-width':3})}${dot(cx - 90, cy + 60, 7, '#7fe0c3', {stroke:INK, 'stroke-width':3})}${dot(cx + 70, cy + 76, 6, '#7fe0c3', {stroke:INK, 'stroke-width':3})}
    ${swoosh(`M${w * .38} ${h * .48}C${w * .5} ${h * .4} ${w * .6} ${h * .44} ${cx - 50} ${cy}`, '#b8f5e2', 8)}`;
  },
};

/* --------------------------------------------------------------------- Snaggle, Sock Goblin (#9ad36b) */
const sockColours = [['#f08a7a', '#fff1e6'], ['#7fb4e6', '#2f4f7a'], ['#f2c46d', '#7a4f9a'], ['#9ad36b', '#3f5a2c'], ['#e6ecf7', '#d8584a']];
const sock = (x, y, angle, scale, [base, stripe]) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${stripedShape('M-12 -40h24v40q0 14 16 14h10q10 0 10 12q0 12 -14 12h-30q-16 0 -16 -18Z', base, stripe, 12, 5, 0, {sw:3.5, hatch:false}, [-20, -40, 70, 80])}</g>`;
const snaggle = {
  id:'goblin', name:'Snaggle',
  scene(w, h) {
    // A washing line of odd socks strung between two crooked trees, under the moon.
    const line1 = `M-10 ${h * .2}Q${w * .5} ${h * .34} ${w + 10} ${h * .16}`;
    const socks = Array.from({length:7}, (_, i) => {
      const t = (i + .5) / 7, x = t * w, y = h * .2 + Math.sin(t * Math.PI) * h * .1 - t * h * .04;
      return `${line(`M${x - 6} ${y - 2}l-4 8M${x + 6} ${y - 2}l4 8`, '#d9c4a0', 2.6)}${sock(x, y + 46, i % 2 ? 6 : -4, .9, sockColours[i % sockColours.length])}`;
    }).join('');
    return sky(w, h, '#1f3326', '#0d1610') + moon(w * .78, h * .12, h * .06) + stars(17, 30, [0, 0, w, h * .5])
      + shape(`M0 ${h}V${h * .1}q30 -20 40 10v${h}Z`, '#2c2a22', {sw:3}) + shape(`M${w} ${h}V${h * .06}q-34 -10 -42 14v${h}Z`, '#2c2a22', {sw:3, light:'tr'})
      + line(line1, '#d9c4a0', 2.4) + socks
      + `<path d="M0 ${h}V${h * .8}q${w * .2} -40 ${w * .4} 0t${w * .6} -10V${h}Z" fill="#1c2c1c"/>` + fern(w * .05, h, h * .36, -70, '#3f6b4b') + fern(w * .95, h, h * .34, -110, '#365e40', {flip:-1});
  },
  figure(pose) {
    const cast = pose === 'cast';
    const green = '#9ad36b';
    return `<g${cast ? ' transform="rotate(-7 200 300) translate(-14 4)"' : ''}>
    ${shape(cast ? 'M244 300C300 250 380 270 384 340C388 400 330 420 270 410Z' : 'M250 290C320 260 392 300 384 370C376 420 300 424 260 400Z', '#a8845a', {sw:5})}
    ${line(cast ? 'M262 316q40-26 84-10' : 'M266 304q44-20 92 4', '#6b5332', 4)}
    ${sock(cast ? 300 : 316, cast ? 296 : 286, cast ? -50 : -30, .9, sockColours[1])}${sock(cast ? 344 : 352, cast ? 300 : 300, cast ? 10 : 20, .8, sockColours[2])}
    ${shape('M70 410C76 340 110 300 160 292Q200 306 240 292C290 300 322 340 330 410Z', '#5b4a7a', {light:'tl'})}
    ${shape('M142 296L200 360L258 296L246 410H154Z', '#c9973e', {sw:4.5, light:'down'})}${dot(200, 372, 5, '#7a4f2a')}${dot(200, 394, 5, '#7a4f2a')}
    ${shape('M150 330h22v22h-22Z', '#d8584a', {sw:3, hatch:false})}${line('M152 332l18 18M170 332l-18 18', '#fff1e6', 1.6)}
    ${shape(cast ? 'M118 196L6 124C14 190 60 230 120 242Z' : 'M120 192L10 150C22 210 68 238 124 240Z', green, {sw:5})}${shape(cast ? 'M282 196L394 124C386 190 340 230 280 242Z' : 'M280 192L390 150C378 210 332 238 276 240Z', green, {sw:5})}
    ${shape(cast ? 'M110 190L40 150C50 186 80 210 112 216Z' : 'M114 194L40 170C54 206 84 222 116 224Z', '#e49a8c', {sw:3, hatch:false, opacity:.85})}${shape(cast ? 'M290 190L360 150C350 186 320 210 288 216Z' : 'M286 194L360 170C346 206 316 222 284 224Z', '#e49a8c', {sw:3, hatch:false, opacity:.85})}
    ${dot(cast ? 362 : 360, cast ? 170 : 186, 8, 'none', {stroke:'#f2c46d', 'stroke-width':4})}
    ${shape('M116 206C112 140 150 104 200 102C250 104 288 140 284 206C282 260 246 296 200 298C154 296 118 260 116 206Z', green)}
    ${eye(166, 196, 22, {iris:'#d5a21e', look:cast ? [.9, 0] : [.4, .1], white:'#fdf6c9'})}${eye(236, 196, 22, {iris:'#d5a21e', look:cast ? [.9, 0] : [.4, .1], white:'#fdf6c9'})}
    ${brow(cast ? 'M140 168q24-16 46 0' : 'M142 166q22-12 44 2', 5)}${brow(cast ? 'M214 168q24-16 46 0' : 'M214 168q22-14 44-2', 5)}
    ${shape('M196 210q8 20 22 24q-14 8-26 0Z', '#7bb550', {sw:3.5, hatch:false})}
    ${shape('M150 248Q200 290 256 244Q246 280 200 284Q160 282 150 248Z', '#3a2418', {sw:4.5, hatch:false})}
    ${shape('M168 256l8 14 8-12ZM232 254l-6 16-10-12Z', '#fdf6c9', {sw:2.6, hatch:false})}
    ${blush(144, 236, 11, '#e9767a')}${blush(258, 236, 11, '#e9767a')}
    ${stripedShape(cast ? 'M150 116C146 84 166 58 196 52C222 48 248 60 250 84C250 96 240 104 226 100C224 80 210 74 196 80C180 88 182 104 186 116Z' : 'M150 114C150 82 170 60 198 56C226 52 252 66 252 90C252 102 240 108 228 102C226 84 212 78 198 84C182 92 184 104 188 114Z', '#f08a7a', '#fff1e6', 14, 6, 10)}
    ${shape(cast ? 'M144 120Q170 104 196 120L192 132Q170 120 148 132Z' : 'M146 118Q170 106 194 118L190 128Q170 118 150 128Z', '#fff1e6', {sw:3.5, hatch:false})}
    ${shape(cast ? ellipsePath(110, 340, 22, 18) : ellipsePath(116, 360, 22, 18), green, {sw:4.5})}
    ${cast ? sparkles(91, 8, [280, 120, 100, 100], '#fdf6c9') : ''}
    </g>`;
  },
  // Pickpocket: a quick green hand lifts a card out of a rival's fan and a fresh one flips up.
  effect(w, h) {
    const card = (x, y, a, fill = '#f6ead0') => `<g transform="translate(${x} ${y}) rotate(${a})">${shape('M-22 -32h44v64h-44Z', fill, {sw:4, hatch:false})}${twinkle(0, 0, 10, '#9ad36b', 2)}</g>`;
    return `${card(w * .78, h * .6, -18, '#e8dcc0')}${card(w * .84, h * .58, 0, '#e8dcc0')}${card(w * .9, h * .6, 16, '#e8dcc0')}
    ${swoosh(`M${w * .86} ${h * .5}C${w * .8} ${h * .2} ${w * .66} ${h * .16} ${w * .56} ${h * .3}`, '#c8f29e', 8)}
    ${card(w * .6, h * .26, -30)}${sparkles(97, 12, [w * .5, h * .1, w * .45, h * .6], '#fdf6c9')}`;
  },
};

/* ---------------------------------------------------------------- Madame Moth, Jumper Nibbler (#d9b8a3) */
const moth = {
  id:'moth', name:'Madame Moth',
  scene(w, h) {
    // A grand dressing room: patterned wallpaper, a wardrobe of jumpers and the irresistible lamp.
    const paper = [];
    for (let y = 0; y < h; y += 48) for (let x = (y / 48) % 2 * 24; x < w; x += 48) paper.push(`<path d="M${x} ${y + 8}q8 8 0 16q-8-8 0-16Z" fill="#7a5f6a" opacity=".5"/>`);
    const jumpers = ['#b0503e', '#3f6f8a', '#d9a441', '#6b8a4a'].map((c, i) => {
      const x = w * .66 + i * w * .085, y = h * .3;
      return `${line(`M${x} ${y - 30}v-14q0-8 8-8`, '#c9a66b', 3)}${shape(`M${x - 24} ${y - 26}h48l16 30-12 8-6-10v74h-44v-74l-6 10-12-8Z`, c, {sw:3.5})}${line(`M${x - 18} ${y + 60}h36`, '#00000055', 3)}${dot(x - 6, y + 20, 4, '#2a1d28')}${dot(x + 8, y + 36, 3, '#2a1d28')}`;
    }).join('');
    return sky(w, h, '#3b2a33', '#1b1218') + paper.join('')
      + shape(`M${w * .6} ${h * .14}h${w * .4}v${h}h-${w * .4}Z`, '#4a3026', {sw:4, light:'tr'}) + jumpers
      + `<circle cx="${w * .16}" cy="${h * .3}" r="${h * .3}" fill="url(#lampGlow)"/>`
      + shape(`M${w * .16 - 46} ${h * .34}l18 -60h56l18 60Z`, '#f6dfa0', {sw:4, hatch:false}) + dot(w * .16, h * .34 + 6, 14, '#fff6cf', {stroke:INK, 'stroke-width':3})
      + line(`M${w * .16} ${h * .38}V${h}`, '#b8863f', 8) + sparkles(103, 16, [0, 0, w * .4, h * .6], '#ffe9a8');
  },
  figure(pose) {
    const cast = pose === 'cast';
    const wing = (side, angle) => {
      const s = side;
      const upper = 'M10 0C30 -90 100 -200 180 -214C226 -220 238 -176 220 -132C200 -84 130 -34 40 12Z';
      const lower = 'M24 16C90 12 160 34 172 92C180 134 140 156 104 144C62 130 36 84 16 40Z';
      return `<g transform="translate(200 250) rotate(${angle * s}) scale(${s} 1)">
      ${shape(lower, '#a07c68', {sw:5})}${line('M30 30C80 40 130 70 150 110', '#f3e2c9', 6, {'stroke-dasharray':'2 9', opacity:.8})}
      ${shape(circlePath(112, 98, 16), '#f3e2c9', {sw:3, hatch:false})}${dot(112, 98, 7, '#4a2f2a')}
      ${shape(upper, '#b9917a', {sw:5})}
      ${shape('M40 -20C70 -110 140 -176 186 -184C210 -186 214 -160 202 -134C178 -90 120 -50 60 -18Z', '#d9b8a3', {sw:3, hatch:false})}
      ${line('M60 -6C110 -60 170 -120 214 -150', '#f3e2c9', 6, {'stroke-dasharray':'2 9', opacity:.8})}
      ${shape(circlePath(150, -126, 30), '#f3e2c9', {sw:3.5, hatch:false})}${shape(circlePath(150, -126, 18), '#8a3f4a', {sw:3, hatch:false})}${dot(150, -126, 9, '#2a1d28')}${dot(144, -132, 4, '#fff')}
      ${line('M14 -4C60 -80 120 -150 176 -200M20 2C80 -40 140 -80 200 -110M28 8C80 -10 130 -30 170 -50', '#6b4a3a', 2.2)}</g>`;
    };
    return `<g>
    ${wing(-1, cast ? -14 : 0)}${wing(1, cast ? -14 : 0)}
    ${shape('M96 410C104 340 140 300 200 298C260 300 296 340 304 410Z', '#e8d7c6', {light:'tl'})}
    ${line('M150 340q50 20 100 0M140 370q60 24 120 0', '#c9b29b', 3)}
    ${shape('M112 290C130 266 160 262 176 276C186 256 214 256 224 276C240 262 270 266 288 290C298 312 260 320 250 312C244 330 216 330 206 316C196 330 170 332 158 314C146 324 104 316 112 290Z', '#fff4e6', {light:'down', sw:4.5})}
    ${Array.from({length:9}, (_, i) => dot(140 + i * 15, 316 + Math.sin(i / 8 * Math.PI) * 18, 6, '#fbf8f2', {stroke:INK, 'stroke-width':2.2})).join('')}
    ${[[176, 116, -128], [224, 116, -52]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${shape('M0 0Q50 -26 104 -4Q52 22 0 0Z', '#c9a98e', {sw:3.5, hatch:false})}${Array.from({length:9}, (_, i) => line(`M${10 + i * 10} 0l4 ${-14 + Math.abs(i - 4) * 1.6}M${10 + i * 10} 0l4 ${14 - Math.abs(i - 4) * 1.6}`, '#7a5a4a', 1.8)).join('')}${line('M0 0H104', INK, 3)}</g>`).join('')}
    ${shape('M126 196C120 140 156 108 200 108C244 108 280 140 274 196C270 250 240 278 200 278C160 278 130 250 126 196Z', '#f3e6da')}
    ${shape('M134 152C150 128 176 120 200 122C224 120 250 128 266 152C244 142 222 140 200 142C178 140 156 142 134 152Z', '#fff8ee', {sw:3, hatch:false})}
    ${eye(166, 194, 24, {iris:'#2a1d28', look:cast ? [.6, -.3] : [.2, 0], lash:true, white:'#3a2a34'})}${eye(234, 194, 24, {iris:'#2a1d28', look:cast ? [.6, -.3] : [.2, 0], lash:true, white:'#3a2a34'})}
    ${dot(156, 182, 5, '#fff')}${dot(224, 182, 5, '#fff')}
    ${cast ? shape('M184 236Q200 254 218 236Q214 256 200 258Q186 256 184 236Z', '#7a3a4a', {sw:3.5, hatch:false}) + flat('M194 238h12v6h-12Z', '#fff') : line('M182 240q18 12 36 0', INK, 4)}
    ${blush(144, 230, 12, '#e98a8a')}${blush(256, 230, 12, '#e98a8a')}
    ${cast ? `<g transform="translate(292 300) rotate(-18)">${shape('M-40 -30h80l20 34-14 8-6-10v60h-80v-60l-6 10-14-8Z', '#3f6f8a', {sw:4})}${dot(-10, 0, 7, '#1b1218')}${dot(14, 22, 5, '#1b1218')}${dot(-20, 40, 4, '#1b1218')}${line('M-34 62h68', '#2a4f66', 3)}</g>${shape(ellipsePath(256, 318, 16, 12), '#e8d7c6', {sw:4, hatch:false})}`
    : `${line('M276 300l26 -40', '#c9973e', 4)}${shape(circlePath(300, 250, 15), '#bfe3ff', {sw:4, hatch:false, opacity:.9})}${shape(circlePath(328, 254, 15), '#bfe3ff', {sw:4, hatch:false, opacity:.9})}${line('M314 252h0', '#c9973e', 4)}`}
    </g>`;
  },
  // Nibble Nibble: a jumper sleeve gets three neat holes and a little heart of warmth flies back.
  effect(w, h) {
    return `<g transform="translate(${w * .8} ${h * .5}) rotate(12)">${shape('M-60 -40h90l40 30-16 18-30-18v90h-84Z', '#d9a441', {sw:4.5})}
    ${line('M-56 70h80M-56 58h80', '#a87a2a', 3)}${[[-30, -10, 10], [0, 20, 8], [-36, 34, 6], [14, -16, 5]].map(([x, y, r]) => `<path d="M${x - r} ${y}q${r} ${-r * 1.4} ${r * 2} 0q${-r} ${r * 1.4} ${-r * 2} 0Z" fill="#1b1218" stroke="${INK}" stroke-width="2"/>`).join('')}</g>
    ${swoosh(`M${w * .7} ${h * .4}C${w * .62} ${h * .2} ${w * .5} ${h * .22} ${w * .46} ${h * .34}`, '#f6c9c9', 7)}
    <path d="M${w * .46} ${h * .3}c-8 -10 -24 -4 -20 8c3 10 20 18 20 18s17 -8 20 -18c4 -12 -12 -18 -20 -8Z" fill="#f08a8a" stroke="${INK}" stroke-width="3"/>${sparkles(107, 10, [w * .5, h * .1, w * .45, h * .6], '#fff2d0')}`;
  },
};

/* ----------------------------------------------------------------- Boulder Bob, Pebble Golem (#b7b3c9) */
const pebble = (x, y, rx, ry, fill = '#a9a5bd', angle = 0, sw = 4.5) => `<g transform="rotate(${angle} ${x} ${y})">${shape(ellipsePath(x, y, rx, ry), fill, {sw, dots:true})}</g>`;
const bob = {
  id:'golem', name:'Boulder Bob',
  scene(w, h) {
    // The standing stones on a heather hill: the same stone circle the arena is built around.
    const random = rng(113);
    const standing = [[w * .08, h * .5, 40, 150], [w * .3, h * .44, 34, 120], [w * .72, h * .46, 36, 130], [w * .94, h * .52, 44, 160]].map(([x, y, sw2, sh]) =>
      shape(`M${x - sw2} ${y + sh}L${x - sw2 * .8} ${y}Q${x} ${y - 24} ${x + sw2 * .8} ${y}L${x + sw2} ${y + sh}Z`, '#3d3a4c', {sw:3.5, light:'tr'}) + line(`M${x - 10} ${y + 30}l8 18-6 20`, '#2a2836', 2.4)).join('');
    const heather = Array.from({length:40}, () => { const x = random() * w, y = h * (.78 + random() * .2); return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}v-14" stroke="#3a4a2e" stroke-width="3"/>${dot(x.toFixed(1), (y - 14).toFixed(1), 3.6, ['#c58ad0', '#e4a8de', '#9f6fc0'][Math.floor(random() * 3)], {stroke:INK, 'stroke-width':1})}`; }).join('');
    return sky(w, h, '#252640', '#121222') + stars(29, 50, [0, 0, w, h * .5]) + moon(w * .5, h * .16, h * .07)
      + `<path d="M0 ${h * .7}Q${w * .5} ${h * .5} ${w} ${h * .7}V${h}H0Z" fill="#2a3326"/>` + standing + heather;
  },
  figure(pose) {
    const cast = pose === 'cast';
    const stone = '#a9a5bd', dark = '#8e8aa3';
    return `<g${cast ? ' transform="rotate(4 200 300)"' : ''}>
    ${pebble(cast ? 52 : 48, 352, 40, 34, dark, -10)}${pebble(cast ? 348 : 352, 352, 40, 34, dark, 10)}
    ${shape('M70 410C70 330 110 282 200 280C290 282 330 330 330 410Z', dark, {light:'tl', dots:true})}
    ${pebble(150, 340, 30, 22, stone, -8, 3.5)}${pebble(250, 330, 30, 22, '#9c98b2', 6, 3.5)}${pebble(194, 392, 26, 18, stone, 0, 3.5)}
    <circle cx="200" cy="344" r="34" fill="#ffd56e" opacity=".35" filter="url(#softGlow)"/>${twinkle(200, 344, 20, '#ffe08a', 3)}
    ${shape('M96 318q20-14 36-4q-14 14-36 4Z', '#6f9a5a', {sw:3, hatch:false})}${shape('M268 380q18-14 34-2q-14 12-34 2Z', '#6f9a5a', {sw:3, hatch:false})}
    ${shape('M108 204C100 130 146 92 200 90C254 92 300 130 292 204C288 256 250 290 200 290C150 290 112 256 108 204Z', stone, {dots:true})}
    ${line('M130 140l22 26-6 24M268 146l-16 22 10 20M196 268l6-20M118 220l16 6M282 214l-14 10', '#5d5a72', 3)}
    ${stars(131, 26, [120, 110, 160, 160], '#d8d4e8')}${stars(137, 18, [120, 110, 160, 160], '#5d5a72')}
    ${shape('M136 110C150 84 180 72 206 76C240 80 262 96 270 118C250 104 230 98 206 100C178 98 156 102 136 110Z', '#6f9a5a', {sw:4, hatch:false})}
    ${shape('M150 98q-6-18 8-24q14 6 8 24Z', '#86b06a', {sw:3, hatch:false})}${shape('M234 94q4-16 18-18q6 14-8 22Z', '#86b06a', {sw:3, hatch:false})}
    <g transform="translate(${cast ? 244 : 238} 82)">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-8" rx="6" ry="9" transform="rotate(${a})" fill="#ffd1dc" stroke="${INK}" stroke-width="2.2"/>`).join('')}${dot(0, 0, 5, '#f2c46d', {stroke:INK, 'stroke-width':2})}</g>
    <circle cx="166" cy="186" r="30" fill="#ffe9a8" opacity=".3" filter="url(#softGlow)"/><circle cx="236" cy="186" r="30" fill="#ffe9a8" opacity=".3" filter="url(#softGlow)"/>
    ${shape(cast ? 'M144 186q22-18 44 0q-22 14-44 0Z' : ellipsePath(166, 186, 16, 16), '#ffe08a', {sw:4, hatch:false})}${shape(cast ? 'M214 186q22-18 44 0q-22 14-44 0Z' : ellipsePath(236, 186, 16, 16), '#ffe08a', {sw:4, hatch:false})}
    ${cast ? '' : dot(162, 182, 5, '#fff8de') + dot(232, 182, 5, '#fff8de')}
    ${brow(cast ? 'M138 166l50 8' : 'M140 160q26-10 50 0', 7, '#6d6a82')}${brow(cast ? 'M262 166l-50 8' : 'M210 160q26-10 50 0', 7, '#6d6a82')}
    ${cast ? shape('M168 232Q200 256 232 232L228 248Q200 266 172 248Z', '#4a4760', {sw:4, hatch:false}) : line('M170 236q30 18 60 0', '#4a4760', 5)}
    ${blush(140, 222, 11, '#d98aa0')}${blush(260, 222, 11, '#d98aa0')}
    ${cast ? Array.from({length:5}, (_, i) => `<g opacity=".95">${pebble(90 + i * 60, 60 + (i % 2) * 26, 14 + (i % 3) * 3, 11 + (i % 2) * 3, i % 2 ? stone : dark, i * 30, 3.5)}</g>`).join('') + sparkles(119, 10, [60, 20, 280, 90], '#ffe9a8')
    : `<g>${shape('M300 200l34-8 10 40-38 10Z', '#cfd8ee', {sw:4})}${shape('M308 210l20-4 4 20-20 4Z', '#9fb8e0', {sw:2.6, hatch:false})}</g>`}
    </g>`;
  },
  // Landslide: pebbles pour down the hill, the bigger his shield the bigger the rocks.
  effect(w, h) {
    const random = rng(127);
    return Array.from({length:14}, (_, i) => { const x = w * .55 + random() * w * .4, y = h * .1 + i * h * .055, r = 10 + random() * 18; return pebble(x.toFixed(1), y.toFixed(1), r.toFixed(1), (r * .8).toFixed(1), random() > .5 ? '#a9a5bd' : '#8e8aa3', Math.round(random() * 90), 3.5); }).join('')
      + Array.from({length:6}, (_, i) => line(`M${w * (.55 + i * .07)} ${h * .05}l-30 ${h * .5}`, '#e9e4ff', 3, {opacity:.5})).join('')
      + `<g transform="translate(${w * .86} ${h * .78})">${shape('M-34 -40h68v50q0 30-34 40q-34-10-34-40Z', '#cfd8ee', {sw:4.5})}${shape('M-18 -24h36v30q0 18-18 24q-18-6-18-24Z', '#9fb8e0', {sw:3, hatch:false})}</g>`;
  },
};

/* --------------------------------------------------------------------- Whoops, Bedsheet Ghost (#e6ecf7) */
const whoops = {
  id:'ghost', name:'Whoops',
  scene(w, h) {
    // A draughty old hallway: a tall window full of moon, a candle sconce and a couple of crooked frames.
    return sky(w, h, '#1f2840', '#101523')
      + `<rect x="0" y="${h * .76}" width="${w}" height="${h * .24}" fill="#2a2030"/>` + Array.from({length:9}, (_, i) => line(`M${i * w / 8} ${h * .76}l-30 ${h * .24}`, '#1a1420', 3)).join('')
      + shape(`M${w * .58} ${h * .7}V${h * .18}Q${w * .74} ${h * .02} ${w * .9} ${h * .18}V${h * .7}Z`, '#33476e', {sw:7, light:'tr', hatch:false})
      + moon(w * .74, h * .3, h * .08, '#f3e6c0') + line(`M${w * .74} ${h * .08}V${h * .7}M${w * .58} ${h * .42}H${w * .9}`, '#4a3a40', 7)
      + `<g transform="rotate(-6 ${w * .16} ${h * .3})">${shape(`M${w * .06} ${h * .14}h${w * .2}v${h * .26}h-${w * .2}Z`, '#c9a66b', {sw:4})}${flat(`M${w * .08} ${h * .17}h${w * .16}v${h * .2}h-${w * .16}Z`, '#3a4a3a')}${dot(w * .16, h * .25, h * .04, '#7a8a6a')}</g>`
      + lantern(w * .36, h * .3, .9) + `<path d="M${w * .58} ${h * .7}L${w * .4} ${h}H${w}L${w * .9} ${h * .7}Z" fill="#f3e6c0" opacity=".08"/>`;
  },
  figure(pose) {
    const cast = pose === 'cast';
    const sheet = cast ? 'M70 410C70 360 60 300 80 230C92 140 140 84 206 82C272 84 316 140 326 220C336 300 360 340 380 380C350 372 340 392 320 410C300 388 280 400 262 414C240 396 220 404 200 414C180 398 160 404 140 414C120 398 96 404 70 410Z'
      : 'M64 410C70 350 66 300 80 236C94 150 142 96 200 94C258 96 306 150 320 236C334 300 330 350 336 410C316 392 296 400 280 414C262 398 240 404 222 416C206 400 186 400 170 416C152 400 132 404 116 414C100 398 82 400 64 410Z';
    return `<g>
    ${shape(sheet, '#e6ecf7', {light:'tl'})}
    ${line(cast ? 'M120 300q20 60 10 110M270 280q30 60 40 120M200 300q-4 60 0 110' : 'M120 290q14 60 6 120M280 290q-14 60-6 120M200 300q-4 60 0 110', '#8f9cbc', 3.5)}
    ${line(cast ? 'M120 150q30-40 80-50' : 'M118 156q30-42 82-50', '#ffffff', 8, {opacity:.75})}${line('M150 120q-20 40-24 90M262 126q14 40 16 80', '#b8c4dc', 3)}
    ${cast ? '' : `<circle cx="300" cy="232" r="60" fill="url(#lampGlow)"/>${shape('M276 300C300 296 316 280 318 262L300 256C296 270 286 278 272 282Z', '#e6ecf7', {sw:4})}${shape('M294 222h16v36h-16Z', '#f3e6c0', {sw:3, hatch:false})}${shape('M286 258h32l-4 8h-24Z', '#c9a66b', {sw:3, hatch:false})}<path d="M302 204q8 10 0 17q-8-7 0-17Z" fill="#ffd35c" stroke="${INK}" stroke-width="2"/>`}
    ${shape(cast ? 'M262 310h40v34h-40Z' : 'M244 320h40v34h-40Z', '#9fb8e0', {sw:3, hatch:false})}${line(cast ? 'M264 312h36M264 342h36M264 312v30M300 312v30' : 'M246 322h36M246 352h36M246 322v30M282 322v30', '#5f7cb0', 2, {'stroke-dasharray':'4 3'})}
    ${cast ? '' : `<g>${line('M106 330q30 30 64 20q30 16 60 0', '#9a9aa8', 9)}${line('M106 330q30 30 64 20q30 16 60 0', '#d8d8e4', 4, {'stroke-dasharray':'8 6'})}${shape('M222 340h22v22h-22Z', '#c9a66b', {sw:3.5, hatch:false})}${line('M228 340v-8q5-6 10 0v8', INK, 3)}</g>`}
    ${shape(ellipsePath(cast ? 176 : 164, cast ? 196 : 200, 22, cast ? 30 : 26), '#2b3046', {sw:3.5, hatch:false})}${shape(ellipsePath(cast ? 248 : 236, cast ? 196 : 200, 22, cast ? 30 : 26), '#2b3046', {sw:3.5, hatch:false})}
    ${dot(cast ? 170 : 158, cast ? 186 : 192, 6, '#fff')}${dot(cast ? 242 : 230, cast ? 186 : 192, 6, '#fff')}${dot(cast ? 182 : 170, cast ? 210 : 210, 2.5, '#fff')}${dot(cast ? 254 : 242, cast ? 210 : 210, 2.5, '#fff')}
    ${cast ? shape(ellipsePath(214, 262, 22, 26), '#2b3046', {sw:3.5, hatch:false}) : shape(ellipsePath(200, 250, 11, 13), '#2b3046', {sw:3.5, hatch:false})}
    ${blush(cast ? 136 : 128, cast ? 238 : 240, 14, '#f6a0b4')}${blush(cast ? 288 : 272, cast ? 238 : 240, 14, '#f6a0b4')}
    ${cast ? line('M128 150l-14-12M120 176l-18-4M296 150l14-12M304 176l18-4', '#e6ecf7', 4) + `<g>${line('M310 270q30-20 50 10q20 30 30 10', '#9a9aa8', 9)}${line('M310 270q30-20 50 10q20 30 30 10', '#d8d8e4', 4, {'stroke-dasharray':'8 6'})}</g>` + shape(ellipsePath(310, 266, 18, 14), '#e6ecf7', {sw:4, hatch:false}) + sparkles(131, 8, [80, 40, 260, 80], '#e6f0ff')
    : line('M134 166q-4-10 4-18M266 166q4-10-4-18', '#b8c4dc', 3)}
    </g>`;
  },
  // Boo!: a wobbling spook wave hits the rival, and a card jumps out of their hand.
  effect(w, h) {
    const cx = w * .72, cy = h * .46;
    const wave = r => `<path d="M${cx} ${cy - r}a${r * .9} ${r} 0 0 1 0 ${r * 2}" fill="none" stroke="#e6f0ff" stroke-width="5" stroke-linecap="round" stroke-dasharray="14 10" opacity="${(1.2 - r / 140).toFixed(2)}"/>`;
    return `${[40, 70, 100, 130].map(wave).join('')}
    <g transform="translate(${w * .9} ${h * .24}) rotate(24)">${shape('M-22 -32h44v64h-44Z', '#f6ead0', {sw:4, hatch:false})}${twinkle(0, 0, 10, '#9fb8e0', 2)}</g>
    ${Array.from({length:6}, (_, i) => line(`M${(w * .9 + Math.cos(i) * 40).toFixed(1)} ${(h * .24 + Math.sin(i) * 48).toFixed(1)}l${(Math.cos(i) * 14).toFixed(1)} ${(Math.sin(i) * 14).toFixed(1)}`, '#e6f0ff', 3)).join('')}
    ${sparkles(139, 12, [w * .5, h * .1, w * .45, h * .6], '#e6f0ff')}`;
  },
};

export const CAST = Object.freeze([pip, marigold, gus, fizzwick, snaggle, moth, bob, whoops]);
// The signature card each print illustrates: the named card with three copies in that character's deck.
export const SIGNATURE = Object.freeze({wizard:'wand', kite:'loop', troll:'toll', slime:'splat', goblin:'pocket', moth:'nibble', golem:'landslide', ghost:'boo'});
