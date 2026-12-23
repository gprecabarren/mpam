import { createClient } from '@supabase/supabase-js';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { localEditor, setting } from './config';
import { defaults } from './defaults';
import { opinionNav, siteSchema, type Site } from './model';
import { editorialSeo } from './seo-editorial';
import { bookingDefaults } from './booking-options';
import { oldTransferPrivacy, privacySeoDefaults, transferPrivacy } from './privacy';

const localPath = join(process.cwd(), '.mpam-local', 'content.json');
export const databaseEnabled = () => !!(setting('SUPABASE_URL') && setting('SUPABASE_SECRET_KEY'));
export function siteDatabase() {
  return createClient(setting('SUPABASE_URL'), setting('SUPABASE_SECRET_KEY'), {
    auth: {autoRefreshToken:false,persistSession:false,detectSessionInUrl:false},
    global: {fetch: (input, init) => fetch(input, {...init, signal: AbortSignal.timeout(7000)})},
  });
}
type Stored = { site: Site; revision: number };
function updateEditorialSeo(site: Site, original: object) {
  for (const section of site.privacy.sections) {
    section.content=section.content.replace(oldTransferPrivacy,transferPrivacy);
  }
  if (site.privacySeo.description === 'Información sobre la medición de visitas, las preferencias del navegador y los canales de contacto de MPAM.') {
    site.privacySeo.description = privacySeoDefaults.description;
    if (site.privacySeo.title === 'Privacidad') site.privacySeo.title = privacySeoDefaults.title;
  }
  if (site.booking.intro === 'Elige un día y una hora para conversar con María Paz Aliaga Moscoso. La reserva se confirma cuando Mercado Pago aprueba el pago.') {
    site.booking.intro = bookingDefaults.intro;
  }
  if ('seoRevision' in original) return site;
  for (const key of Object.keys(editorialSeo) as (keyof typeof editorialSeo)[]) {
    const { was, title, description } = editorialSeo[key];
    const page = site[key];
    if (!page.seo.title || page.seo.title === was || (key === 'location' && page.seo.title === 'Ubicación y contacto | Abogada en Chile')) {
      page.seo = { ...page.seo, title, description };
    }
  }
  return site;
}
function parse(row: {content: unknown; revision: number}): Stored {
  const content = row.content;
  if (content !== null && typeof content === 'object' && !('version' in content)) {
    const legacy = content as Site;
    const about = legacy.about;
    const defaultBiography = about.intro.startsWith('Soy abogada chilena y licenciada en Ciencias Jurídicas por la Universidad Andrés Bello.');
    const defaultExperience = about.experience.map((item) => item.title).join('|') ===
      'Ejercicio en derecho civil y de familia|Formación y experiencia académica|Formación tributaria|Experiencia profesional en Australia';
    return { revision: row.revision, site: updateEditorialSeo(siteSchema.parse({
      ...legacy,
      nav: [...legacy.nav, opinionNav],
      about: {
        ...about,
        ...(!about.image && { image: defaults.about.image, imageAlt: defaults.about.imageAlt }),
        ...(defaultBiography && { intro: defaults.about.intro, seo: defaults.about.seo }),
        ...(defaultExperience && { experience: defaults.about.experience }),
      },
      location: { ...legacy.location, ...(legacy.location.locality === 'Chile' && { locality: defaults.location.locality }) },
      news: legacy.news.map((item) => {
        const seed = defaults.news.find(({ slug }) => slug === item.slug);
        return seed ? { ...item, categoryId: seed.categoryId, links: seed.links,
          ...(!item.image && { image: seed.image, imageAlt: seed.imageAlt }) } : item;
      }),
    }), content) };
  }
  return {site: content && typeof content === 'object' ? updateEditorialSeo(siteSchema.parse(content),content) : defaults, revision: row.revision};
}
async function getLocal(): Promise<Stored> {
  try { return parse(JSON.parse(await readFile(localPath, 'utf8'))); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {site:defaults,revision:0};
    throw error;
  }
}
export async function loadContent(url: URL, strict = false): Promise<Stored> {
  try {
    if (localEditor(url)) return getLocal();
    if (databaseEnabled()) {
      const {data,error} = await siteDatabase().from('mpam_site').select('content, revision').eq('id',1).single();
      if (error) throw error;
      return parse(data);
    }
    if (strict) throw Error('La base de datos todavía no está configurada.');
  } catch (error) {
    if (strict) throw error;
    console.error('MPAM no pudo leer el contenido guardado.');
  }
  return {site: defaults, revision: 0};
}
let localQueue: Promise<unknown> = Promise.resolve();
export async function saveContent(url: URL, site: Site, revision: number) {
  if (localEditor(url)) {
    const next = localQueue.then(async () => {
      const current = await getLocal();
      if (current.revision !== revision) return null;
      await mkdir(join(process.cwd(), '.mpam-local'), {recursive:true});
      const updated = {content:site, revision:revision+1};
      const temporary = localPath + '.' + randomUUID();
      await writeFile(temporary, JSON.stringify(updated,null,2), 'utf8');
      await rename(temporary,localPath);
      return updated.revision;
    });
    localQueue = next.catch(() => {});
    return next;
  }
  if (!databaseEnabled()) throw Error('Sin conexión a la base de datos.');
  const {data,error} = await siteDatabase().from('mpam_site').update({content:site,revision:revision+1,updated_at:new Date().toISOString()})
    .eq('id',1).eq('revision',revision).select('revision').maybeSingle();
  if (error) throw error;
  return data?.revision ?? null;
}
export async function saveImage(url: URL, file: Uint8Array, type: string, ext: string) {
  const path = randomUUID() + '.' + ext;
  if (localEditor(url)) {
    const folder = join(process.cwd(),'public','uploads');
    await mkdir(folder,{recursive:true});
    await writeFile(join(folder,path),file,{flag:'wx'});
    return '/uploads/' + path;
  }
  if (!databaseEnabled()) throw Error('Sin conexión a archivos.');
  const storage = siteDatabase().storage.from('mpam-media');
  const {error} = await storage.upload(path,file,{contentType:type,cacheControl:'31536000',upsert:false});
  if (error) throw error;
  return storage.getPublicUrl(path).data.publicUrl;
}

