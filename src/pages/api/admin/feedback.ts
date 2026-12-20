import type { APIRoute } from 'astro';
import { z } from 'zod';
import { editor, json, sameOrigin } from '../../../lib/auth';
import { feedbackStatuses, listFeedback, moderateFeedback } from '../../../lib/feedback';

export const GET: APIRoute = async (ctx) => {
  if (!await editor(ctx)) return json({ error: 'Inicia sesión con una cuenta autorizada.' }, 401);
  const page = Number(ctx.url.searchParams.get('page') ?? 1);
  const filter = ctx.url.searchParams.get('status');
  const status = feedbackStatuses.safeParse(filter);
  if (filter && !status.success) return json({ error: 'Estado inválido.' },400);
  if (!Number.isSafeInteger(page) || page < 1 || page > 500) return json({ error: 'Página inválida.' }, 400);
  try {
    return json(await listFeedback(ctx.url, page, status.data));
  } catch {
    return json({ error: 'No se pudo cargar la bandeja de comentarios.' }, 503);
  }
};

export const PATCH: APIRoute = async (ctx) => {
  if (!await editor(ctx)) return json({ error: 'Inicia sesión con una cuenta autorizada.' }, 401);
  if (!sameOrigin(ctx)) return json({ error: 'Solicitud de otro origen.' },403);
  try {
    const change = z.object({ id: z.uuid(), status: feedbackStatuses, expected: feedbackStatuses })
      .safeParse(await ctx.request.json().catch(() => null));
    if (!change.success) return json({ error: 'Cambio inválido.' },400);
    const { id,status,expected } = change.data;
    if (!await moderateFeedback(ctx.url,id,status,expected)) return json({ error: 'El comentario ya cambió. Actualiza la bandeja.' },409);
    return json({ ok: true });
  } catch {
    return json({ error: 'No se pudo guardar la decisión.' },503);
  }
};
