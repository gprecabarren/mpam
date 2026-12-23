import { bookingAlertCopy, type BookingAlertKind, type BookingAlertOptions } from './booking-alert-options';
import { adminDate, adminHour, adminPesos, canReviewTransfer, contactReservation, reservationCode, reservationPath, reservationSection, reservationStatus, type Reservation } from './admin-booking-view';
import { readAdminReservation } from './admin-bookings';
import { displayChileanPhone } from './booking-contact';
import { officialOrigin } from './config';
import { alertSender, sendAlert } from './alert-email';
import { renderAlertEmail } from './alert-email-template';

type MailOptions=BookingAlertOptions['bookingEmail'];
const emailEvents={booking:'onBooking',transfer:'onTransfer',paid:'onPayment'} as const;
type MailReservation=Pick<Reservation,'id'|'client_name'|'client_email'|'client_phone'|'offer'|'starts_at'|'ends_at'|
  'created_at'|'status'|'hold_until'|'payment_method'|'amount'|'transfer_notified_at'|'transfer_reviewed_at'|'receipt_uploaded_at'>;

function bookingEmail(row:MailReservation,kind:BookingAlertKind,test=false) {
  const {title,body}=bookingAlertCopy[kind];
  const code=reservationCode(row.id);
  const contact=contactReservation(row);
  const actions=[
    {label:'Escribir por correo',href:contact.email},
    {label:'Llamar',href:contact.phone},
    {label:'WhatsApp',href:contact.whatsapp},
  ].filter(action=>action.href);
  const origin=officialOrigin();
  const review=canReviewTransfer(row) && Date.parse(row.hold_until)>Date.now() ? {
    note:'Abre la ficha para revisar y guardar tu decisión. Acepta la reserva después de verificar la transferencia.',
    approve:{label:'Aceptar reserva',href:origin+(test?reservationSection:reservationPath(row.id,'aceptar'))},
    reject:{label:'Rechazar reserva',href:origin+(test?reservationSection:reservationPath(row.id,'rechazar'))},
  } : undefined;
  return renderAlertEmail({
    subject:test ? 'MPAM · Prueba de avisos de agenda' : `MPAM · ${title} · ${code}`,
    category:'Agenda de consultas',title:test ? 'Prueba de aviso de reserva' : title,
    intro:test ? 'Así se verá un aviso de reserva. Los datos de este correo son de ejemplo.' : body,
    sections:[
      {title:'Datos de contacto',fields:[
        {label:'Nombre',value:row.client_name},
        {label:'Correo',value:row.client_email},
        {label:'Teléfono',value:contact.phone ? displayChileanPhone(contact.phone.slice(4)) : 'Sin teléfono registrado'},
      ]},
      {title:'Reserva',fields:[
        {label:'Referencia',value:code},
        {label:'Consulta',value:row.offer},
        {label:'Fecha y hora',value:`${adminDate.format(new Date(row.starts_at))}–${adminHour.format(new Date(row.ends_at))} · Chile continental`},
        {label:'Registrada',value:adminDate.format(new Date(row.created_at))},
        {label:'Estado',value:reservationStatus(row).text},
        {label:'Medio de pago',value:row.payment_method==='transfer' ? 'Transferencia bancaria' : 'Mercado Pago'},
        {label:'Monto',value:adminPesos.format(row.amount)+' CLP'},
        ...(row.receipt_uploaded_at ? [{label:'Comprobante',value:'Disponible en la ficha de la reserva'}] : []),
      ]},
    ],
    primary:{label:test?'Abrir Reservas y pagos':'Ver ficha de la reserva',href:origin+(test?reservationSection:reservationPath(row.id))},
    actions,review,
  });
}

export async function sendBookingAlert(options:MailOptions, id:string, kind:BookingAlertKind) {
  if (!options.enabled || !options[emailEvents[kind]] || !alertSender()) return;
  const row=await readAdminReservation(id);
  if (!row) return;
  await sendAlert(options,bookingEmail(row,kind),`mpam-reserva-${kind}-${id}`);
}

export function sendBookingAlertTest(options:MailOptions) {
  const minute=Math.floor(Date.now()/60_000);
  const now=minute*60_000;
  const example:MailReservation={
    id:'00000000-0000-4000-8000-000000000001',client_name:'Persona de ejemplo',client_email:'reserva@example.test',
    client_phone:'+56900000000',offer:'Consulta jurídica',starts_at:new Date(now+86_400_000).toISOString(),
    ends_at:new Date(now+89_100_000).toISOString(),created_at:new Date(now).toISOString(),status:'held',
    hold_until:new Date(now+1_800_000).toISOString(),payment_method:'transfer',amount:20000,
    transfer_notified_at:null,transfer_reviewed_at:null,receipt_uploaded_at:null,
  };
  return sendAlert(options,bookingEmail(example,'booking',true),`mpam-correo-prueba-${minute}`);
}
