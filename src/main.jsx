import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/andika/400.css';
import '@fontsource/andika/700.css';
import '@fontsource-variable/grandstander/wght.css';
import './index.css';
import App from './App.jsx';
import Safety from './Safety.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Safety>
      <App />
    </Safety>
  </StrictMode>,
);

// Lexi works without internet after the first visit. The page saves itself: this only runs once everything has loaded,
// and it keeps all of it or none of it, so a half-finished download can never replace a working copy.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
      await document.fonts.ready;
      const loaded = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin));
      const cache = await caches.open('lexi-2');
      await cache.addAll([...new Set([import.meta.env.BASE_URL, ...loaded])]);
    } catch {
      // Private browsing or no storage: Lexi still works online.
    }
  });
}
