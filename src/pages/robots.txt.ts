import type { APIRoute } from 'astro';
import { officialOrigin } from '../lib/config';
export const GET: APIRoute = () => new Response('User-agent: *\nDisallow: /admin/\nDisallow: /api/\nSitemap: '+officialOrigin()+'/sitemap.xml\n',{headers:{'Content-Type':'text/plain; charset=utf-8'}});

