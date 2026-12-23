import type { Site } from '../lib/model';
import { adminSections } from '../lib/admin-sections';
import { installedMobileAdmin } from '../lib/mobile-admin';
import { themeIds, themes, type Theme } from '../lib/themes';
import { buttonShapes, fontIds, fonts, photoColors } from '../lib/site-options';
import { normalizeSearch, searchEntries, type SearchEntry } from './admin-search';

type Value = string | boolean | Data | Value[];
type Data = { [key: string]: Value };
type Failure = { error?: string; fields?: { path: string; message: string }[] };
type Input = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
const form = document.querySelector<HTMLFormElement>('#editor');

const labels: Record<string,string> = {
  theme: 'Diseño publicado', showDesignPicker: 'Mostrar «Cambiar diseño» en todo el sitio',
  heroMonogram: 'Superponer el monograma original sobre toda la foto de portada',
  portraitFrameColor: 'Color del marco del retrato (HEX)',
  appearance: 'Tipografía, botones y accesos', font: 'Tipografía de todo el sitio', buttons: 'Forma de los botones',
  floatingWhatsapp: 'Activar WhatsApp flotante', floatingLabel: 'Texto accesible del WhatsApp flotante',
  socials: 'Visibilidad de los iconos', 'socials.header': 'Menú superior', 'socials.footer': 'Pie de página',
  'header.whatsapp': 'Mostrar WhatsApp', 'header.linkedin': 'Mostrar LinkedIn', 'header.nexo': 'Mostrar NexoAbogados',
  'footer.whatsapp': 'Mostrar WhatsApp', 'footer.linkedin': 'Mostrar LinkedIn', 'footer.nexo': 'Mostrar NexoAbogados',
  animation: 'Animaciones al desplazarse', canvas: 'Fondo general', accent: 'Acento',
  surface: 'Fondo de tarjetas y paneles', ink: 'Color principal del texto', button: 'Fondo de botones principales', buttonText: 'Texto de botones principales',
  colors: 'Colores personalizados', brand: 'Identidad', nav: 'Menú público', href: 'Ruta', visible: 'Visible',
  label: 'Etiqueta', name: 'Nombre público', caption: 'Cargo', logo: 'Imagen del monograma', logoAlt: 'Texto alternativo del logo',
  footer: 'Descripción del pie de página', home: 'Portada', kicker: 'Encabezado pequeño', title: 'Título',
  intro: 'Introducción', primary: 'Botón Servicios', secondary: 'Botón Contacto', image: 'Imagen',
  imageAlt: 'Texto alternativo de la imagen', portrait: 'Retrato de inicio', portraitAlt: 'Texto alternativo del retrato',
  sectionTitle: 'Título de áreas', sectionIntro: 'Introducción de áreas',
  aboutLabel: 'Título de perfil', newsTitle: 'Título de noticias', contactTitle: 'Título de contacto',
  seo: 'Buscadores (SEO)', seoSettings: 'Ajustes generales de SEO', privacySeo: 'Privacidad', 'seo.title': 'Título para buscadores', description: 'Descripción',
  noIndex: 'Ocultar esta página de los buscadores', robotsIndex: 'Permitir indexación del sitio', appendBrand: 'Añadir el nombre de la marca a los títulos',
  shareImage: 'Imagen al compartir en redes sociales',
  servicesPage: 'Página de servicios', services: 'Servicios', newsPage: 'Página de noticias', news: 'Publicaciones',
  'servicesPage.image': 'Ilustración de la página de servicios', showHours: 'Mostrar horario de consultas en Inicio',
  'newsPage.image': 'Ilustración de la página de noticias', headerImage: 'Ilustración de la cabecera', headerImageAlt: 'Texto alternativo de la ilustración de cabecera',
  about: 'Perfil profesional', experience: 'Trayectoria', values: 'Propuestas de valor', location: 'Ubicación y contacto',
  locality: 'Cobertura', address: 'Dirección', hours: 'Horario', email: 'Correo público', phone: 'Teléfono',
  whatsapp: 'Número de WhatsApp con código de país', maps: 'Enlace al mapa', linkedin: 'Enlace de LinkedIn',
  nexo: 'Enlace a NexoAbogados', feedback: 'Sección de opiniones y sugerencias', 'feedback.enabled': 'Mostrar sección y aceptar comentarios',
  contactLabel: 'Etiqueta del botón de WhatsApp', slug: 'Ruta corta', summary: 'Resumen', content: 'Contenido',
  date: 'Fecha de publicación', published: 'Publicada', text: 'Descripción',
  categories: 'Categorías de publicaciones', categoryId: 'Categoría de la publicación', links: 'Hipervínculos adicionales', linkUrl: 'Destino del enlace',
  opinions: 'Página pública de opiniones', publicTitle: 'Título de opiniones publicadas',
  form: 'Formulario', 'form.title': 'Título del formulario', 'form.intro': 'Introducción del formulario', 'form.button': 'Texto del botón de envío',
  schedule: 'Filas de la tabla de horarios', day: 'Día o rango de días', time: 'Horario', note: 'Modalidad o nota', scheduleTitle: 'Título de la tabla',
  scheduleNote: 'Texto junto a la tabla', dayLabel: 'Encabezado de días', timeLabel: 'Encabezado de horario', noteLabel: 'Encabezado de modalidad',
  'location.contactTitle': 'Título de canales de contacto', layout: 'Distribución de la página', mapLabel: 'Texto del enlace al mapa',
  map: 'Tarjeta de la ciudad', 'map.enabled': 'Mostrar enlace a Google Maps', 'map.title': 'Ciudad o título de la tarjeta', openLabel: 'Texto del botón de Google Maps',
  googleUrl: 'Enlace para abrir Google Maps', showMapPreview: 'Mostrar vista compacta del mapa',
  booking: 'Agenda', 'booking.enabled': 'Activar las reservas públicas', offer: 'Nombre de la consulta',
  bookingAlerts: 'Canales de aviso', bookingEmail: 'Correo electrónico', 'bookingEmail.enabled': 'Activar avisos por correo',
  recipient: 'Correo que recibe los avisos', senderName: 'Nombre que aparece como remitente', onBooking: 'Enviar cuando se crea una reserva',
  onTransfer: 'Enviar cuando avisan una transferencia', onPayment: 'Enviar cuando se confirma un pago', mobileEnabled: 'Enviar avisos a la app móvil',
  feedbackAlerts: 'Canales de aviso', 'feedbackAlerts.enabled': 'Enviar cada nuevo comentario por correo', subjectPrefix: 'Nombre de la marca al inicio del asunto',
  bookingAccess: 'Accesos a la agenda', 'bookingAccess.home': 'Acceso en Inicio', homePosition: 'Ubicación del botón entre los accesos de Inicio',
  'bookingAccess.location': 'Acceso en Ubicación', 'bookingAccess.about': 'Acceso al final de Sobre mí',
  'bookingAccess.services': 'Acceso al final de Servicios', 'bookingAccess.footer': 'Acceso en el pie de página',
  privacy: 'Contenido de la política', sections:'Secciones de la política', 'privacy.contactTitle':'Título de solicitudes',
  'privacy.contactText':'Texto de solicitudes sobre datos', 'privacy.contactEmail':'Correo para solicitudes (si está vacío se usa el correo de contacto)',
  terms: 'Términos y condiciones', 'terms.enabled': 'Publicar la página y sus enlaces',
  'terms.footerLabel': 'Texto del enlace en el pie de página', 'terms.bookingLabel': 'Texto del enlace en la agenda',
  'terms.contactTitle': 'Título del contacto de reservas', 'terms.contactText': 'Indicaciones de contacto',
  'terms.contactEmail': 'Correo para cambios y cancelaciones (si está vacío se usa el correo de contacto)',
  demo: 'Modo demostración',
  price: 'Precio en pesos chilenos (CLP)', duration: 'Duración sugerida para horarios nuevos (minutos)', instructions: 'Indicaciones para la consulta',
  mercadoPagoEnabled: 'Ofrecer Mercado Pago cuando esté conectado', transfer: 'Transferencia bancaria',
  'transfer.enabled': 'Aceptar transferencias bancarias', 'transfer.holder': 'Titular de la cuenta', 'transfer.rut': 'RUT del titular',
  'transfer.bank': 'Banco', 'transfer.accountType': 'Tipo de cuenta', 'transfer.accountNumber': 'Número de cuenta',
  'transfer.email': 'Correo asociado a la cuenta (opcional)', 'transfer.instructions': 'Instrucciones adicionales para transferir',
  windowMinutes: 'Minutos para transferir y avisar (15 a 240)', reviewHours: 'Horas máximas para revisar el abono (1 a 72)',
  minimumHours: 'Anticipación mínima para ofrecer transferencia (1 a 72 horas)',
  photoPosition: 'Encuadre vertical del retrato', experienceTitle: 'Título de trayectoria', valuesTitle: 'Título del enfoque',
};
const slug = () => 'nuevo-' + crypto.randomUUID().slice(0,8);
const entry = (): Data => ({ slug: slug(), title: '', summary: '', content: '', image: '', imageAlt: '', links: [], seo: { title: '', description: '', shareImage: '', noIndex: false } });
const templates: Record<string, () => Data> = {
  services: entry,
  news: () => ({ ...entry(), date: '', published: false, categoryId: '' }),
  categories: () => ({ id: slug(), slug: slug(), title: '', description: '' }),
  links: () => ({ label: '', linkUrl: '' }),
  schedule: () => ({ day: '', time: '', note: '' }),
  experience: () => ({ title: '', text: '' }),
  values: () => ({ title: '', text: '' }),
  sections: () => ({ title: '', content: '' }),
};
const arrayLimits: Record<string, number> = { services: 30, news: 100, categories: 40, experience: 25, values: 25, links: 20, schedule: 14, sections:24 };
const multiline = new Set(['intro','summary','content','footer','sectionIntro','text','scheduleNote','instructions','description','contactText']);
const fieldKeywords: Record<string,string> = {
  'appearance.font': 'fuente fuentes letras letra arial tipografía',
  'appearance.buttons': 'esquinas borde forma redondas cuadradas redondeado',
  'appearance.floatingWhatsapp': 'whatsapp flotante globo activar desactivar',
  'location.schedule': 'tabla horario horarios días horas atención',
  showDesignPicker: 'selector público temas prueba pruebas cambiar diseño activar desactivar visitantes',
  'location.map.enabled': 'ocultar mostrar mapa ubicación concepción',
  'location.linkedin': 'linkedin link red social', 'location.nexo':'nexo abogados red abogado perfil',
  'about.image': 'foto retrato fotografía perfil sobre mi',
  'home.image': 'foto portada hero inicio imagen',
  'home.portraitFrameColor': 'marco color borde retrato foto dorado inicio',
  'about.portraitFrameColor': 'marco color borde retrato foto dorado sobre mí',
  'feedback.enabled': 'activar desactivar ocultar opiniones comentarios formulario',
};
const isSeo = (path: string[]) => path.includes('seo') || ['seoSettings','privacySeo'].includes(path[0]);

