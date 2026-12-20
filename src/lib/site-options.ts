export const nexoProfile = 'https://www.nexoabogados.cl/abogado/maria-paz-aliaga-moscoso-6002';
export const homePortrait = {
  portrait: '/images/maria-paz-aliaga.webp',
  portraitAlt: 'María Paz Aliaga Moscoso',
};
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
  kicker: 'Ubicación', scheduleTitle: 'Horario referencial', scheduleNote: 'Estos horarios son orientativos. Confirma la disponibilidad por WhatsApp o correo.',
  dayLabel: 'Días', timeLabel: 'Horario', noteLabel: 'Modalidad',
  contactTitle: 'Canales de contacto', mapLabel: 'Ver en el mapa', schedule,
  layout: 'split', image: '', imageAlt: '',
} as const;
export const locationMap = {
  enabled: true,
  title: 'Concepción, Chile',
  openLabel: 'Abrir en Google Maps',
  googleUrl: 'https://www.google.com/maps/search/?api=1&query=Concepci%C3%B3n%2C%20Chile',
  embedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d102197.95398123795!2d-73.03304560000001!3d-36.8260421!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x9669b5cdd2bbc63b%3A0x44cb37b752212698!2zQ29uY2VwY2nDs24sIELDrW8gQsOtbw!5e0!3m2!1ses!2scl!4v1797735352347!5m2!1ses!2scl',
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
  kicker: 'Opiniones', publicTitle: 'Opiniones publicadas', empty: 'Las opiniones y sugerencias aprobadas aparecerán aquí.',
  seo: { title: 'Opiniones y sugerencias', description: 'Lee las opiniones publicadas sobre el sitio de María Paz Aliaga Moscoso o comparte una sugerencia.' },
};
