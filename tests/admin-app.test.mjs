import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const origin = 'https://mpam.cl';
const reservation = '/admin/reservas/d3748ac8-b3a4-4f61-bd63-892635e51393/';
const worker = await readFile(new URL('../public/admin/app-worker.js', import.meta.url), 'utf8');

function installWorker({ windows = [], fetch = globalThis.fetch } = {}) {
  const listeners = new Map();
  const notifications = [];
  const opened = [];
  const self = {
    location: { origin },
    addEventListener: (type, listener) => listeners.set(type, listener),
    registration: {
      showNotification: async (title, options) => notifications.push({ title, options }),
    },
    clients: {
      matchAll: async () => windows,
      openWindow: async url => { opened.push(url); },
    },
  };
  runInNewContext(worker, { self, URL, Response, fetch });
  function dispatch(type, payload) {
    let result = Promise.resolve(undefined);
    const hold = promise => { result = Promise.resolve(promise); };
    listeners.get(type)({ ...payload, waitUntil: hold, respondWith: hold });
    return result;
  }
  return { dispatch, notifications, opened };
}

test('booking push displays MPAM icon and opens the exact reservation', async () => {
  const { dispatch, notifications, opened } = installWorker();
  await dispatch('push', { data: { json: () => ({
    title: 'Nueva reserva', body: 'Revisa el detalle de agenda.', destination: reservation,
  }) } });
  assert.equal(notifications.length, 1);
  const { options } = notifications[0];
  assert.equal(options.icon, '/images/app/mpam-192.png');
  assert.equal(options.navigate, origin + reservation);
  await dispatch('notificationclick', { notification: { close() {}, data: options.data } });
  assert.deepEqual(opened, [origin + reservation]);
});

test('test notification reuses the open admin app and focuses its destination', async () => {
  const navigation = [];
  const panel = {
    url: origin + '/admin/',
    async navigate(url) {
      navigation.push(url);
      return { focus: async () => navigation.push('focused') };
    },
  };
  const { dispatch, opened } = installWorker({ windows: [panel] });
  await dispatch('notificationclick', {
    notification: { close() {}, data: { url: '/admin/#notificaciones' } },
  });
  assert.deepEqual(navigation, [origin + '/admin/#notificaciones', 'focused']);
  assert.deepEqual(opened, []);
});

test('irrelevant notification destinations are ignored', async () => {
  const { dispatch, notifications, opened } = installWorker();
  for (const path of ['https://example.test/admin/', '/agendar/', '/admin/reservas/no-es-una-reserva/']) {
    await dispatch('push', { data: { json: () => ({ title:'Prueba', body:'Prueba', destination:path }) } });
    await dispatch('notificationclick', { notification: { close() {}, data: { url: path } } });
  }
  assert.deepEqual(notifications, []);
  assert.deepEqual(opened, []);
});

test('a comment notification opens moderation when the app is closed', async () => {
  const { dispatch, notifications, opened }=installWorker();
  await dispatch('push',{data:{json:()=>({
    title:'Nueva sugerencia', body:'Hay un comentario pendiente de revisión en MPAM.', destination:'/admin/#moderacion',
  })}});
  assert.equal(notifications.length,1);
  const {options}=notifications[0];
  assert.equal(options.navigate,origin+'/admin/#moderacion');
  await dispatch('notificationclick',{notification:{close(){},data:options.data}});
  assert.deepEqual(opened,[origin+'/admin/#moderacion']);
});

test('offline admin navigation returns a generic message with no private cache', async () => {
  const { dispatch } = installWorker({ fetch: async () => { throw new Error('Sin conexión'); } });
  const response = await dispatch('fetch', { request: { url: origin + reservation, mode: 'navigate' } });
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.match(await response.text(), /Sin conexión/);
  const ignored = await dispatch('fetch', { request: { url: origin + '/agendar/', mode: 'navigate' } });
  assert.equal(ignored, undefined);
});
