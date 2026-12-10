// Service worker de Atilen: hace la web instalable como app, enseña una página propia cuando no hay conexión, guarda
// la app para abrirla sin conexión cuando se prepara un acta para el campo y recibe las notificaciones push de los avisos.
// No guarda datos de nadie: solo esa página, el escudo y los archivos de la app (el acta preparada la guarda la propia
// web, src/utils/sheetCopies.ts). Lo registra src/utils/serviceWorker.ts; la API, si está en otro sitio (desarrollo),
// viene en su dirección (?api=).
'use strict';

const OFFLINE_CACHE = 'tt-offline-v1';
const OFFLINE_URL = '/offline.html';
const OFFLINE_FILES = [OFFLINE_URL, '/icons/icon-192.png'];
// La app para el campo: su página (la de cualquier dirección de la web) y los archivos que cargó al prepararla.
const FIELD_CACHE = 'tt-field-v1';
// Lo que necesita la página del partido, sacado del build (build/fieldFiles.ts).
const FIELD_LIST = '/field-files.json';
const SHELL_URL = '/';
const API = new URL(self.location.href).searchParams.get('api') || '';
// Solo con algo preparado para el campo se guardan los archivos de la app al pedirlos; sin nada, ni se tocan. null
// mientras no se sabe: el navegador despierta al service worker con la petición, y abriendo sin conexión los archivos de
// la app pueden llegar antes de que conteste la caché.
let fieldReady = null;
const fieldChecked = caches.has(FIELD_CACHE).then((has) => {
  if (fieldReady === null) fieldReady = has;
});

// Los archivos de la app: código, estilos, fuentes e iconos, y los de la raíz que carga la página.
const ROOT_FILES = new Set(['/manifest.webmanifest', '/theme-init.js', '/favicon.svg']);
const isAppFile = (url) => url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/') || ROOT_FILES.has(url.pathname);
// Los scripts de módulo se piden con la cabecera Origin y lo guardado se pidió sin ella: con «Vary» no casarían.
const FIELD_MATCH = { ignoreVary: true };

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(OFFLINE_CACHE)
      .then((cache) => cache.addAll(OFFLINE_FILES.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name.startsWith('tt-') && name !== OFFLINE_CACHE && name !== FIELD_CACHE).map((name) => caches.delete(name)));
      // Mientras arranca el service worker, el navegador ya va pidiendo la página: abrirla no tarda más por él.
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

// Las páginas (no la API ni los vídeos), siempre de la red: si no hay conexión, la app guardada para el campo o, sin
// ella, la página sin conexión. Los archivos de la app, también de la red, pero con algo preparado para el campo se
// guardan y, sin conexión, salen de lo guardado.
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/media/')) return;
  if (request.mode === 'navigate') event.respondWith(page(event));
  else if (fieldReady !== false && isAppFile(url)) event.respondWith(appFile(event));
});

async function page(event) {
  try {
    const preloaded = await event.preloadResponse;
    if (preloaded) return preloaded;
    return await fetch(event.request);
  } catch {
    const shell = (await caches.has(FIELD_CACHE)) ? await (await caches.open(FIELD_CACHE)).match(SHELL_URL, FIELD_MATCH) : undefined;
    if (shell) return shell;
    const cache = await caches.open(OFFLINE_CACHE);
    return (await cache.match(OFFLINE_URL)) || Response.error();
  }
}

async function appFile(event) {
  if (fieldReady === null) await fieldChecked;
  if (!fieldReady) return fetch(event.request);
  const cache = await caches.open(FIELD_CACHE);
  try {
    const response = await fetch(event.request);
    if (response.ok && response.type === 'basic') event.waitUntil(cache.put(event.request, response.clone()));
    return response;
  } catch {
    return (await cache.match(event.request, FIELD_MATCH)) || Response.error();
  }
}

// La web pide guardar la app para el campo (src/utils/fieldFiles.ts) con lo que tiene cargado, o quitarla cuando ya no
// queda ningún acta preparada. Contesta por el puerto que manda.
self.addEventListener('message', (event) => {
  const data = event.data || {};
  const port = event.ports[0];
  const answer = (ok) => port && port.postMessage({ ok });
  if (data.type === 'tt-field' && Array.isArray(data.urls)) {
    event.waitUntil(prepareField(data.urls).then(() => answer(true), () => answer(false)));
  } else if (data.type === 'tt-field-clear') {
    fieldReady = false;
    event.waitUntil(caches.delete(FIELD_CACHE).then(() => answer(true), () => answer(false)));
  }
});

