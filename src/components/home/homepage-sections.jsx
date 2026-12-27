"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Bot,
  Car,
  CreditCard,
  FileCheck2,
  Home,
  ImageOff,
  Laptop,
  MapPin,
  PackageCheck,
  Search,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Sofa,
  Star,
  Tag,
  UserPlus,
} from "lucide-react";
import { useState } from "react";
import { useReducedMotion } from "motion/react";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";
import { CONDITION_LABELS, formatPrice } from "@/lib/listings.js";
import { fadeRise, imageReveal, staggerContainer, staggerItem } from "@/lib/animations.js";

// Shared section reveal built on fadeRise; trigger/threshold stay per section.
const sectionReveal = {
  variants: fadeRise,
  initial: "hidden",
  whileInView: "visible",
  viewport: { once: true, amount: 0.12 },
};

// TestimonialsSection can return null; its existing animation is left unchanged.
const revealProps = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.12 },
  transition: { duration: 0.45, ease: "easeOut" },
};

const featuredSkeletons = Array.from({ length: 4 }, (_, index) => index);

function SectionHeading({ eyebrow, title, description, action, align = "start", dark = false }) {
  const eyebrowClass = dark ? "text-brand-cream/60" : "text-muted-foreground";
  const titleClass = dark ? "text-brand-cream" : "text-brand-ink";
  const bodyClass = dark ? "text-brand-cream/70" : "text-muted-foreground";

  if (align === "center") {
    return (
      <div className="flex flex-col items-center space-y-2 text-center">
        <p className={`text-[11px] font-semibold tracking-[0.16em] uppercase ${eyebrowClass}`}>{eyebrow}</p>
        <h2 className={`text-[1.75rem] leading-tight font-bold tracking-[-0.03em] sm:text-[2.25rem] ${titleClass}`}>{title}</h2>
        {description ? <p className={`max-w-xl text-sm leading-6 sm:text-[15px] ${bodyClass}`}>{description}</p> : null}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl space-y-2">
        <p className={`text-[11px] font-semibold tracking-[0.16em] uppercase ${eyebrowClass}`}>{eyebrow}</p>
        <h2 className={`text-[1.75rem] leading-tight font-bold tracking-[-0.03em] sm:text-[2.25rem] ${titleClass}`}>{title}</h2>
        {description ? <p className={`text-sm leading-6 sm:text-[15px] ${bodyClass}`}>{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

function FeaturedListingCard({ listing }) {
  const [firstImage, ...restImages] = listing.images || [];
  const [imageFailed, setImageFailed] = useState(false);
  const id = listing.id || String(listing._id);

  return (
    <Card className="group flex h-full flex-col gap-0 overflow-hidden rounded-2xl border-brand-border-mint bg-card py-0 shadow-sm transition-shadow duration-300 hover:shadow-xl hover:shadow-brand-green/10">
      <motion.div className="relative aspect-[4/3] overflow-hidden bg-brand-green-softer" variants={imageReveal}>
        {firstImage && !imageFailed ? (
          <img
            src={firstImage}
            alt={listing.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <ImageOff className="size-8" />
            <span className="text-xs">Photo coming soon</span>
          </div>
        )}
        
        <Badge className="absolute top-3 left-3 border-0 bg-primary text-primary-foreground hover:bg-primary-hover">
          <BadgeCheck className="mr-1 size-3.5" /> {listing.isFeatured ? "Featured" : "Latest"}
        </Badge>
        <Badge variant="secondary" className="absolute top-3 right-3 bg-background/95 text-foreground shadow-sm">
          {CONDITION_LABELS[listing.condition] || listing.condition}
        </Badge>
      </motion.div>

      <CardHeader className="gap-2 px-4 pt-4 pb-2 sm:px-5">
        <CardTitle className="line-clamp-1 text-base text-brand-ink">{listing.title}</CardTitle>
        <p className="text-xl font-bold tracking-tight text-brand-ink">{formatPrice(listing.price)}</p>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4 px-4 pb-4 sm:px-5">
        <p className="line-clamp-2 min-h-10 text-sm leading-5 text-muted-foreground">
          {listing.description?.trim() || "A pre-loved find, ready for its next home."}
        </p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <Tag className="size-3.5 shrink-0 text-brand-green" />
            <span className="truncate">{listing.category?.name || "Marketplace find"}</span>
          </span>
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <MapPin className="size-3.5 shrink-0 text-brand-green" />
            <span className="truncate">{listing.location || "Community seller"}</span>
          </span>
        </div>
      </CardContent>

      <CardFooter className="border-t border-border px-4 pt-3 pb-4 sm:px-5">
        <Button asChild variant="outline" className="w-full rounded-xl border-brand-border-mint text-foreground hover:bg-brand-green-softer">
          <Link href={`/listings/${id}`}>
            View Details <ArrowRight className="size-4" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

export function FeaturedListingsSection({ listings, loading, error, usingLatestFallback, onRetry }) {
  return (
    <motion.section id="browse" className="scroll-mt-24 space-y-6" {...sectionReveal}>
      <SectionHeading
        eyebrow="Worth a closer look"
        title="Featured listings"
        description={
          usingLatestFallback
            ? "No listings are marked as featured yet, so here are the latest approved community finds."
            : "Good finds from verified community sellers, reviewed and ready for their next home."
        }
        action={
          <Button asChild variant="outline" className="rounded-xl border-brand-border-mint">
            <Link href="/listings">Explore all <ArrowRight className="size-4" /></Link>
          </Button>
        }
      />

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredSkeletons.map((index) => (
            <Card key={index} className="gap-0 overflow-hidden rounded-2xl py-0">
              <Skeleton className="aspect-[4/3] w-full rounded-none" />
              <CardHeader className="gap-2 px-4 pt-4 sm:px-5">
                <Skeleton className="h-5 w-4/5" />
                <Skeleton className="h-6 w-1/3" />
              </CardHeader>
              <CardContent className="space-y-2 px-4 pb-4 sm:px-5">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : error ? (
        <Card className="rounded-2xl border-border">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <p role="alert" className="text-sm text-muted-foreground">{error}</p>
            <Button type="button" variant="outline" onClick={onRetry}>Try again</Button>
          </CardContent>
        </Card>
      ) : listings.length ? (
        <motion.div
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.12 }}
        >
          {listings.map((listing) => (
            <motion.div key={listing.id || listing._id} variants={staggerItem} whileHover={{ y: -4 }}>
              <FeaturedListingCard listing={listing} />
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <Card className="rounded-2xl border-dashed border-brand-border-mint bg-brand-green-softer">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-brand-green-soft text-brand-green">
              <Search className="size-5" />
            </div>
            <div>
              <h3 className="font-semibold text-brand-ink">No approved listings yet</h3>
              <p className="mt-1 text-sm text-muted-foreground">Approved community listings will appear here as soon as sellers publish them.</p>
            </div>
            <Button asChild variant="outline" className="mt-1 rounded-xl">
              <Link href="/listings">Browse listings <ArrowRight className="size-4" /></Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </motion.section>
  );
}

const steps = [
  {
    title: "Create your account",
    description: "Join as a buyer or seller and set up your community profile.",
    icon: UserPlus,
  },
  {
    title: "List or browse",
    description: "Post a pre-loved item or find something useful near you.",
    icon: Search,
  },
  {
    title: "Complete a secure transaction",
    description: "Agree on the details and complete payment through a protected checkout.",
    icon: ShieldCheck,
  },
  {
    title: "Receive and review",
    description: "Get your item, then share an honest review with the community.",
    icon: PackageCheck,
  },
];

export function HowItWorksSection() {
  return (
    <motion.section className="bg-brand-forest py-14 sm:py-20" {...sectionReveal}>
      <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Simple from start to finish"
          title="How Bechedaw.com works"
          description="Four clear steps help good things find the right next owner."
          align="center"
          dark
        />
        <motion.div
          className="mx-auto grid max-w-6xl gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
        >
          {steps.map(({ title, description, icon: Icon }, index) => (
            <motion.article
              key={title}
              variants={staggerItem}
              whileHover={{ y: -3 }}
              className="flex flex-col items-center text-center"
            >
              <div className="relative">
                <div className="flex size-14 items-center justify-center rounded-[1.125rem] bg-brand-cream/10 text-brand-cream">
                  <Icon className="size-[22px] stroke-[1.75]" />
                </div>
                <span className="absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full bg-brand-orange text-brand-black text-[11px] font-bold shadow-sm">
                  {index + 1}
                </span>
              </div>
              <h3 className="mt-6 text-sm font-semibold text-brand-cream">{title}</h3>
              <p className="mt-2 max-w-[15rem] text-[13px] leading-6 text-brand-cream/70">{description}</p>
            </motion.article>
          ))}
        </motion.div>
      </div>
    </motion.section>
  );
}

const categoryOrder = ["electronics", "furniture", "home", "vehicle", "book", "fashion"];

const categoryIconFor = (name = "") => {
  const value = name.toLowerCase();
  if (value.includes("electronics")) return Laptop;
  if (value.includes("furniture") || value.includes("home")) return Sofa;
  if (value.includes("vehicle") || value.includes("car")) return Car;
  if (value.includes("book") || value.includes("media")) return BookOpen;
  if (value.includes("fashion") || value.includes("accessories")) return Shirt;
  return Home;
};

const categoryOrderFor = (name = "") => {
  const value = name.toLowerCase();
  const index = categoryOrder.findIndex((keyword) => value.includes(keyword));
  return index < 0 ? categoryOrder.length : index;
};

export const getPopularCategories = (categories = []) =>
  [...categories]
    .sort((a, b) => categoryOrderFor(a.name) - categoryOrderFor(b.name) || a.name.localeCompare(b.name))
    .slice(0, 8);

function CategoryThumbnail({ image, icon: Icon }) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <motion.span
      className="flex size-[72px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-green-soft text-brand-green"
      variants={imageReveal}
    >
      {image && !imageFailed ? (
        <img
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <Icon className="size-7 stroke-[1.6]" />
      )}
    </motion.span>
  );
}

export function PopularCategoriesSection({ categories, loading, categoryMeta = {} }) {
  const popular = getPopularCategories(categories);

  return (
    <motion.section id="categories" className="scroll-mt-24 bg-brand-green-softer py-12 sm:py-16" {...sectionReveal}>
      <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Find your kind of good"
          title="Popular categories"
          description="Browse community listings by the things you love."
          action={
            <Button asChild variant="ghost" className="h-9 gap-1.5 rounded-lg px-2 text-[15px] font-bold text-brand-ink hover:bg-transparent hover:text-brand-orange-hover">
              <Link href="/listings">
                Browse everything <ArrowRight className="size-4" />
              </Link>
            </Button>
          }
        />

        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 xl:grid-cols-8">
            {featuredSkeletons.map((index) => (
              <div key={index} className="flex flex-col items-center rounded-[1.25rem] bg-card px-3 py-4 shadow-brand-green/5">
                <Skeleton className="size-[72px] rounded-full" />
                <Skeleton className="mt-3 h-3.5 w-20" />
                <Skeleton className="mt-2 h-3 w-14" />
              </div>
            ))}
          </div>
        ) : popular.length ? (
          <motion.div
            className="grid grid-cols-2 gap-4 sm:grid-cols-4 xl:grid-cols-8"
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
          >
            {popular.map((category) => {
              const Icon = categoryIconFor(category.name);
              const id = category.id || String(category._id);
              const meta = categoryMeta[id] || {};
              const count = meta.count ?? 0;
              const image = meta.image || category.image;

              return (
                <motion.div key={id} variants={staggerItem} whileHover={{ y: -4 }}>
                  <Link
                    href={`/listings?categoryId=${encodeURIComponent(id)}`}
                    className="group flex h-full flex-col items-center rounded-[1.25rem] bg-card px-3 py-4 text-center shadow-brand-green/5 transition-shadow hover:shadow-brand-green/10"
                  >
                    <CategoryThumbnail image={image} icon={Icon} />
                    <span className="mt-3 line-clamp-1 text-[13px] font-semibold text-brand-ink">
                      {category.name}
                    </span>
                    <span className="mt-1 text-xs text-muted-foreground">
                      {count} {count === 1 ? "listing" : "listings"}
                    </span>
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        ) : (
          <Card className="rounded-2xl border-dashed">
            <CardContent className="py-7 text-center text-sm text-muted-foreground">Categories will appear here once they are published.</CardContent>
          </Card>
        )}
      </div>
    </motion.section>
  );
}

const benefits = [
  { title: "Verified sellers", description: "Seller applications are reviewed before they can list.", icon: ShieldCheck },
  { title: "Moderated listings", description: "New listings are checked to keep browsing safer.", icon: FileCheck2 },
  { title: "Secure payments", description: "Protected checkout keeps payment steps clear.", icon: CreditCard },
  { title: "Community reviews", description: "Buyer reviews share real experiences after delivery.", icon: Star },
  { title: "AI shopping assistant", description: "Get help finding a good match from real listings.", icon: Bot, href: "/assistant" },
];

export function WhyChooseSection() {
  return (
    <motion.section id="about" className="scroll-mt-24 space-y-6" {...sectionReveal}>
      <SectionHeading
        eyebrow="A better way to buy and sell"
        title="Why choose Bechedaw.com?"
        description="Thoughtful tools and community standards make second-hand shopping feel simple."
      />
      <motion.div
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
      >
        {benefits.map(({ title, description, icon: Icon, href }) => {
          const content = (
            <>
              <span className="flex size-11 items-center justify-center rounded-xl bg-brand-green-soft text-brand-green transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-4 font-semibold text-brand-ink">{title}</h3>
              <p className="mt-2 text-sm leading-5 text-muted-foreground">{description}</p>
              {href ? <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-ink">Try the assistant <ArrowRight className="size-3.5" /></span> : null}
            </>
          );

          return (
            <motion.div key={title} variants={staggerItem} whileHover={{ y: -4 }}>
              {href ? (
                <Link href={href} className="group block h-full rounded-2xl border border-brand-border-mint bg-card p-5 shadow-sm transition-shadow hover:shadow-lg hover:shadow-brand-green/5">{content}</Link>
              ) : (
                <article className="group h-full rounded-2xl border border-brand-border-mint bg-card p-5 shadow-sm transition-shadow hover:shadow-lg hover:shadow-brand-green/5">{content}</article>
              )}
            </motion.div>
          );
        })}
      </motion.div>
    </motion.section>
  );
}

export function TestimonialsSection({ testimonials, loading }) {
  if (!loading && testimonials.length === 0) return null;

  return (
    <motion.section className="space-y-6" {...revealProps}>
      <SectionHeading
        eyebrow="From the community"
        title="Good things, good experiences"
        description="Recent buyer reviews shared after a completed order."
      />
      {loading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {featuredSkeletons.slice(0, 3).map((index) => (
            <Card key={index} className="rounded-2xl">
              <CardContent className="space-y-3 p-5">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {testimonials.map((review, index) => (
            <motion.article
              key={review.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.35, delay: index * 0.06 }}
              className="flex h-full flex-col rounded-2xl border border-brand-border-mint bg-card p-5 shadow-sm"
            >
              <div role="img" className="flex items-center gap-1" aria-label={`${review.rating} out of 5 stars`}>
                {Array.from({ length: 5 }).map((_, star) => (
                  <Star key={star} className={`size-4 ${star < review.rating ? "fill-brand-orange text-brand-orange-active" : "text-muted"}`} />
                ))}
              </div>
              <p className="mt-4 line-clamp-5 flex-1 text-sm leading-6 text-foreground">&ldquo;{review.comment}&rdquo;</p>
              <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-green-soft text-sm font-semibold text-brand-green">
                    {(review.reviewer?.name || "B").charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-brand-ink">{review.reviewer?.name || "Buyer"}</p>
                    <p className="truncate text-xs text-muted-foreground">Bought {review.listingTitle}</p>
                  </div>
                </div>
                <Badge variant="secondary" className="shrink-0">Verified</Badge>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </motion.section>
  );
}

export function SellerCtaSection() {
  const reduceMotion = useReducedMotion();
  return (
    <motion.section id="contact" className="scroll-mt-24" {...sectionReveal}>
      <div className="relative isolate overflow-hidden rounded-[1.75rem] bg-brand-forest px-6 py-10 text-brand-cream sm:px-10 sm:py-12 lg:px-14">
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-16 -z-10 size-72 rounded-full bg-brand-cream/10 blur-2xl"
        />
        <div className="absolute -right-8 -bottom-16 -z-10 hidden rotate-[-12deg] text-brand-cream/10 sm:block">
          <ShoppingBag className="size-64" />
        </div>
        <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.16em] text-brand-forest-soft uppercase">Ready for a fresh start?</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Let your good things find a new home.</h2>
            <p className="mt-3 text-sm leading-6 text-brand-cream/80 sm:text-base">Create your seller account and connect with people looking for what you have.</p>
          </div>
          <motion.div whileHover={reduceMotion ? undefined : { scale: 1.03 }} whileTap={reduceMotion ? undefined : { scale: 0.98 }}>
            <Button asChild size="lg" className="h-12 shrink-0 rounded-xl bg-brand-cream px-5 font-semibold text-brand-forest hover:bg-brand-cream-hover">
              <Link href="/register">Start Selling <ArrowUpRight className="size-4" /></Link>
            </Button>
          </motion.div>
        </div>
      </div>
    </motion.section>
  );
}
