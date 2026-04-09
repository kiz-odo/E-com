'use client';

import { useEffect } from 'react';

/**
 * Service Worker Registration Component.
 * Registers the service worker for PWA and offline support.
 * Only registers in production to avoid dev caching issues.
 */
export function ServiceWorkerRegistration() {
    useEffect(() => {
        if (
            typeof window !== 'undefined' &&
            'serviceWorker' in navigator &&
            process.env.NODE_ENV === 'production'
        ) {
            navigator.serviceWorker
                .register('/sw.js')
                .then((registration) => {
                    console.log('SW: Registered with scope:', registration.scope);

                    // Check for updates periodically
                    setInterval(() => {
                        registration.update();
                    }, 60 * 60 * 1000); // Every hour
                })
                .catch((error) => {
                    console.warn('SW: Registration failed:', error);
                });
        }
    }, []);

    return null;
}

/**
 * Online/Offline status indicator.
 * Shows a banner when the user goes offline.
 */
export function OfflineIndicator() {
    useEffect(() => {
        const handleOnline = () => {
            const banner = document.getElementById('offline-banner');
            if (banner) banner.style.display = 'none';
        };

        const handleOffline = () => {
            let banner = document.getElementById('offline-banner');
            if (!banner) {
                banner = document.createElement('div');
                banner.id = 'offline-banner';
                banner.style.cssText = `
                    position: fixed; bottom: 0; left: 0; right: 0; z-index: 9999;
                    background: #ef4444; color: white; text-align: center;
                    padding: 0.75rem; font-size: 0.875rem; font-weight: 500;
                `;
                banner.textContent = '📡 You are offline. Some features may not be available.';
                document.body.appendChild(banner);
            }
            banner.style.display = 'block';
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        // Check initial state
        if (!navigator.onLine) handleOffline();

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    return null;
}
