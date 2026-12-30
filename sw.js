// Video Game Diary service worker: works offline, updates itself.
const SHELL = 'vgd-shell-aa8ae0acf4';
const IMAGES = 'vgd-images-v1';
const EXTERNAL = 'vgd-external-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('vgd-shell-') && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Newest version first. On a very slow connection the saved copy opens after 4 seconds;
// the download keeps going in the background and is used next time.
async function networkFirst(req, event) {
  const cache = await caches.open(SHELL);
  const saved = async () => (await cache.match(req)) || (req.mode === 'navigate' ? await cache.match('./index.html') : undefined);
  const fresh = fetch(req, { cache: 'no-store' }).then(async res => { if (res.ok) await cache.put(req, res.clone()); return res; });
  event.waitUntil(fresh.catch(() => {}));
  const slow = new Promise(resolve => setTimeout(async () => { const hit = await saved(); if (hit) resolve(hit); }, 4000));
  try { return await Promise.race([fresh, slow]); }
  catch (e) { return (await saved()) || Response.error(); }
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
    if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html')) return e.respondWith(networkFirst(req, e));
    if (/\/(images|thumbs|avatars|icons)\//.test(url.pathname)) return e.respondWith(cacheFirst(req, IMAGES));
    return e.respondWith(networkFirst(req, e));
  }
  // Supabase data and login always go to the network.
  if (url.hostname.endsWith('supabase.co') && !url.pathname.includes('/storage/v1/object/public/')) return;
  // The sync library, store covers and review photos: keep a copy for offline use.
  if (url.hostname === 'cdn.jsdelivr.net' || req.destination === 'image') return e.respondWith(cacheFirst(req, EXTERNAL).catch(() => fetch(req)));
});
