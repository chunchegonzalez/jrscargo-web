// Service Worker ligero para la PWA del Portal de Clientes JRS Cargo.
// Estrategia network-first: nunca sirve datos viejos de paquetes ni sesiones.
const CACHE_NAME = 'jrs-portal-shell-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(['/portal-icon-192.png', '/portal-icon-512.png', '/logo.png']).catch(() => {})
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Network-first para navegación y recursos; fallback a caché solo si no hay señal
  event.respondWith(
    fetch(req).catch(() =>
      caches.match(req).then((cached) => {
        if (cached) return cached;
        if (req.mode === 'navigate') {
          return new Response(
            '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin conexión | JRS Cargo</title><style>body{font-family:system-ui,-apple-system,sans-serif;background:#0B2737;color:#fff;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center}.card{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);border-radius:20px;padding:28px;max-width:340px}h1{font-size:18px;margin:0 0 8px}p{font-size:13px;color:#cbd5e1;margin:0 0 18px}button{background:#FACC15;color:#0B2737;border:0;border-radius:12px;padding:10px 18px;font-weight:700;cursor:pointer}</style></head><body><div class="card"><h1>Sin conexión a internet</h1><p>Revisá tu señal de datos o Wi-Fi y volvé a intentarlo.</p><button onclick="location.reload()">Reintentar</button></div></body></html>',
            { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          );
        }
        return new Response('', { status: 503 });
      })
    )
  );
});
