import type { Site } from '../lib/model';
import { themeIds, themes, type Theme } from '../lib/themes';

type Value = string | boolean | Data | Value[];
type Data = { [key: string]: Value };
type Failure = { error?: string; fields?: { path: string; message: string }[] };
type Input = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
const form = document.querySelector<HTMLFormElement>('#editor');

const sections: { name: string; keys: (keyof Site)[] }[] = [
  { name: 'Marca y diseños', keys: ['theme', 'publicDesigns', 'colors', 'animation', 'brand', 'nav'] },
  { name: 'Inicio', keys: ['home'] },
  { name: 'Servicios', keys: ['servicesPage', 'services'] },
  { name: 'Noticias', keys: ['newsPage', 'news'] },
  { name: 'Ubicación y redes', keys: ['location'] },
  { name: 'Sobre mí', keys: ['about'] },
  { name: 'Opiniones y sugerencias', keys: ['feedback'] },
];
const labels: Record<string,string> = {
  theme: 'Diseño publicado', publicDesigns: 'Mostrar selector de diseño a visitantes',
  animation: 'Animaciones al desplazarse', canvas: 'Fondo general', accent: 'Acento',
  colors: 'Colores personalizados', brand: 'Identidad', nav: 'Menú público', href: 'Ruta', visible: 'Visible',
  label: 'Etiqueta', name: 'Nombre público', caption: 'Cargo', logo: 'Imagen del monograma', logoAlt: 'Texto alternativo del logo',
  footer: 'Descripción del pie de página', home: 'Portada', kicker: 'Encabezado pequeño', title: 'Título',
  intro: 'Introducción', primary: 'Botón Servicios', secondary: 'Botón Contacto', image: 'Imagen',
  imageAlt: 'Texto alternativo de la imagen', portrait: 'Retrato de inicio', portraitAlt: 'Texto alternativo del retrato',
  sectionTitle: 'Título de áreas', sectionIntro: 'Introducción de áreas',
  aboutLabel: 'Título de perfil', newsTitle: 'Título de noticias', contactTitle: 'Título de contacto',
  seo: 'Buscadores (SEO)', 'seo.title': 'Título para buscadores', description: 'Descripción para buscadores',
  servicesPage: 'Página de servicios', services: 'Servicios', newsPage: 'Página de noticias', news: 'Publicaciones',
  about: 'Perfil profesional', experience: 'Trayectoria', values: 'Propuestas de valor', location: 'Ubicación y contacto',
  locality: 'Cobertura', address: 'Dirección', hours: 'Horario', email: 'Correo público', phone: 'Teléfono',
  whatsapp: 'Número de WhatsApp con código de país', maps: 'Enlace al mapa', linkedin: 'Enlace de LinkedIn',
  nexo: 'Enlace a NexoAbogados', feedback: 'Sección de opiniones y sugerencias', 'feedback.enabled': 'Mostrar sección y aceptar comentarios',
  contactLabel: 'Etiqueta del botón de WhatsApp', slug: 'Ruta corta', summary: 'Resumen', content: 'Contenido',
  date: 'Fecha de publicación', published: 'Publicada', text: 'Descripción',
};
const slug = () => 'nuevo-' + crypto.randomUUID().slice(0,8);
const entry = (): Data => ({ slug: slug(), title: '', summary: '', content: '', image: '', imageAlt: '', seo: { title: '', description: '' } });
const templates: Record<string, () => Data> = {
  services: entry,
  news: () => ({ ...entry(), date: '', published: false }),
  experience: () => ({ title: '', text: '' }),
  values: () => ({ title: '', text: '' }),
};
const arrayLimits: Record<string, number> = { services: 30, news: 100, experience: 25, values: 25 };
const multiline = new Set(['intro','summary','content','footer','sectionIntro','text']);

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
        block.open = !isRecord(item) || !item.title || errorPaths.has(fullPath) ||
          [...errorPaths].some((issue) => issue.startsWith(itemPath.join('.') + '.'));
        const title = isRecord(item) && (item.title || item.label);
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
        list.append(button('Añadir elemento', () => { assign([...value,templates[key]()]); render(); }));
      }
      return list;
    }
    if (isRecord(value)) {
      const box = make(/^\d+$/.test(key) ? 'div' : 'fieldset');
      if (box.tagName === 'FIELDSET') box.append(make('legend',label));
      for (const [child, current] of Object.entries(value)) {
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
    } else if (multiline.has(key)) {
      input = make('textarea');
      input.rows = key === 'content' ? 9 : 3;
      input.maxLength = 15000;
      input.value = String(value);
      group.append(labelNode,input);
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
    if (key === 'logo' || key === 'image' || key === 'portrait') {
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
    if (dirty || saving) { event.preventDefault(); event.returnValue = ''; }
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
