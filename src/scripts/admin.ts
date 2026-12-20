import type { Site } from '../lib/model';
import { themeIds, themes, type Theme } from '../lib/themes';
import { buttonShapes, fontIds, fonts } from '../lib/site-options';

type Value = string | boolean | Data | Value[];
type Data = { [key: string]: Value };
type Failure = { error?: string; fields?: { path: string; message: string }[] };
type Input = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
const form = document.querySelector<HTMLFormElement>('#editor');

const sections: { name: string; keys: (keyof Site)[]; seo?: boolean }[] = [
  { name: 'Diseño y configuración', keys: ['theme', 'appearance', 'publicDesigns', 'colors', 'animation', 'brand', 'nav'] },
  { name: 'Inicio', keys: ['home'] },
  { name: 'Servicios', keys: ['servicesPage', 'services'] },
  { name: 'Noticias', keys: ['newsPage', 'news'] },
  { name: 'Categorías', keys: ['categories'] },
  { name: 'Ubicación y redes', keys: ['location'] },
  { name: 'Sobre mí', keys: ['about'] },
  { name: 'Opiniones y sugerencias', keys: ['feedback', 'opinions'] },
  { name: 'SEO', keys: ['seoSettings', 'privacySeo'], seo: true },
];
const labels: Record<string,string> = {
  theme: 'Diseño publicado', publicDesigns: 'Mostrar selector de diseño a visitantes',
  appearance: 'Tipografía, botones y accesos', font: 'Tipografía de todo el sitio', buttons: 'Forma de los botones',
  floatingWhatsapp: 'Activar WhatsApp flotante', floatingLabel: 'Texto accesible del WhatsApp flotante',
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
  about: 'Perfil profesional', experience: 'Trayectoria', values: 'Propuestas de valor', location: 'Ubicación y contacto',
  locality: 'Cobertura', address: 'Dirección', hours: 'Horario', email: 'Correo público', phone: 'Teléfono',
  whatsapp: 'Número de WhatsApp con código de país', maps: 'Enlace al mapa', linkedin: 'Enlace de LinkedIn',
  nexo: 'Enlace a NexoAbogados', feedback: 'Sección de opiniones y sugerencias', 'feedback.enabled': 'Mostrar sección y aceptar comentarios',
  contactLabel: 'Etiqueta del botón de WhatsApp', slug: 'Ruta corta', summary: 'Resumen', content: 'Contenido',
  date: 'Fecha de publicación', published: 'Publicada', text: 'Descripción',
  categories: 'Categorías de publicaciones', categoryId: 'Categoría de la publicación', links: 'Hipervínculos adicionales', linkUrl: 'Destino del enlace',
  opinions: 'Página pública de opiniones', publicTitle: 'Título de opiniones publicadas', empty: 'Mensaje cuando no hay opiniones',
  schedule: 'Filas de la tabla de horarios', day: 'Día o rango de días', time: 'Horario', note: 'Modalidad o nota', scheduleTitle: 'Título de la tabla',
  scheduleNote: 'Texto junto a la tabla', dayLabel: 'Encabezado de días', timeLabel: 'Encabezado de horario', noteLabel: 'Encabezado de modalidad',
  'location.contactTitle': 'Título de canales de contacto', layout: 'Distribución de la página', mapLabel: 'Texto del enlace al mapa',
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
};
const arrayLimits: Record<string, number> = { services: 30, news: 100, categories: 40, experience: 25, values: 25, links: 20, schedule: 14 };
const multiline = new Set(['intro','summary','content','footer','sectionIntro','text','scheduleNote','empty','description']);
const normalizeSearch = (value: string) => value.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('es-CL');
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
  const search = document.querySelector<HTMLInputElement>('#editor-search')!;
  const searchResults = document.querySelector<HTMLUListElement>('#editor-results')!;
  let site: Data;
  let revision: number;
  let active = 0;
  let dirty = false;
  let saving = false;
  let uploads = 0;
  const errorPaths = new Set<string>();

  function setStatus(message: string) { status.textContent = message; }
  function updateSave() { save.disabled = !dirty || saving || uploads > 0; }
  function edited() { dirty = true; updateSave(); setStatus('Cambios sin guardar.'); }

  function field(value: Value, path: string[], assign: (value: Value) => void): HTMLElement {
    const key = path.at(-1)!;
    const label = labelFor(path);
    const fullPath = path.join('.');
    if (Array.isArray(value)) {
      const list = make('fieldset');
      list.append(make('legend', label));
      for (const [index, item] of value.entries()) {
        const itemPath = [...path,String(index)];
        const block = make('details');
        const title = isRecord(item) && (item.title || item.label || item.day);
        block.open = !title || errorPaths.has(fullPath) ||
          [...errorPaths].some((issue) => issue.startsWith(itemPath.join('.') + '.'));
        block.append(make('summary', typeof title === 'string' ? title : 'Elemento ' + (index + 1)));
        const controls = make('div');
        controls.className = 'item-controls';
        const move = (step: number) => {
          const reordered = [...value];
          [reordered[index],reordered[index + step]] = [reordered[index + step],reordered[index]];
          assign(reordered);
          render();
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
          render();
        }));
        block.append(controls,field(item,itemPath,(next) => {
          value[index] = next;
          assign(value);
        }));
        list.append(block);
      }
      if (Object.hasOwn(templates,key) && value.length < arrayLimits[key]) {
        const addLabel = ({ categories: 'Añadir categoría', news: 'Añadir publicación', links: 'Añadir enlace', schedule: 'Añadir horario' } as Record<string,string>)[key] || 'Añadir elemento';
        list.append(button(addLabel, () => { assign([...value,templates[key]()]); render(); }));
      }
      return list;
    }
    if (isRecord(value)) {
      const box = make(/^\d+$/.test(key) ? 'div' : 'fieldset');
      if (box.tagName === 'FIELDSET') box.append(make('legend',label));
      for (const [child, current] of Object.entries(value)) {
        if (child === 'id' && path[0] === 'categories') continue;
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
    } else if (['font','buttons','categoryId','photoPosition','layout'].includes(key)) {
      const possibleCategories = (site.categories as Data[]).filter((entry) => entry.title);
      const choices: [string,string][] = key === 'font' ? fontIds.map((id) => [id,fonts[id][0]])
        : key === 'buttons' ? Object.entries(buttonShapes)
        : key === 'categoryId' ? [['','Sin categoría'],...possibleCategories.map((entry): [string,string] => [String(entry.id),String(entry.title)])]
        : key === 'layout' ? [['split','Dos columnas'],['stacked','Una columna']]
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
        control.type = key === 'date' ? 'date' : key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text';
        control.value = value;
        control.readOnly = key === 'href';
        if (path[0] === 'colors') control.placeholder = '#000000 · vacío usa el color del tema';
        if (key === 'whatsapp') { control.inputMode = 'numeric'; control.placeholder = '56912345678'; }
        if (key === 'linkedin' || key === 'nexo') { control.type = 'url'; control.placeholder = 'https://'; }
        group.append(labelNode,control);
      }
      input = control;
    }
    input.id = id;
    input.name = fullPath;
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
    if (['logo','image','portrait','shareImage'].includes(key)) {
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
    const tab = isSeo(path) ? sections.findIndex((section) => section.seo) : sections.findIndex(({keys}) => keys.includes(path[0] as keyof Site));
    if (tab < 0) return;
    active = tab;
    render();
    const target = document.getElementById('editor-' + path.join('-'));
    for (let parent = target?.parentElement; parent && parent !== fields; parent = parent.parentElement) {
      if (parent instanceof HTMLDetailsElement) parent.open = true;
    }
    (target ?? fields.querySelector<HTMLElement>('input,textarea,select,button'))?.focus();
  }

  function renderSearch() {
    const words = normalizeSearch(search.value.trim()).split(/\s+/).filter(Boolean);
    searchResults.replaceChildren();
    searchResults.hidden = !words.length || !site;
    if (searchResults.hidden) return;
    const results: { text: string; path: string[]; rank: number }[] = [];
    const visit = (value: Value, path: string[], trail: string[]) => {
      const last = trail.at(-1) || '';
      const name = trail.join(' › ');
      const haystack = normalizeSearch(name + ' ' + path.join(' ') + (typeof value === 'string' ? ' ' + value.slice(0,160) : ''));
      if (!Array.isArray(value) && !isRecord(value) && words.every((word) => haystack.includes(word))) {
        results.push({text:name, path, rank: words.every((word) => normalizeSearch(last).includes(word)) ? 0 : 1});
      }
      if (Array.isArray(value)) value.forEach((item,index) => visit(item,[...path,String(index)],[...trail, isRecord(item) ? String(item.title || item.label || item.day || index + 1) : String(index + 1)]));
      if (isRecord(value)) for (const [child,item] of Object.entries(value)) {
        if (child === 'id' || child === 'href') continue;
        const next = [...path,child];
        visit(item,next,[...trail,labelFor(next)]);
      }
    };
    for (const section of sections) {
      for (const key of section.keys) visit(site[key],[key],[section.name,labelFor([key])]);
    }
    for (const result of results.sort((a,b) => a.rank-b.rank).slice(0,10)) {
      const item = make('li');
      item.append(button(result.text, () => {
        search.value = '';
        renderSearch();
        focusPath(result.path);
      }));
      searchResults.append(item);
    }
    if (words.every((word) => normalizeSearch('Opiniones sugerencias moderación pendientes aprobar rechazo bandeja').includes(word))) {
      const item = make('li');
      item.append(button('Opiniones › Bandeja de moderación', () => {
        const inbox = document.querySelector<HTMLDetailsElement>('[data-inbox]');
        if (inbox) { inbox.open = true; inbox.querySelector('summary')?.focus(); }
      }));
      searchResults.prepend(item);
    }
    if (!searchResults.children.length) searchResults.append(make('li','Sin resultados. Prueba con el nombre de un campo.'));
  }
  search.addEventListener('input',renderSearch);

  function render(focusTab = false) {
    sectionMenu.replaceChildren(...sections.map(({name},index) => {
      const tab = button(name, () => { active = index; render(true); });
      tab.setAttribute('aria-pressed',String(index === active));
      return tab;
    }));
    if (focusTab) sectionMenu.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
    fields.replaceChildren(...sections[active].keys.map((key) => field(site[key],[key],(value) => {
      site[key] = value;
      edited();
    })));
    if (sections[active].seo) {
      const renderSeo = (entry: Data, path: string[], title: string) => {
        const box = make('details');
        box.append(make('summary',title),field(entry.seo,[...path,'seo'],(value) => { entry.seo = value; edited(); }));
        fields.append(box);
      };
      for (const key of ['home','servicesPage','newsPage','location','about','opinions']) {
        renderSeo(site[key] as Data,[key],labelFor([key]));
      }
      for (const key of ['services','news']) {
        (site[key] as Data[]).forEach((item,index) => renderSeo(item,[key,String(index)],labelFor([key]) + ' · ' + (item.title || item.slug)));
      }
    }
    renderSearch();
  }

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
          item.append(button(path.map((_,i) => labelFor(path.slice(0,i + 1))).join(' › '), () => {
            const tab = sections.findIndex(({keys}) => keys.includes(path[0] as keyof Site));
            if (tab < 0) return;
            active = tab;
            render();
            document.getElementById('editor-' + path.join('-'))?.focus();
          }),document.createTextNode(' · ' + issue.message));
          errors.append(item);
        }
        errors.hidden = !errors.children.length;
        if (!errors.hidden) render();
        throw new Error(result.error);
      }
      revision = result.revision;
      dirty = false;
      setStatus('Cambios publicados.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'No se pudieron guardar los cambios.');
    } finally {
      saving = false;
      fields.inert = false;
      sectionMenu.inert = false;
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
    render();
    setStatus('Contenido publicado.');
  } catch (error) {
    setStatus(error instanceof Error ? error.message : 'No se pudo cargar el contenido.');
  }
}

if (form) void init(form);
