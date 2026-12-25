"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Heart, ImageOff, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";
import { formatPrice } from "@/lib/listings.js";
import { getWishlist, removeWishlistItem } from "@/lib/wishlist.js";

function WishlistImage({ src, title }) {
  const [failed, setFailed] = useState(false);
  return <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">{src && !failed ? <img src={src} alt={title} className="h-full w-full object-cover" onError={() => setFailed(true)} /> : <ImageOff className="size-5 text-muted-foreground" />}</div>;
}

export function WishlistPanel() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState(null);
  const [error, setError] = useState(null);
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try { setListings(await getWishlist()); }
    catch (err) { setError(err.message || "Unable to load your wishlist."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const remove = async (id) => {
    setRemoving(id);
    try {
      await removeWishlistItem(id);
      setListings((current) => current.filter((item) => String(item.id || item._id) !== String(id)));
      toast.success("Removed from wishlist.");
    } catch (err) { toast.error(err.message || "Unable to update wishlist."); }
    finally { setRemoving(null); }
  };

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2"><Heart className="size-5" />Wishlist</CardTitle><CardDescription>Listings you saved for later.</CardDescription></CardHeader>
      <CardContent className="space-y-3">
        {loading ? <Skeleton className="h-20 w-full" /> : error ? <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4 text-sm"><span className="flex items-center gap-2 text-destructive"><AlertCircle className="size-4" />{error}</span><Button variant="outline" size="sm" onClick={load}><RefreshCw className="size-4" />Retry</Button></div> : listings.length === 0 ? <p className="text-sm text-muted-foreground">Your wishlist is empty. Save an approved listing to find it here.</p> : (
          <div className="space-y-2">{listings.map((item) => {
            const id = item.id || item._id;
            const available = item.status === "approved";
            return <div key={id} className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex min-w-0 items-center gap-3"><WishlistImage src={item.images?.[0]} title={item.title} /><div className="min-w-0"><div className="flex flex-wrap items-center gap-2">{available ? <Link href={`/listings/${id}`} className="truncate font-medium hover:underline">{item.title}</Link> : <span className="truncate font-medium">{item.title}</span>}{available ? null : <Badge variant="outline">Unavailable</Badge>}</div><p className="text-sm text-muted-foreground">{formatPrice(item.price)}</p></div></div><Button variant="outline" size="sm" disabled={removing === id} onClick={() => void remove(id)}><Trash2 className="size-4" />Remove</Button></div>;
          })}</div>
        )}
      </CardContent>
    </Card>
  );
}
