import { waitUntil } from '@vercel/functions';
import { alertSender, sendAlert } from './alert-email';
import { deliverPush } from './admin-push';
import type { FeedbackAlertOptions } from './booking-alert-options';
import { officialOrigin } from './config';
import { siteDatabase } from './content';
import type { FeedbackInput } from './feedback';

const moderatorPath='/admin/#moderacion';
const categoryLabels={opinion:'Opinión',suggestion:'Sugerencia'};
const noticeTitles={opinion:'Nueva opinión',suggestion:'Nueva sugerencia'};
const escapeHtml=(text:string)=>text.replace(/[&<>"']/g,character=>({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
})[character]!);

export function feedbackPushNotice(id:string, category:FeedbackInput['category']) {
  return {
    title:noticeTitles[category],
    body:'Hay un comentario pendiente de revisión en MPAM.',
    destination:moderatorPath,
    tag:'mpam-comentario-'+id,
  };
}

function feedbackEmail(options:FeedbackAlertOptions, input:FeedbackInput, test=false) {
  const category=categoryLabels[input.category];
  const title=test ? 'Prueba de avisos de opiniones' : noticeTitles[input.category];
  const note=test ? 'Ejemplo de cómo aparecerá un mensaje del formulario.' : 'El comentario quedó pendiente de moderación.';
  const destination=officialOrigin()+moderatorPath;
  const subject=`${options.subjectPrefix} · ${title}`;
  const text=`${title}\n${note}\n\nTipo: ${category}\nNombre: ${input.author_name}\n\n${input.message}\n\nAbrir moderación: ${destination}`;
  const message=escapeHtml(input.message).replace(/\r\n|\r|\n/g,'<br>');
  const html=`<!doctype html><html lang="es"><meta charset="utf-8"><body style="margin:0;background:#f7f3e8;color:#34291f;font:16px Arial,sans-serif"><div style="max-width:620px;margin:0 auto;padding:24px"><div style="background:#fffdf7;border:1px solid #ded1bd;border-top:4px solid #947550;padding:24px;border-radius:8px"><p style="margin:0 0 12px;font-size:13px;color:#69543c">MPAM · Opiniones y sugerencias</p><h1 style="margin:0 0 12px;font-size:24px">${title}</h1><p>${note}</p><p><strong>Tipo</strong><br>${category}</p><p><strong>Nombre</strong><br>${escapeHtml(input.author_name)}</p><p style="background:#f7f3e8;padding:16px;overflow-wrap:anywhere;line-height:1.55">${message}</p><p style="margin:24px 0 0"><a href="${escapeHtml(destination)}" style="display:inline-block;padding:12px 16px;background:#403124;color:#fffdf7;border-radius:6px;text-decoration:none">Abrir moderación</a></p></div></div></body></html>`;
  return {subject,text,html};
}

export function sendFeedbackAlertTest(options:FeedbackAlertOptions) {
  const input={category:'suggestion',author_name:'Prueba MPAM',message:'Este mensaje muestra el formato de los avisos de opiniones y sugerencias.'} as const;
  return sendAlert(options,feedbackEmail(options,input,true),`mpam-opiniones-prueba-${Math.floor(Date.now()/60000)}`);
}

export function notifyFeedback(options:FeedbackAlertOptions,input:FeedbackInput,id:string) {
  waitUntil(Promise.allSettled([
    options.enabled && alertSender() ? sendAlert(options,feedbackEmail(options,input),`mpam-opinion-${id}`) : undefined,
    options.mobileEnabled ? deliverPush(siteDatabase(),'feedback_enabled',feedbackPushNotice(id,input.category)) : undefined,
  ]).then(results=>{
    if (results.some(result=>result.status==='rejected')) console.error('MPAM: uno de los canales no pudo avisar sobre un comentario.');
  }));
}
