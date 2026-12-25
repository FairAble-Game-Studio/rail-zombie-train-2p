// network-first with instant cache fallback: online players always get the newest build on the first load,
// and offline play still works from the cache.
const CACHE = 'fairable-rail-zombie-train-2p-v1';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('fairable-rail-zombie-train-2p-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    try {
      const r = await fetch(e.request.mode === 'navigate' ? new Request(self.registration.scope, { cache: 'no-cache' }) : e.request, { cache: 'no-cache' });
      if (r && r.ok) { const cp = r.clone(); e.waitUntil(c.put(key, cp).catch(() => {})); }
      if (r && (r.ok || r.type === 'opaqueredirect')) return r;
      const hit = await c.match(key, { ignoreSearch: true });
      return hit || r;
    } catch (err) {
      const hit = (await c.match(key, { ignoreSearch: true })) || (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? await c.match('./index.html') : null);
      if (hit) return hit;
      throw err;
    }
  }));
});
