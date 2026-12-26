// Network-only service worker: no health data, API responses, or pages are cached.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const legacyCaches = await caches.keys();
    await Promise.all(legacyCaches.filter(name => name === 'api-cache' || name === 'image-cache' || name.startsWith('workbox-precache')).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
