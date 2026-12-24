// Brain funziona anche offline: i file dell'app (e la libreria Supabase) restano in cache.
// Prima la rete (così gli aggiornamenti arrivano subito), poi la cache se sei senza connessione.
// Le chiamate al database non passano mai di qui: i dati offline stanno nel localStorage dell'app.
const CACHE = 'brain-v1';
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const mine = url.origin === location.origin && url.pathname.startsWith(new URL('./', location.href).pathname);
  const lib = url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!mine && !lib) return;
  e.respondWith(fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: mine }).then((r) => r || caches.match('./index.html', { ignoreSearch: true }))));
});
