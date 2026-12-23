import process from 'node:process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The picture shown with a shared link needs a full address. Vercel says which one; elsewhere set VITE_SITE.
const { VERCEL_PROJECT_PRODUCTION_URL: site } = process.env;
process.env.VITE_SITE ??= site ? `https://${site}` : '.';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Relative addresses, so Lexi also works from a folder such as example.org/lexi/.
  base: './',
  // Older iPads stop at iPadOS 15.
  build: { target: ['safari15.4', 'chrome100'], assetsInlineLimit: 0 },
});
