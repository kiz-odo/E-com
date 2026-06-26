'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Lightweight live-tracking map built on Leaflet + OpenStreetMap tiles.
 *
 * Leaflet is loaded from CDN on demand so we don't add a build dependency.
 * Renders a driver marker (and an optional destination marker) and keeps the
 * view centred as the driver location updates.
 */

type LatLng = { lat: number; lng: number };

interface LiveTrackingMapProps {
    driver: LatLng | null;
    destination?: LatLng | null;
    /** Height of the map container in pixels. */
    height?: number;
}

const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

// Default centre: Colombo, Sri Lanka — used until the first driver ping arrives.
const DEFAULT_CENTER: LatLng = { lat: 6.9271, lng: 79.8612 };

declare global {
    interface Window {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        L?: any;
    }
}

function loadLeaflet(): Promise<void> {
    return new Promise((resolve, reject) => {
        if (typeof window === 'undefined') {
            reject(new Error('No window'));
            return;
        }
        if (window.L) {
            resolve();
            return;
        }

        if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = LEAFLET_CSS;
            document.head.appendChild(link);
        }

        const existing = document.querySelector(`script[src="${LEAFLET_JS}"]`) as HTMLScriptElement | null;
        if (existing) {
            existing.addEventListener('load', () => resolve());
            existing.addEventListener('error', () => reject(new Error('Failed to load Leaflet')));
            return;
        }

        const script = document.createElement('script');
        script.src = LEAFLET_JS;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Failed to load Leaflet'));
        document.body.appendChild(script);
    });
}

export function LiveTrackingMap({ driver, destination, height = 320 }: LiveTrackingMapProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mapRef = useRef<any>(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const driverMarkerRef = useRef<any>(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const destMarkerRef = useRef<any>(null);
    const [error, setError] = useState(false);

    // Initialise the map once Leaflet is available.
    useEffect(() => {
        let cancelled = false;

        loadLeaflet()
            .then(() => {
                if (cancelled || !containerRef.current || mapRef.current) return;
                const L = window.L;
                const center = driver || destination || DEFAULT_CENTER;

                const map = L.map(containerRef.current).setView([center.lat, center.lng], 14);
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    maxZoom: 19,
                    attribution: '© OpenStreetMap contributors',
                }).addTo(map);
                mapRef.current = map;
            })
            .catch(() => {
                if (!cancelled) setError(true);
            });

        return () => {
            cancelled = true;
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
                driverMarkerRef.current = null;
                destMarkerRef.current = null;
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Update markers whenever positions change.
    useEffect(() => {
        const L = typeof window !== 'undefined' ? window.L : undefined;
        const map = mapRef.current;
        if (!L || !map) return;

        if (destination) {
            if (!destMarkerRef.current) {
                destMarkerRef.current = L.marker([destination.lat, destination.lng], {
                    title: 'Delivery address',
                }).addTo(map).bindPopup('Delivery address');
            } else {
                destMarkerRef.current.setLatLng([destination.lat, destination.lng]);
            }
        }

        if (driver) {
            if (!driverMarkerRef.current) {
                driverMarkerRef.current = L.marker([driver.lat, driver.lng], {
                    title: 'Driver',
                }).addTo(map).bindPopup('Your driver');
            } else {
                driverMarkerRef.current.setLatLng([driver.lat, driver.lng]);
            }
            map.panTo([driver.lat, driver.lng]);
        }
    }, [driver, destination]);

    if (error) {
        return (
            <div
                className="flex items-center justify-center rounded-lg bg-muted text-sm text-muted-foreground"
                style={{ height }}
            >
                Unable to load map
            </div>
        );
    }

    return <div ref={containerRef} style={{ height, width: '100%', borderRadius: 12, overflow: 'hidden', zIndex: 0 }} />;
}

export default LiveTrackingMap;
