// A second reasoning structure at each level: 120 calculated instances from
// ten new templates. These are not 120 independently authored puzzle ideas.
const numeric = (level,variant,family,prompt,answer,explanation,step=1) => ({
  level,variant:24+variant,id:`brain-v2-${level}-${variant}`,family,prompt,answer:String(answer),
  options:[answer,answer-step,answer+step,answer+2*step].map(String),explanation,
});
const clock = minutes => `${String(Math.floor(minutes/60)%24).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;

function makePuzzle(level,v) {
  if (level===1) {
    const spaces=8+2*v,filled=3+v;
    return numeric(level,v,'missing-spaces',
      `A tray has ${spaces} spaces. ${filled} spaces hold cupcakes. How many spaces are empty?`,
      spaces-filled,`There are ${spaces} spaces in all and ${filled} are filled. Subtract: ${spaces} − ${filled} = ${spaces-filled}.`);
  }
  if (level===2) {
    const people=3+v%4,share=4+v,total=people*share;
    return numeric(level,v,'equal-sharing',
      `${people} friends share ${total} counters equally, with none left over. How many counters does each friend get?`,
      share,`Split ${total} counters into ${people} equal groups: ${total} ÷ ${people} = ${share}.`);
  }
  if (level===3) {
    const start=(8+v%9)*60+5*(v%6),duration=17+3*v,arrival=start+duration;
    return {level,variant:24+v,id:`brain-v2-${level}-${v}`,family:'clock-journey',
      prompt:`A train leaves at ${clock(start)}. Its journey takes ${duration} minutes. At what time does it arrive?`,
      answer:clock(arrival),options:[0,-5,5,10].map(offset=>clock(arrival+offset)),
      explanation:`Add ${duration} minutes to ${clock(start)}, carrying every 60 minutes into the next hour. The arrival is ${clock(arrival)}.`};
  }
  if (level===4) {
    const base=5+3*v,values=[7,0,11,2,5].map(offset=>base+offset),answer=base+7;
    return {...numeric(level,v,'second-largest',
      `Five cards show ${values.join(', ')}. Which number is the second largest?`,answer,
      `From largest down they read ${[...values].sort((a,b)=>b-a).join(', ')}. The second card is ${answer}.`),
      options:[base,base+5,answer,base+11].map(String)};
  }
  if (level===5) {
    const length=8+v,width=3+v%5,perimeter=2*(length+width);
    return numeric(level,v,'rectangle-width',
      `A rectangle has a perimeter of ${perimeter} cm and a length of ${length} cm. What is its width in cm?`,
      width,`Half the perimeter is length + width: ${perimeter} ÷ 2 = ${length+width}. Subtract the length: ${length+width} − ${length} = ${width}.`);
  }
  if (level===6) {
    const younger=6+v,gap=3+v%7,total=2*younger+gap;
    return numeric(level,v,'age-total',
      `Robin is ${gap} years older than Alex. Their ages add up to ${total}. How old is Alex?`,
      younger,`Remove the ${gap}-year age gap, then split the remaining ${total-gap} equally: (${total} − ${gap}) ÷ 2 = ${younger}.`);
  }
  if (level===7) {
    const square=2+v,triangle=3+2*v,circle=4+v%4;
    return numeric(level,v,'symbol-chain',
      `Each shape keeps the same value. □ + □ = ${2*square}; □ + △ = ${square+triangle}; △ + ○ = ${triangle+circle}. What is ○?`,
      circle,`The square is ${square}; subtract it from ${square+triangle} to get triangle ${triangle}. Then ${triangle+circle} − ${triangle} = ${circle}.`);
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
      trikes,`If all ${vehicles} were bicycles there would be ${2*vehicles} wheels. Each tricycle adds one, so ${wheels} − ${2*vehicles} = ${trikes}.`);
  }
  const digits=4+v%6,even=v<6,first=even?Math.ceil(digits/2):Math.floor(digits/2),answer=first*(digits-1)*(digits-2);
  return numeric(level,v,'restricted-code',
    `A 3-digit code uses digits 0 to ${digits-1}, with no repeats. Its first digit must be ${even?'even':'odd'}. A leading 0 is allowed. How many codes are possible?`,
    answer,`There are ${first} possible ${even?'even':'odd'} first digits, then ${digits-1} unused digits, then ${digits-2}. Multiply: ${first} × ${digits-1} × ${digits-2} = ${answer}.`,digits-2);
}

export const brainReplayPuzzles = Object.freeze(Array.from({length:10},(_,level)=>
  Array.from({length:12},(_,variant)=>{
    const puzzle=makePuzzle(level+1,variant);
    return Object.freeze({...puzzle,options:Object.freeze(puzzle.options)});
  })).flat());
