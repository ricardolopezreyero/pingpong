// Ping Pong XTMO · service worker (modo autónomo sin internet)
// - La página (index.html): primero red (para recibir siempre la versión
//   nueva), con respaldo en caché si no hay internet o tarda más de 4 s.
// - Audio, fotos e imágenes de la guía: de la caché (y se refrescan en fondo).
// - Nada de otros dominios (nube, Google) pasa por aquí.
const CACHE = 'pptorneo-v1';
const BASE = [
  './',
  './index.html',
  './audio/ganador.mp3',
  './fotos/don_ricardo.jpg',
  './onboarding/1_ligas.jpg',
  './onboarding/2_jugadores.jpg',
  './onboarding/3_individuales.jpg',
  './onboarding/4_ranking.jpg',
  './onboarding/5_parejas.jpg',
  './onboarding/6_fiesta.jpg'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c =>
    Promise.all(BASE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => null)))
  ).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function conTiempo(promesa, ms) {
  return new Promise((ok, mal) => {
    const t = setTimeout(() => mal(new Error('timeout')), ms);
    promesa.then(r => { clearTimeout(t); ok(r); }, err => { clearTimeout(t); mal(err); });
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const esPagina = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html');
  if (esPagina) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await conTiempo(fetch(req, { cache: 'no-cache' }), 4000);
        if (res && res.ok) cache.put('./index.html', res.clone());
        return res;
      } catch {
        return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
      }
    })());
    return;
  }

  // Archivos (audio, fotos, imágenes): caché primero, refresco en fondo
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const sinRango = new Request(url.href); // el audio pide por rangos: se guarda completo
    const enCache = await cache.match(sinRango);
    const red = fetch(sinRango).then(res => {
      if (res && res.ok && res.status === 200) cache.put(sinRango, res.clone());
      return res;
    }).catch(() => null);
    if (enCache) { e.waitUntil(red); return enCache; }
    const res = await red;
    return res || Response.error();
  })());
});
