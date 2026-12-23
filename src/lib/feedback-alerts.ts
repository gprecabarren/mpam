import { waitUntil } from '@vercel/functions';
import { alertSender, sendAlert } from './alert-email';
import { renderAlertEmail } from './alert-email-template';
import { deliverPush } from './admin-push';
import type { FeedbackAlertOptions } from './booking-alert-options';
import { officialOrigin } from './config';
import { siteDatabase } from './content';
import type { FeedbackInput } from './feedback';

const moderatorPath='/admin/#moderacion';
const categoryLabels={opinion:'Opinión',suggestion:'Sugerencia'};
const noticeTitles={opinion:'Nueva opinión',suggestion:'Nueva sugerencia'};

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
  return renderAlertEmail({
    subject:`${options.subjectPrefix} · ${title}`,category:'Opiniones y sugerencias',title,intro:note,
    sections:[{ fields:[{label:'Tipo',value:category},{label:'Nombre',value:input.author_name}] }],
    message:input.message,primary:{label:'Abrir moderación',href:officialOrigin()+moderatorPath},
  });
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
