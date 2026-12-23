import type { APIRoute } from 'astro';
import { bookingCaptchaAction, bookingInput, createCheckout, createTransfer, publicPaymentMethods } from '../../../lib/booking';
import { verifyCaptcha } from '../../../lib/captcha';
import { bookingPath } from '../../../lib/booking-options';
import { loadContent } from '../../../lib/content';
import { json, sameOrigin } from '../../../lib/auth';
import { grantTransferAccess } from '../../../lib/transfer-access';
import { notifyReservation } from '../../../lib/admin-push';
import { blockedBookingCode } from '../../../lib/booking-contact';

export const POST: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return json({message:'Origen no permitido.'},403);
  const reject = (code:string, day='') => ctx.redirect(bookingPath+'?error='+code+(day ? '&dia='+day : '')+'#calendario-agenda',303);
  let day='';
  try {
    if (!ctx.request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) return reject('datos');
    const raw = await ctx.request.text();
    if (raw.length > 10000) return reject('datos');
    const body = new URLSearchParams(raw);
    day = /^\d{4}-\d{2}-\d{2}$/.test(body.get('day') || '') ? body.get('day')! : '';
    const input = bookingInput.safeParse(Object.fromEntries(body));
    if (!input.success) {
      const field=input.error.issues[0]?.path[0];
      const entered=(field==='email' || field==='phone') && body.get(field)?.trim();
      return reject(entered ? (field==='email'?'correo':'telefono') : 'datos',day);
    }
    const {site} = await loadContent(ctx.url,true);
    if (!publicPaymentMethods(ctx.url,site.booking)[input.data.method]) return reject('cerrado',day);
    if (!await verifyCaptcha(ctx.url,body.get('g-recaptcha-response') || '',bookingCaptchaAction)) return reject('captcha',day);
    if (input.data.method === 'transfer') {
      const reservation = await createTransfer(input.data,site.booking);
      if (!reservation) return reject('horario',day);
      await grantTransferAccess(ctx.cookies,reservation.id,reservation.checkout_until);
      notifyReservation(reservation.id,'booking',site.booking.demo);
      const response = ctx.redirect(bookingPath+'reserva/?ref='+reservation.id,303);
      response.headers.set('Cache-Control','private, no-store');
      return response;
    }
    const url = await createCheckout(input.data,site.booking);
    return url ? ctx.redirect(url,303) : reject('horario',day);
  } catch (error) {
    if ((error as {code?:string}|null)?.code===blockedBookingCode) return reject('contacto',day);
    return reject('pago');
  }
};
