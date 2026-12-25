"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CircleCheck,
  ExternalLink,
  Eye,
  ImageOff,
  Loader2,
  MapPin,
  PackageOpen,
  Pencil,
  Plus,
  RefreshCw,
  Store,
  Tag,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { RoleGuard } from "@/components/auth/role-guard.jsx";
import { useSession } from "@/components/auth/session-provider.jsx";
import { ListingForm } from "@/components/listings/listing-form.jsx";
import { OrdersPanel } from "@/components/orders/orders-panel.jsx";
import {
  ListingPagination,
  ListingStateCard,
} from "@/components/listings/listing-grid.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
  DialogTrigger,
} from "@/components/ui/dialog.jsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";
import {
  CONDITION_LABELS,
  STATUS_META,
  deleteSellerListing,
  formatPrice,
  getCategories,
  getSellerListings,
} from "@/lib/listings.js";

const SELLER = ["seller"];

function SellerThumb({ src, alt }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <ImageOff className="size-5 text-muted-foreground" />
      )}
    </div>
  );
}

function SellerListingsManager() {
  const [listings, setListings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingListing, setEditingListing] = useState(null);
  const [deletingListing, setDeletingListing] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [listingsRes, categoriesRes] = await Promise.all([
        getSellerListings({
          status: statusFilter === "all" ? undefined : statusFilter,
          page,
          limit: 10,
        }),
        getCategories(),
      ]);
      setListings(listingsRes?.listings || []);
      setPagination(listingsRes?.pagination || null);
      setCategories(categoriesRes || []);
    } catch (err) {
      setError(err.message || "Unable to load your listings.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingListing(null);
    setFormOpen(true);
  };

  const openEdit = (listing) => {
    setEditingListing(listing);
    setFormOpen(true);
  };

  const handleSaved = () => {
    setFormOpen(false);
    setEditingListing(null);
    void loadData();
  };

  const handleDelete = async () => {
    if (!deletingListing) return;
    setDeleting(true);
    try {
      await deleteSellerListing(deletingListing.id || deletingListing._id);
      toast.success("Listing deleted.");
      setDeletingListing(null);
      void loadData();
    } catch (err) {
      toast.error(err.message || "Unable to delete listing.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Store className="size-5" /> My Listings
            </CardTitle>
            <CardDescription>
              Create, update, and track approval status of your products. New listings
              remain pending until approved by an admin.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-40" aria-label="Filter listings by status">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="pending">Pending review</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="sold">Sold</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="orange" onClick={openCreate}>
              <Plus className="size-4" />
              New listing
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Skeleton key={idx} className="h-28 w-full rounded-lg" />
              ))}
            </div>
          ) : error ? (
            <ListingStateCard
              icon={AlertCircle}
              tone="error"
              title="Unable to load listings"
              description={error}
              action={
                <Button variant="outline" onClick={loadData}>
                  <RefreshCw className="size-4" />
                  Try again
                </Button>
              }
            />
          ) : listings.length === 0 ? (
            <ListingStateCard
              icon={PackageOpen}
              title={
                statusFilter === "all"
                  ? "No listings yet"
                  : `No ${statusFilter} listings`
              }
              description={
                statusFilter === "all"
                  ? "Publish your first product to reach community buyers."
                  : "Try switching the status filter or create a new listing."
              }
              action={
                statusFilter === "all" ? (
                  <Button variant="orange" onClick={openCreate}>
                    <Plus className="size-4" />
                    Create listing
                  </Button>
                ) : (
                  <Button variant="outline" onClick={() => setStatusFilter("all")}>
                    Show all listings
                  </Button>
                )
              }
            />
          ) : (
            <div className="space-y-3">
              {listings.map((item) => {
                const id = item.id || item._id;
                const statusMeta = STATUS_META[item.status] || {
                  label: item.status,
                  variant: "secondary",
                };
                const activeReservation = item.availabilityStatus === "reserved";
                const isSold = item.status === "sold" && !activeReservation;
                const listingStatusMeta = isSold
                  ? STATUS_META.sold
                  : item.status === "sold" && activeReservation
                    ? STATUS_META.approved
                    : statusMeta;
                const thumb = item.images?.[0];

                return (
                  <div
                    key={id}
                    className="flex flex-col justify-between gap-4 rounded-lg border p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-4">
                      <SellerThumb src={thumb} alt={item.title} />

                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-col  items-start gap-2">
                          <h3 className="truncate font-semibold w-full">{item.title}</h3>
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={listingStatusMeta.variant}>{listingStatusMeta.label}</Badge>
                          <Badge variant="outline">
                            {CONDITION_LABELS[item.condition] || item.condition}
                            </Badge>
                            </div>
                        </div>

                        <p className="text-base font-bold text-primary">
                          {formatPrice(item.price)}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Tag className="size-3.5" />
                            {item.category?.name || "Uncategorized"}
                          </span>
                          {item.location ? (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="size-3.5" />
                              {item.location}
                            </span>
                          ) : null}
                          <span className="inline-flex items-center gap-1">
                            <Eye className="size-3.5" />
                            {item.views ?? 0} views
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                      {item.status === "approved" && !activeReservation ? (
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/listings/${id}`}>
                            <ExternalLink className="size-4" />
                            View
                          </Link>
                        </Button>
                      ) : null}
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={activeReservation}
                        title={activeReservation ? "Edit is disabled while checkout is pending." : undefined}
                        onClick={() => openEdit(item)}
                        className="w-full"
                      >
                        <Pencil className="size-4" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={activeReservation}
                        title={activeReservation ? "Delete is disabled while checkout is pending." : undefined}
                        className="text-destructive hover:text-destructive w-full"
                        onClick={() => setDeletingListing(item)}
                      >
                        <Trash2 className="size-4" />
                        Delete
                      </Button>
                    </div>
                  </div>
                );
              })}

              <ListingPagination pagination={pagination} onPageChange={setPage} />
            </div>
          )}
        </CardContent>
      </Card>

      <OrdersPanel role="seller" />

      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingListing(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editingListing ? "Edit Listing" : "Create New Listing"}
            </DialogTitle>
            <DialogDescription>
              {editingListing
                ? "Update your product details below."
                : "Fill in the item details. New listings stay pending until approved."}
            </DialogDescription>
          </DialogHeader>
          <ListingForm
            key={editingListing ? editingListing.id || editingListing._id : "new"}
            listing={editingListing}
            categories={categories}
            onSuccess={handleSaved}
            onCancel={() => {
              setFormOpen(false);
              setEditingListing(null);
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(deletingListing)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeletingListing(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete listing?</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete{" "}
              <span className="font-medium text-foreground">
                {deletingListing?.title}
              </span>
              ? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={deleting}
              onClick={() => setDeletingListing(null)}
            >
              Cancel
            </Button>
            <Button variant="destructive" disabled={deleting} onClick={handleDelete}>
              {deleting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete listing"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SellerContent() {
  const { user } = useSession();
  const approved = user.sellerStatus === "approved";

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Seller Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Manage your marketplace listings and seller profile.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={approved ? "default" : "secondary"} className="capitalize">
            {approved ? "Approved seller" : user.sellerStatus || "Pending"}
          </Badge>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/seller/profile">
              <UserRound className="size-4" /> Seller profile
            </Link>
          </Button>
          {!approved && (
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  Why approval?
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Verification in progress</DialogTitle>
                  <DialogDescription>
                    An admin reviews every seller application. You can sign in now,
                    but listing management unlocks once your application is approved.
                  </DialogDescription>
                </DialogHeader>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      {approved ? (
        <SellerListingsManager />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CircleCheck className="size-5" /> Application under review
            </CardTitle>
            <CardDescription>
              Your seller application is pending admin approval. Listing tools unlock
              after approval.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button variant="outline" asChild>
              <Link href="/">Back to home</Link>
            </Button>
          </CardFooter>
        </Card>
      )}
    </main>
  );
}

export default function SellerDashboard() {
  return (
    <RoleGuard allow={SELLER}>
      <SellerContent />
    </RoleGuard>
  );
}
