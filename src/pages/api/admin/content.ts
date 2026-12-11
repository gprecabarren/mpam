import type { APIRoute } from 'astro';
import { editor, json, sameOrigin } from '../../../lib/auth';
import { loadContent, saveContent } from '../../../lib/content';
import { siteSchema } from '../../../lib/model';
import { z } from 'zod';
const changes = z.object({site:siteSchema,revision:z.number().int().min(0)});

export const GET: APIRoute = async (ctx) => {
  if (!await editor(ctx)) return json({error:'Inicia sesión con una cuenta autorizada.'},401);
  try { return json(await loadContent(ctx.url,true)); }
  catch { return json({error:'No se pudo cargar el contenido guardado. Revisa la conexión con Supabase.'},503); }
};
export const PUT: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return json({error:'Origen no permitido.'},403);
  if (!await editor(ctx)) return json({error:'Inicia sesión con una cuenta autorizada.'},401);
  if (!ctx.request.headers.get('content-type')?.includes('application/json')) return json({error:'Formato no admitido.'},415);
  try {
    const body = await ctx.request.text();
    if (new TextEncoder().encode(body).length > 2000000) return json({error:'El contenido supera 2 MB.'},413);
    let raw: unknown;
    try { raw = JSON.parse(body); } catch { return json({error:'JSON inválido.'},400); }
    const result = changes.safeParse(raw);
    if (!result.success) return json({error:'Revisa los campos indicados.',fields:result.error.issues.map(({path,message}) => ({path:path.slice(1).join('.'),message}))},422);
    const revision = await saveContent(ctx.url,result.data.site,result.data.revision);
    return revision === null ? json({error:'Hay una versión más nueva. Recarga el panel antes de guardar.'},409) : json({revision});
  } catch { return json({error:'No se pudo guardar el contenido.'},503); }
};

