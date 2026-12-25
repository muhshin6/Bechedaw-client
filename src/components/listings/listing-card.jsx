"use client";

import Link from "next/link";
import { useState, useCallback, useEffect } from "react";
import { Eye, Heart, ImageOff, MapPin, Tag } from "lucide-react";
import { useSession } from "@/components/auth/session-provider.jsx";
import { isBuyerRole } from "@/lib/dashboard-routing.js";
import { addWishlistItem, removeWishlistItem } from "@/lib/wishlist.js";
import { Badge } from "@/components/ui/badge.jsx";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import { CONDITION_LABELS, formatPrice, getListingSaleStatus } from "@/lib/listings.js";

export function ListingCard({ listing, wishlisted: initialWishlisted = false }) {
  const id = listing.id || listing._id;
  const firstImage = listing.images?.[0];
  const saleStatus = getListingSaleStatus(listing);
  const [imgFailed, setImgFailed] = useState(false);
  const { user, status: sessionStatus } = useSession();
  const [wishlisted, setWishlisted] = useState(initialWishlisted);
  const [wishlistBusy, setWishlistBusy] = useState(false);

  const isBuyer = sessionStatus === "authenticated" && isBuyerRole(user?.role);

  useEffect(() => {
    if (isBuyer) setWishlisted(initialWishlisted);
    else setWishlisted(false);
  }, [isBuyer, initialWishlisted]);

  const handleWishlistClick = useCallback(
    async (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (!isBuyer || wishlistBusy) return;
      setWishlistBusy(true);
      try {
        if (wishlisted) {
          await removeWishlistItem(id);
          setWishlisted(false);
        } else {
          await addWishlistItem(id);
          setWishlisted(true);
        }
      } catch {
        // Silently fail; user can retry
      } finally {
        setWishlistBusy(false);
      }
    },
    [isBuyer, wishlistBusy, wishlisted, id]
  );

  return (
    <Link href={`/listings/${id}`} className="group block h-full">
      <Card className="flex h-full flex-col overflow-hidden pt-0 transition-shadow hover:shadow-md">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
          {firstImage && !imgFailed ? (
            <img
              src={firstImage}
              alt={listing.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-muted-foreground">
              <ImageOff className="size-7 opacity-60" />
              <span className="text-xs">No image</span>
            </div>
          )}

          <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
            {listing.isFeatured ? <Badge>Featured</Badge> : null}
          </div>
          <div className="absolute top-2.5 right-2.5 flex flex-wrap gap-1.5">
            <Badge variant="secondary" className="bg-background/90 backdrop-blur-xs">
              {CONDITION_LABELS[listing.condition] || listing.condition}
            </Badge>
          </div>
          {saleStatus ? (
            <div className="absolute bottom-2.5 left-2.5 flex flex-wrap gap-1.5">
              <Badge
                variant={saleStatus.label === "Available" ? "secondary" : saleStatus.variant}
                className="bg-background/90 backdrop-blur-xs"
              >
                {saleStatus.label}
              </Badge>
            </div>
          ) : null}
          {isBuyer ? (
            <button
              type="button"
              onClick={handleWishlistClick}
              disabled={wishlistBusy}
              aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
              title={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
              className="absolute bottom-2.5 right-2.5 flex size-9 items-center justify-center rounded-full bg-background/95 text-foreground shadow-md backdrop-blur transition hover:bg-background disabled:opacity-60"
            >
              <Heart className={`size-5 ${wishlisted ? "fill-destructive text-destructive" : ""}`} />
            </button>
          ) : null}
        </div>

        <CardHeader className="gap-1.5 pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="line-clamp-1 text-base group-hover:underline">
              {listing.title}
            </CardTitle>
          </div>
          <p className="text-lg font-bold tracking-tight text-foreground">
            {formatPrice(listing.price)}
          </p>
        </CardHeader>

        <CardContent className="flex-1 pb-2">
          {listing.description ? (
            <p className="line-clamp-2 text-sm text-muted-foreground">
              {listing.description}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground/70 italic">
              No description provided.
            </p>
          )}
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 truncate">
            <Tag className="size-3.5 shrink-0" />
            <span className="truncate">{listing.category?.name || "Uncategorized"}</span>
          </span>
          <div className="flex items-center gap-3">
            {listing.location ? (
              <span className="inline-flex items-center gap-1 truncate">
                <MapPin className="size-3.5 shrink-0" />
                <span className="max-w-24 truncate">{listing.location}</span>
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1">
              <Eye className="size-3.5 shrink-0" />
              {listing.views ?? 0}
            </span>
          </div>
        </CardFooter>
      </Card>
    </Link>
  );
}
