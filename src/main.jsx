import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/andika/400.css';
import '@fontsource/andika/700.css';
import '@fontsource-variable/grandstander/wght.css';
import './index.css';
import './taps.js';
import App from './App.jsx';
import Safety from './Safety.jsx';
import { recordings } from './sound.js';
import { addExample, getState } from './store.js';

// A link that ends in #sam opens straight at the example child, for someone who only wants a look.
if (location.hash === '#sam' && !getState().children.length) addExample();

window.visualViewport?.addEventListener('resize', () => document.documentElement.classList.toggle('zoomed', window.visualViewport.scale > 1.02));

// Asks the browser to keep the writing when the tablet runs out of space. Only once there is something to keep.
if (getState().children.length) navigator.storage?.persist?.().catch(() => {});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Safety>
      <App />
    </Safety>
  </StrictMode>,
);

// Lexi works without internet after the first visit. The page saves itself once everything has loaded.
// It keeps the page and its files together or not at all: right after an update the server may already hand out
// a newer page than the one running here, and that page without its files would open blank.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
      await document.fonts.ready;
      await recordings;
      const loaded = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin));
      const page = await fetch(import.meta.env.BASE_URL);
      const needs = (await page.clone().text()).match(/assets\/[^"]+/g) ?? [];
      if (!page.ok || !needs.length || !needs.every((file) => loaded.some((u) => u.endsWith(file)))) return;
      const cache = await caches.open('lexi-2');
      await cache.addAll([...new Set(loaded)]);
      await cache.put(import.meta.env.BASE_URL, page);
      // What only an older version needed can go. The voice alone is many megabytes.
      const keep = [...loaded, new URL(import.meta.env.BASE_URL, location).href];
      for (const old of await cache.keys()) if (!keep.includes(old.url)) await cache.delete(old);
    } catch {
      // Private browsing or no storage: Lexi still works online.
    }
  });
}
