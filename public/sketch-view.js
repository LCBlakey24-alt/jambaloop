// Sketch Sprint has a deliberately separate broadcast/player layout.
import { partyFinale } from './party-finale.js';
import {replayButtons} from './game-night.js';
import { face } from './player-face.js';
import { selectedSketchBrush } from './sketch-canvas.js';

const inks = [['#17223d','Dark'], ['#e64e74','Pink'], ['#258dd3','Blue'], ['#21a77d','Green'], ['#edae49','Amber']];
const weights = [[2,'Fine'], [4,'Medium'], [8,'Thick']];

function brushButtons() {
 const brush = selectedSketchBrush();
 const colours = inks.map(([colour, name]) =>
  `<button type="button" class="sketch-colour${colour === brush.colour ? ' selected' : ''}" data-action="sketch-colour" data-colour="${colour}" style="--ink:${colour}" aria-label="${name} ink" aria-pressed="${colour === brush.colour}"></button>`);
 const widths = weights.map(([weight, name]) =>
  `<button type="button" class="button outline small" data-action="sketch-weight" data-weight="${weight}" aria-pressed="${weight === brush.weight}">${name}</button>`);
 return [...colours, ...widths].join('');
}

// Shown when Next was pressed with fewer than three phones connected (sketch-sprint.js holds the game).
const shortHandedNote=(count,canControl)=>count===undefined?'':`<p class="short-handed-note" role="status"><strong>${count===1?'Only 1 player is':'Only '+count+' players are'} connected.</strong> The next round needs 3. Waiting for phones to reconnect${canControl?'; press again to end the match instead':''}.</p>`;
export function sketchView(state,{host,canControl,escape,icons}){
 const p=state.party,done=state.phase==='finished',reveal=state.phase==='sketch-reveal'||done;
 const artist=escape(p.artist?.name??'The artist');
 const after=canControl?`<div class="sketch-actions">${done?replayButtons(state,icons):`<button class="button primary" data-action="advance">${reveal?state.index+1<state.total?'Next artist':'Final results':'Reveal drawing'}</button>`}</div>`:'';
 const board=`<div class="sketch-frame"><canvas id="sketch-board" width="1000" height="680" aria-label="Live drawing canvas" ${!host&&!reveal&&p.drawing?'data-sketch-interactive="true"':''}></canvas>
 <span class="sketch-watermark" aria-hidden="true">JAMBALOOP · SKETCH SPRINT</span></div>`;
 const card=done?`<div class="sketch-end"><h2>Sketch Sprint champions</h2>${partyFinale(state,{host,escape})}<ol class="ranking">${state.players.map(player=>`<li><span>${face(player)}${escape(player.name)}</span><strong>${player.score.toLocaleString()} pts</strong></li>`).join('')}</ol></div>`:'';
 const revealLine=reveal?`<div class="sketch-reveal"><span>It was</span><strong>${escape(p.answer)}</strong><p>${p.guessers.length?p.guessers.map(g=>escape(g.name)+' +'+g.points).join(' · '):'Nobody guessed it this time.'} ${p.guessers.length?artist+' earned +50 for a recognised sketch.':''}</p></div>`:'';
 const heading=done?'Final results':reveal?'Picture revealed':host?'What are they drawing?':p.drawing?'You are the artist!':'Guess what it is!';
 const header=`<div class="sketch-head"><div><span class="sketch-kicker">ROUND ${state.index+1} / ${state.total} · ${escape(p.category)}</span><h1>${heading}</h1><p>${artist} is drawing · ${p.correctCount} correct ${p.correctCount===1?'guess':'guesses'}</p></div>${!reveal&&state.ends?`<div class="sketch-timer"><small>TIME LEFT</small><span id="timer" class="timer"></span></div>`:''}</div>`;
 const controls=!host&&!reveal&&p.drawing?`<div class="sketch-artist-tools"><p class="sketch-secret">Draw this: <strong>${escape(p.prompt)}</strong></p>
 <div class="sketch-tools" role="group" aria-label="Drawing controls">${brushButtons()}<button class="button outline small" data-action="sketch-clear" ${p.clearsLeft<=0?'disabled':''}>Clear · ${p.clearsLeft} left</button></div><p class="sketch-hint">Use your finger or mouse. Strokes appear on the TV as you draw. Don't write the answer!</p></div>`:!host&&!reveal?`<div class="sketch-guess"><p>Look at the TV drawing and type your guess. You have five tries.</p>${p.guessed?`<p class="sketch-correct" role="status">Correct! You earned +${p.ownEarned} points.</p>`:p.guessesMade>=5?'<p role="status">No more guesses this round. Watch the reveal.</p>':`<form id="sketch-guess-form"><label for="sketch-guess-input">Your guess</label><div class="sketch-guess-row"><input id="sketch-guess-input" data-attempts="${p.guessesMade}" name="guess" maxlength="90" autocomplete="off" placeholder="What is the picture?" required><button type="submit" class="button primary">Guess</button></div></form><small>${p.guessesMade} of 5 tries used</small>`}</div>`:'';
 return `<section class="game-panel sketch-game ${done?'sketch-finished':''}">${header}${board}${revealLine}${reveal&&!done?shortHandedNote(p.shortHanded,canControl):''}${controls}${card}${after}</section>`;
}
