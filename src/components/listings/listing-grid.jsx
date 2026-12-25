"use client";

import { AlertCircle, ChevronLeft, ChevronRight, PackageOpen, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";
import { ListingCard } from "./listing-card.jsx";

export function ListingGridSkeleton({ count = 8 }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <Card key={index} className="overflow-hidden pt-0">
          <Skeleton className="aspect-[4/3] w-full rounded-none" />
          <CardHeader className="gap-2">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-6 w-1/3" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
          <CardFooter className="justify-between border-t pt-3">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-3.5 w-16" />
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}

export function ListingStateCard({
  icon: Icon = PackageOpen,
  title,
  description,
  action,
  tone = "default",
}) {
  return (
    <Card className="mx-auto max-w-lg text-center">
      <CardHeader className="items-center">
        <div
          className={
            tone === "error"
              ? "flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive"
              : "flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground"
          }
        >
          <Icon className="size-6" />
        </div>
        <CardTitle className="mt-2">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {action ? <CardFooter className="justify-center">{action}</CardFooter> : null}
    </Card>
  );
}

export function ListingPagination({ pagination, onPageChange }) {
  if (!pagination || pagination.pages <= 1) return null;

  const { page, pages, total } = pagination;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
      <p className="text-sm text-muted-foreground">
        Page {page} of {pages} ({total} {total === 1 ? "listing" : "listings"})
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="size-4" />
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}

export function ListingGrid({
  listings = [],
  loading = false,
  error = null,
  onRetry,
  emptyTitle = "No listings found",
  emptyDescription = "Try adjusting your search filters or check back soon.",
  emptyAction = null,
  wishlistedIds = null,
}) {
  if (loading) {
    return <ListingGridSkeleton />;
  }

  if (error) {
    return (
      <ListingStateCard
        icon={AlertCircle}
        tone="error"
        title="Unable to load listings"
        description={error}
        action={
          onRetry ? (
            <Button variant="outline" onClick={onRetry}>
              <RefreshCw className="size-4" />
              Try again
            </Button>
          ) : null
        }
      />
    );
  }

  if (!listings.length) {
    return (
      <ListingStateCard
        icon={PackageOpen}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {listings.map((listing) => (
        <ListingCard
          key={listing.id || listing._id}
          listing={listing}
          wishlisted={wishlistedIds ? wishlistedIds.has(String(listing.id || listing._id)) : false}
        />
      ))}
    </div>
  );
}
