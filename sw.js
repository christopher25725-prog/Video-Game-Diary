// Video Game Diary service worker: works offline, updates itself.
const SHELL = 'vgd-shell-791e94d9cb';
const IMAGES = 'vgd-images-v1';
const EXTERNAL = 'vgd-external-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('vgd-shell-') && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function networkFirst(req) {
  const cache = await caches.open(SHELL);
  try {
    const res = await fetch(req, { cache: 'no-store' });
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (e) {
    return (await cache.match(req)) || (await cache.match('./index.html')) || Response.error();
  }
}
async function cacheFirst(req, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html')) return e.respondWith(networkFirst(req));
    if (/\/(images|avatars|icons)\//.test(url.pathname)) return e.respondWith(cacheFirst(req, IMAGES));
    return e.respondWith(networkFirst(req));
  }
  // Supabase data and login always go to the network.
  if (url.hostname.endsWith('supabase.co') && !url.pathname.includes('/storage/v1/object/public/')) return;
  // The sync library, store covers and review photos: keep a copy for offline use.
  if (url.hostname === 'cdn.jsdelivr.net' || req.destination === 'image') return e.respondWith(cacheFirst(req, EXTERNAL).catch(() => fetch(req)));
});
