import type { Site } from './model';

export type SocialNetwork = 'whatsapp' | 'linkedin' | 'nexo';

export function socialLinks(location: Site['location']) {
  const entries: { network: SocialNetwork; name: string; href: string }[] = [
    { network: 'whatsapp', name: 'WhatsApp', href: location.whatsapp ? 'https://wa.me/' + location.whatsapp : '' },
    { network: 'linkedin', name: 'LinkedIn', href: location.linkedin },
    { network: 'nexo', name: 'NexoAbogados', href: location.nexo },
  ];
  return entries.filter(({ href }) => href);
}
