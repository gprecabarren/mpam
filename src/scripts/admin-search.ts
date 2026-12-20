export type SearchEntry = {
  title: string;
  trail: string;
  keywords?: string;
  text?: string;
  kind: 'section' | 'item' | 'field';
  href?: string;
  path?: string[];
};

export const normalizeSearch = (value: string) =>
  value.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('es-CL').replace(/[^a-z0-9]+/g,' ').trim();

const ignored = new Set(['el','la','las','los','de','del','para','en','un','una','y']);
const vocabulary = [
  ['letra','letras','fuente','fuentes','tipografia','tipografias','arial','font'],
  ['foto','fotos','imagen','imagenes','fotografia','retrato'],
  ['horario','horarios','hora','horas'],
  ['noticia','noticias','articulo','articulos','publicacion','publicaciones','blog'],
  ['buscador','buscadores','seo','google','posicionamiento'],
  ['ubicacion','direccion','localidad','lugar'],
  ['comentario','comentarios','opinion','opiniones','sugerencia','sugerencias','moderacion'],
  ['animacion','animaciones','movimiento','desplazamiento'],
  ['tributario','tributaria','tributarios','tributarias','tributacion'],
];
const synonyms = new Map(vocabulary.flatMap((group) => group.map((word) => [word,group] as const)));

export function searchEntries(entries: SearchEntry[], query: string) {
  const phrase = normalizeSearch(query);
  if (!phrase) return [];
  const queryWords = phrase.split(' ');
  const usefulWords = queryWords.filter((word) => !ignored.has(word));
  const words = usefulWords.length ? usefulWords : queryWords;
  return entries.flatMap((entry,index) => {
    const title = normalizeSearch(entry.title);
    const titleWords = title.split(' ');
    const keywords = normalizeSearch(entry.keywords || '').split(' ');
    const context = normalizeSearch(entry.trail).split(' ');
    const textWords = normalizeSearch(entry.text || '').split(' ');
    const scores = words.map((word) => {
      const related = synonyms.get(word);
      const match = (values: string[]) => values.some((value) => value.startsWith(word) || related?.includes(value));
      if (titleWords.includes(word)) return 15;
      if (match(titleWords)) return 11;
      if (match(keywords)) return 8;
      if (match(context)) return 5;
      return match(textWords) ? 2 : 0;
    });
    if (scores.includes(0)) return [];
    const priority = entry.kind === 'section' ? 2 : entry.kind === 'item' ? 5 : 0;
    const exact = title === phrase ? 25 : title.startsWith(phrase) ? 10 : 0;
    return [{ entry, index, score: scores.reduce((total,score) => total + score,priority + exact) }];
  }).sort((a,b) => b.score - a.score || a.index - b.index).slice(0,9).map(({entry}) => entry);
}
