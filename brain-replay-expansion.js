// A second reasoning structure at each level: 120 calculated instances from
// ten new templates. These are not 120 independently authored puzzle ideas.
const seededRandom = key => {
  let seed=2166136261;
  for(const character of key)seed=Math.imul(seed^character.charCodeAt(0),16777619)>>>0;
  return ()=>{
    seed=(seed+0x6d2b79f5)>>>0;
    let value=Math.imul(seed^(seed>>>15),1|seed);
    value^=value+Math.imul(value^(value>>>7),61|value);
    return ((value^(value>>>14))>>>0)/4294967296;
  };
};
const shuffled=(values,random)=>{
  const result=[...values];
  for(let i=result.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
};
const clock=minutes=>{
  const time=((minutes%1440)+1440)%1440;
  return `${String(Math.floor(time/60)).padStart(2,'0')}:${String(time%60).padStart(2,'0')}`;
};

// Balance numerical answer ranks over a reasoning family, subject to its real
// bounds. Merely shuffling buttons cannot hide an always-second-smallest key.
// Matching rank slots also handles small positive answers without adding zero
// widths or negative object counts. Different gaps avoid a fixed spacing key.
export function balancedBrainChoices(puzzles,key) {
  const kind=puzzles[0].choiceSpec.kind;
  if(kind==='cycle') {
    const domain=puzzles[0].choiceSpec.domain;
    const peers=[];
    for(let a=1;a<domain.length;a++)for(let b=a+1;b<domain.length;b++)for(let c=b+1;c<domain.length;c++)peers.push([a,b,c]);
    const order=shuffled(peers,seededRandom(key));
    return puzzles.map((entry,index)=>{
      const {choiceSpec,...puzzle}=entry;
      const start=domain.indexOf(puzzle.answer);
      return {...puzzle,options:[puzzle.answer,...order[index%order.length].map(offset=>domain[(start+offset)%domain.length])]};
    });
  }
  const candidates=puzzles.map(entry=>{
    const spec=entry.choiceSpec,answer=spec.number??Number(entry.answer);
    if(kind==='listed')return {answer,below:spec.values.filter(value=>value<answer),above:spec.values.filter(value=>value>answer)};
    const step=spec.step??1,min=spec.min??1,max=spec.max??Infinity;
    const below=Math.min(7,Math.floor((answer-min)/step)),above=Math.min(7,Math.floor((max-answer)/step));
    return {answer,
      below:Array.from({length:below},(_,index)=>answer-(index+1)*step),
      above:Array.from({length:above},(_,index)=>answer+(index+1)*step)};
  });
  // When choosing the second-largest of five listed cards, all honest options
  // are card values: the answer can only be third or fourth among four choices.
  const ranks=kind==='listed'?[2,3]:[0,1,2,3];
  const slots=Array.from({length:puzzles.length},(_,index)=>ranks[index%ranks.length]);
  const edges=candidates.map(({below,above},index)=>shuffled(
    slots.map((rank,slot)=>({rank,slot})).filter(({rank})=>rank<=below.length&&3-rank<=above.length).map(({slot})=>slot),
    seededRandom(`${key}:rank:${index}`)));
  const owners=Array(slots.length).fill(-1);
  function place(index,visited) {
    for(const slot of edges[index]){
      if(visited.has(slot))continue;
      visited.add(slot);
      if(owners[slot]===-1||place(owners[slot],visited)){
        owners[slot]=index;
        return true;
      }
    }
    return false;
  }
  for(const index of shuffled(puzzles.map((_,index)=>index),seededRandom(`${key}:assignment`))){
    if(!place(index,new Set()))throw Error('Cannot balance Brain distractors within their bounds: '+key);
  }
  const assigned=Array(puzzles.length);
  owners.forEach((index,slot)=>{assigned[index]=slots[slot];});
  return puzzles.map((entry,index)=>{
    const {choiceSpec,...puzzle}=entry,{answer,below,above}=candidates[index],rank=assigned[index];
    const random=seededRandom(`${key}:gaps:${index}`);
    const values=[answer,...shuffled(below,random).slice(0,rank),...shuffled(above,random).slice(0,3-rank)];
    return {...puzzle,options:values.map(kind==='clock'?clock:String)};
  });
}

const numeric = (level,variant,family,prompt,answer,explanation,step=1,bounds={}) => ({
  level,variant:24+variant,id:`brain-v2-${level}-${variant}`,family,prompt,answer:String(answer),
  choiceSpec:{kind:'number',step,...bounds},explanation,
});

function makePuzzle(level,v) {
  if (level===1) {
    const spaces=8+2*v,filled=3+v;
    return numeric(level,v,'missing-spaces',
      `A tray has ${spaces} spaces. ${filled} spaces hold cupcakes. How many spaces are empty?`,
      spaces-filled,`There are ${spaces} spaces in all and ${filled} are filled. Subtract: ${spaces} − ${filled} = ${spaces-filled}.`,1,{min:0,max:spaces});
  }
  if (level===2) {
    const people=3+v%4,share=4+v,total=people*share;
    return numeric(level,v,'equal-sharing',
      `${people} friends share ${total} counters equally, with none left over. How many counters does each friend get?`,
      share,`Split ${total} counters into ${people} equal groups: ${total} ÷ ${people} = ${share}.`,1,{max:total});
  }
  if (level===3) {
    const start=(8+v%9)*60+5*(v%6),duration=17+3*v,arrival=start+duration;
    return {level,variant:24+v,id:`brain-v2-${level}-${v}`,family:'clock-journey',
      prompt:`A train leaves at ${clock(start)}. Its journey takes ${duration} minutes. At what time does it arrive?`,
      answer:clock(arrival),choiceSpec:{kind:'clock',number:arrival,step:5,min:start+1,max:start+1439},
      explanation:`Add ${duration} minutes to ${clock(start)}, carrying every 60 minutes into the next hour. The arrival is ${clock(arrival)}.`};
  }
  if (level===4) {
    const base=5+3*v,values=[7,0,11,2,5].map(offset=>base+offset),answer=base+7;
    return {...numeric(level,v,'second-largest',
      `Five cards show ${values.join(', ')}. Which number is the second largest?`,answer,
      `From largest down they read ${[...values].sort((a,b)=>b-a).join(', ')}. The second card is ${answer}.`),
      choiceSpec:{kind:'listed',values}};
  }
  if (level===5) {
    const length=8+v,width=3+v%5,perimeter=2*(length+width);
    return numeric(level,v,'rectangle-width',
      `A rectangle has a perimeter of ${perimeter} cm and a length of ${length} cm. What is its width in cm?`,
      width,`Half the perimeter is length + width: ${perimeter} ÷ 2 = ${length+width}. Subtract the length: ${length+width} − ${length} = ${width}.`,1,{max:length});
  }
  if (level===6) {
    const younger=6+v,gap=3+v%7,total=2*younger+gap;
    return numeric(level,v,'age-total',
      `Robin is ${gap} years older than Alex. Their ages add up to ${total}. How old is Alex?`,
      younger,`Remove the ${gap}-year age gap, then split the remaining ${total-gap} equally: (${total} − ${gap}) ÷ 2 = ${younger}.`,1,{max:Math.floor((total-1)/2)});
  }
  if (level===7) {
    const square=2+v,triangle=3+2*v,circle=4+v%4;
    return numeric(level,v,'symbol-chain',
      `Each shape stands for a number. Square + square = ${2*square}. Square + triangle = ${square+triangle}. Triangle + circle = ${triangle+circle}. What is the circle?`,
      circle,`The square is ${square}; subtract it from ${square+triangle} to get the triangle, ${triangle}. Then ${triangle+circle} − ${triangle} = ${circle}.`);
  }
  if (level===8) {
    const right=2+v,answer=(right+2)*(right+1)/2;
    return numeric(level,v,'grid-routes',
      `A grid route needs exactly ${right} steps right and 2 steps down. With no other moves allowed, how many different routes are there?`,
      answer,`Choose the two down-step positions among ${right+2} steps. There are ${right+2} × ${right+1} ÷ 2 = ${answer} choices.`);
  }
  if (level===9) {
    const vehicles=6+v,trikes=2+v%4,wheels=2*vehicles+trikes;
    return numeric(level,v,'wheel-count',
      `There are ${vehicles} bicycles and tricycles altogether, with ${wheels} wheels. Bicycles have 2 wheels and tricycles have 3. How many are tricycles?`,
      trikes,`If all ${vehicles} were bicycles there would be ${2*vehicles} wheels. Each tricycle adds one, so ${wheels} − ${2*vehicles} = ${trikes}.`,1,{min:0,max:vehicles});
  }
  const digits=4+v%6,even=v<6,first=even?Math.ceil(digits/2):Math.floor(digits/2),answer=first*(digits-1)*(digits-2);
  return numeric(level,v,'restricted-code',
    `A 3-digit code uses digits 0 to ${digits-1}, with no repeats. Its first digit must be ${even?'even':'odd'}. A leading 0 is allowed. How many codes are possible?`,
    answer,`There are ${first} possible ${even?'even':'odd'} first digits, then ${digits-1} unused digits, then ${digits-2}. Multiply: ${first} × ${digits-1} × ${digits-2} = ${answer}.`,digits-2);
}

export const brainReplayPuzzles = Object.freeze(Array.from({length:10},(_,level)=>
  balancedBrainChoices(Array.from({length:12},(_,variant)=>makePuzzle(level+1,variant)),`brain-v2-${level+1}`)
    .map(puzzle=>Object.freeze({...puzzle,options:Object.freeze(puzzle.options)}))).flat());
