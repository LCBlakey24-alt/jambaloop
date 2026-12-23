import {showdownCaptains} from './showdown.js';
import { teams, modes, maximumTeams } from './game-config.js';

// Modes whose existing rules produce meaningful points, survival or a finish.
// Fork in the Tracks has a dedicated two-team host-judge rules engine.
// Bluff and Hot Potato remain individual-only until redesigned.
export const teamPlayModes = Object.freeze([
  'classic','wheel','board','dice','knockout','punchline','cards','quizrace','showdown','tracks','rare','edge',
]);
// Two or three people cannot fill four teams, so a small group (when it is known) starts with fewer,
// and in Board Race everyone gets their own piece.
const smallGroup = players => players > 0 && players < 4;
export const defaultTeamCount = (mode, players = 0) => mode === 'showdown' || mode === 'tracks' ? 2 : smallGroup(players) ? Math.max(2, players) : 4;
export const defaultPlayStyle = (mode, players = 0) => ['showdown','tracks'].includes(mode) || (mode === 'board' && !smallGroup(players)) ? 'teams' : 'individual';
export function validPlayStyle(mode,style) {
  return modes.some(([id])=>id===mode) &&
    (mode === 'tracks' ? style === 'teams' : style==='individual' || (style==='teams' && teamPlayModes.includes(mode)));
}
export function requiredPlayers(mode,style,teamCount,minimum) {
  return style==='teams' ? Math.max(minimum,teamCount) : minimum;
}

// Deterministic balanced round-robin allocation. Stable by lobby join order.
// For Board Race Individual, each person receives a separate pawn (max eight).
export function teamAssignments(entries, mode, style, teamCount, {allowUnfilled=false} = {}) {
  const players=[...entries];
  if (!validPlayStyle(mode,style)) throw new Error('This play style is not available for this game.');
  const boardSolo=mode==='board' && style==='individual';
  const grouped=style==='teams' || boardSolo;
  if (!grouped) return {groups:[],ids:new Map()};
  const total=boardSolo ? players.length : teamCount;
  if (!Number.isInteger(total) || total<1 || total>maximumTeams(mode) || (style==='teams' && total<2)) {
    throw new Error(mode==='board' ? 'Choose 2 to 8 teams, or up to eight individual board racers.' : 'Choose 2 to 4 teams.');
  }
  if (!allowUnfilled && players.length<total) throw new Error('At least one player must join each team.');
  const ids=new Map();
  const groups=Array.from({length:total},(_,index)=>({
    id:index,
    name:boardSolo ? players[index][1].name : teams[index][0],
    color:teams[index][1],
    size:0,score:0,roundPoints:0,
    members:[],
    ...(mode === 'showdown' ? {captain:showdownCaptains[index]} : {}),
    ...(mode==='board'?{position:0,pathChoice:null}:{}),
  }));
  players.forEach(([key,player],index)=>{
    const id=index%total;
    ids.set(key,id);
    groups[id].size+=1;
    groups[id].members.push({id:player.id,name:player.name});
  });
  return {groups,ids};
}

export function refreshGroupScores(room) {
  if (!room.teams?.length || room.mode==='board' || room.mode==='quizrace') return;
  const byGroup=new Map(room.teams.map(t=>[t.id,{sum:0,n:0}]));
  for(const player of room.players.values()) {
    const data=byGroup.get(player.team);
    if (!data) continue;
    data.sum+=player.score;
    data.n++;
  }
  for(const group of room.teams) {
    const data=byGroup.get(group.id);
    group.score=data?.n ? Math.round(data.sum/data.n*100)/100 : 0;
  }
}
