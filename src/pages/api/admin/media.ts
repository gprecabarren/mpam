import type { APIRoute } from 'astro';
import { editor, json, sameOrigin } from '../../../lib/auth';
import { saveImage } from '../../../lib/content';

export const POST: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return json({error:'Origen no permitido.'},403);
  if (!await editor(ctx)) return json({error:'Inicia sesión con una cuenta autorizada.'},401);
  try {
    const file = (await ctx.request.formData()).get('image');
    if (!(file instanceof File) || file.size < 12 || file.size > 4_000_000) return json({error:'Selecciona una imagen de hasta 4 MB.'},400);
    const data = new Uint8Array(await file.arrayBuffer());
    const view = Buffer.from(data);
    const type = view.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? ['image/png','png']
      : view[0] === 255 && view[1] === 216 && view[2] === 255 ? ['image/jpeg','jpg']
      : view.toString('ascii',0,4) === 'RIFF' && view.toString('ascii',8,12) === 'WEBP' ? ['image/webp','webp'] : null;
    if (!type) return json({error:'Solo se admiten JPG, PNG y WebP.'},415);
    return json({url:await saveImage(ctx.url,data,type[0],type[1])},201);
  } catch { return json({error:'No se pudo guardar la imagen.'},503); }
};

