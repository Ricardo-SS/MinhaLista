const CACHE_NAME = 'grocery-app-v1.4';
const ASSETS = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './icon.png',
    './manifest.json'
];

// Install Event - Cache Files
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('Opened cache');
                return cache.addAll(ASSETS);
            })
    );
});

// Activate Event - Clean old caches
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cache => {
                    if (cache !== CACHE_NAME) {
                        return caches.delete(cache);
                    }
                })
            );
        })
    );
});

// Fetch Event - Network First -> Cache Fallback (Safe Strategy for Dev)
// Or Cache First -> Network Fallback (Better for "Offline Mode")
// Let's use Stale-While-Revalidate or Cache-First for assets
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request)
            .then(response => {
                // Return cache hit or fetch network
                return response || fetch(event.request);
            })
    );
});
