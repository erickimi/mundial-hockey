// Guarda el juego en el dispositivo para que abra sin internet.
const CACHE = 'mundial-hockey-v2';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const FONTS = 'https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@600;800&display=swap';

async function saveFonts(cache) {
  const res = await fetch(FONTS);
  const urls = [...(await res.clone().text()).matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
  await cache.put(FONTS, res);
  await Promise.all([...new Set(urls)].map(u => cache.add(u)));
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES);
    await saveFonts(cache).catch(() => {}); // sin estas letras el juego igual funciona
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('mundial-hockey-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Responde con lo guardado y, si hay internet, actualiza para la próxima vez.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const own = new URL(e.request.url).origin === location.origin;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(e.request, { ignoreVary: true, ignoreSearch: own });
    if (hit && !own) return hit;
    const net = fetch(e.request).then(async r => { if (own && r.ok) await cache.put(e.request, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })());
});
