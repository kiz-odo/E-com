import Script from 'next/script';

export function StructuredData({ type }: { type: string }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': type,
    name: 'Veggie E-Commerce'
  };

  return (
    <Script
      id="structured-data"
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
