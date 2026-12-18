// Jambaloop's service worker: what lets a browser install Jambaloop as an app on a phone (Chrome's
// ⋮ menu → Install app; Safari's Share → Add to Home Screen) and shows a friendly page when there is
// no internet. It deliberately does nothing else: games are live, so pages, game files and the room
// API always come straight from the server, never from a cache.
// The store's name changes whenever what it keeps changes, so phones that installed earlier fetch it afresh:
// v3 (12 December 2026) swaps the pre-rebrand icon for the current wordmark and emblem on the offline page.
const CACHE = 'jambaloop-offline-v3';
const OFFLINE = '/offline.html';
const LOGO = '/branding/jambaloop-logo-white.webp';
const KEEP = [OFFLINE, LOGO];
// Only the offline page's plain address for it (the game screens ask for a versioned address, which is left alone).
// The tests have no location, so there it is the relative address.
const isLogo = url => url === (self.location?.origin ?? '') + LOGO;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(KEEP)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('jambaloop-') && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  // The offline page's logo comes from the store only when the network fails, which is when that page is showing.
  if (request.method === 'GET' && request.mode !== 'navigate' && isLogo(request.url)) {
    event.respondWith(fetch(request).catch(async () => (await caches.match(LOGO)) ?? Response.error()));
    return;
  }
  // Otherwise only page loads are handled, and only when the network fails. Everything else (scripts, pictures,
  // the room API and its live updates) is left to the browser as if there were no service worker.
  if (request.mode !== 'navigate' || request.method !== 'GET') return;
  event.respondWith(fetch(request).catch(async () => (await caches.match(OFFLINE)) ?? Response.error()));
});
