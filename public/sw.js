// Lets Lexi open without internet. The page itself puts a complete copy in the cache (see src/main.jsx).
const CACHE = 'lexi-2';
const HOME = new URL('./', location).href;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name.startsWith('lexi-') && name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);

const saved = (request) => caches.match(request, { ignoreVary: true });
const orSaved = async (request, key) => {
  const copy = await saved(key);
  try {
    // On a weak connection the saved copy opens after three seconds.
    const answer = await (copy ? Promise.race([fetch(request), new Promise((_, no) => setTimeout(no, 3000))]) : fetch(request));
    return answer.ok ? answer : (copy ?? answer);
  } catch (error) {
    if (copy) return copy;
    throw error;
  }
};

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  // Files under /assets/ never change their content, only their name.
  if (url.pathname.includes('/assets/')) e.respondWith(saved(request).then((copy) => copy ?? fetch(request)));
  else e.respondWith(orSaved(request, request.mode === 'navigate' ? HOME : request));
});
