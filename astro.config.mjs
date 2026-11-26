// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';

/**
 * The site's public address, used for canonical links, the sitemap and social previews.
 * On Vercel it comes from the project's production domain automatically; set SITE_URL to override
 * (e.g. once a custom domain is added).
 */
const site =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  'https://sudhakar-portfolio.vercel.app';

export default defineConfig({
  site,
  // every page is still pre-built and static; only /api/visitors runs on demand, as a Vercel function
  output: 'static',
  adapter: vercel(),
  trailingSlash: 'ignore',
  integrations: [sitemap({ filter: (page) => !page.includes('404') })],
  build: { inlineStylesheets: 'auto' },
});
