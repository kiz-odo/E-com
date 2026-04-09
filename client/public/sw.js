/**
 * Service Worker for offline support.
 * Caches critical assets and API responses for offline viewing.
 * 
 * Strategy:
 * - Static assets: Cache-first (long-lived)
 * - API responses: Network-first with cache fallback
 * - Images: Cache-first with network fallback
 * - Navigation: Network-first with offline page fallback
 */

const CACHE_NAME = 'veggie-v1';
const STATIC_CACHE = 'veggie-static-v1';
const API_CACHE = 'veggie-api-v1';
const IMAGE_CACHE = 'veggie-images-v1';

// Assets to pre-cache on install
const PRECACHE_ASSETS = [
    '/',
    '/offline',
    '/icons/icon-192x192.png',
    '/icons/icon-512x512.png',
];

// API routes to cache for offline access
const CACHEABLE_API_ROUTES = [
    '/api/products',
    '/api/categories',
    '/api/combos',
    '/api/recipes',
];

// Install — pre-cache essential assets
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(STATIC_CACHE).then((cache) => {
            return cache.addAll(PRECACHE_ASSETS).catch((err) => {
                console.warn('SW: Pre-cache failed for some assets:', err);
            });
        })
    );
    self.skipWaiting();
});

// Activate — clean old caches
self.addEventListener('activate', (event) => {
    const validCaches = [CACHE_NAME, STATIC_CACHE, API_CACHE, IMAGE_CACHE];
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames
                    .filter((name) => !validCaches.includes(name))
                    .map((name) => caches.delete(name))
            );
        })
    );
    self.clients.claim();
});

// Fetch — routing strategy
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // Skip non-GET requests
    if (request.method !== 'GET') return;

    // Skip Chrome extensions and other non-http(s) requests
    if (!url.protocol.startsWith('http')) return;

    // API requests — Network first, cache fallback
    if (url.pathname.startsWith('/api/')) {
        if (CACHEABLE_API_ROUTES.some(route => url.pathname.startsWith(route))) {
            event.respondWith(networkFirstWithCache(request, API_CACHE));
        }
        return;
    }

    // Image requests — Cache first, network fallback
    if (request.destination === 'image' || url.pathname.match(/\.(png|jpg|jpeg|gif|webp|svg|ico)$/)) {
        event.respondWith(cacheFirstWithNetwork(request, IMAGE_CACHE));
        return;
    }

    // Static assets (JS, CSS, fonts) — Cache first
    if (request.destination === 'script' || request.destination === 'style' || request.destination === 'font') {
        event.respondWith(cacheFirstWithNetwork(request, STATIC_CACHE));
        return;
    }

    // Navigation — Network first with offline fallback
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    // Cache successful navigations
                    const clone = response.clone();
                    caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone));
                    return response;
                })
                .catch(() => {
                    return caches.match(request).then((cached) => {
                        return cached || caches.match('/offline');
                    });
                })
        );
        return;
    }
});

// ─── Caching Strategies ──────────────────────────────────────────────

async function networkFirstWithCache(request, cacheName) {
    try {
        const response = await fetch(request);
        if (response.ok) {
            const cache = await caches.open(cacheName);
            cache.put(request, response.clone());
        }
        return response;
    } catch {
        const cached = await caches.match(request);
        if (cached) return cached;
        return new Response(JSON.stringify({
            success: false,
            message: 'You are offline. Please check your internet connection.',
        }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}

async function cacheFirstWithNetwork(request, cacheName) {
    const cached = await caches.match(request);
    if (cached) return cached;

    try {
        const response = await fetch(request);
        if (response.ok) {
            const cache = await caches.open(cacheName);
            cache.put(request, response.clone());
        }
        return response;
    } catch {
        return new Response('', { status: 503, statusText: 'Offline' });
    }
}

// ─── Background Sync (for offline orders) ─────────────────────────────
self.addEventListener('sync', (event) => {
    if (event.tag === 'sync-orders') {
        event.waitUntil(syncPendingOrders());
    }
});

async function syncPendingOrders() {
    // TODO: Implement sync for orders placed while offline
    // Read from IndexedDB, send to server, remove from local store
    console.log('SW: Syncing pending orders...');
}

// ─── Push Notifications ────────────────────────────────────────────────
self.addEventListener('push', (event) => {
    if (!event.data) return;

    const data = event.data.json();
    const options = {
        body: data.body || data.message_en || 'New notification',
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-72x72.png',
        vibrate: [100, 50, 100],
        data: { url: data.url || '/' },
        actions: [
            { action: 'open', title: 'Open' },
            { action: 'dismiss', title: 'Dismiss' },
        ],
    };

    event.waitUntil(
        self.registration.showNotification(data.title || 'Veggie 🥬', options)
    );
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    if (event.action === 'dismiss') return;

    event.waitUntil(
        self.clients.openWindow(event.notification.data.url || '/')
    );
});
