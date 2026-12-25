"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import {
  ListingGrid,
  ListingGridSkeleton,
  ListingPagination,
} from "@/components/listings/listing-grid.jsx";
import { useSession } from "@/components/auth/session-provider.jsx";
import { isBuyerRole } from "@/lib/dashboard-routing.js";
import { getWishlist } from "@/lib/wishlist.js";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent } from "@/components/ui/card.jsx";
import { Input } from "@/components/ui/input.jsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.jsx";
import {
  CONDITION_OPTIONS,
  SORT_OPTIONS,
  buildQueryString,
  getCategories,
  getListings,
} from "@/lib/listings.js";

function BrowseListingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, status: sessionStatus } = useSession();

  const [wishlistedIds, setWishlistedIds] = useState(null);

  const applied = {
    q: searchParams.get("q") || "",
    categoryId: searchParams.get("categoryId") || "",
    condition: searchParams.get("condition") || "",
    location: searchParams.get("location") || "",
    minPrice: searchParams.get("minPrice") || "",
    maxPrice: searchParams.get("maxPrice") || "",
    sort: searchParams.get("sort") || "newest",
    page: Number(searchParams.get("page") || "1") || 1,
  };

  const [draft, setDraft] = useState({
    q: applied.q,
    location: applied.location,
    minPrice: applied.minPrice,
    maxPrice: applied.maxPrice,
  });

  const [categories, setCategories] = useState([]);
  const [listings, setListings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setDraft({
      q: applied.q,
      location: applied.location,
      minPrice: applied.minPrice,
      maxPrice: applied.maxPrice,
    });
  }, [applied.q, applied.location, applied.minPrice, applied.maxPrice]);

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (sessionStatus !== "authenticated" || !isBuyerRole(user?.role)) {
      setWishlistedIds(null);
      return;
    }
    getWishlist()
      .then((items) => {
        const ids = new Set((items || []).map((item) => String(item.id || item._id)));
        setWishlistedIds(ids);
      })
      .catch(() => {});
  }, [sessionStatus, user?.role]);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getListings({
        q: applied.q,
        categoryId: applied.categoryId,
        condition: applied.condition,
        location: applied.location,
        minPrice: applied.minPrice,
        maxPrice: applied.maxPrice,
        sort: applied.sort,
        page: applied.page,
        limit: 12,
      });
      setListings(data?.listings || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      setError(err.message || "Unable to fetch listings.");
    } finally {
      setLoading(false);
    }
  }, [
    applied.q,
    applied.categoryId,
    applied.condition,
    applied.location,
    applied.minPrice,
    applied.maxPrice,
    applied.sort,
    applied.page,
  ]);

  useEffect(() => {
    void fetchListings();
  }, [fetchListings]);

  const pushFilters = (next) => {
    const merged = {
      q: next.q ?? applied.q,
      categoryId: next.categoryId ?? applied.categoryId,
      condition: next.condition ?? applied.condition,
      location: next.location ?? applied.location,
      minPrice: next.minPrice ?? applied.minPrice,
      maxPrice: next.maxPrice ?? applied.maxPrice,
      sort: next.sort ?? applied.sort,
      page: next.page ?? 1,
    };

    if (merged.sort === "newest") delete merged.sort;
    if (merged.page === 1) delete merged.page;

    router.replace(`/listings${buildQueryString(merged)}`);
  };

  const handleApply = (event) => {
    event.preventDefault();
    pushFilters({
      q: draft.q.trim(),
      location: draft.location.trim(),
      minPrice: draft.minPrice,
      maxPrice: draft.maxPrice,
      page: 1,
    });
  };

  const handleReset = () => {
    setDraft({ q: "", location: "", minPrice: "", maxPrice: "" });
    router.replace("/listings");
  };

  const hasFilters = Boolean(
    applied.q ||
      applied.categoryId ||
      applied.condition ||
      applied.location ||
      applied.minPrice ||
      applied.maxPrice ||
      applied.sort !== "newest"
  );

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Browse Listings</h1>
          <p className="text-sm text-muted-foreground">
            Browse approved products and sold listings. Filter by keyword, category, condition, location, and price.
          </p>
        </div>
        {pagination ? (
          <p className="text-sm text-muted-foreground">
            {pagination.total} {pagination.total === 1 ? "result" : "results"}
          </p>
        ) : null}
      </div>

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleApply} className="space-y-4">
            <div className="grid gap-3 md:grid-cols-12">
              <div className="relative md:col-span-5">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={draft.q}
                  onChange={(e) => setDraft((prev) => ({ ...prev, q: e.target.value }))}
                  placeholder="Search title or description..."
                  className="pl-9"
                  aria-label="Search listings"
                />
              </div>

              <div className="md:col-span-3">
                <Select
                  value={applied.categoryId || "all"}
                  onValueChange={(value) =>
                    pushFilters({ categoryId: value === "all" ? "" : value, page: 1 })
                  }
                >
                  <SelectTrigger className="w-full" aria-label="Filter by category">
                    <SelectValue placeholder="All categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All categories</SelectItem>
                    {categories.map((category) => {
                      const catId = category.id || String(category._id);
                      return (
                        <SelectItem key={catId} value={catId}>
                          {category.name}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-2">
                <Select
                  value={applied.condition || "all"}
                  onValueChange={(value) =>
                    pushFilters({ condition: value === "all" ? "" : value, page: 1 })
                  }
                >
                  <SelectTrigger className="w-full" aria-label="Filter by condition">
                    <SelectValue placeholder="Condition" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All conditions</SelectItem>
                    {CONDITION_OPTIONS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-2">
                <Select
                  value={applied.sort}
                  onValueChange={(value) => pushFilters({ sort: value, page: 1 })}
                >
                  <SelectTrigger className="w-full" aria-label="Sort listings">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    {SORT_OPTIONS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-12">
              <div className="md:col-span-4">
                <Input
                  value={draft.location}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, location: e.target.value }))
                  }
                  placeholder="Location (e.g. Dhaka)"
                  aria-label="Filter by location"
                />
              </div>
              <div className="md:col-span-2">
                <Input
                  type="number"
                  min="0"
                  value={draft.minPrice}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, minPrice: e.target.value }))
                  }
                  placeholder="Min price"
                  aria-label="Minimum price"
                />
              </div>
              <div className="md:col-span-2">
                <Input
                  type="number"
                  min="0"
                  value={draft.maxPrice}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, maxPrice: e.target.value }))
                  }
                  placeholder="Max price"
                  aria-label="Maximum price"
                />
              </div>
              <div className="flex flex-wrap gap-2 sm:col-span-2 md:col-span-4 md:justify-end">
                <Button type="submit">
                  <SlidersHorizontal className="size-4" />
                  Apply filters
                </Button>
                {hasFilters ? (
                  <Button type="button" variant="outline" onClick={handleReset}>
                    <RotateCcw className="size-4" />
                    Reset
                  </Button>
                ) : null}
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      <ListingGrid
        listings={listings}
        loading={loading}
        error={error}
        onRetry={fetchListings}
        emptyTitle="No matching listings"
        emptyDescription="Try clearing some filters or searching for a different keyword."
        emptyAction={
          hasFilters ? (
            <Button variant="outline" onClick={handleReset}>
              Clear all filters
            </Button>
          ) : null
        }
        wishlistedIds={wishlistedIds}
      />

      {!loading && !error ? (
        <ListingPagination
          pagination={pagination}
          onPageChange={(nextPage) => pushFilters({ page: nextPage })}
        />
      ) : null}
    </main>
  );
}

export default function BrowseListingsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <ListingGridSkeleton />
        </main>
      }
    >
      <BrowseListingsContent />
    </Suspense>
  );
}
