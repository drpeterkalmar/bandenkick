// Service-Worker: offline spielbar, Cache-Busting über Inhalts-Hash (tools/update_sw.py)
const VERSION = '__VERSION__';
const CACHE = 'bandenkick-' + VERSION;
const ASSETS = [
  './',
  __ASSETS__
];
// Peter 22.12.: am iPhone blieb 0.18.0 hängen. addAll lud alle Dateien in einem Stück; ging die App vorher zu, begann alles von vorne.
// Jetzt Datei für Datei: schon Geladenes und Unverändertes aus der alten Version bleibt (Prüfsumme), nur der Rest kommt übers Netz.
const HASH = __HASHES__;
const summe = async (r) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()))].slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join('');
async function hole(neu, alte, u) {
  for (const c of [neu, ...alte]) {
    const r = await c.match(u);
    if (r && await summe(r) === HASH[u]) { if (c !== neu) await neu.put(u, r); return; }
  }
  let r = await fetch(new Request(u, { cache: 'reload' }));
  if (r.ok && await summe(r) !== HASH[u]) r = await fetch(new Request(u + '?h=' + HASH[u], { cache: 'reload' })); // Zwischenspeicher bei GitHub noch alt
  if (!r.ok) throw new Error(u + ' ' + r.status);
  await neu.put(u, r);
}
async function laden() {
  const neu = await caches.open(CACHE);
  const alte = await Promise.all((await caches.keys()).filter((k) => k.startsWith('bandenkick-') && k !== CACHE).map((k) => caches.open(k)));
  const rest = ASSETS.slice();
  await Promise.all(Array.from({ length: 6 }, async () => { while (rest.length) await hole(neu, alte, rest.shift()); }));
}
self.addEventListener('install', (e) => { e.waitUntil(laden().then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('bandenkick-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('index.html', { cacheName: CACHE }).then((r) => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { cacheName: CACHE, ignoreSearch: true }).then((r) => r || fetch(req).then((res) => {
    if (res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); }
    return res;
  })));
});
