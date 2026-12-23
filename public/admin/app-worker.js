const booking = /^\/admin\/reservas\/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\/$/i;

function noticeTarget(path) {
  if (typeof path !== 'string') return null;
  let url;
  try { url = new URL(path,self.location.origin); } catch { return null; }
  if (url.origin !== self.location.origin || url.username || url.password) return null;
  return url.pathname === '/admin/' || booking.test(url.pathname) ? url : null;
}

self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));

self.addEventListener('fetch',event=>{
  const url = new URL(event.request.url);
  if (event.request.mode!=='navigate' || url.origin!==self.location.origin || !url.pathname.startsWith('/admin/')) return;
  event.respondWith(fetch(event.request).catch(()=>new Response(
    '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>MPAM sin conexión</title><main style="font:1rem system-ui;max-width:32rem;margin:12vh auto;padding:1rem"><h1>Sin conexión</h1><p>Conéctate a Internet para consultar la agenda de MPAM.</p><a href="/admin/">Volver a intentar</a></main></html>',
    {status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}},
  )));
});

self.addEventListener('push',event=>{
  let notice;
  try { notice=event.data?.json(); } catch { return; }
  const target=noticeTarget(notice?.destination);
  if (!target || typeof notice.body!=='string' || typeof notice.title!=='string') return;
  event.waitUntil(self.registration.showNotification(notice.title,{
    body:notice.body, icon:'/images/app/mpam-192.png', badge:'/images/app/mpam-badge.png',
    tag:notice.tag, navigate:target.href, data:{url:target.pathname+target.hash},
  }));
});

self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const target=noticeTarget(event.notification.navigate) ?? noticeTarget(event.notification.data?.url);
  if (!target) return;
  event.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const exact=windows.find(client=>client.url===target.href);
    if (exact && await exact.focus().catch(()=>null)) return;
    const panel=windows.find(client=>{
      const url=new URL(client.url);
      return url.origin===target.origin && url.pathname.startsWith('/admin/');
    });
    if (typeof panel?.navigate==='function') {
      const current=await panel.navigate(target.href).catch(()=>null);
      if (current) {
        await current.focus().catch(()=>null);
        return;
      }
    }
    const opened=await self.clients.openWindow(target.href);
    if (typeof opened?.navigate==='function' && opened.url===target.origin+'/admin/' && target.pathname!=='/admin/') {
      const current=await opened.navigate(target.href).catch(()=>null);
      await current?.focus().catch(()=>null);
    }
  })());
});
