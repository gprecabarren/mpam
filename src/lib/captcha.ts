import { localEditor, officialOrigin, setting } from './config';

export const captchaAction = 'ENVIAR_OPINION';
export function captchaSiteKey(url: URL) {
  if (localEditor(url) || url.origin !== officialOrigin()) return '';
  return setting('RECAPTCHA_API_KEY') && setting('RECAPTCHA_PROJECT_ID') ? setting('RECAPTCHA_SITE_KEY') : '';
}

export async function verifyCaptcha(url: URL, token: string, expectedAction = captchaAction) {
  if (localEditor(url)) return true;
  const siteKey = captchaSiteKey(url);
  if (!siteKey || !token || token.length > 4096) return false;
  const project = encodeURIComponent(setting('RECAPTCHA_PROJECT_ID'));
  const endpoint = new URL('https://recaptchaenterprise.googleapis.com/v1/projects/' + project + '/assessments');
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': setting('RECAPTCHA_API_KEY') },
    body: JSON.stringify({ event: { token, siteKey, expectedAction } }),
    signal: AbortSignal.timeout(6500),
  });
  if (!response.ok) throw new Error('Google no pudo verificar el captcha.');
  const result = await response.json();
  return result.tokenProperties?.valid === true && result.tokenProperties.hostname === new URL(officialOrigin()).hostname &&
    result.tokenProperties.action === expectedAction;
}
