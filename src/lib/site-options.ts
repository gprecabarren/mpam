export const nexoProfile = 'https://www.nexoabogados.cl/abogado/maria-paz-aliaga-moscoso-6002';
export const homePortrait = {
  portrait: '/images/maria-paz-inicio.webp',
  portraitAlt: 'María Paz Aliaga Moscoso frente a buganvilias',
};
export const photoColors = { heroMonogramColor: '#745A37', portraitFrameColor: '#C9A24A' };
export const feedbackDefaults = {
  enabled: true,
  title: 'Opiniones y sugerencias',
  intro: 'Cuéntame cómo fue tu experiencia con el sitio o qué información te gustaría encontrar aquí.',
};
export const fonts = {
  arial: ['Arial', 'Arial, Helvetica, sans-serif'],
  system: ['Sistema', 'system-ui, sans-serif'],
  verdana: ['Verdana', 'Verdana, sans-serif'],
  tahoma: ['Tahoma', 'Tahoma, Verdana, sans-serif'],
  trebuchet: ['Trebuchet MS', '"Trebuchet MS", sans-serif'],
  georgia: ['Georgia', 'Georgia, serif'],
  times: ['Times New Roman', '"Times New Roman", Times, serif'],
  courier: ['Courier New', '"Courier New", monospace'],
} as const;
export const fontIds = ['arial', 'system', 'verdana', 'tahoma', 'trebuchet', 'georgia', 'times', 'courier'] as const;
export const buttonShapes = { theme: 'Según el diseño', square: 'Cuadrados', round: 'Redondeados' } as const;
export const appearanceDefaults = { font: 'arial', buttons: 'theme', floatingWhatsapp: true, floatingLabel: 'Escribir por WhatsApp' } as const;
export const seoDefaults = { appendBrand: true, shareImage: '', robotsIndex: true };
export const portrait = { image: '/images/maria-paz-perfil.webp', imageAlt: 'María Paz Aliaga Moscoso frente a buganvilias' };
export const aboutLabels = { kicker: 'Sobre mí', experienceTitle: 'Trayectoria profesional', valuesTitle: 'Enfoque de la asesoría', photoPosition: 'center' } as const;
export const schedule = [
  { day: 'Lunes a jueves', time: '09:00 a 18:00', note: 'Con cita previa' },
  { day: 'Viernes', time: '09:00 a 16:00', note: 'Con cita previa' },
  { day: 'Sábado y domingo', time: 'Sin atención regular', note: '' },
];
export const locationLabels = {
  kicker: 'Ubicación', scheduleTitle: 'Horario referencial', scheduleNote: 'Confirma la disponibilidad por WhatsApp o correo.',
  dayLabel: 'Días', timeLabel: 'Horario', noteLabel: 'Modalidad',
  contactTitle: 'Canales de contacto', mapLabel: 'Ver en el mapa', schedule,
  layout: 'split', image: '', imageAlt: '',
} as const;
export const locationMap = {
  enabled: true,
  showMapPreview: true,
  title: 'Concepción, Chile',
  openLabel: 'Abrir en Google Maps',
  googleUrl: 'https://www.google.com/maps/search/?api=1&query=Concepci%C3%B3n%2C%20Chile',
} as const;
export const newsCategories = [
  { id: 'orientacion', slug: 'orientacion-juridica', title: 'Orientación jurídica', description: 'Guías para preparar una consulta y ordenar antecedentes.' },
  { id: 'tributario', slug: 'tributario', title: 'Derecho tributario', description: 'Publicaciones sobre consultas y documentación tributaria en Chile.' },
];
export const newsIllustrations = {
  'preparar-una-consulta-juridica': { categoryId: 'orientacion', image: '/images/consulta-juridica.webp', imageAlt: 'Persona escribiendo en un documento durante una reunión' },
  'organizar-antecedentes-tributarios': { categoryId: 'tributario', image: '/images/antecedentes-tributarios.webp', imageAlt: 'Documentos financieros dispuestos para su revisión' },
};
export const feedbackPageDefaults = {
  kicker: 'Participación', publicTitle: 'Opiniones publicadas',
  seo: { title: 'Opiniones y sugerencias', description: 'Lee las opiniones publicadas sobre el sitio de María Paz Aliaga Moscoso o comparte una sugerencia.' },
};
export const feedbackFormDefaults = {
  title: 'Enviar un comentario',
  intro: 'Las opiniones y sugerencias pasan por revisión antes de publicarse.',
  button: 'Enviar comentario',
};
