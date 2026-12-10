// Brain Ladder depth, 10 December 2026: twenty more reasoning structures, two
// at each level, with twelve calculated instances each (240 puzzles). Before
// this pack the ladder had twenty structures (brain-ladder.js and
// brain-replay-expansion.js); it now has forty. Every answer is worked out by
// the generator and checked independently in test/brain-depth-2026-12-10.test.js.
// The pairs climb in difficulty with the level they sit on: counting and one
// step at levels 1 and 2, two steps and everyday money and calendars in the
// middle, and multi-step reasoning (lowest common multiples, combined rates,
// counting squares) at the top.
import {balancedBrainChoices} from './brain-replay-expansion.js';

const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
const gcd=(a,b)=>b?gcd(b,a%b):a;
const lcm=(a,b)=>a*b/gcd(a,b);
const PER_FAMILY=12;

const numeric=(level,slot,v,family,prompt,answer,explanation,step=1,bounds={})=>({
  level,variant:36+slot*PER_FAMILY+v,id:`brain-v3-${level}-${slot*PER_FAMILY+v}`,family,prompt,answer:String(answer),
  choiceSpec:{kind:'number',step,...bounds},explanation,
});

// Inputs for the two families that need hand-picked pairs, so every answer is a whole number.
const bellPairs=[[4,6],[6,8],[4,10],[6,9],[8,12],[10,15],[9,12],[6,10],[4,14],[8,10],[12,18],[10,12]];
const tapPairs=[[3,6],[4,12],[6,12],[10,15],[12,24],[20,30],[6,30],[12,60],[14,35],[15,30],[9,18],[24,40]];
const percents=[10,20,25,50,75];
const remainders=[[7,1],[8,2],[9,3],[7,4],[8,5],[9,6],[7,6],[8,7],[9,8],[8,3],[9,4],[7,2]];

function first(level,v) {
  if(level===1){
    const start=25+v,delta=2+v%3,terms=[0,1,2,3].map(i=>start-i*delta);
    return numeric(level,0,v,'count-back',
      `What number comes next? ${terms.join(', ')}, ?`,start-4*delta,
      `Each number is ${delta} less than the one before, so ${terms[3]} − ${delta} = ${start-4*delta}.`,delta);
  }
  if(level===2){
    const answer=2+v,terms=[16,8,4,2].map(m=>answer*m);
    return numeric(level,0,v,'halving',
      `Each number is half the one before. What comes next? ${terms.join(', ')}, ?`,answer,
      `Halve ${terms[3]}: ${terms[3]} ÷ 2 = ${answer}.`);
  }
  if(level===3){
    const start=v%12,offset=13+(5*v)%11,target=(start+offset)%12;
    return {level,variant:36+v,id:`brain-v3-${level}-${v}`,family:'month-offset',
      prompt:`It is ${months[start]} now. Which month will it be in ${offset} months’ time?`,
      answer:months[target],choiceSpec:{kind:'cycle',domain:months},
      explanation:`A year has 12 months, so ${offset} months is one full year plus ${offset-12} ${offset-12===1?'month':'months'}. Count on ${offset-12} from ${months[start]}.`};
  }
  if(level===4){
    const [groups,left]=remainders[v],each=3+v,total=groups*each+left;
    return numeric(level,0,v,'sharing-remainder',
      `${total} sweets are shared equally between ${groups} children, each getting as many as possible. How many sweets are left over?`,left,
      `${groups} × ${each} = ${groups*each}, and one more each would need ${groups*(each+1)}. So ${total} − ${groups*each} = ${left} ${left===1?'sweet is':'sweets are'} left over.`,1,{min:1,max:groups-1});
  }
  if(level===5){
    const a=1+v%4,b=2+v,terms=[a,b];
    while(terms.length<5)terms.push(terms.at(-1)+terms.at(-2));
    const answer=terms[3]+terms[4];
    return numeric(level,0,v,'add-last-two',
      `Each number is the sum of the two before it. What comes next? ${terms.join(', ')}, ?`,answer,
      `Add the last two numbers: ${terms[3]} + ${terms[4]} = ${answer}.`,terms[2]>3?2:1);
  }
  if(level===6){
    const mean=12+v,a=mean-3-v%4,b=mean+5+v%3,answer=3*mean-a-b;
    return numeric(level,0,v,'mean-missing',
      `The mean of three numbers is ${mean}. Two of them are ${a} and ${b}. What is the third number?`,answer,
      `Three numbers with mean ${mean} add up to 3 × ${mean} = ${3*mean}. Then ${3*mean} − ${a} − ${b} = ${answer}.`);
  }
  if(level===7){
    const pack=4+v%5,need=pack*(2+v)+1+v%(pack-1),answer=Math.ceil(need/pack);
    return numeric(level,0,v,'packs-needed',
      `Pens are sold only in packs of ${pack}. Sam needs ${need} pens. What is the smallest number of packs Sam must buy?`,answer,
      `${answer-1} packs hold ${(answer-1)*pack} pens, which is too few; ${answer} packs hold ${answer*pack}, which is enough.`);
  }
  if(level===8){
    const start=2+v,d=1+v%3,terms=[start];
    for(let i=0;i<4;i++)terms.push(terms.at(-1)+d+i);
    const answer=terms.at(-1)+d+4;
    return numeric(level,0,v,'growing-gaps',
      `The gaps grow by one each time. What number comes next? ${terms.join(', ')}, ?`,answer,
      `The gaps are ${[0,1,2,3].map(i=>d+i).join(', ')}, so the next gap is ${d+4}: ${terms.at(-1)} + ${d+4} = ${answer}.`,1);
  }
  if(level===9){
    const pages=24+9*v,answer=pages<=99?9+2*(pages-9):9+180+3*(pages-99);
    return numeric(level,0,v,'page-digits',
      `A book’s pages are numbered from 1 to ${pages}. How many digits are printed altogether?`,answer,
      pages<=99
        ?`Pages 1 to 9 use 9 digits. Pages 10 to ${pages} are ${pages-9} two-digit numbers: 9 + ${pages-9} × 2 = ${answer}.`
        :`Pages 1 to 9 use 9 digits and 10 to 99 use 180. Pages 100 to ${pages} are ${pages-99} three-digit numbers: 9 + 180 + ${pages-99} × 3 = ${answer}.`,
      pages<=99?2:3);
  }
  const [a,b]=tapPairs[v],answer=a*b/(a+b);
  return numeric(level,0,v,'taps-together',
    `One tap fills a bath in ${a} minutes and another fills it in ${b} minutes. With both running, how many minutes does it take?`,answer,
    `In one minute the taps fill 1/${a} + 1/${b} = ${a+b}/${a*b} of the bath, so together they take ${a*b} ÷ ${a+b} = ${answer} minutes.`);
}

