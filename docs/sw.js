// Red primero sin caché HTTP (Pages guarda 10 min y mezclaba versiones), caché si no hay conexión. Subir versión si cambia la lista.
const CACHE = 'bam-v19';
const ARCHIVOS = ['./', 'index.html', 'app.js', 'logic.js', 'ia.js', 'acerca.js', 'manifest.json', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'bam-estado').map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (new URL(e.request.url).origin !== location.origin) return; // clima: siempre a la red
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
// Recordatorio: el push llega vacío y el texto se arma aquí con lo que falta hoy.
self.addEventListener('push', e => e.waitUntil((async () => {
  const r = await (await caches.open('bam-estado')).match('estado'), d = r && await r.json();
  const hoy = d?.f === new Date().toLocaleDateString('sv');
  const body = !hoy ? 'Aún no registras nada hoy. Parte por una meta pequeña 💪'
    : d.ok ? (d.faltan.length ? `Meta cumplida ✅ Si quieres el día redondo: ${d.faltan.join(' · ')}` : '¡Día completo! 🔥')
    : `Te faltan ${d.faltan.length}: ${d.faltan.join(' · ')}`;
  await self.registration.showNotification('BaM', { body, icon: 'icon-180.png', tag: 'bam-diario' });
})()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(c => c[0] ? c[0].focus() : self.clients.openWindow('./')));
});
