"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Eye, Search, Star, Trash2 } from "lucide-react";
import { deleteAdminReview, getAdminReviews } from "@/lib/admin.js";
import {
  ADMIN_PANEL_CLASS,
  AdminErrorState,
  AdminPagination,
  AdminStateCard,
  AdminTableSkeleton,
  ConfirmDialog,
  DetailRow,
  UserAvatar,
  formatAdminDate,
  formatAdminDateTime,
} from "@/components/admin/admin-shared.jsx";
import { Button } from "@/components/ui/button.jsx";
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.jsx";
import { Input } from "@/components/ui/input.jsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.jsx";

function StarRating({ rating }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          className={`size-3.5 ${
            index < Number(rating || 0)
              ? "fill-warning text-warning"
              : "text-muted-foreground/40"
          }`}
        />
      ))}
    </span>
  );
}

export function ReviewsManager() {
  const [reviews, setReviews] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [rating, setRating] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selected, setSelected] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminReviews({
        ...(query ? { q: query } : {}),
        ...(rating === "all" ? {} : { rating }),
        sort,
        page,
        limit: 10,
      });
      setReviews(data?.reviews || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      setError(err.message || "Unable to load reviews.");
    } finally {
      setLoading(false);
    }
  }, [page, query, rating, sort]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteAdminReview(deleting.id);
      toast.success("Review removed.");
      setDeleting(null);
      if (selected?.id === deleting.id) setSelected(null);
      await load();
    } catch (err) {
      toast.error(err.message || "Unable to delete review.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className={ADMIN_PANEL_CLASS}>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Star className="size-5 text-primary" /> Review Management
          </CardTitle>
          <CardDescription>
            Monitor marketplace feedback and remove abusive or fraudulent reviews.
          </CardDescription>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              aria-label="Search reviews"
              placeholder="Search reviewer, listing or text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Select value={rating} onValueChange={(value) => { setRating(value); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-32" aria-label="Filter by rating">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All ratings</SelectItem>
              {[5, 4, 3, 2, 1].map((value) => (
                <SelectItem key={value} value={String(value)}>{value} stars</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={(value) => { setSort(value); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-36" aria-label="Sort reviews">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="oldest">Oldest</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent>
        {loading ? (
          <AdminTableSkeleton columns={5} />
        ) : error ? (
          <AdminErrorState message={error} onRetry={() => void load()} />
        ) : reviews.length === 0 ? (
          <AdminStateCard title="No reviews found" description="No reviews match the current filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Reviewer</th>
                  <th className="py-2 pr-4 font-medium">Listing</th>
                  <th className="py-2 pr-4 font-medium">Rating</th>
                  <th className="py-2 pr-4 font-medium">Review</th>
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {reviews.map((review) => (
                  <tr key={review.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <UserAvatar
                          name={review.reviewer?.name}
                          src={review.reviewer?.profileImage}
                          className="size-8"
                        />
                        <span className="font-medium">{review.reviewer?.name || "Buyer"}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        {review.listing?.image ? (
                          <img
                            src={review.listing.image}
                            alt={review.listing.title}
                            className="size-9 shrink-0 rounded object-cover"
                          />
                        ) : null}
                        <span className="max-w-48 truncate">{review.listing?.title || "Listing"}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <StarRating rating={review.rating} />
                    </td>
                    <td className="max-w-xs py-3 pr-4 text-muted-foreground">
                      <span className="line-clamp-2">{review.comment || "—"}</span>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{formatAdminDate(review.createdAt)}</td>
                    <td className="py-3">
                      <div className="flex justify-end gap-1.5">
                        <Button variant="outline" size="xs" onClick={() => setSelected(review)}>
                          <Eye className="size-3.5" /> Details
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          aria-label="Delete review"
                          onClick={() => setDeleting(review)}
                        >
                          <Trash2 className="size-3.5 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <AdminPagination pagination={pagination} onPageChange={setPage} />
      </CardContent>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Review details</DialogTitle>
            <DialogDescription>Buyer feedback for a completed marketplace order.</DialogDescription>
          </DialogHeader>
          {selected ? (
            <div className="space-y-3">
              <DetailRow label="Reviewer">
                <span className="inline-flex items-center gap-2">
                  <UserAvatar name={selected.reviewer?.name} src={selected.reviewer?.profileImage} className="size-6" />
                  {selected.reviewer?.name}
                </span>
              </DetailRow>
              <DetailRow label="Listing">{selected.listing?.title}</DetailRow>
              <DetailRow label="Seller">{selected.sellerName}</DetailRow>
              <DetailRow label="Rating"><StarRating rating={selected.rating} /></DetailRow>
              <DetailRow label="Comment">{selected.comment || "—"}</DetailRow>
              <DetailRow label="Order ID"><span className="font-mono text-xs">{selected.orderId}</span></DetailRow>
              <DetailRow label="Posted">{formatAdminDateTime(selected.createdAt)}</DetailRow>
              <div className="flex justify-end border-t pt-3">
                <Button variant="destructive" size="sm" onClick={() => setDeleting(selected)}>
                  <Trash2 className="size-4" /> Remove review
                </Button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !busy && !open && setDeleting(null)}
        title="Remove this review?"
        description={
          deleting
            ? `This will permanently delete the ${deleting.rating}-star review by "${deleting.reviewer?.name}" for "${deleting.listing?.title}".`
            : undefined
        }
        confirmLabel="Delete review"
        destructive
        onConfirm={handleDelete}
        pending={busy}
      />
    </Card>
  );
}
