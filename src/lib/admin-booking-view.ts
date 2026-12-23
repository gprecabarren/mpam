import { bookingZone } from './booking-options';
import { normalizeChileanPhone, validBookingEmail } from './booking-contact';

export const reservationSection = '/admin/#reservas-pagos';
export const reservationIdPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export const reservationPath = (id: string) => '/admin/reservas/' + id + '/';
export const reservationCode = (id: string) => id.slice(0,8).toUpperCase();
export const adminDate = new Intl.DateTimeFormat('es-CL',{timeZone:bookingZone,dateStyle:'medium',timeStyle:'short'});
export const adminHour = new Intl.DateTimeFormat('es-CL',{timeZone:bookingZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export const adminPesos = new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP'});

export type Reservation = {
  id:string; starts_at:string; ends_at:string; created_at:string; client_name:string; client_email:string; client_phone:string|null;
  offer:string; amount:number; status:string; hold_until:string; checkout_until:string; payment_method:'mercadopago'|'transfer';
  transfer_reference:string|null; transfer_notified_at:string|null; transfer_reviewed_at:string|null;
  receipt_type:string|null; receipt_uploaded_at:string|null; mpam_slots:{is_demo:boolean}|null;
  mpam_booking_payments:{payment_id:string;status:string;issue:string|null}[];
};

export function reservationStatus(row: Pick<Reservation,'status'|'payment_method'|'hold_until'|'transfer_notified_at'>) {
  if (row.status === 'paid') return { text:'Confirmada', tone:'confirmed' };
  if (row.status === 'cancelled') return { text:'Pago revertido', tone:'closed' };
  if (row.status === 'review') return { text:'Requiere revisión', tone:'review' };
  if (row.status === 'released') return { text:row.transfer_notified_at ? 'Aviso rechazado' : 'Horario liberado', tone:'closed' };
  if (Date.parse(row.hold_until) <= Date.now()) return { text:'Plazo vencido', tone:'closed' };
  if (row.transfer_notified_at) return { text:'Transferencia por verificar', tone:'review' };
  return { text:'Pendiente de pago', tone:'waiting' };
}

export function contactReservation(row: Pick<Reservation,'id'|'client_phone'|'client_email'|'starts_at'>) {
  const phone = row.client_phone && normalizeChileanPhone(row.client_phone);
  const email = row.client_email.trim();
  const code = reservationCode(row.id);
  const copy = 'Hola, te escribo de MPAM sobre tu reserva ' + code +
    ' para el ' + adminDate.format(new Date(row.starts_at)) + '.';
  return {
    whatsapp: phone ? 'https://wa.me/' + phone.slice(1) + '?text=' + encodeURIComponent(copy) : '',
    email: validBookingEmail(email) ? 'mailto:' + encodeURIComponent(email).replace('%40','@') +
      '?subject=' + encodeURIComponent('Reserva MPAM '+code) : '',
    phone: phone ? 'tel:' + phone : '',
  };
}
