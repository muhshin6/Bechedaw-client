"use client";

import { useCallback, useEffect, useState } from "react";
import { MessageSquareText, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge.jsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";
import { getListingReviews } from "@/lib/reviews.js";

function StarRating({ rating }) {
  return <span className="inline-flex items-center gap-1"><Star className="size-4 fill-amber-400 text-amber-500" /><span className="font-medium">{rating ?? "—"}</span></span>;
}

export function ListingReviews({ listingId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try { setData(await getListingReviews(listingId)); }
    catch (err) { setError(err.message || "Unable to load reviews."); }
    finally { setLoading(false); }
  }, [listingId]);

  useEffect(() => { void load(); }, [load]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><MessageSquareText className="size-5" />Reviews & ratings</CardTitle>
        <CardDescription>Ratings come from buyers with delivered, paid orders.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">This listing</p><div className="mt-1 flex items-center gap-2"><StarRating rating={data?.listingRating?.average} /><span className="text-xs text-muted-foreground">({data?.listingRating?.count || 0})</span></div></div>
          <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Seller</p><div className="mt-1 flex items-center gap-2"><StarRating rating={data?.sellerRating?.average} /><span className="text-xs text-muted-foreground">({data?.sellerRating?.count || 0})</span></div></div>
        </div>
        {loading ? <Skeleton className="h-24 w-full" /> : error ? <p role="alert" className="text-sm text-destructive">{error}</p> : data?.reviews?.length ? (
          <div className="divide-y rounded-lg border">
            {data.reviews.map((review) => <article key={review.id} className="space-y-2 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="font-medium">{review.reviewer?.name || "Buyer"}</span><Badge variant="secondary">{review.rating}/5</Badge></div><time className="text-xs text-muted-foreground">{new Date(review.createdAt).toLocaleDateString()}</time></div>{review.comment ? <p className="whitespace-pre-line text-sm text-muted-foreground">{review.comment}</p> : <p className="text-sm text-muted-foreground">No written comment.</p>}</article>)}
          </div>
        ) : <p className="text-sm text-muted-foreground">No reviews yet.</p>}
      </CardContent>
    </Card>
  );
}
