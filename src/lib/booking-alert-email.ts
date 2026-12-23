import { bookingAlertCopy, type BookingAlertKind, type BookingAlertOptions } from './booking-alert-options';
import { reservationCode, reservationPath } from './admin-booking-view';
import { officialOrigin } from './config';
import { alertSender, sendAlert } from './alert-email';

type MailOptions=BookingAlertOptions['bookingEmail'];
const emailEvents={booking:'onBooking',transfer:'onTransfer',paid:'onPayment'} as const;

export async function sendBookingAlert(options:MailOptions, id:string, kind:BookingAlertKind) {
  if (!options.enabled || !options[emailEvents[kind]] || !alertSender()) return;
  const {title,body}=bookingAlertCopy[kind];
  const subject=`MPAM · ${title} · ${reservationCode(id)}`;
  const text=`${body}\n\nReserva ${reservationCode(id)}\n${officialOrigin()+reservationPath(id)}\n\nPuedes editar estos avisos en el panel de MPAM.`;
  await sendAlert(options,{subject,text},`mpam-reserva-${kind}-${id}`);
}

export function sendBookingAlertTest(options:MailOptions) {
  const subject='MPAM · Prueba de avisos de agenda';
  const text=`Este correo confirma que MPAM puede enviar avisos a este destinatario.\n\n${officialOrigin()}/admin/#avisos-agenda`;
  return sendAlert(options,{subject,text},`mpam-correo-prueba-${Math.floor(Date.now()/60000)}`);
}
