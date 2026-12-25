"use client";

import { useCallback, useEffect, useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Label } from "@/components/ui/label.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";
import { Textarea } from "@/components/ui/textarea.jsx";
import { createBuyerOrderReview, getBuyerOrderReview } from "@/lib/reviews.js";

function Stars({ rating }) {
  return <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
    {Array.from({ length: 5 }, (_, index) => <Star key={index} className={`size-4 ${index < rating ? "fill-amber-400 text-amber-500" : "text-muted-foreground"}`} />)}
  </span>;
}

export function OrderReviewForm({ orderId }) {
  const [state, setState] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try { setState(await getBuyerOrderReview(orderId)); }
    catch (err) { setError(err.message || "Unable to load review status."); }
    finally { setLoading(false); }
  }, [orderId]);

  useEffect(() => { void load(); }, [load]);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const review = await createBuyerOrderReview(orderId, { rating, comment });
      setState({ eligible: false, review });
      toast.success("Your review was submitted.");
    } catch (err) {
      setError(err.message || "Unable to submit your review.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Card><CardContent className="pt-6"><Skeleton className="h-28 w-full" /></CardContent></Card>;
  if (state?.review) return (
    <Card>
      <CardHeader><CardTitle>Your review</CardTitle><CardDescription>Submitted {new Date(state.review.createdAt).toLocaleDateString()}</CardDescription></CardHeader>
      <CardContent className="space-y-2"><div className="flex items-center gap-2"><Stars rating={state.review.rating} /><Badge variant="secondary">{state.review.rating}/5</Badge></div>{state.review.comment ? <p className="whitespace-pre-line text-sm text-muted-foreground">{state.review.comment}</p> : null}</CardContent>
    </Card>
  );
  if (error && !state) return <Card><CardHeader><CardTitle>Review status unavailable</CardTitle><CardDescription>{error}</CardDescription></CardHeader><CardContent><Button variant="outline" onClick={() => void load()}>Try again</Button></CardContent></Card>;
  if (!state?.eligible) return null;

  return (
    <Card>
      <CardHeader><CardTitle>Review this purchase</CardTitle><CardDescription>Share your experience after the order has been delivered.</CardDescription></CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={submit}>
          <div className="space-y-2">
            <Label>Your rating</Label>
            <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Rating from one to five stars">
              {[1, 2, 3, 4, 5].map((value) => <Button key={value} type="button" size="icon" variant="ghost" aria-checked={rating === value} role="radio" aria-label={`${value} stars`} onClick={() => setRating(value)}><Star className={`size-5 ${value <= rating ? "fill-amber-400 text-amber-500" : "text-muted-foreground"}`} /></Button>)}
            </div>
          </div>
          <div className="space-y-2"><Label htmlFor={`review-comment-${orderId}`}>Comment (optional)</Label><Textarea id={`review-comment-${orderId}`} value={comment} onChange={(event) => setComment(event.target.value)} maxLength={1000} placeholder="What should other buyers know?" /></div>
          {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
          <Button type="submit" disabled={submitting}>{submitting ? "Submitting…" : "Submit review"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}
