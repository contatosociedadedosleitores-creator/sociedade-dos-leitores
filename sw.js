/* Service worker: guarda o app para abrir sem internet e guarda capas e fontes já vistas. */
const V = 'sociedade-v2', MEDIA = 'sociedade-media';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'app.css', 'store.js', 'art.js', 'quotes.js', 'ai.js', 'books.js', 'studio.js', 'conselho.js', 'app.js', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== MEDIA).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // app: rede primeiro para receber atualizações, cache quando off-line
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); return res; }).catch(() => caches.match(r).then(m => m || caches.match('index.html'))));
    return;
  }
  if (/fonts\.(googleapis|gstatic)\.com|covers\.openlibrary\.org|books\.google|googleusercontent/.test(u.host)) {
    // fontes e capas: cache primeiro
    e.respondWith(caches.open(MEDIA).then(c => c.match(r).then(m => m || fetch(r).then(res => { c.put(r, res.clone()); return res; }))));
  }
});
