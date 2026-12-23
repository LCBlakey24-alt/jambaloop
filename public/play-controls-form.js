import {STANDARD_QUESTION_SECONDS,defaultPotatoSeconds,durationsFor,timerFieldsFor,phaseSeconds,gradedModes} from './play-controls.js';
import {partyModes} from './game-config.js';
import {readQuestionHistory} from './question-history.js';

const options=(values,current)=>values.map(value=>`<option value="${value}"${value===current?' selected':''}>${value} seconds</option>`).join('');
export function updatePlayControls(form,mode,seed,event) {
  const slot=form.querySelector('[data-phase-controls]');
  if(slot.dataset.mode!==mode) {
    slot.dataset.mode=mode;
    slot.innerHTML=timerFieldsFor(mode).map(field=>{
      const seconds=phaseSeconds(seed?.mode===mode?seed:{mode},field.id,field.seconds);
      return `<div class="form-row" data-phase-field="${field.id}"><label>${field.label}<select name="phase-${field.id}-enabled"><option value="off"${seconds===0?' selected':''}>Off · no timer</option><option value="on"${seconds?' selected':''}>On</option></select></label><label data-duration>Duration<select name="phase-${field.id}-seconds">${options(durationsFor(field),seconds||field.seconds||60)}</select></label></div>`;
    }).join('');
    if(slot.innerHTML)slot.insertAdjacentHTML('beforeend','<small>With a timer off, players can take their time. The normal end-stage controls still work. A timer closes that stage using its normal missed-answer or abstention rules.</small>');
  }
  slot.hidden=!timerFieldsFor(mode).length;
  for(const field of timerFieldsFor(mode))slot.querySelector(`[data-phase-field="${field.id}"] [data-duration]`).hidden=form.elements[`phase-${field.id}-enabled`].value==='off';
  // A party game without a timer of its own has nothing for this list to set: its time is always sent as 0.
  const ordinary=!timerFieldsFor(mode).length && mode!=='quizrace' && !partyModes.includes(mode);
  const toggle=form.elements.timerEnabled;
  toggle.closest('label').hidden=!ordinary;
  if(event?.target===toggle)form.elements.seconds.value=toggle.value==='off'?'0':String(Number(form.elements.seconds.value)||STANDARD_QUESTION_SECONDS);
  toggle.value=form.elements.seconds.value==='0'?'off':'on';
  toggle.closest('label').classList.toggle('is-off',toggle.value==='off');
  form.elements.seconds.closest('label').hidden=!ordinary||toggle.value==='off';
  const custom=Boolean(form.elements.quiz.value)&&!form.elements.quiz.disabled;
  const band=form.elements.questionDifficulty;
  // Hot Potato's Find the symbol asks no questions, so it has no level to choose.
  band.disabled=!gradedModes.includes(mode)||custom||(mode==='potato'&&form.elements.potatoStyle.value==='symbols');
  band.closest('label').hidden=band.disabled;
  form.querySelector('[data-sketch-difficulty]').hidden=mode!=='sketch';
  form.elements.sketchDifficulty.disabled=mode!=='sketch';
  if(event?.target?.name==='mode')band.value=['soclose','wayoff'].includes(mode)?'easy':'mixed';
  const potato=form.elements.potatoTimerEnabled;
  if(event?.target===potato)form.elements.potatoSeconds.value=potato.value==='off'?'0':String(Number(form.elements.potatoSeconds.value)||defaultPotatoSeconds);
  potato.value=form.elements.potatoSeconds.value==='0'?'off':'on';
  form.elements.potatoSeconds.closest('label').hidden=potato.value==='off';
  const race=form.elements.raceTimerEnabled;
  form.elements.raceQuestionSeconds.closest('label').hidden=race.value==='off';
}
export const readPhaseTimers=(form,mode)=>Object.fromEntries(timerFieldsFor(mode).map(field=>[field.id,
  form.elements[`phase-${field.id}-enabled`].value==='off'?0:Number(form.elements[`phase-${field.id}-seconds`].value)]));

// Only the latest form selection may update availability. No question text is fetched.
export function createSupplyUpdater(form,seed) {
  let current='',request=0,lastResult,waiting=false;
  const submit=form.querySelector('[type="submit"]');
  // While the count is being checked the big button stays where a TV remote can reach it. Pressing it then waits for
  // the answer instead of being lost.
  const checking=on=>{if(on)submit.setAttribute('aria-disabled','true');else submit.removeAttribute('aria-disabled');};
  form.addEventListener('submit',event=>{
    if(submit.getAttribute('aria-disabled')!=='true')return;
    event.preventDefault();event.stopImmediatePropagation();waiting=true;
  });
  const checked=valid=>{
    const pressed=waiting;waiting=false;
    checking(false);submit.disabled=!valid;
    if(pressed&&valid)submit.click();
  };
  const apply=result=>{
    const field=form.elements.questionDifficulty;
    for(const option of field.options)option.disabled=!result.bands.find(band=>band.id===option.value)?.available;
    const before=Number(form.elements.count.value)||seed?.total;
    form.elements.count.innerHTML=result.counts.map(count=>`<option value="${count}"${count===before?' selected':''}>${count}</option>`).join('');
    if(!result.counts.includes(before)&&result.counts.length)form.elements.count.value=String(result.counts[0]);
    const note=form.querySelector('[data-supply-note]');
    note.textContent=result.note;
    note.classList.toggle('supply-warning',Boolean(result.warning));
    checked(result.valid);
  };
  return async function updateSupply() {
    const mode=form.elements.mode.value;
    const field=form.elements.questionDifficulty;
    const note=form.querySelector('[data-supply-note]');
    if(field.disabled){current='';request++;waiting=false;note.textContent='';checked(true);return;}
    const curated=!form.elements.difficulty.disabled && form.elements.difficulty.value!=='standard';
    const params=new URLSearchParams({mode,category:curated?'mixed':form.elements.category.value,
      format:curated?'choice':form.elements.format.value,difficulty:form.elements.difficulty.disabled?'standard':form.elements.difficulty.value,
      questionDifficulty:field.value,rareScoring:form.elements.rareScoring.value,
      includeChristmas:String(!form.elements.includeChristmas.disabled&&form.elements.includeChristmas.checked),
      privateQuestions:String(mode==='showdown'&&form.elements.privateQuestions.checked)});
    const key=params.toString();
    if(current===key){if(lastResult)apply(lastResult);return;}
    lastResult=undefined;current=key;const generation=++request;
    waiting=false;submit.disabled=false;checking(true);
    note.textContent='Checking available questions…';
    try {
      const payload=Object.fromEntries(params.entries());
      payload.includeChristmas=params.get('includeChristmas')==='true';
      payload.privateQuestions=params.get('privateQuestions')==='true';
      payload.seenQuestions=readQuestionHistory();
      const response=await fetch('/api/settings-options',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      if(!response.ok)throw new Error('Cannot check the question bank. Try again.');
      const result=await response.json();
      if(generation!==request||!form.isConnected)return;
      lastResult=result;apply(result);
    } catch(error) {
      if(generation!==request)return;
      current='';waiting=false;note.textContent=error.message;checked(true);
    }
  };
}
