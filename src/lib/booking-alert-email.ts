import { bookingAlertCopy, type BookingAlertKind, type BookingAlertOptions } from './booking-alert-options';
import { reservationCode, reservationPath } from './admin-booking-view';
import { officialOrigin, setting } from './config';

type MailOptions=BookingAlertOptions['bookingEmail'];
const emailEvents={booking:'onBooking',transfer:'onTransfer',paid:'onPayment'} as const;

export function alertSender() {
  const domain=setting('RESEND_EMAIL_DOMAIN').trim().toLowerCase();
  return setting('RESEND_API_KEY').trim() && /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(domain) ? 'reservas@'+domain : '';
}

async function sendAlert(options:MailOptions, subject:string, text:string, key:string) {
  const sender=alertSender();
  if (!sender) throw new Error('El servicio de correo no está conectado.');
  const name=options.senderName.replace(/(["\\])/g,'\\$1');
  const request={
    method:'POST',
    headers:{Authorization:'Bearer '+setting('RESEND_API_KEY').trim(),'Content-Type':'application/json','Idempotency-Key':key},
    body:JSON.stringify({from:`"${name}" <${sender}>`,to:[options.recipient],subject,text}),
  };
  const deliver=()=>fetch('https://api.resend.com/emails',{...request,signal:AbortSignal.timeout(4000)});
  let response=await deliver().catch(()=>null);
  if (!response || response.status===429 || response.status>=500) response=await deliver();
  const result:unknown=await response.json().catch(()=>null);
  if (!response.ok || !result || typeof result!=='object' || !('id' in result) || typeof result.id!=='string') {
    console.error('MPAM: el proveedor rechazó un correo de agenda.',response.status);
    throw new Error('El proveedor no aceptó el correo.');
  }
}

export async function sendBookingAlert(options:MailOptions, id:string, kind:BookingAlertKind) {
  if (!options.enabled || !options[emailEvents[kind]] || !alertSender()) return;
  const {title,body}=bookingAlertCopy[kind];
  const subject=`MPAM · ${title} · ${reservationCode(id)}`;
  const text=`${body}\n\nReserva ${reservationCode(id)}\n${officialOrigin()+reservationPath(id)}\n\nPuedes editar estos avisos en el panel de MPAM.`;
  await sendAlert(options,subject,text,`mpam-reserva-${kind}-${id}`);
}

export function sendBookingAlertTest(options:MailOptions) {
  const subject='MPAM · Prueba de avisos de agenda';
  const text=`Este correo confirma que MPAM puede enviar avisos a este destinatario.\n\n${officialOrigin()}/admin/#avisos-agenda`;
  return sendAlert(options,subject,text,`mpam-correo-prueba-${Math.floor(Date.now()/60000)}`);
}
