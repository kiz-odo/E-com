import type { MetadataRoute } from 'next'

/**
 * Web App Manifest for PWA support.
 * Enables "Add to Home Screen" on mobile devices.
 * Critical for Sri Lanka market where mobile usage is primary.
 */
export default function manifest(): MetadataRoute.Manifest {
    return {
        name: 'Veggie - Fresh Vegetables & Fruits',
        short_name: 'Veggie',
        description: 'Order fresh vegetables, fruits, and spices online. Farm-fresh produce delivered to your doorstep in Sri Lanka.',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#3a8a4f',
        orientation: 'portrait-primary',
        categories: ['food', 'shopping', 'lifestyle'],
        lang: 'en',
        dir: 'ltr',
        icons: [
            {
                src: '/icon-192.png',
                sizes: '192x192',
                type: 'image/png',
                purpose: 'any',
            },
            {
                src: '/icon-512.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'maskable',
            },
        ],
        screenshots: [
            {
                src: '/screenshots/home.png',
                sizes: '1280x720',
                type: 'image/png',
                form_factor: 'wide',
            },
            {
                src: '/screenshots/home-mobile.png',
                sizes: '750x1334',
                type: 'image/png',
                form_factor: 'narrow',
            },
        ],
    }
}