function make<K extends keyof HTMLElementTagNameMap>(tag: K, copy?: string) {
  const element = document.createElement(tag);
  if (copy) element.textContent = copy;
  return element;
}
function labelFor(path: string[]) {
  const last = path.at(-1) ?? '';
  return labels[path.slice(-2).join('.')] ?? labels[last] ?? last;
}
function button(copy: string, action: () => void) {
  const control = make('button', copy);
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
}
function isRecord(value: Value): value is Data {
  return typeof value === 'object' && !Array.isArray(value);
}

async function init(form: HTMLFormElement) {
  const fields = document.querySelector<HTMLDivElement>('#editor-fields')!;
  const sectionMenu = document.querySelector<HTMLElement>('#sections')!;
  const status = document.querySelector<HTMLParagraphElement>('#editor-status')!;
  const errors = document.querySelector<HTMLUListElement>('#editor-errors')!;
  const save = document.querySelector<HTMLButtonElement>('#save-site')!;
  const title = document.querySelector<HTMLHeadingElement>('#workspace-title')!;
  const description = document.querySelector<HTMLParagraphElement>('#workspace-description')!;
  const overview = document.querySelector<HTMLElement>('#workspace-overview')!;
  const inbox = document.querySelector<HTMLElement>('[data-inbox]')!;
  const bookingAdmin = document.querySelector<HTMLElement>('[data-booking-admin]')!;
  const bookingHelp = document.querySelector<HTMLElement>('[data-booking-help]')!;
  const bookingList = document.querySelector<HTMLElement>('[data-reservation-list]')!;
  const installGuide = document.querySelector<HTMLElement>('[data-admin-install]')!;
  const emailTests = document.querySelectorAll<HTMLElement>('[data-alert-email-section]');
  const pushSettings = document.querySelector<HTMLElement>('[data-admin-push]')!;
  const menu = document.querySelector<HTMLButtonElement>('[data-workspace-menu]')!;
  const search = document.querySelector<HTMLInputElement>('#editor-search')!;
  const searchPanel = search.closest('.workspace-search')!;
  const searchPopup = searchPanel.querySelector<HTMLElement>('[data-search-popup]')!;
  const searchResults = document.querySelector<HTMLUListElement>('#editor-results')!;
  const searchEmpty = searchPopup.querySelector<HTMLElement>('[data-search-empty]')!;
  const searchStatus = document.querySelector<HTMLElement>('#editor-search-status')!;
  const sectionLinks = document.querySelectorAll<HTMLAnchorElement>('[data-section-link]');
  const mobileApp=installedMobileAdmin();
  const sections=adminSections.filter(section=>!section.installedOnly || mobileApp);
  for (const section of adminSections.filter(section=>section.installedOnly)) {
    const link=sectionMenu.querySelector<HTMLElement>('[data-section-link="'+section.id+'"]');
    if (link) link.hidden=!mobileApp;
  }
  let site: Data;
  let revision: number;
  let active = adminSections[0];
  let matches: SearchEntry[] = [];
  let highlighted = -1;
  let dirty = false;
  let saving = false;
  let uploads = 0;
  const errorPaths = new Set<string>();

  function setStatus(message: string, state = '') { status.textContent = message; status.dataset.state = state; }
  function updateSave() {
    save.disabled = !dirty || saving || uploads > 0;
    save.hidden = !active.keys.length && !dirty;
  }
  function edited() { dirty = true; updateSave(); setStatus('Cambios sin guardar.','dirty'); }

  function field(value: Value, path: string[], assign: (value: Value) => void): HTMLElement {
    const key = path.at(-1)!;
    const label = labelFor(path);
    const fullPath = path.join('.');
    if (Array.isArray(value)) {
      const list = make('fieldset');
      list.id = 'editor-' + fullPath.replaceAll('.','-');
      list.append(make('legend', label));
      for (const [index, item] of value.entries()) {
        const itemPath = [...path,String(index)];
        const block = make('details');
        block.id = 'editor-' + itemPath.join('-');
        const title = isRecord(item) && (item.title || item.label || item.day);
        block.open = !title || errorPaths.has(fullPath) ||
          [...errorPaths].some((issue) => issue.startsWith(itemPath.join('.') + '.'));
        const summary = make('summary');
        const summaryText = make('span',typeof title === 'string' ? title : 'Elemento ' + (index + 1));
        summary.append(summaryText);
        let state: HTMLSpanElement | undefined;
        if (isRecord(item) && key === 'news') {
          state = make('span',item.published ? 'Publicada' : 'Borrador');
          state.className = 'editor-entry-state';
          state.dataset.published = String(item.published);
          summary.append(state);
        }
        block.append(summary);
        const controls = make('div');
        controls.className = 'item-controls';
        const move = (step: number) => {
          const reordered = [...value];
          [reordered[index],reordered[index + step]] = [reordered[index + step],reordered[index]];
          assign(reordered);
          renderFields();
        };
        const up = button('Subir', () => move(-1));
        const down = button('Bajar', () => move(1));
        up.disabled = index === 0;
        down.disabled = index === value.length - 1;
        controls.append(up,down);
        if (key !== 'nav') controls.append(button('Quitar', () => {
          if (key === 'categories' && isRecord(item) && Array.isArray(site.news)) {
            for (const article of site.news) if (isRecord(article) && article.categoryId === item.id) article.categoryId = '';
          }
          assign(value.filter((_, position) => position !== index));
          renderFields();
        }));
        block.append(controls,field(item,itemPath,(next) => {
          value[index] = next;
          if (isRecord(next)) {
            summaryText.textContent = String(next.title || next.label || next.day || 'Elemento ' + (index + 1));
            if (state) {
              state.textContent = next.published ? 'Publicada' : 'Borrador';
              state.dataset.published = String(next.published);
            }
          }
          assign(value);
        }));
        list.append(block);
      }
      if (Object.hasOwn(templates,key) && value.length < arrayLimits[key]) {
        const addLabel = ({ categories: 'Añadir categoría', news: 'Añadir publicación', links: 'Añadir enlace', schedule: 'Añadir horario', sections:'Añadir sección' } as Record<string,string>)[key] || 'Añadir elemento';
        list.append(button(addLabel, () => {
          assign([...value,templates[key]()]);
          focusPath([...path,String(value.length)]);
        }));
      }
      return list;
    }
    if (isRecord(value)) {
      const box = make(/^\d+$/.test(key) ? 'div' : 'fieldset');
      if (box.tagName === 'FIELDSET') {
        box.id = 'editor-' + path.join('-');
        box.append(make('legend',label));
      }
      for (const [child, current] of Object.entries(value)) {
        if ((child === 'id' && path[0] === 'categories') || child === 'seo') continue;
        box.append(field(current,[...path,child],(next) => { value[child] = next; assign(value); }));
      }
      return box;
    }
    const group = make('div');
    group.className = 'field';
    const labelNode = make('label',label);
    const id = 'editor-' + path.join('-');
    labelNode.htmlFor = id;
    let input: Input;
    if (key === 'theme') {
      const select = make('select');
      for (const id of themeIds) {
        const option = make('option',themes[id].name);
        option.value = id;
        select.append(option);
      }
      const strip = make('div');
      strip.className = 'swatches';
      strip.setAttribute('aria-hidden','true');
      const refresh = () => strip.replaceChildren(...themes[select.value as Theme].swatches.map((color) => {
        const sample = make('span');
        sample.style.backgroundColor = color;
        return sample;
      }));
      select.value = String(value);
      select.addEventListener('change',refresh);
      refresh();
      group.append(labelNode,select,strip);
      input = select;
    } else if (['font','buttons','categoryId','photoPosition','layout','homePosition'].includes(key)) {
      const possibleCategories = (site.categories as Data[]).filter((entry) => entry.title);
      const choices: [string,string][] = key === 'font' ? fontIds.map((id) => [id,fonts[id][0]])
        : key === 'buttons' ? Object.entries(buttonShapes)
        : key === 'categoryId' ? [['','Sin categoría'],...possibleCategories.map((entry): [string,string] => [String(entry.id),String(entry.title)])]
        : key === 'layout' ? [['split','Dos columnas'],['stacked','Una columna']]
        : key === 'homePosition' ? [['first','Antes de Servicios'],['middle','Entre Servicios y Contacto'],['last','Después de Contacto']]
        : [['top','Superior'],['center','Centrado'],['bottom','Inferior']];
      const select = make('select');
      for (const [value,label] of choices) {
        const option = make('option',label);
        option.value = value;
        select.append(option);
      }
      select.value = String(value);
      group.append(labelNode,select);
      if (key === 'font') {
        const sample = make('p','María Paz Aliaga · Derecho civil, de familia y tributario');
        const preview = () => { sample.style.fontFamily = fonts[select.value as keyof typeof fonts][1]; };
        select.addEventListener('input',preview);
        preview();
        group.append(sample);
      }
      input = select;
    } else if (multiline.has(key)) {
      input = make('textarea');
      input.rows = key === 'content' ? 9 : 3;
      input.maxLength = 15000;
      input.value = String(value);
      group.append(labelNode,input);
      if (key === 'content') {
        const hint = make('small','Separa los párrafos con una línea en blanco. Para un enlace dentro del texto, usa [texto](https://ejemplo.cl).');
        hint.className = 'field-hint';
        group.append(hint);
      }
    } else {
      const control = make('input');
      if (typeof value === 'boolean') {
        control.type = 'checkbox';
        control.checked = value;
        labelNode.prepend(control);
        group.append(labelNode);
      } else {
        control.type = key === 'date' ? 'date' : ['email','contactEmail','recipient'].includes(key) ? 'email' : key === 'phone' ? 'tel' : 'text';
        control.value = value;
        control.readOnly = key === 'href';
        if (path[0] === 'colors') control.placeholder = '#000000 · vacío usa el color del tema';
        if (key === 'whatsapp') { control.inputMode = 'numeric'; control.placeholder = '56912345678'; }
        if (key === 'linkedin' || key === 'nexo') { control.type = 'url'; control.placeholder = 'https://'; }
        if (key === 'portraitFrameColor') {
          const row = make('div');
          row.className = 'field-color';
          const picker = make('input');
          picker.type = 'color';
          picker.setAttribute('aria-label', 'Elegir ' + label.replace(' (HEX)','').toLowerCase());
          control.placeholder = photoColors[key] + ' · vacío usa el color del tema';
          const updatePicker = () => {
            picker.value = /^#[0-9a-f]{6}$/i.test(control.value) ? control.value : photoColors[key];
          };
          updatePicker();
          control.addEventListener('input',updatePicker);
          picker.addEventListener('input',() => {
            control.value = picker.value.toUpperCase();
            control.dispatchEvent(new Event('input'));
          });
          row.append(control,picker);
          group.append(labelNode,row);
        } else group.append(labelNode,control);
      }
      input = control;
    }
    input.id = id;
    input.name = fullPath;
    if (key === 'showDesignPicker') {
      const hint = make('small','Actívalo para que los visitantes puedan probar los temas en todas las páginas. Al desactivarlo, se aplica el diseño publicado.');
      hint.className = 'field-hint';
      hint.id = id + '-hint';
      input.setAttribute('aria-describedby',hint.id);
      group.append(hint);
    }
    if (errorPaths.has(fullPath)) input.setAttribute('aria-invalid','true');
    input.addEventListener('input', () => {
      if (input instanceof HTMLInputElement && input.type === 'checkbox') assign(input.checked);
      else assign(input.value);
    });
    if (key === 'title' && path[0] === 'categories') input.addEventListener('input', () => {
      const slugField = document.getElementById('editor-' + [...path.slice(0,-1),'slug'].join('-'));
      if (!(slugField instanceof HTMLInputElement) || !slugField.value.startsWith('nuevo-') && slugField.dataset.generated !== 'true') return;
      const candidate = normalizeSearch(input.value).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,100).replace(/-$/,'');
      if (!candidate) return;
      slugField.value = candidate;
      slugField.dataset.generated = 'true';
      slugField.dispatchEvent(new Event('input'));
    });
    if (key === 'slug') input.addEventListener('change', (event) => {
      if (event.isTrusted) delete input.dataset.generated;
    });
    if (['logo','image','portrait','shareImage','headerImage'].includes(key)) {
      const preview = make('img');
      preview.alt = '';
      preview.className = 'preview';
      const show = () => {
        preview.hidden = !/^(\/[^/]|https:\/\/)/i.test(input.value);
        if (!preview.hidden) preview.src = input.value;
      };
      show();
      input.addEventListener('input',show);
      const upload = make('input');
      upload.type = 'file';
      upload.accept = 'image/jpeg,image/png,image/webp';
      upload.setAttribute('aria-label','Subir ' + label.toLowerCase());
      upload.addEventListener('change', async () => {
        const file = upload.files?.[0];
        if (!file) return;
        const body = new FormData();
        body.set('image',file);
        upload.disabled = true;
        uploads++;
        updateSave();
        setStatus('Subiendo imagen…');
        try {
          const response = await fetch('/api/admin/media/',{method:'POST',body});
          const result = await response.json();
          if (!response.ok) throw new Error(result.error);
          input.value = result.url;
          assign(result.url);
          show();
        } catch (error) {
          setStatus(error instanceof Error ? error.message : 'No se pudo subir la imagen.');
        } finally {
          upload.disabled = false;
          upload.value = '';
          uploads--;
          updateSave();
        }
      });
      group.append(preview,upload);
    }
    return group;
  }

  function focusPath(path: string[]) {
    const targetSection = isSeo(path) ? 'seo' : adminSections.find(({keys}) => keys.includes(path[0] as keyof Site))?.id;
    if (!targetSection) return;
    navigate(targetSection);
    const target = document.getElementById('editor-' + path.join('-'));
    for (let parent = target; parent && parent !== fields; parent = parent.parentElement) {
      if (parent instanceof HTMLDetailsElement) parent.open = true;
    }
    const control = target?.matches('input,textarea,select') ? target
      : target?.querySelector<HTMLElement>('summary,input,textarea,select,button');
    (control ?? title).focus({preventScroll:true});
    (target ?? title).scrollIntoView({block:'center'});
  }

  function getSearchEntries() {
    const entries: SearchEntry[] = sections.map(({title,description,keywords,id}) => ({
      title, trail: 'Sección', keywords, text: description, kind: 'section', href: id,
    }));
    if (!site) return entries;
    function visit(value: Value, path: string[], trail: string[]) {
      const label = trail.at(-1)!;
      if (Array.isArray(value)) {
        entries.push({title:label,trail:trail.slice(0,-1).join(' › '),keywords:fieldKeywords[path.join('.')],path,kind:'field'});
        value.forEach((item,index) => {
          const childPath = [...path,String(index)];
          const name = isRecord(item) && String(item.title || item.label || item.day || '');
          if (name) entries.push({title:name,trail:trail.join(' › '),text:isRecord(item) ? String(item.summary || item.description || '') : '',path:childPath,kind:'item'});
          visit(item,childPath,[...trail,name || 'Elemento ' + (index + 1)]);
        });
        return;
      }
      if (isRecord(value)) {
        for (const [key,item] of Object.entries(value)) {
          if (key === 'id' || key === 'href') continue;
          const childPath = [...path,key];
          visit(item,childPath,[...trail,labelFor(childPath)]);
        }
        return;
      }
      const name = isSeo(path) && path.at(-1) === 'description' ? 'Descripción para buscadores' : label;
      const location = (isSeo(path) && path.includes('seo') ? ['SEO',...trail.slice(0,-2)] : trail.slice(0,-1)).join(' › ');
      entries.push({title:name,trail:location,keywords:fieldKeywords[path.join('.')],text:typeof value === 'string' ? value.slice(0,300) : '',path,kind:'field'});
    }
    for (const section of adminSections) {
      for (const key of section.keys) visit(site[key],[key],[section.title,labelFor([key])]);
    }
    return entries;
  }
  function closeSearch(clear = false) {
    searchPopup.hidden = true;
    search.setAttribute('aria-expanded','false');
    search.removeAttribute('aria-activedescendant');
    if (clear) search.value = '';
  }
  function highlight(index: number) {
    if (!matches.length) return;
    highlighted = (index + matches.length) % matches.length;
    for (const [position,option] of Array.from(searchResults.children).entries()) {
      option.setAttribute('aria-selected',String(position === highlighted));
    }
    const option = searchResults.children[highlighted];
    search.setAttribute('aria-activedescendant',option.id);
    option.scrollIntoView({block:'nearest'});
  }
  function choose(result: SearchEntry) {
    if (saving) return;
    closeSearch(true);
    if (result.path) focusPath(result.path);
    else if (result.href) navigate(result.href,true);
  }
  function renderSearch() {
    const query = search.value.trim();
    if (!normalizeSearch(query)) {
      closeSearch();
      searchStatus.textContent = '';
      return;
    }
    matches = searchEntries(getSearchEntries(),query);
    searchPopup.hidden = false;
    searchEmpty.hidden = matches.length > 0;
    searchResults.hidden = matches.length === 0;
    search.setAttribute('aria-expanded','true');
    search.removeAttribute('aria-activedescendant');
    highlighted = -1;
    searchResults.replaceChildren(...matches.map((result,index) => {
      const option = make('li');
      option.id = 'editor-result-' + index;
      option.setAttribute('role','option');
      option.setAttribute('aria-selected','false');
      option.append(make('strong',result.title),make('span',result.trail));
      option.addEventListener('click',() => choose(result));
      return option;
    }));
    searchStatus.textContent = matches.length === 1 ? '1 resultado' : matches.length ? matches.length + ' resultados' : 'Sin resultados.';
  }
  search.addEventListener('input',renderSearch);
  search.addEventListener('focus',renderSearch);
  search.addEventListener('keydown',(event) => {
    if (event.key === 'Escape') { closeSearch(true); return; }
    if (!['ArrowDown','ArrowUp','Enter'].includes(event.key)) return;
    if (searchPopup.hidden) renderSearch();
    if (!matches.length || searchPopup.hidden) return;
    event.preventDefault();
    if (event.key === 'Enter') choose(matches[Math.max(0,highlighted)]);
    else highlight(highlighted < 0 && event.key === 'ArrowUp' ? matches.length - 1 : highlighted + (event.key === 'ArrowUp' ? -1 : 1));
  });
  search.addEventListener('focusout',(event) => {
    if (event.relatedTarget && !searchPanel.contains(event.relatedTarget as Node)) closeSearch();
  });
  document.addEventListener('pointerdown',(event) => {
    if (!searchPanel.contains(event.target as Node)) closeSearch();
  });
  document.addEventListener('keydown',(event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      search.focus();
      search.select();
    } else if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      menu.setAttribute('aria-expanded','false');
      menu.focus();
    }
  });
  menu.addEventListener('click',() => {
    menu.setAttribute('aria-expanded',String(menu.getAttribute('aria-expanded') !== 'true'));
  });

  function setMetric(name: string, value: string | number) {
    const metric = overview.querySelector<HTMLElement>('[data-admin-metric="' + name + '"]');
    if (metric) metric.textContent = String(value);
  }
  function renderFields() {
    if (!site) return;
    setMetric('services',(site.services as Data[]).length);
    setMetric('news',(site.news as Data[]).filter((entry) => entry.published).length);
    setMetric('theme',themes[site.theme as Theme].name);
    fields.replaceChildren(...active.keys.map((key) => field(site[key],[key],(value) => {
      site[key] = value;
      edited();
    })));
    if (active.id === 'seo') {
      const renderSeo = (entry: Data, path: string[], title: string) => {
        const box = make('details');
        box.append(make('summary',title),field(entry.seo,[...path,'seo'],(value) => { entry.seo = value; edited(); }));
        fields.append(box);
      };
      for (const key of ['home','servicesPage','newsPage','location','about','opinions','booking','terms']) {
        renderSeo(site[key] as Data,[key],labelFor([key]));
      }
      for (const key of ['services','news']) {
        (site[key] as Data[]).forEach((item,index) => renderSeo(item,[key,String(index)],labelFor([key]) + ' · ' + (item.title || item.slug)));
      }
    }
  }

  function navigate(id: string, moveFocus = false, updateAddress = true) {
    const next = sections.find((section) => section.id === id) ?? sections[0];
    const openModeration = next.id === 'moderacion' && inbox.hidden;
    const openBooking = next.id === 'reservas' && bookingAdmin.hidden;
    const openReservations = next.id === 'reservas-pagos' && bookingList.hidden;
    const openPush = next.id === 'notificaciones' && pushSettings.hidden;
    active = next;
    title.textContent = active.title;
    description.textContent = active.description;
    overview.hidden = active.id !== 'resumen';
    inbox.hidden = active.id !== 'moderacion';
    bookingAdmin.hidden = active.id !== 'reservas';
    bookingHelp.hidden = active.id !== 'agenda';
    bookingList.hidden = active.id !== 'reservas-pagos';
    installGuide.hidden = active.id !== 'instalar-app';
    pushSettings.hidden = active.id !== 'notificaciones';
    for (const test of emailTests) test.hidden=active.id!==test.dataset.alertEmailSection;
    form.hidden = !active.keys.length;
    for (const link of sectionMenu.querySelectorAll<HTMLAnchorElement>('[data-section-link]')) {
      if (link.dataset.sectionLink === active.id) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    menu.setAttribute('aria-expanded','false');
    if (updateAddress && location.hash !== '#' + active.id) history.pushState(null,'','#' + active.id);
    updateSave();
    renderFields();
    if (openModeration) inbox.dispatchEvent(new Event('moderation:open'));
    if (openBooking) bookingAdmin.dispatchEvent(new Event('booking:open'));
    if (openReservations) bookingList.dispatchEvent(new Event('bookings:open'));
    if (openPush) pushSettings.dispatchEvent(new Event('push:open'));
    if (moveFocus) {
      title.focus({preventScroll:true});
      window.scrollTo({top:0});
    }
  }
  for (const link of sectionLinks) link.addEventListener('click',(event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(link.dataset.sectionLink!,true);
  });
  const syncAddress = () => {
    const destination = location.hash.slice(1);
    if (!destination || adminSections.some((section) => section.id === destination)) navigate(destination,false,false);
  };
  window.addEventListener('hashchange',syncAddress);
  syncAddress();

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (save.disabled) return;
    saving = true;
    updateSave();
    setStatus('Guardando…');
    errors.hidden = true;
    errors.replaceChildren();
    errorPaths.clear();
    fields.inert = true;
    sectionMenu.inert = true;
    search.disabled = true;
    closeSearch();
    try {
      const response = await fetch('/api/admin/content/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ site, revision }),
      });
      const result = await response.json() as Failure & { revision: number };
      if (!response.ok) {
        for (const issue of result.fields ?? []) {
          errorPaths.add(issue.path);
          const item = make('li');
          const path = issue.path.split('.');
          item.append(button(path.map((_,i) => labelFor(path.slice(0,i + 1))).join(' › '), () => focusPath(path)),
            document.createTextNode(' · ' + issue.message));
          errors.append(item);
        }
        errors.hidden = !errors.children.length;
        if (!errors.hidden) renderFields();
        throw new Error(result.error);
      }
      revision = result.revision;
      dirty = false;
      setStatus('Cambios publicados.');
      renderFields();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'No se pudieron guardar los cambios.','error');
    } finally {
      saving = false;
      fields.inert = false;
      sectionMenu.inert = false;
      search.disabled = false;
      updateSave();
    }
  });
  window.addEventListener('beforeunload', (event) => {
    if (dirty || saving) event.preventDefault();
  });
  try {
    const response = await fetch('/api/admin/content/');
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    site = result.site;
    revision = result.revision;
    renderFields();
    if (!searchPopup.hidden) renderSearch();
    setStatus('Contenido publicado.');
  } catch (error) {
    setStatus(error instanceof Error ? error.message : 'No se pudo cargar el contenido.','error');
  }
}

if (form) void init(form);
