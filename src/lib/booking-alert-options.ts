import { z } from 'zod';

export const bookingAlertCopy={
  booking:{title:'Nueva reserva',body:'Se apartó una hora. Revisa el detalle en la agenda.'},
  transfer:{title:'Transferencia avisada',body:'Hay un aviso de pago pendiente de verificación.'},
  paid:{title:'Hora confirmada',body:'Se confirmó el pago de una reserva.'},
};

export type BookingAlertKind=keyof typeof bookingAlertCopy;

const headerText=z.string().trim().min(1).max(64).regex(/^[^\x00-\x1f\x7f<>]+$/);
const emailChannel=z.object({
  enabled:z.boolean().default(true),
  recipient:z.string().trim().max(160).pipe(z.email()).default('contacto.mpam@gmail.com'),
  senderName:headerText.default('MPAM Agenda'),
});

export const bookingAlertOptions=z.object({
  bookingEmail:emailChannel.extend({
    onBooking:z.boolean().default(true),
    onTransfer:z.boolean().default(false),
    onPayment:z.boolean().default(false),
  }).prefault({}),
  mobileEnabled:z.boolean().default(true),
}).prefault({});

export type BookingAlertOptions=z.infer<typeof bookingAlertOptions>;

export const feedbackAlertOptions=emailChannel.extend({
  senderName:headerText.default('MPAM Opiniones'),
  subjectPrefix:headerText.default('MPAM'),
  mobileEnabled:z.boolean().default(true),
}).prefault({});

export type FeedbackAlertOptions=z.infer<typeof feedbackAlertOptions>;
