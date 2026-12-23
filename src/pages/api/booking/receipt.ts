import { randomUUID } from 'node:crypto';
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { json, sameOrigin } from '../../../lib/auth';
import { siteDatabase } from '../../../lib/content';
import { bookingPath } from '../../../lib/booking-options';
import { receiptBucket, receiptExtensions, receiptLimit, receiptType } from '../../../lib/booking-receipt';
import { hasTransferAccess } from '../../../lib/transfer-access';

export const POST:APIRoute = async ctx=>{
  if (!sameOrigin(ctx)) return json({error:'Origen no permitido.'},403);
  const ref=z.uuid().safeParse(ctx.url.searchParams.get('ref'));
  if (!ref.success) return ctx.redirect(bookingPath,303);
  const back=bookingPath+'reserva/?ref='+ref.data;
  const finish=(suffix='')=>ctx.redirect(back+suffix+'#comprobante',303);
  if (!await hasTransferAccess(ctx.cookies,ref.data)) return finish('&error=plazo');
  if (Number(ctx.request.headers.get('content-length'))>receiptLimit+10_000) return finish('&error=archivo-tamano');

  try {
    const db = siteDatabase();
    const {data:booking,error:queryError} = await db.from('mpam_bookings').select('status,hold_until,receipt_path')
      .eq('id',ref.data).eq('payment_method','transfer').maybeSingle();
    if (queryError) throw queryError;
    if (!booking || booking.status!=='held' || Date.parse(booking.hold_until)<=Date.now()) return finish('&error=plazo');
    if (booking.receipt_path) return finish();
    const form = await ctx.request.formData().catch(()=>null);
    const proof = form?.get('receipt');
    if (!(proof instanceof File) || !proof.size) return finish('&error=archivo-tipo');
    if (proof.size>receiptLimit) return finish('&error=archivo-tamano');
    const bytes = Buffer.from(await proof.arrayBuffer());
    const type = receiptType(bytes);
    if (!type) return finish('&error=archivo-tipo');
    const path = ref.data+'/'+randomUUID()+'.'+receiptExtensions[type];
    const bucket = db.storage.from(receiptBucket);
    const upload = await bucket.upload(path,bytes,{contentType:type,upsert:false,cacheControl:'0'});
    if (upload.error) throw upload.error;
    const record = await db.from('mpam_bookings').update({
      receipt_path:path,receipt_type:type,receipt_uploaded_at:new Date().toISOString(),
    }).eq('id',ref.data).eq('status','held').is('receipt_path',null)
      .gt('hold_until',new Date().toISOString()).select('id').maybeSingle();
    // A timed-out update may have committed. Only remove a file we can confirm is unused.
    if (record.error || !record.data) {
      const saved = await db.from('mpam_bookings').select('receipt_path').eq('id',ref.data).maybeSingle();
      if (!saved.error && saved.data?.receipt_path!==path) await bucket.remove([path]);
      if (saved.data?.receipt_path) return finish();
      return finish('&error=archivo');
    }
    return finish();
  } catch {
    return finish('&error=archivo');
  }
};
