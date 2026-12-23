import type { APIRoute } from 'astro';
import { json, sameOrigin } from '../../lib/auth';
import { loadContent } from '../../lib/content';
import { addFeedback, feedbackInput } from '../../lib/feedback';
import { verifyCaptcha } from '../../lib/captcha';
import { feedbackPath } from '../../lib/model';
import { officialOrigin } from '../../lib/config';
import { notifyFeedback } from '../../lib/feedback-alerts';

function reply(ctx: Parameters<APIRoute>[0], state: string, message: string, status: number) {
  if (ctx.request.headers.get('accept')?.includes('application/json')) return json({ state, message }, status);
  const response = ctx.redirect(`${feedbackPath}?opinion=${state}#enviar-opinion`, 303);
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

export const POST: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return json({ message: 'Envía tu comentario desde el sitio.' }, 403);
  const invalid = () => reply(ctx, 'invalida', 'Completa tu nombre, el tipo de comentario y un mensaje de 10 a 1200 caracteres.', 422);
  if (!ctx.request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) return invalid();
  if (Number(ctx.request.headers.get('content-length')) > 16000) return invalid();

  try {
    const body = await ctx.request.text();
    if (body.length > 16000) return invalid();
    const fields = new URLSearchParams(body);
    if (fields.get('website')) return reply(ctx, 'enviada', 'Gracias por enviar tu comentario.', 201);
    const result = feedbackInput.safeParse({ author_name: fields.get('author_name'), category: fields.get('category'), message: fields.get('message') });
    if (!result.success) return invalid();
    const { site } = await loadContent(ctx.url,true);
    if (!site.feedback.enabled) return reply(ctx, 'error', 'Los comentarios están cerrados en este momento.', 404);
    if (!await verifyCaptcha(ctx.url, fields.get('g-recaptcha-response') || '')) {
      return reply(ctx, 'captcha', 'Completa la verificación de seguridad y vuelve a enviar el comentario.', 422);
    }
    const address = ctx.request.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim() || ctx.clientAddress;
    const id=await addFeedback(ctx.url,result.data,address);
    if (!id) {
      return reply(ctx, 'limite', 'Alcanzaste el límite de envíos. Vuelve a intentarlo más tarde.', 429);
    }
    if (ctx.url.origin===officialOrigin()) notifyFeedback(site.feedbackAlerts,result.data,id);
    return reply(ctx, 'enviada', 'Gracias. Tu comentario quedó pendiente de revisión.', 201);
  } catch {
    return reply(ctx, 'error', 'El comentario no se pudo guardar. Inténtalo nuevamente.', 503);
  }
};
