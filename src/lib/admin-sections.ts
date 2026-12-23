import type { Site } from './model';

type Section = {
  id: string;
  title: string;
  description: string;
  icon: string;
  keywords: string;
  keys: (keyof Site)[];
  installedOnly?: boolean;
};

export const adminGroups: { label: string; sections: Section[] }[] = [
  { label: 'General', sections: [
    { id: 'resumen', title: 'Vista general', description: 'Revisa el estado del sitio y accede a las tareas habituales.', icon: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z', keywords: 'portada del panel actividad resumen tablero dashboard', keys: [] },
  ] },
  { label: 'Contenido', sections: [
    { id: 'inicio', title: 'Inicio', description: 'Edita la portada, sus imágenes y los accesos principales.', icon: 'm3 10 9-7 9 7v10H3z M9 20v-7h6v7', keywords: 'portada hero principal foto de inicio', keys: ['home'] },
    { id: 'servicios', title: 'Servicios', description: 'Organiza las áreas de asesoría y actualiza sus páginas.', icon: 'M3 8h18v12H3zm5 0V4h8v4M3 13h18m-11 0v2h4v-2', keywords: 'asesoría áreas prácticas', keys: ['servicesPage','services'] },
    { id: 'noticias', title: 'Noticias', description: 'Edita artículos, imágenes, enlaces y estados de publicación.', icon: 'M5 3h14v18H5z M8 7h8m-8 4h8m-8 4h8m-8 3h5', keywords: 'artículos publicaciones blog redactar', keys: ['news','newsPage'] },
    { id: 'categorias', title: 'Categorías', description: 'Ordena las categorías que se usan para filtrar publicaciones.', icon: 'M3 4h8l10 10-7 7L3 11z M7 8h.01', keywords: 'clasificación filtro etiquetas noticias', keys: ['categories'] },
    { id: 'sobre-mi', title: 'Sobre mí', description: 'Actualiza tu presentación, retrato y trayectoria profesional.', icon: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z', keywords: 'perfil biografía currículum foto retrato experiencia', keys: ['about'] },
    { id: 'ubicacion', title: 'Ubicación y contacto', description: 'Configura la atención, la tabla de horarios y los enlaces de contacto.', icon: 'M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 1 1 14 0Zm-5 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z', keywords: 'horarios atención mapa correo redes sociales whatsapp linkedin nexo', keys: ['location'] },
    { id: 'privacidad', title: 'Política de privacidad', description: 'Edita los textos, enlaces y orden de las secciones, el correo de privacidad y su vista en buscadores.', icon: 'M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h5', keywords: 'política datos personales cookies tratamiento derechos privacidad pagos', keys: ['privacy','privacySeo'] },
    { id: 'terminos', title: 'Términos y condiciones', description: 'Edita el alcance de la asesoría, las cancelaciones y el correo de contacto. Al desactivar la página se retiran sus enlaces del pie y la agenda.', icon: 'M5 3h14v18H5zM8 8h8m-8 4h8m-8 4 2 2 4-4', keywords: 'política cancelación reserva devolución retracto reprogramación asesoría términos activar desactivar', keys: ['terms'] },
  ] },
  { label: 'Opiniones', sections: [
    { id: 'avisos-opiniones', title: 'Avisos de opiniones', description: 'Configura quién recibe los comentarios por correo y si se notifica a la app móvil.', icon: 'M3 5h18v14H3z m0 1 9 7 9-7', keywords: 'opiniones sugerencias notificaciones correo gmail destinatario asunto plantilla remitente moderación app prueba', keys: ['feedbackAlerts'] },
    { id: 'moderacion', title: 'Moderación', description: 'Revisa, aprueba o retira opiniones y sugerencias.', icon: 'M20 16H8l-4 4V4h16zm-11-6 2 2 4-4', keywords: 'bandeja comentarios pendientes aprobados publicados rechazados sugerencias opiniones aprobar moderar', keys: [] },
    { id: 'pagina-opiniones', title: 'Página de opiniones', description: 'Edita los textos y la visibilidad de la sección pública.', icon: 'M20 16H8l-4 4V4h16zm-12-7h8m-8 3h5', keywords: 'formulario comentarios sugerencias opiniones página pública activar desactivar', keys: ['feedback','opinions'] },
  ] },
  { label: 'Agenda', sections: [
    { id: 'reservas', title: 'Horarios disponibles', description: 'Publica horas y organiza la disponibilidad del calendario.', icon: 'M4 6h16v15H4z M8 3v6m8-6v6M4 11h16m-10 4h4m-2-2v4', keywords: 'calendario agenda horas disponibilidad citas', keys: [] },
    { id: 'reservas-pagos', title: 'Reservas y pagos', description: 'Consulta las reservas, contacta a la persona y revisa los pagos pendientes.', icon: 'M4 5h16v15H4z M8 9h8m-8 4h6m-6 4h4', keywords: 'reservas transferencias comprobantes pagos abonos citas whatsapp clientes verificar', keys: [] },
    { id: 'avisos-agenda', title: 'Avisos de reservas', description: 'Elige el correo que recibe los avisos, los eventos que se envían y si se notifica a la app móvil.', icon: 'M3 5h18v14H3z m0 1 9 7 9-7', keywords: 'correo notificaciones avisos gmail corporativo destinatario remitente reserva transferencia pago aplicación prueba', keys: ['bookingAlerts'] },
    { id: 'agenda', title: 'Configuración de agenda', description: 'Define el precio, la duración y los medios de pago. Puedes publicar los horarios aunque todavía no esté activo el cobro en línea.', icon: 'M4 7h16M4 17h16M8 4v6m8 4v6', keywords: 'desactivar activar precio monto clp mercado pago banco transferencia datos bancarios asesoría agenda instrucciones', keys: ['booking'] },
    { id: 'accesos-agenda', title: 'Botones para agendar', description: 'Elige dónde aparece el acceso y cambia su texto. El botón del menú superior se ordena y configura en Identidad y menú.', icon: 'M4 6h16v15H4zM8 3v6m8-6v6m-7 6h6', keywords: 'agendar llamada acción botones acceso inicio portada pie footer menú ubicación sobre mí servicios', keys: ['bookingAccess'] },
  ] },
  { label: 'Configuración', sections: [
    { id: 'instalar-app', title: 'Instalar la app', description: 'Agrega el panel de MPAM a la pantalla de inicio de tu teléfono.', icon: 'M7 3h10v18H7z M11 17h2', keywords: 'ios iphone android safari chrome aplicación instalar app celular pantalla de inicio', keys: [] },
    { id: 'notificaciones', title: 'Notificaciones', description: 'Gestiona los avisos en este teléfono y abre las reservas recientes.', icon: 'M6 16h12l-2-3V9a4 4 0 0 0-8 0v4z M10 20h4', keywords: 'avisos push prueba dispositivos reservas pagos', keys: [], installedOnly:true },
    { id: 'apariencia', title: 'Apariencia', description: 'Configura el tema, la tipografía, los colores, las animaciones y el selector público de diseño.', icon: 'M12 3a9 9 0 1 0 0 18h1a1.5 1.5 0 0 0 1-2.6 1.5 1.5 0 0 1 1-2.6h2a4 4 0 0 0 4-4 9 9 0 0 0-9-8.8ZM7 11h.01M9 7h.01M14 7h.01m3 4h.01', keywords: 'diseño tema fuentes letras colores botones bordes movimiento', keys: ['theme','appearance','colors','animation','showDesignPicker'] },
    { id: 'identidad', title: 'Identidad y menú', description: 'Edita el logotipo, la marca y la navegación del sitio.', icon: 'M4 5h16M4 12h16M4 19h16', keywords: 'marca logo monograma navegación encabezado pie de página menú', keys: ['brand','nav'] },
    { id: 'redes', title: 'Redes sociales', description: 'Elige qué iconos aparecen en el menú y en el pie de página. Edita sus destinos en Ubicación y contacto.', icon: 'M6 12a3 3 0 1 0 0 .01m12-6a3 3 0 1 0 0 .01m0 12a3 3 0 1 0 0 .01M9 11l6-4m-6 6 6 4', keywords: 'whatsapp linkedin nexo redes iconos visibilidad encabezado header footer', keys: ['socials'] },
    { id: 'seo', title: 'SEO', description: 'Gestiona los títulos, descripciones e imágenes para buscadores y redes sociales.', icon: 'M4 5h16v14H4z M7 15l4-4 3 2 3-5', keywords: 'google palabras clave meta indexar posicionamiento buscadores seo', keys: ['seoSettings','privacySeo'] },
  ] },
];

export const adminSections = adminGroups.flatMap(({ sections }) => sections);
