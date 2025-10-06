// This is a basic service worker
// You can expand it to include caching strategies, push notifications, etc.

const CACHE_NAME = 'giocaconamici-cache-v1';
const urlsToCache = [
  '/',
  '/home',
  '/styles/globals.css',
  // Add other important assets here
  // Be careful not to cache everything, especially dynamic API routes
];

self.addEventListener('install', event => {
  // Perform install steps
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache');
        // This is a basic caching strategy. For a real app, you'd want something more robust.
        // For now, we are keeping it simple.
        // return cache.addAll(urlsToCache);
        return Promise.resolve();
      })
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Cache hit - return response
        if (response) {
          return response;
        }
        return fetch(event.request);
      }
    )
  );
});

self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});
