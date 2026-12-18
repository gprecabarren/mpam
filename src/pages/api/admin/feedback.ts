import type { APIRoute } from 'astro';
import { editor, json } from '../../../lib/auth';
import { listFeedback } from '../../../lib/feedback';

export const GET: APIRoute = async (ctx) => {
  if (!await editor(ctx)) return json({ error: 'Inicia sesión con una cuenta autorizada.' }, 401);
  const page = Number(ctx.url.searchParams.get('page') ?? 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 500) return json({ error: 'Página inválida.' }, 400);
  try {
    return json(await listFeedback(ctx.url, page));
  } catch {
    return json({ error: 'No se pudo cargar la bandeja de comentarios.' }, 503);
  }
};
