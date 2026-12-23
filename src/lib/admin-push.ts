import { waitUntil } from '@vercel/functions';
import type { AstroCookies } from 'astro';
import webPush from 'web-push';
import { z } from 'zod';
import { editorEmails } from './auth';
import { reservationPath } from './admin-booking-view';
import { officialOrigin } from './config';
import { loadContent, siteDatabase } from './content';
import { bookingAlertCopy, type BookingAlertKind } from './booking-alert-options';
import { sendBookingAlert } from './booking-alert-email';

export const pushCookie = '__Host-mpam-push-device';
export const pushCookieOptions = {httpOnly:true,secure:true,sameSite:'lax',path:'/'} as const;
export const pushSettings = '/admin/#notificaciones';

const pushProvider = (value:string) => {
  const url = URL.parse(value);
  return !!url && url.protocol==='https:' && !url.port && !url.username && !url.password && !url.hash &&
    (url.hostname==='fcm.googleapis.com' || url.hostname==='web.push.apple.com' ||
      url.hostname.endsWith('.push.apple.com') || url.hostname==='updates.push.services.mozilla.com' ||
      url.hostname.endsWith('.notify.windows.com'));
};

export const subscriptionSchema = z.object({
  endpoint:z.string().max(1600).refine(pushProvider),
  keys:z.object({p256dh:z.string().regex(/^[\w-]{87}$/),auth:z.string().regex(/^[\w-]{22}$/)}),
});
export type PushDevice = {endpoint:string; device_id:string; p256dh:string; auth_secret:string};
export type PushPreferences = {booking_enabled:boolean; feedback_enabled:boolean};
type PushMessage = {title:string;body:string;destination:string;tag:string};
type Identity = {public_key:string;private_key:string};

export async function pushIdentity(create = false): Promise<Identity|null> {
  const table = siteDatabase().from('mpam_push_identity');
  const read = () => table.select('public_key,private_key').eq('singleton',true).maybeSingle<Identity>();
  const existing = await read();
  if (existing.error) throw existing.error;
  if (existing.data || !create) return existing.data;
  const keys = webPush.generateVAPIDKeys();
  const {error} = await table.upsert({
    singleton:true, public_key:keys.publicKey, private_key:keys.privateKey,
  },{onConflict:'singleton',ignoreDuplicates:true});
  if (error) throw error;
  const latest = await read();
  if (latest.error) throw latest.error;
  return latest.data;
}

export function currentPushDevice(cookies: AstroCookies) {
  return z.uuid().safeParse(cookies.get(pushCookie)?.value).data;
}

export async function removePushDevice(cookies: AstroCookies, owner: string) {
  const device = currentPushDevice(cookies);
  if (!device) return;
  const {error} = await siteDatabase().from('mpam_push_devices').delete().eq('device_id',device).eq('editor_email',owner);
  if (error) throw error;
  cookies.delete(pushCookie,pushCookieOptions);
}

export function pushNotice(kind:BookingAlertKind, id:string) {
  return {...bookingAlertCopy[kind],destination:reservationPath(id),tag:'mpam-'+kind+'-'+id};
}

export async function sendPush(identity:Identity, device:PushDevice, notice:PushMessage) {
  if (!pushProvider(device.endpoint)) return false;
  try {
    await webPush.sendNotification({
      endpoint:device.endpoint,
      keys:{p256dh:device.p256dh,auth:device.auth_secret},
    },JSON.stringify(notice),{
      vapidDetails:{subject:officialOrigin(),publicKey:identity.public_key,privateKey:identity.private_key},
      TTL:1800,urgency:'normal',timeout:5000,
    });
    return true;
  } catch (error) {
    const code = (error as {statusCode?:number}).statusCode;
    if (code===404 || code===410) await siteDatabase().from('mpam_push_devices').delete().eq('device_id',device.device_id);
    return false;
  }
}

export async function deliverPush(db: ReturnType<typeof siteDatabase>,channel:keyof PushPreferences,notice:PushMessage) {
  const recipients=editorEmails();
  if (!recipients.length) return;
  const [identity,devices] = await Promise.all([
    pushIdentity(),
    db.from('mpam_push_devices').select('endpoint,device_id,p256dh,auth_secret').in('editor_email',recipients).eq(channel,true).limit(32),
  ]);
  if (!identity || devices.error) return;
  await Promise.allSettled(devices.data.map(device=>sendPush(identity,device,notice)));
}

async function publish(id:string,kind:BookingAlertKind) {
  const db=siteDatabase();
  const {data,error}=await db.from('mpam_booking_notices').upsert({booking_id:id,kind},{
    onConflict:'booking_id,kind',ignoreDuplicates:true,
  }).select('booking_id').maybeSingle();
  if (error) throw error;
  if (!data) return;
  const {site}=await loadContent(new URL(officialOrigin()),true);
  const {bookingEmail,mobileEnabled}=site.bookingAlerts;
  const outcomes=await Promise.allSettled([
    sendBookingAlert(bookingEmail,id,kind),
    mobileEnabled ? deliverPush(db,'booking_enabled',pushNotice(kind,id)) : undefined,
  ]);
  if (outcomes.some(result=>result.status==='rejected')) {
    console.error('MPAM: uno de los canales de aviso no pudo enviar la notificación.');
  }
}

export function notifyReservation(id:string, kind:BookingAlertKind, demo=false) {
  if (!demo) waitUntil(publish(id,kind).catch(()=>console.error('MPAM: no se pudo procesar un aviso de agenda.')));
}
