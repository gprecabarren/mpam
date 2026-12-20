export const bookingPath = '/agendar/';
export const bookingNav = { href: bookingPath, label: 'Agendar', visible: true } as const;
export const bookingDefaults = {
  enabled: false,
  title: 'Agenda una consulta jurídica',
  intro: 'Elige un día y una hora para conversar con María Paz Aliaga Moscoso. La reserva se confirma cuando Mercado Pago aprueba el pago.',
  offer: 'Consulta jurídica inicial',
  price: '',
  duration: '45',
  instructions: '',
  seo: {
    title: 'Agendar una consulta jurídica en Concepción',
    description: 'Revisa la disponibilidad y reserva una consulta de derecho civil, de familia o tributario con María Paz Aliaga Moscoso.',
  },
};
export const bookingZone = 'America/Santiago';
export const bookingHoldMinutes = 15;
