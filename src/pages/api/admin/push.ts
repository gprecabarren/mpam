import { randomUUID } from 'node:crypto';
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { editor, json, sameOrigin } from '../../../lib/auth';
import { siteDatabase } from '../../../lib/content';
import { currentPushDevice, pushCookie, pushCookieOptions, pushIdentity, pushNotice, pushSettings, removePushDevice, sendPush, subscriptionSchema } from '../../../lib/admin-push';
import { feedbackPushNotice } from '../../../lib/feedback-alerts';

const actionSchema=z.discriminatedUnion('action',[
  z.object({action:z.literal('register'),subscription:subscriptionSchema}),
  z.object({action:z.literal('disable')}),
  z.object({action:z.literal('test')}),
  z.object({action:z.literal('preferences'),preferences:z.object({booking_enabled:z.boolean(),feedback_enabled:z.boolean()})}),
]);

export const GET:APIRoute=async ctx=>{
  const owner = await editor(ctx);
  if (!owner) return json({error:'Inicia sesión en la app para activar los avisos.'},401);
  if (ctx.request.headers.get('x-mpam-mobile-app')!=='1') return json({error:'Abre la app instalada en tu teléfono.'},403);
  try {
    const id = currentPushDevice(ctx.cookies);
    const db = siteDatabase();
    const [identity,notices,comments,device] = await Promise.all([
      pushIdentity(true),
      db.from('mpam_booking_notices').select('booking_id,kind,created_at').order('created_at',{ascending:false}).limit(30),
      db.from('mpam_feedback').select('id,category,created_at').order('created_at',{ascending:false}).limit(30),
      id ? db.from('mpam_push_devices').select('booking_enabled,feedback_enabled').eq('device_id',id).eq('editor_email',owner).maybeSingle() : null,
    ]);
    if (notices.error || comments.error || device?.error || !identity) throw new Error();
    const history=[
      ...notices.data.map(row=>({...pushNotice(row.kind,row.booking_id),created:row.created_at})),
      ...comments.data.map(row=>({...feedbackPushNotice(row.id,row.category),created:row.created_at})),
    ].sort((a,b)=>Date.parse(b.created)-Date.parse(a.created)).slice(0,30);
    return json({publicKey:identity.public_key,registered:!!device?.data,preferences:device?.data,notices:history});
  } catch {
    return json({error:'No se pudieron cargar los avisos. Vuelve a intentarlo.'},503);
  }
};

export const POST:APIRoute=async ctx=>{
  if (!sameOrigin(ctx) || ctx.request.headers.get('x-mpam-mobile-app')!=='1') return json({error:'Solicitud desde fuera de la app.'},403);
  const owner = await editor(ctx);
  if (!owner) return json({error:'Vuelve a iniciar sesión.'},401);
  const raw = await ctx.request.text();
  if (raw.length>4096) return json({error:'Registro de dispositivo inválido.'},400);
  const validation = actionSchema.safeParse((()=>{try{return JSON.parse(raw);}catch{return null;}})());
  if (!validation.success) return json({error:'Registro de dispositivo inválido.'},400);
  const action = validation.data;
  try {
    if (action.action==='disable') {
      await removePushDevice(ctx.cookies,owner);
      return json({ok:true});
    }
    const db = siteDatabase();
    if (action.action==='register') {
      const {endpoint,keys} = action.subscription;
      const id = currentPushDevice(ctx.cookies) || randomUUID();
      const current = await db.from('mpam_push_devices').select('endpoint,booking_enabled,feedback_enabled').eq('device_id',id).eq('editor_email',owner).maybeSingle();
      if (current.error) throw current.error;
      // A renewed browser registration gets a fresh device ID, so a failed write leaves the old registration intact.
      const nextId = current.data?.endpoint === endpoint ? id : randomUUID();
      const {error} = await db.from('mpam_push_devices').upsert({
        endpoint,device_id:nextId,editor_email:owner,p256dh:keys.p256dh,auth_secret:keys.auth,
        ...(current.data && {booking_enabled:current.data.booking_enabled,feedback_enabled:current.data.feedback_enabled}),
      },{onConflict:'endpoint'});
      if (error) throw error;
      if (nextId!==id && current.data) {
        await db.from('mpam_push_devices').delete().eq('device_id',id).eq('editor_email',owner);
      }
      ctx.cookies.set(pushCookie,nextId,{...pushCookieOptions,maxAge:31536000});
      return json({ok:true});
    }
    const id = currentPushDevice(ctx.cookies);
    if (!id) return json({error:'Activa los avisos en este teléfono primero.'},409);
    if (action.action==='preferences') {
      const {data,error}=await db.from('mpam_push_devices').update(action.preferences)
        .eq('device_id',id).eq('editor_email',owner).select('device_id').maybeSingle();
      if (error) throw error;
      return data ? json({ok:true}) : json({error:'Vuelve a activar los avisos en este teléfono.'},409);
    }
    const {data,error} = await db.from('mpam_push_devices').update({last_test_at:new Date().toISOString()})
      .eq('device_id',id).eq('editor_email',owner)
      .or('last_test_at.is.null,last_test_at.lt.' + new Date(Date.now()-20000).toISOString())
      .select('endpoint,device_id,p256dh,auth_secret').maybeSingle();
    if (error) throw error;
    if (!data) return json({error:'Espera 20 segundos entre pruebas o vuelve a activar este teléfono.'},409);
    const identity = await pushIdentity();
    const sent = identity && await sendPush(identity,data,{
      title:'Notificación de prueba',body:'Los avisos de MPAM están activos en este teléfono.',destination:pushSettings,tag:'mpam-prueba',
    });
    return sent ? json({ok:true}) : json({error:'El servicio no aceptó la prueba. Revisa el permiso o vuelve a activar los avisos.'},502);
  } catch {
    return json({error:'No se pudo actualizar este dispositivo. Reintenta en un momento.'},503);
  }
};
