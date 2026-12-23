import type { APIRoute } from 'astro';
import { z } from 'zod';
import { editor, json, sameOrigin } from '../../../lib/auth';
import { blockContact } from '../../../lib/booking-contact';
import { siteDatabase } from '../../../lib/content';
import { removeDeletedReceipts } from '../../../lib/admin-booking-management';

const inputSchema=z.union([
  z.object({action:z.literal('delete'), id:z.uuid()}),
  z.object({action:z.enum(['block','unblock']), channel:z.enum(['email','phone']), value:z.string().max(160)}),
]);

export const GET:APIRoute=async ctx=>{
  if (!await editor(ctx)) return json({error:'Inicia sesión.'},401);
  const page=Number(ctx.url.searchParams.get('page')||1);
  if (!Number.isInteger(page)||page<1||page>10000) return json({error:'Página inválida.'},400);
  const start=(page-1)*25;
  try {
    const {data,error}=await siteDatabase().from('mpam_booking_blocks').select('channel,value')
      .order('created_at',{ascending:false}).order('channel').order('value').range(start,start+25);
    if (error) throw error;
    return json({blocks:data.slice(0,25),hasNext:data.length>25});
  } catch {
    return json({error:'No se pudieron cargar los contactos bloqueados.'},503);
  }
};

export const POST:APIRoute=async ctx=>{
  if (!await editor(ctx)) return json({error:'Inicia sesión.'},401);
  if (!sameOrigin(ctx)) return json({error:'Origen no permitido.'},403);
  const input=inputSchema.safeParse(await ctx.request.json().catch(()=>null));
  if (!input.success) return json({error:'Revisa los datos antes de continuar.'},422);
  const request=input.data;
  try {
    const db=siteDatabase();
    if (request.action==='delete') {
      const {error}=await db.rpc('mpam_delete_reservation',{p_booking:request.id});
      if (error) throw error;
      try { await removeDeletedReceipts(db,request.id); }
      catch { return json({ok:true,receiptPending:true}); }
      return json({ok:true});
    }
    const value=blockContact(request.channel,request.value);
    if (!value) return json({error:'El contacto no tiene un formato válido.'},422);
    const table=db.from('mpam_booking_blocks');
    const {error}=await (request.action==='block'
      ? table.upsert({channel:request.channel,value},{ignoreDuplicates:true,onConflict:'channel,value'})
      : table.delete().eq('channel',request.channel).eq('value',value));
    if (error) throw error;
    return json({ok:true});
  } catch {
    return json({error:'No se pudo guardar el cambio. Intenta nuevamente.'},503);
  }
};
