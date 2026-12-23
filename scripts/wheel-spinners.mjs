// Spin the Wheel gives each question's spin to one player (or a small crew), so a script that plays it through the API
// cannot always roll with the TV's key. These are the keys that may roll now: the spinners', or the TV host's in every
// other game and when no phone is asked.
export async function rollKeys(site, code, host, keys, state) {
  if (state.mode !== 'wheel') return [host];
  const asked = await Promise.all(keys.map(async key => {
    const reply = await fetch(`${site}/api/rooms/${code}`, { headers: { 'x-game-key': key } });
    return reply.ok && (await reply.json()).wheelTurn?.mine === 'now';
  }));
  const spinners = keys.filter((_, seat) => asked[seat]);
  return spinners.length ? spinners : [host];
}
