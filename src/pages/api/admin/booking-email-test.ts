import type { APIRoute } from 'astro';
import { editor, json, sameOrigin } from '../../../lib/auth';
import { alertSender, sendBookingAlertTest } from '../../../lib/booking-alert-email';
import { loadContent } from '../../../lib/content';

export const POST:APIRoute=async ctx=>{
  if (!await editor(ctx)) return json({error:'Inicia sesión.'},401);
  if (!sameOrigin(ctx)) return json({error:'Origen no permitido.'},403);
  if (!alertSender()) return json({error:'El servicio de envío todavía no está conectado.'},503);
  try {
    const {site}=await loadContent(ctx.url,true);
    const options=site.bookingAlerts.bookingEmail;
    await sendBookingAlertTest(options);
    return json({recipient:options.recipient});
  } catch {
    return json({error:'No se pudo enviar la prueba. Revisa la dirección guardada e inténtalo de nuevo.'},502);
  }
};
