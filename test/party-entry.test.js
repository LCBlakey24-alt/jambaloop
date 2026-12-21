import assert from 'node:assert/strict';
import {test} from 'node:test';
import {groupLabel, gatherTv, pickerTv} from '../public/lobby-picker.js';

test('the picker describes the real seating format or gives the size issue priority', () => {
  assert.equal(groupLabel('strike', 9), '9 players · Pin Storm');
  assert.equal(groupLabel('strike', 8), '1–8 players');
  assert.match(groupLabel('edge', 13), /4 teams/);
  assert.equal(groupLabel('bank', 13), '13 players · 6 crews');
  assert.equal(groupLabel('colourcircuit', 9), '9 players · 8 crews');
  assert.equal(groupLabel('relicriot', 30), '30 players · 12 crews');
  assert.equal(groupLabel('slamdeck', 30), '30 players · 8 stables');
  assert.equal(groupLabel('offer', 9), '9 players · 3 teams');
  assert.equal(groupLabel('bank', 31), 'Up to 30 players');
  assert.match(groupLabel('bank', 1), /Needs 2/);
});

test('room overflow reserves a visible place for the captain without printing IDs or raw names', () => {
  const players = Array.from({length:52}, (_, i) => ({id:'private-'+i, name:'Seat '+i}));
  const captain = players.at(-1);
  captain.name = '<guest>';
  const state = {code:'123456', players, playerCount:players.length, captainName:captain.name,
    captainId:captain.id, picker:{mode:'classic'}, joinUrl:'https://games.example/?join=123456'};
  const escape = value => String(value).replaceAll('<','&lt;').replaceAll('>','&gt;');
  for (const [render, more] of [[gatherTv,5],[pickerTv,48]]) {
    const html = render(state, {escape, canDrive:true});
    assert.equal(html.match(/data-room-captain/g)?.length, 1);
    assert.ok(html.includes('+'+more+'</li>'));
    assert.match(html, /&lt;guest&gt;/);
    assert.doesNotMatch(html, /private-|<guest>/);
  }
  assert.equal(players[0].name, 'Seat 0');
});
