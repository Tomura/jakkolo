// Macht die App offline nutzbar. Mit Netz kommt immer die neueste Version vom Server,
// der Zwischenspeicher springt nur ohne Netz oder bei sehr langsamer Verbindung ein.
const CACHE = 'jakkolo';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const PATIENCE = 4000;

addEventListener('install', e => {
  skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
addEventListener('activate', e => e.waitUntil(clients.claim()));

addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  // Die Seite selbst liegt immer unter './', egal ob mit oder ohne index.html aufgerufen
  const key = request.mode === 'navigate' ? './' : request.url;
  const fresh = fetch(request.url, { cache: 'no-cache' }).then(async res => {
    if (!res.ok) throw new Error(res.status);
    await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const saved = await caches.match(key);
    if (!saved) return fresh.catch(() => fetch(request));
    const late = new Promise(done => setTimeout(done, PATIENCE, saved));
    return Promise.race([fresh, late]).catch(() => saved);
  })());
});
