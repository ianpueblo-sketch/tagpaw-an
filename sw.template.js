// Lets TagPaw-an open without a signal. It keeps only the site's own files and the font.
// Supabase data (reports, contacts, applications) and map tiles are never stored here.
// The build fills in the version and the empty list below (vite.config.js).
const CACHE = 'tagpaw-__VERSION__';
const FILES = [];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('tagpaw-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

async function page(req) {
  const cache = await caches.open(CACHE);
  const net = fetch(req).then((r) => { if (r.ok) cache.put('./', r.clone()); return r; });
  net.catch(() => {});
  const saved = await cache.match('./');
  if (!saved) return net;
  // On a very weak signal, open the saved page instead of waiting
  const slow = new Promise((ok) => setTimeout(() => ok(saved), 4000));
  return Promise.race([net.catch(() => saved), slow]);
}
async function file(req) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(req);
  if (saved) return saved;
  const r = await fetch(req);
  if (r.ok) cache.put(req, r.clone());
  return r;
}
self.addEventListener('fetch', (e) => {
  const { request: q } = e, u = new URL(q.url);
  if (q.method !== 'GET') return;
  if (q.mode === 'navigate') { if (u.href.split(/[?#]/)[0] === self.registration.scope) e.respondWith(page(q)); return; }
  if (u.origin === self.location.origin || u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com') e.respondWith(file(q));
});
