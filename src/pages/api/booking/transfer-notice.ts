import type { APIRoute } from 'astro';
import { z } from 'zod';
import { json, sameOrigin } from '../../../lib/auth';
import { bookingPath } from '../../../lib/booking-options';
import { loadContent, siteDatabase } from '../../../lib/content';
import { grantTransferAccess, hasTransferAccess } from '../../../lib/transfer-access';
import { bookingDate, bookingHour, getBooking, pesos } from '../../../lib/booking';
import { reservationCode, reservationPath } from '../../../lib/admin-booking-view';
import { officialOrigin } from '../../../lib/config';
import { notifyReservation } from '../../../lib/admin-push';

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
  try {
    const booking = await getBooking(ref.data);
    if (!booking || booking.payment_method!=='transfer') return ctx.redirect(statusPath,303);
    const {site} = await loadContent(ctx.url,true);
    const {data,error}=await siteDatabase().rpc('mpam_notify_bank_transfer',{p_booking:ref.data})
      .maybeSingle<{first_notice:boolean;deadline:string}>();
    if (error) throw error;
    if (!data) return ctx.redirect(statusPath+'&error=plazo',303);
    await grantTransferAccess(ctx.cookies,ref.data,data.deadline);
    const demo = !!booking.transfer_details?.demo;
    if (data.first_notice) notifyReservation(ref.data,'transfer',demo);
    const number = site.location.whatsapp;
    if (demo || !number) return ctx.redirect(statusPath,303);
    const date = new Date(booking.starts_at);
    const bank = booking.transfer_details;
    const lastDigits = bank?.accountNumber.replace(/\D/g,'').slice(-4);
    const account = bank && lastDigits ? `${bank.bank} · ${bank.accountType} · terminada en ${lastDigits}` : '';
    const message=[
      'Hola, acabo de hacer la transferencia para mi reserva en MPAM.',
      'Reserva '+reservationCode(booking.id)+' · '+booking.client_name,
      booking.offer+' · '+bookingDate.format(date)+' a las '+bookingHour.format(date),
      'Monto informado: '+pesos.format(booking.amount)+' CLP',
      account,
      'Revisar y confirmar el abono en el panel: '+officialOrigin()+reservationPath(booking.id),
    ].filter(Boolean).join('\n');
    const response=ctx.redirect('https://wa.me/'+number+'?text='+encodeURIComponent(message),303);
    response.headers.set('Cache-Control','private, no-store');
    response.headers.set('Referrer-Policy','no-referrer');
    return response;
  } catch {
    return ctx.redirect(statusPath+'&error=aviso',303);
  }
};
