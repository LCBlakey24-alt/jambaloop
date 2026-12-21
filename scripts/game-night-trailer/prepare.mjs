import {mkdirSync, existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fps,shots} from './footage.mjs';

const work = resolve(process.argv[2]);
mkdirSync(work+'/shots', {recursive:true});
for (const [start,end,film,offset,speed] of shots) {
  const input = film.endsWith('-action') ? work+'/rushes/'+film+'.mp4' : 'public/videos/'+film+'.mp4';
  if (process.env.INTROS_ONLY && film.endsWith('-action')) continue;
  if (process.env.RACE_ONLY && !film.endsWith('-action')) continue;
  execFileSync('ffmpeg',['-v','error','-threads','2','-ss',String(offset),'-i',input,
    '-an','-vf','setpts=(PTS-STARTPTS)/'+speed+',fps='+fps,'-frames:v',String(end-start),
    '-q:v','2','-threads','2','-start_number',String(start),'-y',work+'/shots/%03d.jpg']);
  if (!existsSync(work+'/shots/'+(end-1)+'.jpg')) throw Error('Missing final frame of '+film);
}
