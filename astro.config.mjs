import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

export default defineConfig({
  site: 'https://mpam.cl',
  output: 'server',
  adapter: vercel(),
  security: { checkOrigin: true },
});

