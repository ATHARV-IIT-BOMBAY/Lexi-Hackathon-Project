import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/andika/400.css'
import '@fontsource/andika/700.css'
import '@fontsource-variable/grandstander/wght.css'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Save what this first visit loaded, so the next one works without internet.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
      await document.fonts.ready
      const loaded = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin))
      await (await caches.open('lexi-1')).addAll([...new Set([location.href, ...loaded])])
    } catch {
      // Private browsing or no storage: Lexi still works online.
    }
  })
}
