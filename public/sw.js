// Keeps Lexi working without internet: pages come from the network first, everything else from the saved copy.
// ponytail: old hashed files stay in the cache until the name below changes; they are small.
const CACHE = 'lexi-1';
const saved = (request) => caches.match(request, { ignoreVary: true });
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const fresh = () =>
    fetch(e.request).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)));
      }
      return res;
    });
  e.respondWith(e.request.mode === 'navigate' ? fresh().catch(() => saved(e.request)) : saved(e.request).then((hit) => hit ?? fresh()));
});
