import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { captchaSiteKey } from './captcha';
import { officialOrigin, setting } from './config';
import { databaseEnabled, siteDatabase } from './content';
import { bookingZone, demoTransferDetails } from './booking-options';
import { bookingPhoneError, normalizeChileanPhone, validBookingEmail } from './booking-contact';
import { transferAccessConfigured } from './transfer-access';
import { notifyReservation } from './admin-push';
import type { Site } from './model';

export const bookingCaptchaAction = 'RESERVAR_CONSULTA';
export const bookingDay = new Intl.DateTimeFormat('sv-SE',{timeZone:bookingZone,year:'numeric',month:'2-digit',day:'2-digit'});
export const bookingDate = new Intl.DateTimeFormat('es-CL',{timeZone:bookingZone,dateStyle:'full'});
export const bookingHour = new Intl.DateTimeFormat('es-CL',{timeZone:bookingZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export const pesos = new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP'});
export const bookingInput = z.object({
  slot:z.uuid(), name:z.string().trim().min(2).max(100), email:z.string().refine(validBookingEmail).transform(s=>s.trim().toLowerCase()),
  phone:z.string().transform((raw,ctx)=>{
    const phone=normalizeChileanPhone(raw);
    if(phone)return phone;
    ctx.addIssue({code:'custom',message:bookingPhoneError});
    return z.NEVER;
  }),
  method:z.enum(['mercadopago','transfer']).default('mercadopago'),
});
export type Slot = { id:string; starts_at:string; ends_at:string; enabled?:boolean; is_demo?:boolean };
type TransferDetails = Pick<Site['booking']['transfer'],'holder'|'rut'|'bank'|'accountType'|'accountNumber'|'email'|'instructions'> & {demo?:boolean};
export type Booking = {
  id:string; starts_at:string; ends_at:string; offer:string; status:string; checkout_until:string; hold_until:string; amount:number;
  client_name:string; payment_method:'mercadopago'|'transfer'; transfer_details:TransferDetails|null; transfer_notified_at:string|null;
  receipt_uploaded_at:string|null;
};

const accessToken = () => setting('MPAM_MERCADOPAGO_ACCESS_TOKEN');
const notificationSecret = () => setting('MPAM_MERCADOPAGO_WEBHOOK_SECRET');
const testMode = () => setting('MPAM_MERCADOPAGO_MODE') === 'test';
export const paymentsConfigured = () => !!(databaseEnabled() && accessToken() && notificationSecret());
export const checkoutConfigured = (url:URL) => url.origin === officialOrigin() && paymentsConfigured() && !testMode() && !!captchaSiteKey(url);
export function transferConfigured(config:Site['booking']['transfer']) {
  const validFields = !!(config.holder && /^[\d.]{6,10}-[0-9kK]$/.test(config.rut) && config.bank && config.accountType && /\d/.test(config.accountNumber));
  return validFields && /[1-9]/.test(config.rut.split('-')[0]) && /[1-9]/.test(config.accountNumber) && !/demostraci[oó]n|prueba|ficticio/i.test(config.bank);
}
export const availabilityEnabled = (url:URL) => url.origin === officialOrigin() && databaseEnabled();
export function publicPaymentMethods(url:URL, config:Site['booking']) {
  const active = config.enabled && !!config.price;
  return {
    mercadopago: active && !config.demo && config.mercadoPagoEnabled && checkoutConfigured(url),
    transfer: active && config.transfer.enabled && transferAccessConfigured() &&
      (config.demo || transferConfigured(config.transfer)) && availabilityEnabled(url) && !!captchaSiteKey(url),
  };
}

export async function availableSlots(demo:boolean) {
  const {data,error} = await siteDatabase().rpc('mpam_open_calendar_slots',{p_demo:demo});
  if (error) throw error;
  return (data || []) as Slot[];
}
async function mercadoPago(path:string, method='GET', payload?:object) {
  const response = await fetch('https://api.mercadopago.com'+path,{
    method, headers:{Authorization:'Bearer '+accessToken(),'Content-Type':'application/json'},
    body:payload ? JSON.stringify(payload) : undefined, signal:AbortSignal.timeout(8500),
  });
  if (!response.ok) throw new Error('Mercado Pago no respondió correctamente.');
  return response.json();
}
type BookingInput = z.infer<typeof bookingInput>;
const holdContact = (input:BookingInput,config:Site['booking']) => ({
  p_slot:input.slot,p_name:input.name,p_email:input.email,p_phone:input.phone,p_offer:config.offer,
  p_amount:Number(config.price),p_method:input.method,p_demo:config.demo,
});
export async function createCheckout(input:BookingInput, config:Site['booking']) {
  const db = siteDatabase();
  const {data,error} = await db.rpc('mpam_hold_booking_with_contact',holdContact(input,config));
  if (error) throw error;
  const booking = (data as Booking[])?.[0];
  if (!booking) return null;
  try {
    const done = officialOrigin()+'/agendar/reserva/?ref='+booking.id;
    const now = new Date().toISOString();
    const result = await mercadoPago('/checkout/preferences','POST',{
      items:[{id:booking.id,title:config.offer,quantity:1,currency_id:'CLP',unit_price:Number(config.price)}],
      external_reference:booking.id,
      back_urls:{success:done,failure:done,pending:done},
      auto_return:'approved',
      notification_url:officialOrigin()+'/api/booking/webhook/?source_news=webhooks',
      expires:true,expiration_date_from:now,expiration_date_to:booking.checkout_until,
      payer:{email:input.email},
      payment_methods:{excluded_payment_types:[{id:'ticket'},{id:'atm'},{id:'bank_transfer'}]},
    });
    const url = URL.parse(String(result.init_point || ''));
    const merchant = url?.hostname;
    if (!url || url.protocol !== 'https:' || url.username || url.password ||
      !merchant || !/^(?:[a-z0-9-]+\.)*mercadopago\.(cl|com)$/.test(merchant) || typeof result.id !== 'string') {
      throw new Error('El enlace de pago no es válido.');
    }
    const updated = await db.from('mpam_bookings').update({preference_id:result.id}).eq('id',booking.id).eq('status','held');
    if (updated.error) throw updated.error;
    notifyReservation(booking.id,'booking',config.demo);
    return url.href;
  } catch (error) {
    await db.from('mpam_bookings').update({status:'released'}).eq('id',booking.id).eq('status','held');
    throw error;
  }
}

export async function createTransfer(input:BookingInput, config:Site['booking']) {
  const {holder,rut,bank,accountType,accountNumber,email,instructions,windowMinutes,reviewHours,minimumHours}=config.transfer;
  const details:TransferDetails=config.demo
    ? {...demoTransferDetails,demo:true}
    : {holder,rut,bank,accountType,accountNumber,email,instructions,demo:false};
  const {data,error}=await siteDatabase().rpc('mpam_hold_booking_with_contact',{
    ...holdContact(input,config),
    p_window:Number(windowMinutes),p_review:Number(reviewHours),p_lead:Number(minimumHours),p_details:details,
  });
  if (error) throw error;
  return (data as Pick<Booking,'id'|'checkout_until'>[])?.[0] ?? null;
}

export function transferFields({holder,accountType,rut,bank,accountNumber,email}:TransferDetails) {
  const [digits,check] = rut.replaceAll('.','').split('-');
  const formattedRut = check ? digits.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+'-'+check.toUpperCase() : rut;
  return [
    {label:'Nombre',value:holder}, {label:'Tipo de cuenta',value:accountType}, {label:'RUT',value:formattedRut},
    {label:'Banco',value:bank}, {label:'Número de cuenta',value:accountNumber.replace(/\D/g,'')}, {label:'Correo',value:email},
  ].filter(({value})=>value).map(field=>({...field,value:field.value.replace(/\s+/g,' ')}));
}

export async function getBooking(id:string) {
  const {data,error} = await siteDatabase().from('mpam_bookings')
    .select('id,starts_at,ends_at,offer,status,checkout_until,hold_until,amount,client_name,payment_method,transfer_details,transfer_notified_at,receipt_uploaded_at').eq('id',id).maybeSingle();
  if (error) throw error;
  return data as Booking | null;
}
export function validPaymentNotice(request:Request, dataId:string) {
  const sig = request.headers.get('x-signature') || '';
  const requestId = request.headers.get('x-request-id');
  const ts = sig.match(/(?:^|,)\s*ts=(\d+)/)?.[1];
  const hash = sig.match(/(?:^|,)\s*v1=([\da-f]{64})(?:,|$)/i)?.[1];
  if (!ts || !hash || !requestId || !notificationSecret()) return false;
  const value = 'id:'+dataId.toLowerCase()+';request-id:'+requestId+';ts:'+ts+';';
  const expected = createHmac('sha256',notificationSecret()).update(value).digest();
  return timingSafeEqual(expected,Buffer.from(hash,'hex'));
}
export async function reconcilePayment(id:string, expectedBooking?:string) {
  const payment = await mercadoPago('/v1/payments/'+id);
  const booking = z.uuid().safeParse(payment.external_reference);
  const updated = new Date(payment.date_last_updated || payment.date_created);
  const approved = payment.date_approved ? new Date(payment.date_approved) : null;
  if (!booking.success || (expectedBooking && booking.data !== expectedBooking) || payment.live_mode !== !testMode() ||
      typeof payment.status !== 'string' || !Number.isFinite(updated.getTime()) || !Number.isFinite(Number(payment.transaction_amount))) return;
  const previous = await getBooking(booking.data);
  if (previous?.payment_method !== 'mercadopago') return;
  const {error} = await siteDatabase().rpc('mpam_apply_booking_payment',{
    p_booking:booking.data,p_payment:id,p_status:payment.status,p_currency:String(payment.currency_id || ''),
    p_amount:Number(payment.transaction_amount),p_approved:approved && Number.isFinite(approved.getTime()) ? approved.toISOString() : null,
    p_updated:updated.toISOString(),
  });
  if (error) throw error;
  if (payment.status==='approved' && previous.status!=='paid' && (await getBooking(booking.data))?.status==='paid') {
    notifyReservation(booking.data,'paid');
  }
}
