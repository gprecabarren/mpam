import type { APIRoute } from 'astro';
import { editor, json, sameOrigin } from '../../../lib/auth';
import { alertSender } from '../../../lib/alert-email';
import { sendBookingAlertTest } from '../../../lib/booking-alert-email';
import { sendFeedbackAlertTest } from '../../../lib/feedback-alerts';
import { loadContent } from '../../../lib/content';

export const POST:APIRoute=async ctx=>{
  if (!await editor(ctx)) return json({error:'Inicia sesión.'},401);
  if (!sameOrigin(ctx)) return json({error:'Origen no permitido.'},403);
  if (!alertSender()) return json({error:'El servicio de envío todavía no está conectado.'},503);
  try {
    const {site}=await loadContent(ctx.url,true);
    if (ctx.url.searchParams.get('tipo')==='opiniones') {
      await sendFeedbackAlertTest(site.feedbackAlerts);
      return json({recipient:site.feedbackAlerts.recipient});
    }
    const options=site.bookingAlerts.bookingEmail;
    await sendBookingAlertTest(options);
    return json({recipient:options.recipient});
  } catch {
    return json({error:'No se pudo enviar la prueba. Revisa la dirección guardada e inténtalo de nuevo.'},502);
  }
};
