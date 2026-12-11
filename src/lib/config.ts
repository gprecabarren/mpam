export function setting(name: string): string {
  return process.env[name] || (import.meta.env.DEV ? import.meta.env[name] : '') || '';
}
export const officialOrigin = () => new URL(setting('SITE_ORIGIN') || 'https://mapm.cl').origin;
export function localEditor(url: URL) {
  return import.meta.env.DEV && setting('MPAM_LOCAL_EDITOR') === '1' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
}

