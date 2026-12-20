import { opinionNav, siteSchema } from './model';
import { feedbackDefaults, homePortrait, nexoProfile, newsIllustrations, portrait } from './site-options';
const seo = (title: string, description: string) => ({ title, description });
export const defaults = siteSchema.parse({
  theme: 'perla', animation: true, publicDesigns: true, colors: { canvas: '', accent: '' },
  brand: { name: 'María Paz Aliaga Moscoso', caption: 'Abogada', logo: '/images/monograma.svg', logoAlt: 'Monograma de María Paz Aliaga', footer: 'Asesoría en derecho chileno para personas, profesionales independientes y empresas.' },
  nav: [
    { href: '/', label: 'Inicio', visible: true },
    { href: '/servicios/', label: 'Servicios', visible: true },
    { href: '/noticias/', label: 'Noticias', visible: true },
    { href: '/ubicacion/', label: 'Ubicación', visible: true },
    { href: '/sobre-mi/', label: 'Sobre mí', visible: true },
    opinionNav,
  ],
  home: {
    kicker: 'María Paz Aliaga Moscoso', title: 'Abogada civil y de familia con especialización en derecho tributario',
    intro: 'Asesoría jurídica en Chile para personas y empresas, chilenas o extranjeras, con asuntos sujetos al derecho chileno.',
    primary: 'Ver servicios', secondary: 'Contacto y horarios',
    image: '/images/estudio-perla.webp', imageAlt: 'Interior en tonos perla y arena',
    ...homePortrait,
    sectionTitle: 'Áreas de práctica', sectionIntro: 'El alcance de cada asesoría se define a partir de los antecedentes y las necesidades de la consulta.',
    aboutLabel: 'Mi experiencia profesional', newsTitle: 'Noticias y orientación jurídica', contactTitle: 'Contacto y atención',
    seo: seo('Abogada civil, de familia y tributaria en Chile', 'María Paz Aliaga Moscoso. Asesoría en derecho civil, de familia y tributario para clientes chilenos y extranjeros con asuntos en Chile.'),
  },
  servicesPage: { title: 'Servicios jurídicos en Chile', intro: 'Asesoría en derecho civil, de familia y tributario. Atención a personas y empresas con asuntos regidos por la legislación chilena.', seo: seo('Servicios jurídicos en Chile', 'Áreas de asesoría de María Paz Aliaga Moscoso: derecho civil, de familia y tributario en Chile.') },
  newsPage: { title: 'Noticias y orientación jurídica', intro: 'Publicaciones sobre la preparación de consultas y temas de derecho chileno.', seo: seo('Noticias y orientación jurídica en Chile', 'Publicaciones sobre asesoría jurídica, derecho civil, de familia y tributario chileno.') },
  about: {
    title: 'Sobre María Paz Aliaga Moscoso',
    intro: 'Soy María Paz Aliaga Moscoso, abogada titulada en 2023 y diplomada en Análisis y Planificación Tributaria por la Pontificia Universidad Católica de Chile. Desde Concepción asesoro a personas y empresas en derecho chileno, con experiencia en asuntos civiles y de familia. Atiendo en español e inglés.',
    ...portrait, seo: seo('María Paz Aliaga Moscoso | Abogada en Concepción', 'Conoce la trayectoria de María Paz Aliaga Moscoso, abogada en Concepción con experiencia civil y de familia y un diplomado en Análisis y Planificación Tributaria.'),
    experience: [
      { title: 'Asesoría y representación en Chile', text: 'Como abogada independiente asesoro y represento a personas y empresas en asuntos civiles. Mi experiencia incluye materias de familia y contratos, así como investigación jurisprudencial, revisión documental y redacción de escritos.' },
      { title: 'Diplomado y actualización tributaria', text: 'Terminé el Diplomado en Análisis y Planificación Tributaria de la Pontificia Universidad Católica de Chile en 2026. He complementado esta formación en actividades académicas de la Universidad de Chile y la Pontificia Universidad Católica de Valparaíso.' },
      { title: 'Formación jurídica en Concepción', text: 'Me licencié en Ciencias Jurídicas en la Universidad Andrés Bello, sede Concepción. Fui ayudante de Derecho Civil (Bienes) y obtuve el título de abogada otorgado por la Corte Suprema de Chile en 2023.' },
      { title: 'Experiencia inmobiliaria en inglés', text: 'Trabajé como paralegal en Roy Morris & Co, en Australia, en operaciones inmobiliarias, revisión documental y coordinación con registros y notarías. Esta experiencia me permite comunicarme en inglés en contextos jurídicos.' },
    ],
    values: [
      { title: 'Análisis de antecedentes', text: 'Reviso los documentos y el contexto antes de proponer pasos para la consulta.' },
      { title: 'Orientación en español e inglés', text: 'Puedo explicar materias de derecho chileno en ambos idiomas, según las necesidades de la persona o empresa.' },
      { title: 'Alcance y próximos pasos', text: 'La asesoría identifica la materia, la información que falta y las gestiones que corresponde evaluar.' },
    ],
  },
  location: {
    title: 'Ubicación y canales de atención',
    intro: 'Atención en Chile previa coordinación. Escribe por WhatsApp o correo para consultar disponibilidad y confirmar la modalidad de reunión.',
    locality: 'Concepción, Chile', address: '', hours: 'Horario de consultas previa coordinación',
    email: 'contacto.mpam@gmail.com', phone: '+56 9 8189 8466', whatsapp: '56981898466',
    maps: '', linkedin: 'https://www.linkedin.com/in/mpam/', nexo: nexoProfile, contactLabel: 'Escribir por WhatsApp',
    seo: seo('Ubicación y contacto | Abogada en Concepción', 'Consulta los horarios referenciales y canales de atención de María Paz Aliaga Moscoso, abogada en Concepción para asuntos de derecho chileno.'),
  },
  feedback: feedbackDefaults,
  services: [
    { slug: 'derecho-tributario', title: 'Derecho tributario', summary: 'Planificación y cumplimiento para contribuyentes, profesionales independientes y pymes con actividad en Chile.', content: 'La consulta identifica los antecedentes tributarios que conviene revisar y delimita las preguntas del caso. Puede abordar organización documental, planificación, cumplimiento y revisión del régimen tributario aplicable.\n\nEl encargo se define tras revisar el tipo de contribuyente, las operaciones involucradas y la documentación disponible.', image: '', imageAlt: '', seo: seo('Asesoría en derecho tributario en Chile', 'Consulta jurídica en planificación, cumplimiento y materias tributarias chilenas para contribuyentes y pymes.') },
    { slug: 'derecho-civil', title: 'Derecho civil', summary: 'Asesoría en contratos, propiedad, obligaciones y asuntos sucesorios bajo derecho chileno.', content: 'La consulta permite revisar contratos y otros documentos, ordenar los antecedentes de un conflicto y evaluar las alternativas disponibles.\n\nEn asuntos de propiedad o sucesiones, el primer paso es identificar los antecedentes y trámites relevantes para delimitar el encargo.', image: '', imageAlt: '', seo: seo('Abogada de derecho civil en Chile', 'Asesoría en contratos, propiedad, obligaciones y asuntos sucesorios sujetos al derecho chileno.') },
    { slug: 'derecho-de-familia', title: 'Derecho de familia', summary: 'Orientación en alimentos, cuidado personal, relación directa y regular, y divorcio.', content: 'La consulta revisa el contexto familiar, los antecedentes disponibles y las preguntas que necesitas resolver. Puede incluir la revisión de acuerdos y resoluciones previas.\n\nLa modalidad y el alcance de cualquier gestión se coordinan según las circunstancias de cada caso.', image: '', imageAlt: '', seo: seo('Abogada de familia en Chile', 'Orientación jurídica en alimentos, cuidado personal, relación directa y regular y divorcio en Chile.') },
  ],
  news: [
    { slug: 'preparar-una-consulta-juridica', title: 'Cómo preparar una primera consulta jurídica', summary: 'Una guía para ordenar los documentos, los hechos y las preguntas antes de la reunión.', content: 'Prepara un resumen breve de lo ocurrido en orden cronológico. Anota qué quieres resolver y qué preguntas te gustaría abordar en la consulta.\n\nReúne los documentos que ya tengas, como contratos, comunicaciones o resoluciones relacionadas. Durante la coordinación podrás consultar el canal adecuado para compartir información que deba tratarse de forma confidencial.', date: '', published: true, ...newsIllustrations['preparar-una-consulta-juridica'], links: [{ label: 'Áreas de asesoría jurídica', linkUrl: '/servicios/' }], seo: seo('Cómo preparar una primera consulta jurídica', 'Ordena los documentos, hechos y preguntas para una primera consulta jurídica en Chile.') },
    { slug: 'organizar-antecedentes-tributarios', title: 'Cómo organizar antecedentes para una consulta tributaria', summary: 'Identifica la actividad, las operaciones y la documentación relacionada con tu pregunta.', content: 'Antes de una consulta, resume la actividad económica y las operaciones que motivan tu pregunta. Indica si consultas como persona, profesional independiente o representante de una empresa.\n\nAgrupa los documentos relevantes por tema. Si recibiste una comunicación sobre el asunto, conserva una copia completa para que pueda revisarse durante la asesoría.', date: '', published: true, ...newsIllustrations['organizar-antecedentes-tributarios'], links: [{ label: 'Asesoría en derecho tributario', linkUrl: '/servicios/derecho-tributario/' }], seo: seo('Antecedentes para una consulta tributaria', 'Información práctica para organizar antecedentes antes de una consulta tributaria en Chile.') },
  ],
});

