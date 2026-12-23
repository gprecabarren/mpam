import { adminDate } from '../lib/admin-booking-view';
import { installedMobileAdmin } from '../lib/mobile-admin';
import type { PushPreferences } from '../lib/admin-push';

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{outcome:string}>;
}

const register = 'serviceWorker' in navigator
  ? navigator.serviceWorker.register('/admin/app-worker.js',{scope:'/admin/'}).catch(()=>null)
  : Promise.resolve(null);
let prompt: InstallPrompt | undefined;
const installButtons = document.querySelectorAll<HTMLButtonElement>('[data-app-install-button]');
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  prompt=event as InstallPrompt;
  for (const button of installButtons) button.hidden=false;
});
for (const button of installButtons) {
  button.addEventListener('click',async()=>{
    if (!prompt) return;
    try { await prompt.prompt(); await prompt.userChoice; } finally {
      prompt=undefined;
      for (const control of installButtons) control.hidden=true;
    }
  });
}

type Notice = { title:string; body:string; destination:string; created:string };
type State = { publicKey:string; registered:boolean; notices:Notice[]; preferences?:PushPreferences; error?:string };
const settings = document.querySelector<HTMLElement>('[data-admin-push]');
if (settings && installedMobileAdmin()) {
  const state = settings.querySelector<HTMLElement>('[data-push-status]')!;
  const enable = settings.querySelector<HTMLButtonElement>('[data-push-enable]')!;
  const disable = settings.querySelector<HTMLButtonElement>('[data-push-disable]')!;
  const test = settings.querySelector<HTMLButtonElement>('[data-push-test]')!;
  const refresh = settings.querySelector<HTMLButtonElement>('[data-push-refresh]')!;
  const history = settings.querySelector<HTMLOListElement>('[data-push-history]')!;
  const empty = settings.querySelector<HTMLElement>('[data-push-empty]')!;
  const preferences = settings.querySelector<HTMLFieldSetElement>('[data-push-preferences]')!;
  const booking = preferences.querySelector<HTMLInputElement>('[name="booking_enabled"]')!;
  const feedback = preferences.querySelector<HTMLInputElement>('[name="feedback_enabled"]')!;
  const headers = {'X-MPAM-Mobile-App':'1'};
  let manager: PushManager | undefined;
  let applicationKey: Uint8Array<ArrayBuffer> | undefined;
  let subscription: PushSubscription|null = null;
  let registered = false;
  let choices:PushPreferences={booking_enabled:true,feedback_enabled:true};
  let busy = false;
  const canNotify = 'PushManager' in window && 'Notification' in window;
  const say=(text:string,error=false)=>{state.textContent=text;state.dataset.error=String(error);};
  const controls=()=>{
    const active=registered && !!subscription && canNotify && Notification.permission==='granted';
    enable.disabled=busy || active || !manager || !applicationKey || Notification.permission==='denied';
    disable.disabled=busy || (!subscription && !registered);
    test.disabled=busy || !active;
    refresh.disabled=busy;
    preferences.disabled=busy || !active;
  };
  function showChoices() {
    booking.checked=choices.booking_enabled;
    feedback.checked=choices.feedback_enabled;
  }
  function list(items:Notice[]) {
    history.replaceChildren(...items.map(item=>{
      const li=document.createElement('li');
      const link=document.createElement('a');
      link.href=item.destination;
      const title=document.createElement('strong');
      title.textContent=item.title;
      const copy=document.createElement('span');
      copy.textContent=item.body;
      const time=document.createElement('time');
      time.dateTime=item.created;
      time.textContent=adminDate.format(new Date(item.created));
      link.append(title,copy,time);
      li.append(link);
      return li;
    }));
    empty.hidden=!!items.length;
  }
  async function load() {
    if (busy) return;
    busy=true;
    controls();
    say('Consultando los avisos…');
    try {
      const [worker,response]=await Promise.all([register,fetch('/api/admin/push/',{headers})]);
      const data=await response.json() as State;
      if (!response.ok) throw new Error(data.error);
      list(data.notices);
      registered=data.registered;
      if (data.preferences) choices=data.preferences;
      showChoices();
      if (!canNotify || !worker) {
        say('La app puede mostrar el historial. Este navegador no admite avisos del sistema.');
        return;
      }
      manager=(await navigator.serviceWorker.ready).pushManager;
      const key=data.publicKey.replaceAll('-','+').replaceAll('_','/');
      applicationKey=Uint8Array.from(atob(key.padEnd(Math.ceil(key.length/4)*4,'=')),letter=>letter.charCodeAt(0));
      subscription=await manager.getSubscription();
      say(Notification.permission==='denied' ? 'Las notificaciones están bloqueadas. Habilítalas en Ajustes del teléfono y vuelve a abrir MPAM.' :
        registered && subscription && Notification.permission==='granted' ? 'Los avisos están activos en este teléfono.' :
        'Pulsa Activar avisos y elige qué notificaciones quieres recibir.');
    } catch(error) {
      say(error instanceof Error ? error.message : 'No se pudieron cargar los avisos.',true);
    } finally {busy=false;controls();}
  }
  async function send(body:object) {
    const response=await fetch('/api/admin/push/',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
    if (!response.ok) throw new Error((await response.json()).error || 'No se pudo actualizar el aviso.');
  }
  preferences.addEventListener('change',async()=>{
    if (busy || !registered) return;
    const selected={booking_enabled:booking.checked,feedback_enabled:feedback.checked};
    busy=true;
    controls();
    try {
      await send({action:'preferences',preferences:selected});
      choices=selected;
      say('Preferencias guardadas para este teléfono.');
    } catch (error) {
      showChoices();
      say(error instanceof Error ? error.message : 'No se pudieron guardar las preferencias.',true);
    } finally {busy=false;controls();}
  });
  enable.addEventListener('click',async()=>{
    if (busy || !manager || !applicationKey) return;
    busy=true;
    controls();
    try {
      subscription ??= await manager.subscribe({userVisibleOnly:true,applicationServerKey:applicationKey});
      await send({action:'register',subscription:subscription.toJSON()});
      registered=true;
      say('Avisos activados en este teléfono.');
    } catch(error) {
      say(Notification.permission==='denied' ? 'El teléfono bloqueó los avisos. Puedes permitirlos en Ajustes.' :
        error instanceof Error ? error.message : 'No se pudieron activar los avisos.',true);
    } finally {busy=false;controls();}
  });
  disable.addEventListener('click',async()=>{
    if (busy) return;
    busy=true;
    controls();
    try {
      await send({action:'disable'});
      registered=false;
      choices={booking_enabled:true,feedback_enabled:true};
      showChoices();
      await subscription?.unsubscribe();
      subscription=null;
      say('Avisos desactivados en este teléfono.');
    } catch(error) {
      say(error instanceof Error ? error.message : 'No se pudieron desactivar los avisos.',true);
    } finally {busy=false;controls();}
  });
  test.addEventListener('click',async()=>{
    if (busy || !registered || !subscription) return;
    busy=true;
    controls();
    try {
      await send({action:'test'});
      say('Prueba enviada. Busca la notificación de MPAM en este teléfono.');
    } catch(error) {
      say(error instanceof Error ? error.message : 'No se pudo enviar la prueba.',true);
    } finally {busy=false;controls();}
  });
  refresh.addEventListener('click',()=>void load());
  settings.addEventListener('push:open',()=>void load());
  if (!settings.hidden) void load();
}