function second(level,v) {
  if(level===1){
    const on=12+v,more=3+v%5;
    return numeric(level,1,v,'bus-passengers',
      `A bus has ${on} passengers. At the next stop ${more} more get on and nobody gets off. How many passengers are on the bus now?`,on+more,
      `Add the new passengers: ${on} + ${more} = ${on+more}.`);
  }
  if(level===2){
    const hens=2+v%5,sheep=1+v,answer=2*hens+4*sheep;
    return numeric(level,1,v,'leg-count',
      `A farm has ${hens} hens and ${sheep} sheep. How many legs do they have altogether?`,answer,
      `Hens have 2 legs and sheep have 4: ${hens} × 2 + ${sheep} × 4 = ${2*hens} + ${4*sheep} = ${answer}.`,2);
  }
  if(level===3){
    const price=35+5*v;
    return numeric(level,1,v,'change-from-pound',
      `A snack costs ${price}p. You pay with a £1 coin. How much change do you get, in pence?`,100-price,
      `£1 is 100p, so the change is 100 − ${price} = ${100-price}p.`,5,{min:5,max:95});
  }
  if(level===4){
    const from=2+v,to=from+8+v%7,answer=to-from+1;
    return numeric(level,1,v,'inclusive-days',
      `A fair runs every day from ${from} May to ${to} May, including both of those days. For how many days does it run?`,answer,
      `${to} − ${from} = ${to-from}, but that leaves out the first day, so add 1: ${answer} days.`);
  }
  if(level===5){
    const width=3+v%5,length=5+v,area=width*length;
    return numeric(level,1,v,'rectangle-length',
      `A rectangle has an area of ${area} square cm and a width of ${width} cm. How long is it, in cm?`,length,
      `Area = length × width, so the length is ${area} ÷ ${width} = ${length} cm.`);
  }
  if(level===6){
    const percent=percents[v%5],whole=40+20*v,answer=whole*percent/100;
    return numeric(level,1,v,'percent-of',
      `What is ${percent}% of ${whole}?`,answer,
      `${percent}% means ${percent} out of every 100, so ${whole} × ${percent} ÷ 100 = ${answer}.`,percent>=50?5:2);
  }
  if(level===7){
    const [a,b]=bellPairs[v],answer=lcm(a,b);
    return numeric(level,1,v,'bells-together',
      `One bell rings every ${a} minutes and another every ${b} minutes. They have just rung together. How many minutes until they next ring together?`,answer,
      `Find the smallest number in both times tables: the ${a} times table and the ${b} times table first meet at ${answer}.`,2);
  }
  if(level===8){
    const smallest=5+3*v,sum=4*smallest+6;
    return numeric(level,1,v,'four-in-a-row',
      `Four consecutive whole numbers add up to ${sum}. What is the smallest of them?`,smallest,
      `Call the smallest n. Then n + (n+1) + (n+2) + (n+3) = 4n + 6 = ${sum}, so n = (${sum} − 6) ÷ 4 = ${smallest}.`);
  }
  if(level===9){
    const gap=12+v,later=2+v%5,answer=gap-later;
    return numeric(level,1,v,'ages-later',
      `Sam is ${gap} years older than Jo. In ${later} years, Sam will be exactly twice Jo’s age. How old is Jo now?`,answer,
      `In ${later} years the gap is still ${gap}, and twice Jo’s age minus Jo’s age is the gap, so Jo will be ${gap}. Now Jo is ${gap} − ${later} = ${answer}.`);
  }
  const size=2+v,answer=size*(size+1)*(2*size+1)/6;
  return numeric(level,1,v,'squares-in-grid',
    `A ${size} by ${size} grid is made of small squares. Counting squares of every size, how many squares are there?`,answer,
    `Count each size: ${Array.from({length:size},(_,i)=>`${(size-i)**2}`).join(' + ')} = ${answer}.`,size);
}

export const brainDepthDecember10=Object.freeze(Array.from({length:10},(_,index)=>{
  const level=index+1;
  return [first,second].flatMap((make,slot)=>
    balancedBrainChoices(Array.from({length:PER_FAMILY},(_,v)=>make(level,v)),`brain-v3-${level}-${slot}`)
      .map(puzzle=>Object.freeze({...puzzle,options:Object.freeze(puzzle.options)})));
}).flat());