// La página de la app de ahora y los archivos que usa; lo guardado antes que ya no usa se borra.
async function prepareField(urls) {
  const wanted = new Set([SHELL_URL]);
  const listed = await fetch(FIELD_LIST, { cache: 'no-cache' })
    .then((response) => (response.ok ? response.json() : []))
    .catch(() => []);
  for (const raw of [...urls, ...(Array.isArray(listed) ? listed : [])]) {
    const url = new URL(raw, self.location.origin);
    if (url.origin === self.location.origin && isAppFile(url)) wanted.add(url.pathname + url.search);
  }
  const shell = await fetch(SHELL_URL, { cache: 'no-cache' });
  if (!shell.ok) throw new Error('Sin la página de la app');
  const cache = await caches.open(FIELD_CACHE);
  await cache.put(SHELL_URL, shell);
  const files = await Promise.all(
    [...wanted].filter((path) => path !== SHELL_URL).map(async (path) => {
      if (await cache.match(path, FIELD_MATCH)) return true;
      const response = await fetch(path).catch(() => null);
      if (!response || !response.ok) return false;
      await cache.put(path, response);
      return true;
    }),
  );
  for (const request of await cache.keys()) {
    const url = new URL(request.url);
    if (!wanted.has(url.pathname + url.search)) await cache.delete(request);
  }
  fieldReady = true;
  if (files.includes(false)) throw new Error('Faltan archivos de la app');
}

// Un aviso nuevo: título y texto como en la campanita (lo delicado ya viene genérico de la API) y, al tocarlo, su página.
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  const tag = typeof data.tag === 'string' && data.tag ? data.tag : undefined;
  const options = {
    body: typeof data.body === 'string' ? data.body : '',
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-96.png',
    lang: 'es',
    timestamp: Date.now(),
    data: { url: typeof data.url === 'string' ? data.url : '/', alertId: typeof data.alertId === 'string' ? data.alertId : null },
  };
  // El mismo aviso otra vez (una convocatoria cambiada) sustituye al anterior y vuelve a sonar.
  if (tag) {
    options.tag = tag;
    options.renotify = true;
  }
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(typeof data.title === 'string' && data.title ? data.title : 'Atilen', options),
      tellOpenPages(),
    ]),
  );
});

// Las pestañas abiertas vuelven a pedir los avisos (src/pwa.ts): la campanita y el número del título suben aunque la
// pestaña esté oculta, que es cuando no late.
async function tellOpenPages() {
  const windows = await self.clients.matchAll({ type: 'window' });
  for (const client of windows) client.postMessage({ type: 'tt-alerts' });
}

// Solo rutas de la propia web: lo que no lo sea abre el inicio.
function pageOf(data) {
  const path = data && typeof data.url === 'string' && data.url.startsWith('/') && !data.url.startsWith('//') ? data.url : '/';
  const url = new URL(path, self.location.origin);
  if (data && data.alertId) url.searchParams.set('aviso', data.alertId);
  return url.pathname + url.search + url.hash;
}

// La app abierta abre la página sin recargarse (src/pwa.ts contesta); si no contesta, se navega.
function openIn(client, path) {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(false), 1500);
    channel.port1.onmessage = () => {
      clearTimeout(timer);
      resolve(true);
    };
    client.postMessage({ type: 'tt-open', path }, [channel.port2]);
  });
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = pageOf(event.notification.data);
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const client = windows.find((w) => new URL(w.url).origin === self.location.origin);
      if (!client) {
        await self.clients.openWindow(path);
        return;
      }
      await client.focus();
      if (await openIn(client, path)) return;
      try {
        await client.navigate(path);
      } catch {
        await self.clients.openWindow(path);
      }
    })(),
  );
});

function fromBase64Url(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

// El navegador ha cambiado la suscripción por su cuenta: se manda la nueva a la API con la anterior y su secreto, que
// prueban que es la misma persona (sin sesión: puede pasar con la web cerrada).
self.addEventListener('pushsubscriptionchange', (event) => {
  const old = event.oldSubscription;
  if (!old) return;
  event.waitUntil(
    (async () => {
      let fresh = event.newSubscription;
      if (!fresh) {
        const response = await fetch(`${API}/api/push/config`);
        const config = response.ok ? await response.json() : null;
        if (!config || !config.available || !config.publicKey) return;
        fresh = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromBase64Url(config.publicKey) });
      }
      const before = old.toJSON();
      const after = fresh.toJSON();
      await fetch(`${API}/api/push/renew`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oldEndpoint: old.endpoint,
          oldAuth: before.keys && before.keys.auth,
          endpoint: after.endpoint,
          p256dh: after.keys && after.keys.p256dh,
          auth: after.keys && after.keys.auth,
        }),
      });
    })(),
  );
});
