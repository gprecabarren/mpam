import { setting } from './config';

export function alertSender() {
  const domain=setting('RESEND_EMAIL_DOMAIN').trim().toLowerCase();
  return setting('RESEND_API_KEY').trim() && /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(domain) ? 'reservas@'+domain : '';
}

export async function sendAlert(options:{senderName:string;recipient:string}, message:{subject:string;text:string;html?:string}, key:string) {
  const sender=alertSender();
  if (!sender) throw new Error('El servicio de correo no está conectado.');
  const name=options.senderName.replace(/(["\\])/g,'\\$1');
  const request={
    method:'POST',
    headers:{Authorization:'Bearer '+setting('RESEND_API_KEY').trim(),'Content-Type':'application/json','Idempotency-Key':key},
    body:JSON.stringify({from:`"${name}" <${sender}>`,to:[options.recipient],...message}),
  };
  const deliver=()=>fetch('https://api.resend.com/emails',{...request,signal:AbortSignal.timeout(4000)});
  let response=await deliver().catch(()=>null);
  if (!response || response.status===429 || response.status>=500) response=await deliver();
  const result:unknown=await response.json().catch(()=>null);
  if (!response.ok || !result || typeof result!=='object' || !('id' in result) || typeof result.id!=='string') {
    console.error('MPAM: el proveedor rechazó un correo de aviso.',response.status);
    throw new Error('El proveedor no aceptó el correo.');
  }
}
