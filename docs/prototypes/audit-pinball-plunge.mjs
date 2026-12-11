// Offline lane-by-lane audit for the standalone Pinball Plunge prototype.
// Usage: node audit-pinball-plunge.mjs '[4,24]' 1500 75315021 '{"spacing":1.11}'
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('pinball-plunge.html',import.meta.url),'utf8');
const source=html.split('<script>')[1]?.split('const cfg={...defaults,')[0];
if(!source?.includes('function runRace'))throw new Error('Prototype engine boundary changed');
const {runRace,defaults,rng}=new Function(source+'\nreturn {runRace,defaults,rng};')();
const [countArg='[4,24]',heatsArg='1500',seedArg='75315021',candidateArg]=process.argv.slice(2);
const counts=JSON.parse(countArg), heats=Number(heatsArg), seed=Number(seedArg);
if(!Array.isArray(counts)||!counts.length||counts.some(count=>!Number.isInteger(count)||count<2||count>24)||
   !Number.isSafeInteger(heats)||heats<1||!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw new Error('Invalid field sizes, heat count or seed');
const random=rng(seed);
const seeds=Array.from({length:heats},()=>Math.floor(random()*2**32));
const candidate=candidateArg===undefined?null:JSON.parse(candidateArg);
if(candidateArg!==undefined&&(!candidate||Array.isArray(candidate)||typeof candidate!=='object'||Object.entries(candidate).some(([k,v])=>!Object.hasOwn(defaults,k)||typeof v!=='number'||!Number.isFinite(v)||v<0||(k==='spacing'&&v===0))))throw new Error('Candidate must use nonnegative numeric geometry options and positive spacing');
for(const count of counts) for(const [label,options] of [['baseline',{}],...(candidate===null?[]:[['candidate',candidate]])]){
  const cfg={...defaults,...options};
  const lanes=Array.from({length:count},(_,i)=>({slot:i+1,wins:0,placeSum:0,finished:0}));
  const elapsed=[];
  let complete=0, ties=0, collidingHeats=0, collisionImpulses=0;
  for(const s of seeds){
    const r=runRace(count,s,cfg);
    const sorted=r.balls.filter(b=>b.finish>0).sort((a,b)=>a.finish-b.finish);
    if(sorted.length===count){complete++;elapsed.push(sorted.at(-1).finish);}
    if(r.contacts>0)collidingHeats++;
    collisionImpulses+=r.contacts;
    if(!sorted.length)continue;
    const winners=sorted.filter(b=>Math.abs(b.finish-sorted[0].finish)<1e-9);
    if(winners.length>1)ties++;
    for(const b of winners)lanes[b.i].wins+=1/winners.length;
    let groupStart=0;
    while(groupStart<sorted.length){
      let end=groupStart+1;
      while(end<sorted.length&&Math.abs(sorted[groupStart].finish-sorted[end].finish)<1e-9)end++;
      const rank=(groupStart+1+end)/2;
      for(let i=groupStart;i<end;i++){const lane=lanes[sorted[i].i];lane.placeSum+=rank;lane.finished++;}
      groupStart=end;
    }
  }
  elapsed.sort((a,b)=>a-b);
  const report={label,count,heats,seed,options,complete,ties,collidingHeats,collisionImpulses,
    equalOdds:1/count,lastFinisherP95:elapsed[Math.ceil(.95*elapsed.length)-1]??null,
    lanes:lanes.map(({placeSum,...l})=>({...l,meanPlace:l.finished?placeSum/l.finished:null,winRate:l.wins/heats}))};
  console.log(JSON.stringify(report));
}
