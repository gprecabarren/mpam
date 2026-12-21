import type { APIRoute } from 'astro';
import { z } from 'zod';
import { editor,json,sameOrigin } from '../../../lib/auth';
import { checkoutConfigured, transferConfigured } from '../../../lib/booking';
import { transferAccessConfigured } from '../../../lib/transfer-access';
import { loadContent,siteDatabase } from '../../../lib/content';

const slotInput=z.object({
  id:z.uuid().nullable(),day:z.iso.date(),time:z.iso.time({precision:-1}),duration:z.number().int().min(10).max(180),enabled:z.boolean(),
  weeks:z.number().int().min(1).max(12).default(1),demo:z.boolean().default(false),
});
const reviewInput=z.object({id:z.uuid(),action:z.enum(['approve','reject']),verified:z.boolean()});
const copyInput=z.object({source:z.iso.date(),target:z.iso.date(),demo:z.boolean()}).refine(({source,target})=>source!==target);

export const GET:APIRoute=async ctx=>{
  if (!await editor(ctx)) return json({error:'Inicia sesión.'},401);
  try {
    const db=siteDatabase();
    const page=Number(ctx.url.searchParams.get('page')||1);
    if (!Number.isInteger(page)||page<1||page>200) return json({error:'Página inválida.'},400);
    const start=(page-1)*25;
    let reservations=db.from('mpam_bookings').select('id,starts_at,ends_at,client_name,client_email,client_phone,offer,amount,status,hold_until,payment_method,transfer_reference,transfer_notified_at,transfer_reviewed_at,mpam_slots(is_demo),mpam_booking_payments(payment_id,status,issue)');
    if (ctx.url.searchParams.get('filter')==='transfers') {
      reservations=reservations.eq('payment_method','transfer').not('transfer_notified_at','is',null).is('transfer_reviewed_at',null);
    }
    const [slots,bookings,content]=await Promise.all([
      db.from('mpam_slots').select('id,starts_at,ends_at,enabled,is_demo').gt('starts_at',new Date().toISOString()).order('starts_at').limit(1000),
      reservations.order('created_at',{ascending:false}).order('id',{ascending:false}).range(start,start+25),
      loadContent(ctx.url,true),
    ]);
    if (slots.error||bookings.error) throw new Error();
    const {booking}=content.site;
    return json({slots:slots.data,bookings:bookings.data.slice(0,25),hasNext:bookings.data.length>25,
      paymentReady:checkoutConfigured(ctx.url),transferReady:transferAccessConfigured() && (booking.demo || transferConfigured(booking.transfer)),demo:booking.demo,
      mercadoPagoEnabled:booking.mercadoPagoEnabled,transferEnabled:booking.transfer.enabled,
      published:booking.enabled,priced:!!booking.price,duration:Number(booking.duration)});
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
    const {data,error}=await siteDatabase().rpc('mpam_write_calendar_slots',{
      p_id:s.id,p_local:s.day+'T'+s.time,p_duration:s.duration,p_enabled:s.enabled,p_weeks:s.weeks,p_demo:s.demo,
    });
    if (error?.code==='23P01') return json({error:'El horario se superpone con otra hora habilitada.'},409);
    if (error?.code==='22023') return json({error:'Alguna fecha queda fuera de los próximos 120 días.'},409);
    if (error) throw error;
    if (!data) return json({error:'El horario está reservado, venció o queda fuera de los próximos 120 días.'},409);
    return json({ok:true});
  } catch {
    return json({error:'No se pudo guardar el horario.'},503);
  }
};

export const PUT:APIRoute=async ctx=>{
  if (!await editor(ctx)) return json({error:'Inicia sesión.'},401);
  if (!sameOrigin(ctx)) return json({error:'Origen no permitido.'},403);
  const input=copyInput.safeParse(await ctx.request.json().catch(()=>null));
  if(!input.success) return json({error:'Selecciona otra fecha para copiar los horarios.'},422);
  const {source,target,demo}=input.data;
  try {
    const {data,error}=await siteDatabase().rpc('mpam_copy_calendar_day',{p_from:source,p_to:target,p_demo:demo});
    if(error?.code==='23P01') return json({error:'La fecha de destino ya tiene horas que coinciden. Elige otra fecha.'},409);
    if(error?.code==='22023') return json({error:'La fecha de destino debe estar dentro de los próximos 120 días.'},409);
    if(error) throw error;
    if(!data) return json({error:'El día elegido no tiene horarios para copiar.'},409);
    return json({count:data});
  } catch {
    return json({error:'No se pudieron copiar los horarios.'},503);
  }
};

export const PATCH:APIRoute=async ctx=>{
  const email=await editor(ctx);
  if (!email) return json({error:'Inicia sesión.'},401);
  if (!sameOrigin(ctx)) return json({error:'Origen no permitido.'},403);
  const input=reviewInput.safeParse(await ctx.request.json().catch(()=>null));
  if (!input.success || (input.data.action==='approve' && !input.data.verified)) return json({error:'Confirma que verificaste el abono y el monto.'},422);
  const {id,action}=input.data;
  try {
    const {data,error}=await siteDatabase().rpc('mpam_review_transfer',{p_booking:id,p_approve:action==='approve',p_editor:email});
    if (error) throw error;
    if (!data) return json({error:'Esta reserva ya fue revisada o el plazo venció. Revisa la disponibilidad antes de confirmar otra hora.'},409);
    return json({ok:true});
  } catch {
    return json({error:'No se pudo guardar la revisión de la transferencia.'},503);
  }
};
