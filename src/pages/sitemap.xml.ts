import type { APIRoute } from 'astro';
import { loadContent } from '../lib/content';
import { officialOrigin } from '../lib/config';
import { feedbackPath } from '../lib/model';
import { bookingPath } from '../lib/booking-options';
import { availabilityEnabled } from '../lib/booking';
import { termsPath } from '../lib/terms';
export const GET: APIRoute = async ({url}) => {
  const {site}=await loadContent(url);
  const entries = [
    { path: '/', seo: site.home.seo }, { path: '/servicios/', seo: site.servicesPage.seo },
    { path: '/noticias/', seo: site.newsPage.seo }, { path: '/ubicacion/', seo: site.location.seo },
    { path: '/sobre-mi/', seo: site.about.seo }, { path: '/privacidad/', seo: site.privacySeo },
    ...(site.terms.enabled ? [{ path: termsPath, seo: site.terms.seo }] : []),
    ...(site.feedback.enabled ? [{ path: feedbackPath, seo: site.opinions.seo }] : []),
    ...(site.booking.enabled && !site.booking.demo && availabilityEnabled(url) ? [{ path: bookingPath, seo: site.booking.seo }] : []),
    ...site.services.map((entry) => ({ path: `/servicios/${entry.slug}/`, seo: entry.seo })),
    ...site.news.filter((entry) => entry.published).map((entry) => ({ path: `/noticias/${entry.slug}/`, seo: entry.seo })),
  ];
  const paths = site.seoSettings.robotsIndex ? entries.filter(({ seo }) => !seo.noIndex).map(({ path }) => path) : [];
  return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map((path)=>'<url><loc>'+officialOrigin()+path+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml; charset=utf-8'}});
};

