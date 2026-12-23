import { siteDatabase } from './content';
import type { Reservation } from './admin-booking-view';

export const reservationColumns = 'id,created_at,starts_at,ends_at,client_name,client_email,client_phone,offer,amount,status,checkout_until,hold_until,payment_method,transfer_reference,transfer_notified_at,transfer_reviewed_at,receipt_type,receipt_uploaded_at,mpam_slots(is_demo),mpam_booking_payments(payment_id,status,issue)';

export async function readAdminReservation(id:string) {
  const {data,error} = await siteDatabase().from('mpam_bookings').select(reservationColumns).eq('id',id).maybeSingle<Reservation>();
  if (error) throw error;
  return data;
}
