"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUpRight, ShoppingBag } from "lucide-react";
import {
  FeaturedListingsSection,
  HowItWorksSection,
  PopularCategoriesSection,
  SellerCtaSection,
  TestimonialsSection,
  WhyChooseSection,
  getPopularCategories,
} from "@/components/home/homepage-sections.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import { getCategories, getCategoryListings, getListings } from "@/lib/listings.js";
import { getListingReviews } from "@/lib/reviews.js";
import { useParallax } from "@/lib/animations.js";

// Staggered fade-rise for the hero, played once on load (it is above the fold).
const heroReveal = (delay) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] },
});

export default function Home() {
  const [featuredListings, setFeaturedListings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryMeta, setCategoryMeta] = useState({});
  const [testimonials, setTestimonials] = useState([]);
  const [usingLatestFallback, setUsingLatestFallback] = useState(false);
  const [loadingListings, setLoadingListings] = useState(true);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [listingsError, setListingsError] = useState(null);
  const [loadingTestimonials, setLoadingTestimonials] = useState(true);

  const heroRef = useRef(null);
  const reduceMotion = useReducedMotion();
  // Gentle downward drift of the desktop hero visual as the section scrolls away.
  const heroVisualY = useParallax(heroRef, {
    range: reduceMotion ? [0, 0] : [0, 24],
    offset: ["start start", "end start"],
  });

  const loadHomeData = useCallback(async () => {
    setLoadingListings(true);
    setLoadingCategories(true);
    setListingsError(null);
    setLoadingTestimonials(true);
    setTestimonials([]);

    const [featuredResult, categoriesResult, recentResult] = await Promise.allSettled([
      getListings({ featured: true, limit: 8, sort: "newest" }),
      getCategories(),
      getListings({ limit: 8, sort: "newest" }),
    ]);

    const featured = featuredResult.status === "fulfilled"
      ? (featuredResult.value?.listings || []).filter(
        (listing) => listing.isFeatured && listing.status === "approved"
      )
      : [];
    const recent = recentResult.status === "fulfilled" ? recentResult.value?.listings || [] : [];
    const latestApproved = recent.filter((listing) => listing.status === "approved");
    const useLatestFallback = featured.length === 0 && latestApproved.length > 0;
    const homeListings = featured.length ? featured : latestApproved.slice(0, 8);

    setFeaturedListings(homeListings);
    setUsingLatestFallback(useLatestFallback);
    if (homeListings.length || (featuredResult.status === "fulfilled" && recentResult.status === "fulfilled")) {
      setListingsError(null);
    } else {
      setListingsError(
        featuredResult.reason?.message || recentResult.reason?.message || "Failed to load listings."
      );
    }
    setLoadingListings(false);

    if (categoriesResult.status === "fulfilled") {
      const allCategories = categoriesResult.value || [];
      const popular = getPopularCategories(allCategories);
      const metaResults = await Promise.allSettled(
        popular.map((category) =>
          getCategoryListings(category.id || String(category._id), { limit: 1 })
        )
      );
      const meta = {};
      popular.forEach((category, index) => {
        const result = metaResults[index];
        if (result.status !== "fulfilled") return;
        meta[category.id || String(category._id)] = {
          count: result.value?.pagination?.total ?? result.value?.listings?.length ?? 0,
          image: result.value?.listings?.[0]?.images?.[0] || "",
        };
      });
      setCategories(allCategories);
      setCategoryMeta(meta);
    } else {
      setCategories([]);
      setCategoryMeta({});
    }
    setLoadingCategories(false);

    const candidates = [...featured, ...recent]
      .filter((listing) => listing?.id || listing?._id)
      .filter((listing, index, all) =>
        all.findIndex((item) => String(item.id || item._id) === String(listing.id || listing._id)) === index
      )
      .slice(0, 8);

    const reviewResults = await Promise.allSettled(
      candidates.map((listing) => getListingReviews(listing.id || String(listing._id)))
    );
    const reviewItems = reviewResults.flatMap((result, index) => {
      if (result.status !== "fulfilled") return [];
      const listing = candidates[index];
      return (result.value?.reviews || [])
        .filter((review) => review.comment?.trim())
        .map((review) => ({ ...review, listingTitle: listing.title }));
    });
    reviewItems.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    setTestimonials(reviewItems.slice(0, 3));
    setLoadingTestimonials(false);
  }, []);

  useEffect(() => {
    void loadHomeData();
  }, [loadHomeData]);

  return (
    <main>
      <div className="mx-auto max-w-7xl space-y-12 px-4 pt-10 pb-12 sm:px-6 lg:px-8">
        <section
          aria-labelledby="hero-title"
          ref={heroRef}
          className="relative isolate min-h-[44rem] overflow-hidden rounded-[1.5rem] bg-brand-forest sm:min-h-[36rem] lg:min-h-[32rem]"
        >
          <motion.div className="absolute inset-0 hidden md:block" style={{ y: heroVisualY }}>
            <Image
              src="/images/hero-marketplace.jpg"
              alt=""
              fill
              priority
              sizes="(min-width: 768px) 100vw, 0px"
              className="object-cover object-[58%_center]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-brand-black via-brand-forest/95 via-45% to-brand-forest/10 to-85%" />
          </motion.div>
          <div className="absolute right-0 bottom-0 left-0 h-[42%] md:hidden">
            <Image
              src="/images/hero-marketplace.jpg"
              alt=""
              fill
              priority
              sizes="(max-width: 767px) 100vw, 0px"
              className="object-cover object-[72%_center]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-black via-brand-forest/80 via-35% to-transparent to-75%" />
          </div>

          <div className="relative z-10 flex min-h-[44rem] max-w-[42rem] flex-col justify-center px-5 pt-9 pb-64 sm:min-h-[36rem] sm:px-10 sm:py-12 sm:pb-12 lg:min-h-[32rem] lg:px-14">
            <motion.div {...heroReveal(0)} className="w-fit">
              <Badge className="mb-5 w-fit gap-2 rounded-full border-0 bg-brand-cream/95 px-3.5 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-brand-black uppercase shadow-sm hover:bg-brand-cream sm:text-[11px] font-bold">
                <ShoppingBag className="size-3.5 text-brand-orange" />
                Bangladesh&apos;s community marketplace
              </Badge>
            </motion.div>

            <motion.h1 {...heroReveal(0.1)} id="hero-title" className="text-3xl leading-[0.98] font-bold tracking-[-0.055em] text-brand-cream sm:text-3xl lg:text-5xl">
              Bangladesh's Trusted Community Marketplace
              <span className="mt-1 block text-brand-orange">Discover More. Spend Less. Live Better.</span>
            </motion.h1>
            <motion.p {...heroReveal(0.2)} className="mt-5 max-w-lg text-[15px] leading-7 text-brand-cream/80 sm:text-base sm:leading-7">
              Find great deals, uncover hidden gems, and give pre-loved items a new home. Buy and sell with your community, all in one place.
            </motion.p>

            <motion.div {...heroReveal(0.3)} className="mt-7 flex flex-wrap gap-3">
              <Button asChild variant="orange" size="lg" className="h-12 rounded-xl px-5 shadow-md shadow-brand-orange/25 hover:bg-brand-cream/90">
                <Link href="/register">
                  Start Selling
                  <ArrowUpRight className="size-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-12 rounded-xl border-brand-cream/30 bg-brand-cream/10 px-5 text-brand-cream hover:bg-brand-cream/20 hover:text-brand-orange">
                <Link href="/listings">
                  Explore Listings
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </motion.div>

            <motion.div {...heroReveal(0.4)} className="mt-8 flex items-center gap-3 text-xs font-medium text-brand-cream/70 sm:text-sm">
              <div aria-hidden="true" className="flex shrink-0 -space-x-2">
                <span className="flex size-8 items-center justify-center rounded-full border-2 border-brand-cream/30 bg-brand-cream/15 text-[10px] font-semibold text-brand-cream">B</span>
                <span className="flex size-8 items-center justify-center rounded-full border-2 border-brand-cream/30 bg-brand-orange text-[10px] font-semibold text-brand-black">C</span>
                <span className="flex size-8 items-center justify-center rounded-full border-2 border-brand-cream/30 bg-brand-taupe/40 text-[10px] font-semibold text-brand-cream">M</span>
              </div>
              <span>Good deals. Great people. Stronger communities.</span>
            </motion.div>
          </div>
        </section>

        <FeaturedListingsSection
          listings={featuredListings}
          loading={loadingListings}
          error={listingsError}
          usingLatestFallback={usingLatestFallback}
          onRetry={loadHomeData}
        />
      </div>

      <PopularCategoriesSection
        categories={categories}
        categoryMeta={categoryMeta}
        loading={loadingCategories}
      />
      <HowItWorksSection />

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
        <WhyChooseSection />
        <TestimonialsSection testimonials={testimonials} loading={loadingTestimonials} />
        <SellerCtaSection />
      </div>
    </main>
  );
}
