import { z } from 'zod';
import { themeIds } from './themes';
import { bookingDefaults, bookingNav, bookingPath, transferDefaults } from './booking-options';
import { bookingAlertOptions, feedbackAlertOptions } from './booking-alert-options';
import { privacyDefaults, privacySeoDefaults } from './privacy';
import { termsDefaults } from './terms';
import { aboutLabels, appearanceDefaults, feedbackDefaults, feedbackFormDefaults, feedbackPageDefaults, fontIds, homePortrait, locationLabels, locationMap, nexoProfile, newsCategories, photoColors, seoDefaults } from './site-options';

const theme = z.union([
  z.enum(themeIds),
  z.enum(['noche', 'petroleo', 'granate', 'cobalto']).transform(() => 'perla' as const),
]);
const short = z.string().trim().max(220);
const body = z.string().trim().max(15000);
const color = z.string().regex(/^#[0-9a-f]{6}$/i).or(z.literal(''));
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100);
function https(value: string) {
  const parsed = URL.parse(value);
  return /^https:\/\//i.test(value) && parsed?.protocol === 'https:' && !parsed.username && !parsed.password;
}
const image = z.string().max(1000).refine((s) => !s || /^\/(?!\/)[\w./%-]+$/.test(s) || https(s), 'Usa una ruta local o HTTPS');
const url = z.string().max(1000).refine((s) => !s || https(s), 'Usa un enlace HTTPS');
const seo = z.object({ title: short, description: short, shareImage: image.default(''), noIndex: z.boolean().default(false) });
export const baseRoutes = ['/','/servicios/','/noticias/','/ubicacion/','/sobre-mi/'] as const;
export const feedbackPath = '/opiniones-sugerencias/';
export const routes = [...baseRoutes, feedbackPath, bookingPath] as const;
export const opinionNav = { href: feedbackPath, label: 'Opiniones', visible: true } as const;
const navigation = z.object({ href: z.enum(routes), label: short, visible: z.boolean() });
const socialToggles = z.object({ whatsapp: z.boolean().default(true), linkedin: z.boolean().default(true), nexo: z.boolean().default(true) }).prefault({});
const link = z.object({ label: short.min(1), linkUrl: z.string().max(1000).refine((s) => /^\/(?![/\\])[\w./%?#=&-]*$/.test(s) || https(s), 'Usa una ruta local o un enlace HTTPS') });
const service = z.object({ slug, title: short, summary: body, content: body, image, imageAlt: short, seo, links: z.array(link).max(20).default([]) });
const news = service.extend({ date: z.iso.date().or(z.literal('')), published: z.boolean(), categoryId: slug.or(z.literal('')).default('') });
const category = z.object({ id: slug, slug: slug.refine((value) => value !== 'sin-categoria', 'Ruta reservada'), title: short.min(1), description: body });
const document = z.object({ title: short, intro: body, seo });
const policy = z.object({
  kicker:short, title:short.min(1), intro:body, contactTitle:short, contactText:body,
  contactEmail:z.email().or(z.literal('')).default(''),
  sections:z.array(z.object({title:short.min(1),content:body})).max(24),
});
const bookingButton = (label:string) => z.object({visible:z.boolean(),label:short.min(1)}).default({visible:true,label});
const rangedNumber = (min: number, max: number) => short.refine((value) => /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max, `Ingresa un número entre ${min} y ${max}`);
const transfer = z.object({
  enabled: z.boolean(), holder: short, rut: short.max(16).regex(/^[\d.\-kK]*$/), bank: short, accountType: short,
  accountNumber: short.max(40).regex(/^[\d -]*$/), email: z.email().or(z.literal('')),
  windowMinutes: rangedNumber(15,240), reviewHours: rangedNumber(1,72), minimumHours: rangedNumber(1,72), instructions: body,
});
const unique = (items: { slug: string }[]) => new Set(items.map(({ slug }) => slug)).size === items.length;
export const siteSchema = z.object({
  version: z.literal(2).default(2),
  seoRevision: z.literal(1).default(1),
  theme, animation: z.boolean(), showDesignPicker: z.boolean().default(false),
  appearance: z.object({ font: z.enum(fontIds), buttons: z.enum(['theme','square','round']), floatingWhatsapp: z.boolean(), floatingLabel: short }).default(appearanceDefaults),
  seoSettings: z.object({ appendBrand: z.boolean(), shareImage: image, robotsIndex: z.boolean() }).default(seoDefaults),
  privacySeo: seo.prefault(privacySeoDefaults),
  privacy: policy.prefault(privacyDefaults),
  terms: policy.extend({enabled:z.boolean(),footerLabel:short.min(1),bookingLabel:short.min(1),seo}).prefault(termsDefaults),
  colors: z.object({ canvas: color, accent: color, surface: color.default(''), ink: color.default(''), button: color.default(''), buttonText: color.default('') }),
  brand: z.object({ name: short, caption: short, logo: image, logoAlt: short, footer: body }),
  nav: z.array(navigation)
    .transform((items) => items.some(({href}) => href === bookingPath) ? items : [...items, bookingNav])
    .refine((items) => items.length === routes.length && new Set(items.map(({href}) => href)).size === routes.length),
  socials: z.object({ header: socialToggles, footer: socialToggles }).prefault({}),
  booking: document.extend({
    enabled: z.boolean(), offer: short.min(1), price: z.string().regex(/^(?:[1-9][0-9]{2,6})?$/, 'Ingresa un monto en pesos, sin puntos ni símbolos'),
    duration: z.string().regex(/^(?:[1-9][0-9]|1[0-7][0-9]|180)$/, 'Ingresa una duración de 10 a 180 minutos'), instructions: body,
    demo: z.boolean().default(false), mercadoPagoEnabled: z.boolean().default(true), transfer: transfer.default(transferDefaults),
  }).prefault(bookingDefaults),
  bookingAlerts: bookingAlertOptions,
  feedbackAlerts: feedbackAlertOptions,
  bookingAccess: z.object({
    home:bookingButton('Agendar consulta'), homePosition:z.enum(['first','middle','last']).default('first'),
    location:bookingButton('Agendar consulta'), about:bookingButton('Agendar consulta'), services:bookingButton('Agendar consulta'), footer:bookingButton('Agendar'),
  }).prefault({}),
  home: z.object({
    kicker: short, title: short, intro: body, primary: short, secondary: short, image, imageAlt: short,
    heroMonogram: z.boolean().default(true),
    portrait: image.default(homePortrait.portrait), portraitAlt: short.default(homePortrait.portraitAlt),
    portraitFrameColor: color.default(photoColors.portraitFrameColor),
    sectionTitle: short, sectionIntro: body, aboutLabel: short, newsTitle: short, contactTitle: short, seo,
    showHours: z.boolean().default(false),
  }),
  servicesPage: document.extend({ image: image.default('/images/servicios-ilustracion.webp'), imageAlt: short.default('') }),
  newsPage: document.extend({ image: image.default('/images/noticias-ilustracion.webp'), imageAlt: short.default('') }),
  about: document.extend({
    image, imageAlt: short, kicker: short.default(aboutLabels.kicker), photoPosition: z.enum(['top','center','bottom']).default('center'),
    portraitFrameColor: color.default(photoColors.portraitFrameColor),
    experienceTitle: short.default(aboutLabels.experienceTitle), valuesTitle: short.default(aboutLabels.valuesTitle),
    experience: z.array(z.object({ title: short, text: body })).max(25), values: z.array(z.object({ title: short, text: body })).max(25),
  }),
  location: document.extend({
    headerImage: image.default('/images/ubicacion-ilustracion.webp'), headerImageAlt: short.default(''),
    locality: short, address: short, hours: short, email: z.email().or(z.literal('')),
    phone: z.string().regex(/^[+\d\s()-]{0,28}$/), whatsapp: z.string().regex(/^\d{0,15}$/),
    maps: url, linkedin: url, nexo: url.default(nexoProfile), contactLabel: short,
    kicker: short.default(locationLabels.kicker), scheduleTitle: short.default(locationLabels.scheduleTitle),
    scheduleNote: body.default(locationLabels.scheduleNote), dayLabel: short.default(locationLabels.dayLabel),
    timeLabel: short.default(locationLabels.timeLabel), noteLabel: short.default(locationLabels.noteLabel),
    contactTitle: short.default(locationLabels.contactTitle), mapLabel: short.default(locationLabels.mapLabel),
    map: z.object({ enabled: z.boolean(), showMapPreview: z.boolean().default(true), title: short, openLabel: short, googleUrl: url }).default(locationMap),
    schedule: z.array(z.object({ day: short, time: short, note: short })).max(14).default(() => locationLabels.schedule.map((row) => ({...row}))),
    layout: z.enum(['split','stacked']).default('split'), image: image.default(''), imageAlt: short.default(''),
  }),
  feedback: z.object({ enabled: z.boolean(), title: short, intro: body }).default(feedbackDefaults),
  opinions: z.object({ kicker: short, publicTitle: short, seo, form: z.object({ title: short, intro: body, button: short }).default(feedbackFormDefaults) }).prefault(feedbackPageDefaults),
  categories: z.array(category).max(40).refine(unique, 'Evita repetir las rutas de categorías').refine((items) => new Set(items.map((item) => item.id)).size === items.length).default(newsCategories),
  services: z.array(service).max(30).refine(unique, 'Evita repetir las rutas de servicios'),
  news: z.array(news).max(100).refine(unique, 'Evita repetir las rutas de noticias'),
}).transform((site) => {
  const categoryIds = new Set(site.categories.map(({ id }) => id));
  return { ...site, news: site.news.map((item) => item.categoryId && !categoryIds.has(item.categoryId) ? { ...item, categoryId: '' } : item) };
});
export type Site = z.infer<typeof siteSchema>;

