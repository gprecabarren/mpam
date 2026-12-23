import type { APIRoute } from 'astro';
import { z } from 'zod';
import { editor, json } from '../../../lib/auth';
import { receiptBucket, receiptExtensions } from '../../../lib/booking-receipt';
import { siteDatabase } from '../../../lib/content';

export const GET:APIRoute=async ctx=>{
  if (!await editor(ctx)) return json({error:'Inicia sesión.'},401);
  const id=z.uuid().safeParse(ctx.url.searchParams.get('id'));
  if (!id.success) return json({error:'No se encontró el comprobante.'},404);
  try {
    const db=siteDatabase();
    const {data,error}=await db.from('mpam_bookings').select('receipt_path,receipt_type').eq('id',id.data).maybeSingle();
    if (error) throw error;
    const type=data?.receipt_type;
    if (!type || !Object.hasOwn(receiptExtensions,type) || !data?.receipt_path?.startsWith(id.data+'/')) {
      return json({error:'No se encontró el comprobante.'},404);
    }
    const proof=await db.storage.from(receiptBucket).download(data.receipt_path);
    if (proof.error) throw proof.error;
    const inline=/^image\/(?:jpeg|png|webp)$/.test(type) && !ctx.url.searchParams.has('descargar');
    return new Response(proof.data,{headers:{
      'Content-Type':type,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
      'X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"sandbox; default-src 'none'",
      'Content-Disposition':(inline?'inline':'attachment')+'; filename="Comprobante-'+id.data.slice(0,8)+'.'+receiptExtensions[type]+'"',
    }});
  } catch {
    return json({error:'No se pudo abrir el comprobante.'},503);
  }
};
