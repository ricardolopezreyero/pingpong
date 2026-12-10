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
    // solo cachés viejas de ESTA app (el dominio lo comparten otros proyectos)
    .then(ks => Promise.all(ks.filter(k => k.startsWith('pptorneo-') && k !== CACHE).map(k => caches.delete(k))))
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
    // Cada página se guarda con SU nombre: antes el formulario de fichas
    // (perfil.html) se guardaba encima de la app y, sin internet, abría el
    // formulario en lugar de la app.
    const esApp = url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
    const clave = esApp ? './index.html' : url.origin + url.pathname;
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const red = fetch(req, { cache: 'no-cache' }).then(res => {
        if (res && res.ok) cache.put(clave, res.clone());
        return res;
      });
      try {
        return await conTiempo(red, 4000);
      } catch {
        e.waitUntil(red.catch(() => null)); // red lenta: se entrega la copia guardada y la nueva queda para la próxima
        return (await cache.match(clave)) || (esApp ? await cache.match('./') : null) || Response.error();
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
