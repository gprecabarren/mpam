import type { APIRoute } from 'astro';
import { z } from 'zod';
import { editor,json,sameOrigin } from '../../../lib/auth';
import { checkoutConfigured } from '../../../lib/booking';
import { loadContent,siteDatabase } from '../../../lib/content';

const slotInput=z.object({
  id:z.uuid().nullable(),day:z.iso.date(),time:z.iso.time({precision:-1}),duration:z.number().int().min(10).max(180),enabled:z.boolean(),
});

export const GET:APIRoute=async ctx=>{
  if (!await editor(ctx)) return json({error:'Inicia sesión.'},401);
  try {
    const db=siteDatabase();
    const page=Number(ctx.url.searchParams.get('page')||1);
    if (!Number.isInteger(page)||page<1||page>200) return json({error:'Página inválida.'},400);
    const start=(page-1)*25;
    const [slots,bookings,content]=await Promise.all([
      db.from('mpam_slots').select('id,starts_at,ends_at,enabled').gt('starts_at',new Date().toISOString()).order('starts_at').limit(400),
      db.from('mpam_bookings').select('id,starts_at,ends_at,client_name,client_email,offer,amount,status,hold_until,mpam_booking_payments(payment_id,status,issue)')
        .order('starts_at',{ascending:false}).order('id',{ascending:false}).range(start,start+25),
      loadContent(ctx.url,true),
    ]);
    if (slots.error||bookings.error) throw new Error();
    return json({slots:slots.data,bookings:bookings.data.slice(0,25),hasNext:bookings.data.length>25,
      paymentReady:checkoutConfigured(ctx.url),duration:Number(content.site.booking.duration)});
  } catch {
    return json({error:'No se pudo cargar la agenda. Reintenta en un momento.'},503);
  }
};

export const POST:APIRoute=async ctx=>{
  if (!await editor(ctx)) return json({error:'Inicia sesión.'},401);
  if (!sameOrigin(ctx)) return json({error:'Origen no permitido.'},403);
  const input=slotInput.safeParse(await ctx.request.json().catch(()=>null));
  if(!input.success) return json({error:'Revisa la fecha, la hora y la duración.'},422);
  const s=input.data;
  try {
    const {data,error}=await siteDatabase().rpc('mpam_save_slot',{
      p_id:s.id,p_local:s.day+'T'+s.time,p_duration:s.duration,p_enabled:s.enabled,
    });
    if (error?.code==='23P01') return json({error:'El horario se superpone con otra hora habilitada.'},409);
    if (error) throw error;
    if (!data) return json({error:'El horario está reservado, venció o queda fuera de los próximos 120 días.'},409);
    return json({ok:true});
  } catch {
    return json({error:'No se pudo guardar el horario.'},503);
  }
};
