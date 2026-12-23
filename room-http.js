// HTTP boundary helpers kept separate from game rules so validation and
// resource limits can be exercised without booting an entire game room.
export function positiveSetting(name, fallback) {
  const value = process.env[name];
  if (value === undefined || value === '') return fallback;
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < 1) {
    throw new Error(name + ' must be a positive integer.');
  }
  return Number(value);
}

export function requestBudget(limit, windowMs = 60_000, bucketLimit = 4096) {
  const buckets = new Map();
  function sweep(now = Date.now()) {
    for (const [key, bucket] of buckets) if (bucket.expires <= now) buckets.delete(key);
  }
  function retryIn(key, now = Date.now()) {
    const current = buckets.get(key);
    if (current?.expires > now) {
      if (current.count >= limit) return Math.ceil((current.expires - now) / 1000);
      current.count++;
      return 0;
    }
    if (buckets.size >= bucketLimit) sweep(now);
    if (buckets.size >= bucketLimit) return Math.ceil(windowMs / 1000);
    buckets.set(key, {count: 1, expires: now + windowMs});
    return 0;
  }
  // How many senders are remembered now (never more than bucketLimit).
  return {retryIn, sweep, size: () => buckets.size};
}

export function isRoomMember(room, key) {
  return key === room.host || room.players.has(key) || room.waiting.has(key);
}
