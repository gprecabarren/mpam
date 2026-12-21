export const bookingPath = '/agendar/';
export const bookingNav = { href: bookingPath, label: 'Agendar', visible: true } as const;
export const bookingDefaults = {
  enabled: false,
  title: 'Agenda una consulta jurídica',
  intro: 'Elige un día y una hora para conversar con María Paz Aliaga Moscoso. Tu reserva se confirma cuando se verifica el pago.',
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
export const transferDefaults = {
  enabled: false, holder: '', rut: '', bank: '', accountType: '', accountNumber: '', email: '',
  windowMinutes: '60', reviewHours: '24', minimumHours: '24', instructions: '',
};

export const demoTransferDetails = {
  holder: 'Titular de demostración', rut: '0.000.000-0', bank: 'Banco de demostración',
  accountType: 'Cuenta Vista', accountNumber: '000000000000', email: 'agenda@example.com',
  instructions: 'Simula el aviso con un folio de ejemplo. No hagas una transferencia.',
};
