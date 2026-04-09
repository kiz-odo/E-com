'use client';

import { Product } from '@/app/types';

/**
 * JSON-LD Structured Data Components for SEO.
 * Generates schema.org markup for rich search results.
 */

interface OrganizationSchemaProps {
    name?: string;
    url?: string;
    logo?: string;
}

export function OrganizationSchema({
    name = 'Veggie - Fresh Vegetables & Fruits',
    url = 'https://veggie.lk',
    logo = 'https://veggie.lk/icons/icon-512x512.png',
}: OrganizationSchemaProps) {
    const schema = {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name,
        url,
        logo,
        sameAs: [],
        contactPoint: {
            '@type': 'ContactPoint',
            telephone: '+94-11-2345678',
            contactType: 'customer service',
            areaServed: 'LK',
            availableLanguage: ['English', 'Sinhala'],
        },
        address: {
            '@type': 'PostalAddress',
            addressLocality: 'Colombo',
            addressCountry: 'LK',
        },
    };

    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
    );
}

interface ProductSchemaProps {
    product: Product;
    url: string;
}

export function ProductSchema({ product, url }: ProductSchemaProps) {
    const schema = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name_en,
        description: product.description_en || '',
        image: product.images?.[0] || '',
        url,
        sku: product.id,
        brand: {
            '@type': 'Brand',
            name: 'Veggie Fresh',
        },
        offers: {
            '@type': 'Offer',
            price: product.basePrice,
            priceCurrency: 'LKR',
            availability: product.stock > 0
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
            seller: {
                '@type': 'Organization',
                name: 'Veggie',
            },
        },
        category: product.categoryId,
    };

    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
    );
}

interface BreadcrumbSchemaProps {
    items: { name: string; url: string }[];
}

export function BreadcrumbSchema({ items }: BreadcrumbSchemaProps) {
    const schema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            item: item.url,
        })),
    };

    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
    );
}

export function LocalBusinessSchema() {
    const schema = {
        '@context': 'https://schema.org',
        '@type': 'GroceryStore',
        name: 'Veggie - Fresh Vegetables & Fruits',
        description: 'Online vegetable and fruit delivery in Sri Lanka',
        url: 'https://veggie.lk',
        telephone: '+94-11-2345678',
        address: {
            '@type': 'PostalAddress',
            streetAddress: 'Colombo',
            addressLocality: 'Colombo',
            addressCountry: 'LK',
        },
        geo: {
            '@type': 'GeoCoordinates',
            latitude: 6.9271,
            longitude: 79.8612,
        },
        openingHours: 'Mo-Su 06:00-22:00',
        priceRange: 'LKR',
        servesCuisine: 'Fresh Produce',
        areaServed: {
            '@type': 'City',
            name: 'Colombo',
        },
        hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: 'Fresh Vegetables & Fruits',
        },
    };

    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
    );
}

interface FAQSchemaProps {
    items: { question: string; answer: string }[];
}

export function FAQSchema({ items }: FAQSchemaProps) {
    const schema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: items.map(item => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
            },
        })),
    };

    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
    );
}
