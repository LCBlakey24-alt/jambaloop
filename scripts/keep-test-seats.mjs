// Simulate the live connections of seats driven through the HTTP API in browser
// tests. This keeps normal production presence rules active on slower runners.
export async function keepTestSeatsOnline(site, code, players, signal) {
  await Promise.all(players.map(async ({key}) => {
    const response = await fetch(site + '/api/rooms/' + code + '/live', {
      headers:{'x-game-key':key}, signal,
    });
    if (!response.ok) throw new Error('Simulated phone connection failed: ' + response.status);
    // Drain updates just as a connected browser would, and stop on test cleanup.
    response.body.pipeTo(new WritableStream(), {signal}).catch(error => {
      if (!signal.aborted) process.emitWarning('Simulated phone disconnected: ' + error.message);
    });
  }));
}
