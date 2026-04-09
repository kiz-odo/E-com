import React, { Suspense } from 'react';
import HeroSection from '@/components/hero-section';
import CategorySection from '@/components/category-section';
import FeaturedProducts from '@/components/featured-products';
import AllProducts from '@/components/all-products';
import ComboDeals from '@/components/combo-deals';
import SubscriptionSection from '@/components/subscription-section';
import { RecentlyViewed } from '@/components/recently-viewed';
import { PageLoader } from '@/components/loading-skeletons';
import { StructuredData } from '@/components/structured-data';

export default function HomePage() {
  return (
    <>
      <StructuredData type="Organization" />
      <HeroSection />
      <Suspense fallback={<PageLoader />}>
        <CategorySection />
      </Suspense>
      <Suspense fallback={<PageLoader />}>
        <FeaturedProducts />
      </Suspense>
      <Suspense fallback={<PageLoader />}>
        <ComboDeals />
      </Suspense>
      <Suspense fallback={<PageLoader />}>
        <AllProducts />
      </Suspense>
      <Suspense fallback={<PageLoader />}>
        <SubscriptionSection />
      </Suspense>
      <Suspense fallback={<PageLoader />}>
        <RecentlyViewed />
      </Suspense>
    </>
  );
}
