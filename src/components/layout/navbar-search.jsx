"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ImageOff, Search, X } from "lucide-react";
import { formatPrice, getListings } from "@/lib/listings.js";
import { Button } from "@/components/ui/button.jsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";
import { cn } from "@/lib/utils.js";

export function NavbarSearch({ enableShortcut = false, onBeforeOpen }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!enableShortcut) return;
    const onKeyDown = (event) => {
      const target = event.target;
      const typing =
        target instanceof HTMLElement &&
        (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable);
      if (((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") ||
          (event.key === "/" && !typing)) {
        event.preventDefault();
        onBeforeOpen?.();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enableShortcut, onBeforeOpen]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getListings(
        debounced ? { q: debounced, limit: 6, sort: "newest" } : { limit: 5, sort: "views" }
      );
      setResults(data?.listings || []);
    } catch (err) {
      setError(err.message || "Unable to search listings.");
    } finally {
      setLoading(false);
    }
  }, [debounced]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  const openSearch = () => {
    onBeforeOpen?.();
    setOpen(true);
  };

  const goToResults = () => {
    const href = debounced
      ? `/listings?q=${encodeURIComponent(debounced)}`
      : "/listings";
    setOpen(false);
    router.push(href);
  };

  const goToListing = (id) => {
    setOpen(false);
    router.push(`/listings/${id}`);
  };

  return (
    <>
      <button
        type="button"
        onClick={openSearch}
        aria-label="Search listings"
        title="Search listings (Ctrl+K)"
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-md text-foreground/80 transition-colors",
          "hover:bg-accent-soft hover:text-accent-soft-foreground",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        )}
      >
        <Search className="size-5" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className="top-[10%] translate-y-0 gap-3 overflow-hidden p-0 sm:max-w-xl"
        >
          <DialogHeader className="sr-only">
            <DialogTitle>Search listings</DialogTitle>
            <DialogDescription>Search approved marketplace listings by keyword.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              goToResults();
            }}
            className="flex items-center gap-2 border-b px-4 py-3"
          >
            <Search className="size-5 shrink-0 text-muted-foreground" />
            <Input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setOpen(false);
              }}
              placeholder="Search listings by title or description..."
              aria-label="Search listings"
              className="h-9 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="rounded p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            ) : null}
            <Button type="submit" size="sm" className="shrink-0">
              Search
            </Button>
          </form>

          <div className="max-h-[60vh] overflow-y-auto px-2 pb-2">
            <p className="px-2 py-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              {debounced ? `Results for "${debounced}"` : "Popular listings"}
            </p>
            {loading ? (
              <div className="space-y-2 p-2" role="status" aria-label="Loading search results">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <Skeleton className="size-12 rounded-md" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-3 w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="px-3 py-6 text-center text-sm text-destructive">
                <p>{error}</p>
                <Button variant="outline" size="sm" className="mt-2" onClick={() => void load()}>
                  Try again
                </Button>
              </div>
            ) : results.length === 0 ? (
              <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                No listings found. Try another keyword.
              </p>
            ) : (
              <ul className="space-y-1">
                {results.map((listing) => (
                  <li key={listing.id}>
                    <button
                      type="button"
                      onClick={() => goToListing(listing.id)}
                      className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-accent-soft/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      {listing.images?.[0] ? (
                        <img
                          src={listing.images[0]}
                          alt={listing.title}
                          className="size-12 shrink-0 rounded-md object-cover"
                        />
                      ) : (
                        <span className="grid size-12 shrink-0 place-items-center rounded-md bg-muted">
                          <ImageOff className="size-4 text-muted-foreground" />
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{listing.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {listing.category?.name || "Listing"}
                          {listing.seller?.name ? ` · ${listing.seller.name}` : ""}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-semibold text-primary">
                        {formatPrice(listing.price)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t bg-muted/30 px-4 py-2.5">
            <span className="text-xs text-muted-foreground">Press Enter to browse all results</span>
            <Button variant="ghost" size="sm" onClick={goToResults}>
              View all results <ArrowRight className="size-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
