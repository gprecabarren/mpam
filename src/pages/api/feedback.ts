import type { APIRoute } from 'astro';
import { json, sameOrigin } from '../../lib/auth';
import { loadContent } from '../../lib/content';
import { addFeedback, feedbackInput } from '../../lib/feedback';

function reply(ctx: Parameters<APIRoute>[0], state: string, message: string, status: number) {
  if (ctx.request.headers.get('accept')?.includes('application/json')) return json({ state, message }, status);
  const response = ctx.redirect(`/?opinion=${state}#opiniones`, 303);
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

export const POST: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return json({ message: 'Envía tu comentario desde el sitio.' }, 403);
  const invalid = () => reply(ctx, 'invalida', 'Elige un tipo de comentario y escribe entre 10 y 1200 caracteres.', 422);
  if (!ctx.request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) return invalid();
  if (Number(ctx.request.headers.get('content-length')) > 16000) return invalid();

  try {
    const body = await ctx.request.text();
    if (body.length > 16000) return invalid();
    const fields = new URLSearchParams(body);
    if (fields.get('website')) return reply(ctx, 'enviada', 'Gracias por enviar tu comentario.', 201);
    const result = feedbackInput.safeParse({ category: fields.get('category'), message: fields.get('message') });
    if (!result.success) return invalid();
    const { site } = await loadContent(ctx.url);
    if (!site.feedback.enabled) return reply(ctx, 'error', 'Los comentarios están cerrados en este momento.', 404);
    const address = ctx.request.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim() || ctx.clientAddress;
    if (!await addFeedback(ctx.url, result.data, address)) {
      return reply(ctx, 'limite', 'Alcanzaste el límite de envíos. Vuelve a intentarlo más tarde.', 429);
    }
    return reply(ctx, 'enviada', 'Gracias por enviar tu comentario.', 201);
  } catch {
    return reply(ctx, 'error', 'El comentario no se pudo guardar. Inténtalo nuevamente.', 503);
  }
};
