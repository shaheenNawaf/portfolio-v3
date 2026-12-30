import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://shaheen.works',
  // /lab/ pages are owner tools: kept out of the sitemap (and noindexed).
  integrations: [sitemap({ filter: (page) => !page.includes('/lab/') })],
  vite: {
    plugins: [tailwindcss()],
  },
  server: {
    headers: {
      "Content-Security-Policy": "frame-src 'self' https://www.facebook.com;",
    }
  }
});