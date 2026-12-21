// Run from the repository root. Chromium draws into a private canvas, with
// source frames provided directly to the page. No network or live rooms.
import {chromium} from 'playwright';
import {mkdirSync, readFileSync, writeFileSync, readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {length,shots} from './footage.mjs';

const work = resolve(process.argv[2]);
const width = Number(process.env.WIDTH || 1920);
const output = work + (process.env.SAMPLE ? '/samples' : '/frames');
mkdirSync(output, {recursive:true});
const data = path => 'data:'+({png:'image/png',jpg:'image/jpeg',webp:'image/webp',woff2:'font/woff2'})[path.split('.').at(-1)]
  +';base64,'+readFileSync(path).toString('base64');
const images = {
  logo:data('public/branding/jambaloop-logo-white.webp'),
  publisher:data('public/branding/rookie-quest-games-symbol.webp'),
  bg:data('public/branding/fire-tv-home.webp'),
  quiz:data('docs/appstore/images/screenshot-3-quiz-question.jpg'),
  shelfPhone:data(work+'/rushes/appstore-shelf-phone-390.png'),
  shadePhone:data(work+'/rushes/shade-phone-aim.png'),
  racePhone:data(work+'/rushes/quiz-race-crowd-30-phone320.png')
};
for (const name of readdirSync('public/covers').filter(n=>n.endsWith('.webp')&&!n.includes('-small')))
  images[name.slice(0,-5)] = data('public/covers/'+name);
const fonts = {Fredoka:data('public/fonts/fredoka.woff2'),Outfit:data('public/fonts/outfit.woff2')};
const browser = await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--disable-dev-shm-usage']});
try {
  const p=await browser.newPage();
  await p.addScriptTag({path:'scripts/game-night-trailer/stage.js'});
  await p.evaluate(([images,fonts,w])=>stage(images,fonts,w),[images,fonts,width]);
  writeFileSync(output+'/poster.jpg',Buffer.from(await p.evaluate(()=>renderPoster()),'base64'));
  const list=process.env.SAMPLE ? process.env.SAMPLE.split(',').map(Number) : Array.from({length},(_,i)=>i);
  for (const i of list){
    const n=String(i).padStart(3,'0');
    const shot=shots.find(([a,b])=>a<=i&&i<b);
    const source=shot?[data(work+'/shots/'+n+'.jpg'),shot[0],shot[1]]:null;
    const encoded=await p.evaluate(([i,s])=>window.draw(i,s),[i,source]);
    writeFileSync(output+'/'+n+'.jpg',Buffer.from(encoded,'base64'));
    if (i%120===0) console.log('Frame',i);
  }
} finally {await browser.close()}
