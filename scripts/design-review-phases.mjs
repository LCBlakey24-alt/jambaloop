// Design review, deeper screens: drives the improved games through the phases that their opening screen does not
// show (a played card table, a part-used grid, a reveal, a finale) and saves TV and phone pictures at every size the
// review checks. Real rooms and real moves through the public API; nothing is asserted about looks.
//   SITE=http://127.0.0.1:32000 CHROME_BIN=/opt/pw-browsers/chromium node scripts/design-review-phases.mjs <game> [--tag=after] [--long] [--players=8]
// Games: colourcircuit, relicriot, gridgambit, shade, spotlight.
import { advance, api, finish, notes, only, open, pause, room, shot, shots, state } from './design-review-lib.mjs';

const all = ['tv', 'tv1080', 'phone390', 'phone320', 'phoneland'];
const close = async pages => { for (const page of pages) await page.context().close(); };
let commands = 0;

async function cardTable(mode) {
  const game = await room(mode, { settings: { count: 1 } });
  await advance(game);
  const active = async () => { const s = await state(game); const seat = game.seats.find(player => player.id === s.cardTable?.currentPlayerId); return { s, seat, own: seat && await state(game, seat.key) }; };
  const send = (seat, own, type, extra = {}) => api('/' + game.code + '/card-table', { key: seat.key, body: { game: own.game, gameId: own.cardTable.gameId, turnId: own.cardTable.turnId,
    revision: own.cardTable.revision, actionId: 'design-review-' + (++commands), type, ...extra } });
  const choice = (table, card) => ({ cardId: card.id, ...(card.requiresTarget ? { targetId: table.targetIds[0] } : {}), ...(['wild', 'draw4'].includes(card.kind) ? { colour: 'coral' } : {}) });
  const step = async () => {
    const { s, seat, own } = await active();
    if (s.phase === 'finished') return false;
    const table = own.cardTable; const legal = table.hand.filter(card => table.legalCardIds.includes(card.id));
    if (legal.length) await send(seat, own, 'play', choice(table, legal[0]));
    else await send(seat, own, table.canKeep ? 'keep' : table.canEnd ? 'end' : 'draw');
    return true;
  };
  // A few ordinary turns so the table shows played cards, changed hands and health.
  for (let i = 0; i < game.seats.length * 2 + 1; i++) await step();
  let turn = await active();
  const waiting = game.seats.find(seat => seat.id !== turn.seat.id);
  const pages = [await open(game, game.host, 'tv'), await open(game, game.host, 'tv1080')];
  for (const size of ['phone390', 'phone320', 'phoneland']) pages.push(await open(game, turn.seat.key, size));
  const watcher = await open(game, waiting.key, 'phone390'); watcher.label = 'phone390wait';
  await pause(2500);
  await shots([...pages, watcher], `${mode}-2-turn`);
  // The active phone picks a playable card (a rival or a colour too, when the card asks for one).
  const table = turn.own.cardTable;
  const card = table.hand.find(card => table.legalCardIds.includes(card.id) && (card.requiresTarget || ['wild', 'draw4'].includes(card.kind))) ?? table.hand.find(card => table.legalCardIds.includes(card.id)) ?? table.hand[0];
  for (const page of pages.slice(2)) {
    await page.locator(`[data-action="table-select"][data-card-id="${card.id}"]`).tap().catch(error => notes.push(mode + ' select: ' + error.message.split('\n')[0]));
    await page.locator('[data-action="table-target"], [data-action="table-colour"]').first().tap({ timeout: 800 }).catch(() => {});
  }
  await watcher.locator('[data-action="table-select"]').last().tap().catch(() => {});
  await shots([...pages.slice(2), watcher], `${mode}-3-chosen`);
  for (let i = 0; i < 1500 && await step(); i++);
  await pause(2500);
  await shots(pages, `${mode}-4-finished`);
  await close([...pages, watcher]);
}

async function gridGambit() {
  const game = await room('gridgambit');
  await advance(game);
  const turn = async () => { const s = await state(game); const seat = game.seats.find(player => player.id === s.party?.active?.id); return { s, seat }; };
  const play = async (level, right) => {
    let { s, seat } = await turn();
    if (s.phase !== 'grid-pick') return;
    const tile = s.party.board.flatMap(column => column.tiles).filter(tile => !tile.used).find(tile => tile.level === level) ?? s.party.board.flatMap(column => column.tiles).find(tile => !tile.used);
    await api('/' + game.code + '/grid', { key: seat.key, body: { game: s.game, turn: s.party.turn, type: 'pick', tile: tile.id } });
    return { seat, right };
  };
  const pages = []; for (const size of ['tv', 'tv1080']) pages.push(await open(game, game.host, size));
  let { seat } = await turn();
  const waiting = game.seats.find(other => other.id !== seat.id);
  for (const size of ['phone390', 'phone320', 'phoneland']) pages.push(await open(game, seat.key, size));
  const watcher = await open(game, waiting.key, 'phone390'); watcher.label = 'phone390wait';
  await pause(2500);
  await shots([...pages, watcher], 'gridgambit-1-pick');
  for (const page of pages.slice(2)) await page.locator('[data-action="grid-topic"]').nth(1).tap().catch(error => notes.push('grid topic: ' + error.message.split('\n')[0]));
  await shots(pages.slice(2), 'gridgambit-2-values');
  await pages[2].locator('[data-action="grid-pick"]:not([disabled])').nth(2).tap().catch(error => notes.push('grid pick: ' + error.message.split('\n')[0]));
  await pause(2500);
  await shots([...pages, watcher], 'gridgambit-3-question');
  await pages[2].locator('[data-action="grid-answer"]').first().tap().catch(error => notes.push('grid answer: ' + error.message.split('\n')[0]));
  await pause(2500);
  await shots([...pages, watcher], 'gridgambit-4-reveal');
  await close([...pages, watcher]);
  void play;
}

const drivers = { colourcircuit: () => cardTable('colourcircuit'), relicriot: () => cardTable('relicriot'), gridgambit: gridGambit };
for (const name of only.length ? only : Object.keys(drivers)) {
  if (!drivers[name]) { notes.push('no driver for ' + name); continue; }
  try { await drivers[name](); console.log('captured', name); } catch (error) { notes.push(name + ' failed: ' + error.message.split('\n')[0]); console.log('FAILED', name, error.message); }
}
await finish();
void shot;
