import type { APIRoute } from 'astro';
import { z } from 'zod';
import { json, sameOrigin } from '../../../lib/auth';
import { bookingPath } from '../../../lib/booking-options';
import { siteDatabase } from '../../../lib/content';
import { hasTransferAccess } from '../../../lib/transfer-access';

const notice = z.object({ref:z.uuid(),reference:z.string().trim().min(3).max(80)});

export const POST:APIRoute = async ctx => {
  if (!sameOrigin(ctx)) return json({error:'Origen no permitido.'},403);
  if (!ctx.request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) return json({error:'Formato inválido.'},415);
  const raw=await ctx.request.text();
  if (raw.length>2048) return json({error:'Solicitud demasiado grande.'},413);
  const body=new URLSearchParams(raw);
  const ref=z.uuid().safeParse(body.get('ref'));
  if (!ref.success) return ctx.redirect(bookingPath,303);
  const statusPath=bookingPath+'reserva/?ref='+ref.data;
  if (!await hasTransferAccess(ctx.cookies,ref.data)) return ctx.redirect(statusPath,303);
  const details=notice.safeParse(Object.fromEntries(body));
  if (!details.success) return ctx.redirect(statusPath+'&error=referencia',303);
  try {
    const {data,error}=await siteDatabase().rpc('mpam_report_transfer',{p_booking:ref.data,p_reference:details.data.reference});
    if (error) throw error;
    return ctx.redirect(statusPath+(data?'':'&error=plazo'),303);
  } catch {
    return ctx.redirect(statusPath+'&error=aviso',303);
  }
};
