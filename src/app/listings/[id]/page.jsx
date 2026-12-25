"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Eye,
  Heart,
  ImageOff,
  MapPin,
  RefreshCw,
  Tag,
  User,
} from "lucide-react";
import { useSession } from "@/components/auth/session-provider.jsx";
import { ListingStateCard } from "@/components/listings/listing-grid.jsx";
import { ListingReviews } from "@/components/listings/listing-reviews.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import { Label } from "@/components/ui/label.jsx";
import { Textarea } from "@/components/ui/textarea.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";
import { CONDITION_LABELS, formatPrice, getListingById } from "@/lib/listings.js";
import { isBuyerRole } from "@/lib/dashboard-routing.js";
import { createCheckoutOrder } from "@/lib/orders.js";
import { addWishlistItem, getWishlist, removeWishlistItem } from "@/lib/wishlist.js";

export default function ListingDetailsPage() {
  const { id } = useParams();
  const { user, status: sessionStatus } = useSession();
  const [listing, setListing] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [failedImages, setFailedImages] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [shippingAddress, setShippingAddress] = useState("");
  const [checkoutError, setCheckoutError] = useState(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [wishlistError, setWishlistError] = useState(null);

  const loadListing = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    setFailedImages({});
    setActiveImage(0);

    try {
      const data = await getListingById(id);
      setListing(data);
    } catch (err) {
      setError(err.message || "Unable to load listing.");
      setListing(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadListing();
  }, [loadListing]);

  useEffect(() => {
    if (sessionStatus !== "authenticated" || !isBuyerRole(user?.role) || !id) {
      setWishlisted(false);
      setWishlistError(null);
      return;
    }
    getWishlist()
      .then((items) => setWishlisted(items.some((item) => String(item.id || item._id) === String(id))))
      .catch((err) => setWishlistError(err.message || "Unable to load wishlist state."));
  }, [id, sessionStatus, user]);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
        <Skeleton className="h-9 w-36" />
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <Skeleton className="aspect-[4/3] w-full rounded-xl" />
            <div className="flex gap-2">
              <Skeleton className="size-16 rounded-md" />
              <Skeleton className="size-16 rounded-md" />
            </div>
          </div>
          <div className="space-y-4 lg:col-span-5">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-10 w-1/3" />
            <Skeleton className="h-32 w-full rounded-xl" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !listing) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <ListingStateCard
          icon={AlertCircle}
          tone="error"
          title="Listing not available"
          description={
            error || "This listing could not be found or is awaiting admin approval."
          }
          action={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" asChild>
                <Link href="/listings">
                  <ArrowLeft className="size-4" />
                  Back to listings
                </Link>
              </Button>
              {error ? (
                <Button onClick={loadListing}>
                  <RefreshCw className="size-4" />
                  Retry
                </Button>
              ) : null}
            </div>
          }
        />
      </main>
    );
  }

  const images = Array.isArray(listing.images) ? listing.images : [];
  const currentUrl = images[activeImage];
  const currentFailed = Boolean(failedImages[activeImage]);
  const ownListing = user && String(user._id || user.id) === String(listing.seller?.id);

  const startCheckout = async (event) => {
    event.preventDefault();
    setCheckingOut(true);
    setCheckoutError(null);
    try {
      const result = await createCheckoutOrder({ listingId: id, shippingAddress });
      window.location.assign(result.checkoutUrl);
    } catch (err) {
      setCheckoutError(err.message || "Unable to start checkout.");
      if (err.status === 409) void loadListing();
      setCheckingOut(false);
    }
  };

  const toggleWishlist = async () => {
    setWishlistBusy(true);
    setWishlistError(null);
    try {
      if (wishlisted) await removeWishlistItem(id);
      else await addWishlistItem(id);
      setWishlisted((current) => !current);
    } catch (err) {
      setWishlistError(err.message || "Unable to update wishlist.");
    } finally {
      setWishlistBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/listings">
            <ArrowLeft className="size-4" />
            Back to listings
          </Link>
        </Button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <Card className="overflow-hidden py-0">
            <div className="relative aspect-[4/3] w-full bg-muted">
              {currentUrl && !currentFailed ? (
                <img
                  src={currentUrl}
                  alt={listing.title}
                  className="h-full w-full object-cover"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [activeImage]: true }))
                  }
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
                  <ImageOff className="size-10 opacity-60" />
                  <span className="text-sm">No preview image available</span>
                </div>
              )}
              {sessionStatus === "authenticated" && isBuyerRole(user?.role) && !ownListing ? (
                <button
                  type="button"
                  onClick={() => void toggleWishlist()}
                  disabled={wishlistBusy}
                  aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
                  className="absolute bottom-3 right-3 flex size-10 items-center justify-center rounded-full bg-background/90 text-foreground shadow-md backdrop-blur transition hover:bg-background disabled:opacity-60"
                >
                  <Heart className={`size-5 ${wishlisted ? "fill-red-500 text-red-500" : ""}`} />
                </button>
              ) : null}
            </div>
          </Card>

          {images.length > 1 ? (
            <div className="flex flex-wrap gap-2">
              {images.map((url, index) => (
                <button
                  key={`${url}-${index}`}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={`relative size-16 overflow-hidden rounded-md border-2 transition ${
                    index === activeImage
                      ? "border-primary"
                      : "border-transparent opacity-75 hover:opacity-100"
                  }`}
                  aria-label={`View image ${index + 1}`}
                >
                  {!failedImages[index] ? (
                    <img
                      src={url}
                      alt={`${listing.title} thumbnail ${index + 1}`}
                      className="h-full w-full object-cover"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [index]: true }))
                      }
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-muted">
                      <ImageOff className="size-4 text-muted-foreground" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="space-y-5 lg:col-span-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">
                {CONDITION_LABELS[listing.condition] || listing.condition}
              </Badge>
              {listing.category?.id ? (
                <Link href="/listings">
                  <Badge variant="outline" className="gap-1 hover:bg-accent-soft">
                    <Tag className="size-3" />
                    {listing.category.name || "Category"}
                  </Badge>
                </Link>
              ) : null}
              {listing.isFeatured ? <Badge>Featured</Badge> : null}
              {listing.availabilityStatus === "reserved" ? (
                <Badge variant="secondary">Reserved · awaiting payment</Badge>
              ) : listing.status === "sold" ? <Badge variant="outline">Sold</Badge> : null}
            </div>

            <h1 className="text-3xl font-bold tracking-tight">{listing.title}</h1>
            <p className="text-3xl font-bold text-brand-ink">
              {formatPrice(listing.price)}
            </p>
          </div>

          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            {listing.location ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" />
                {listing.location}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <Eye className="size-4" />
              {listing.views ?? 0} views
            </span>
            {listing.createdAt ? (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-4" />
                {new Date(listing.createdAt).toLocaleDateString()}
              </span>
            ) : null}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {listing.description || "No additional description provided by the seller."}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="size-4" /> Seller Information
              </CardTitle>
              <CardDescription>
                {listing.seller?.name || "Verified Community Seller"}
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Listed by a verified Bechedaw.com seller.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Secure checkout</CardTitle>
              <CardDescription>Stripe calculates and collects the listing price securely.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {sessionStatus === "loading" ? <Skeleton className="h-10 w-full" /> : listing.status !== "approved" ? (
                <p className="text-sm text-muted-foreground">This listing has been sold and is no longer available to purchase.</p>
              ) : isBuyerRole(user?.role) && !ownListing ? (
                <Button variant="orange" className="w-full" onClick={() => setCheckoutOpen(true)}>Buy now · {formatPrice(listing.price)}</Button>
              ) : listing.availabilityStatus === "reserved" ? (
                <p className="text-sm text-muted-foreground">This listing is reserved while another buyer completes payment.</p>
              ) : !user ? (
                <Button className="w-full" asChild><Link href={`/login?redirect=/listings/${id}`}>Sign in to buy</Link></Button>
              ) : ownListing ? (
                <p className="text-sm text-muted-foreground">You cannot purchase your own listing.</p>
              ) : (
                <p className="text-sm text-muted-foreground">Purchases are available to buyer accounts.</p>
              )}
              {sessionStatus !== "loading" && isBuyerRole(user?.role) && (listing.status === "approved" || wishlisted) ? <Button className="w-full" variant="outline" disabled={wishlistBusy} onClick={() => void toggleWishlist()}><Heart className={`size-4 ${wishlisted ? "fill-current" : ""}`} />{wishlistBusy ? "Updating wishlist…" : wishlisted ? "Remove from wishlist" : "Add to wishlist"}</Button> : null}
              {wishlistError ? <p role="alert" className="text-sm text-destructive">{wishlistError}</p> : null}
            </CardContent>
          </Card>
        </div>
      </div>

      <ListingReviews listingId={id} />

      <Dialog open={checkoutOpen} onOpenChange={(open) => { setCheckoutOpen(open); if (!open) setCheckoutError(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Shipping details</DialogTitle>
            <DialogDescription>Review the item and enter the address for delivery. The server will use the current listing price.</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={startCheckout}>
            <div className="space-y-2">
              <Label htmlFor="shipping-address">Shipping address</Label>
              <Textarea id="shipping-address" value={shippingAddress} onChange={(event) => setShippingAddress(event.target.value)} minLength={10} maxLength={500} required placeholder="House, street, area, city and postal code" />
            </div>
            {checkoutError ? <p role="alert" className="text-sm text-destructive">{checkoutError}</p> : null}
            <DialogFooter>
              <Button type="button" variant="outline" disabled={checkingOut} onClick={() => setCheckoutOpen(false)}>Back</Button>
              <Button type="submit" disabled={checkingOut || shippingAddress.trim().length < 10}>{checkingOut ? "Opening Stripe…" : `Continue to payment · ${formatPrice(listing.price)}`}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
