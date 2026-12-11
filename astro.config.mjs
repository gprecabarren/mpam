import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

export default defineConfig({
  site: 'https://mapm.cl',
  output: 'server',
  adapter: vercel(),
  security: { checkOrigin: true },
});

