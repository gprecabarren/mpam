import { z } from 'zod';

export const bookingAlertCopy={
  booking:{title:'Nueva reserva',body:'Se apartó una hora. Revisa el detalle en la agenda.'},
  transfer:{title:'Transferencia avisada',body:'Hay un aviso de pago pendiente de verificación.'},
  paid:{title:'Hora confirmada',body:'Se confirmó el pago de una reserva.'},
};

export type BookingAlertKind=keyof typeof bookingAlertCopy;

export const bookingAlertOptions=z.object({
  bookingEmail:z.object({
    enabled:z.boolean().default(true),
    recipient:z.string().trim().max(160).pipe(z.email()).default('contacto.mpam@gmail.com'),
    senderName:z.string().trim().min(1).max(64).regex(/^[^\x00-\x1f\x7f<>]+$/).default('MPAM Agenda'),
    onBooking:z.boolean().default(true),
    onTransfer:z.boolean().default(false),
    onPayment:z.boolean().default(false),
  }).prefault({}),
  mobileEnabled:z.boolean().default(true),
}).prefault({});

export type BookingAlertOptions=z.infer<typeof bookingAlertOptions>;
