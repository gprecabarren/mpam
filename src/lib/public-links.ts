import { officialOrigin } from './config';

export const newTab = {
  target: '_blank',
  rel: 'noopener',
  'aria-description': 'Se abre en una pestaña nueva',
} as const;

export function externalLinkAttributes(href: string) {
  const site = new URL(officialOrigin());
  const destination = URL.parse(href, site);
  if (!destination || !['http:', 'https:'].includes(destination.protocol)) return {};
  const local = destination.origin === site.origin ||
    (destination.protocol === site.protocol && destination.host === 'www.' + site.host);
  return local ? {} : newTab;
}
