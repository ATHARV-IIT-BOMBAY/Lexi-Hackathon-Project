import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Relative addresses, so Lexi also works from a folder such as example.org/lexi/.
  base: './',
  // Older iPads stop at iPadOS 15.
  build: { target: ['safari15.4', 'chrome100'], assetsInlineLimit: 0 },
});
