import { z } from 'zod';
import { themeIds } from './themes';
import { feedbackDefaults, homePortrait, nexoProfile } from './site-options';

const theme = z.union([
  z.enum(themeIds),
  z.enum(['noche', 'petroleo', 'granate', 'cobalto']).transform(() => 'perla' as const),
]);
const short = z.string().trim().max(220);
const body = z.string().trim().max(15000);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100);
function https(value: string) {
  const parsed = URL.parse(value);
  return /^https:\/\//i.test(value) && parsed?.protocol === 'https:' && !parsed.username && !parsed.password;
}
const image = z.string().max(1000).refine((s) => !s || /^\/(?!\/)[\w./%-]+$/.test(s) || https(s), 'Usa una ruta local o HTTPS');
const url = z.string().max(1000).refine((s) => !s || https(s), 'Usa un enlace HTTPS');
const seo = z.object({ title: short, description: short });
export const routes = ['/','/servicios/','/noticias/','/ubicacion/','/sobre-mi/'] as const;
const navigation = z.object({ href: z.enum(routes), label: short, visible: z.boolean() });
const service = z.object({ slug, title: short, summary: body, content: body, image, imageAlt: short, seo });
const news = z.object({ slug, title: short, summary: body, content: body, date: z.iso.date().or(z.literal('')), published: z.boolean(), image, imageAlt: short, seo });
const document = z.object({ title: short, intro: body, seo });
const unique = (items: { slug: string }[]) => new Set(items.map(({ slug }) => slug)).size === items.length;
export const siteSchema = z.object({
  theme, animation: z.boolean(), publicDesigns: z.boolean().default(true),
  colors: z.object({ canvas: z.string().regex(/^#[0-9a-f]{6}$/i).or(z.literal('')), accent: z.string().regex(/^#[0-9a-f]{6}$/i).or(z.literal('')) }),
  brand: z.object({ name: short, caption: short, logo: image, logoAlt: short, footer: body }),
  nav: z.array(navigation).length(5).refine((items) => new Set(items.map(({href}) => href)).size === 5),
  home: z.object({
    kicker: short, title: short, intro: body, primary: short, secondary: short, image, imageAlt: short,
    portrait: image.default(homePortrait.portrait), portraitAlt: short.default(homePortrait.portraitAlt),
    sectionTitle: short, sectionIntro: body, aboutLabel: short, newsTitle: short, contactTitle: short, seo,
  }),
  servicesPage: document, newsPage: document,
  about: document.extend({ image, imageAlt: short, experience: z.array(z.object({ title: short, text: body })).max(25), values: z.array(z.object({ title: short, text: body })).max(25) }),
  location: document.extend({
    locality: short, address: short, hours: short, email: z.email().or(z.literal('')),
    phone: z.string().regex(/^[+\d\s()-]{0,28}$/), whatsapp: z.string().regex(/^\d{0,15}$/),
    maps: url, linkedin: url, nexo: url.default(nexoProfile), contactLabel: short,
  }),
  feedback: z.object({ enabled: z.boolean(), title: short, intro: body }).default(feedbackDefaults),
  services: z.array(service).max(30).refine(unique, 'Evita repetir las rutas de servicios'),
  news: z.array(news).max(100).refine(unique, 'Evita repetir las rutas de noticias'),
});
export type Site = z.infer<typeof siteSchema>;

