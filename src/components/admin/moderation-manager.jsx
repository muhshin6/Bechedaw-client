"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  Eye,
  ImageOff,
  ListChecks,
  Star,
  Store,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  getAdminCategories,
  getAdminListing,
  getAdminListings,
  reviewAdminListing,
  setAdminListingFeatured,
  setAdminListingStatus,
} from "@/lib/admin.js";
import {
  LISTING_COLUMNS,
  LISTING_TRANSITIONS,
  groupByStatus,
  normalizeListingStatus,
} from "@/lib/admin-kanban.js";
import { CONDITION_LABELS, STATUS_META, formatPrice } from "@/lib/listings.js";
import { SellerDetailDialog } from "@/components/admin/seller-manager.jsx";
import {
  DetailRow,
  formatAdminDate,
} from "@/components/admin/admin-shared.jsx";
import {
  AdminKanbanBoard,
  KanbanToolbar,
} from "@/components/admin/kanban/index.js";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";

const canMove = (from, to) =>
  Boolean(LISTING_TRANSITIONS[normalizeListingStatus(from)]?.includes(to));

const confirmFor = (item, from, to) => {
  const normalized = normalizeListingStatus(from);
  if (to === "rejected") {
    return {
      title: normalized === "pending" ? "Reject listing?" : "Remove inappropriate listing?",
      description: `"${item.title}" will be rejected and hidden from public browse and search.`,
      confirmLabel: normalized === "pending" ? "Reject" : "Remove",
      destructive: true,
    };
  }
  if (normalized === "rejected" && to === "approved") {
    return {
      title: "Restore listing?",
      description: `"${item.title}" will become active and visible in public results.`,
      confirmLabel: "Restore",
    };
  }
  if (normalized === "rejected" && to === "pending") {
    return {
      title: "Return listing to review?",
      description: `"${item.title}" will move back to the pending review column.`,
      confirmLabel: "Return to review",
    };
  }
  return null;
};

function ListingImage({ src, alt, className = "size-14" }) {
  return src ? (
    <img src={src} alt={alt} className={`${className} shrink-0 rounded-md object-cover`} />
  ) : (
    <div className={`${className} flex shrink-0 items-center justify-center rounded-md bg-muted`}>
      <ImageOff className="size-4 text-muted-foreground" />
    </div>
  );
}

export function ListingsKanban() {
  const [groups, setGroups] = useState(null);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [status, setStatus] = useState("all");
  const [featured, setFeatured] = useState("all");
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [featureBusyId, setFeatureBusyId] = useState(null);

  const [detailId, setDetailId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [sellerId, setSellerId] = useState(null);

  useEffect(() => {
    getAdminCategories({ limit: 100 })
      .then((data) => setCategories(data?.categories || []))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminListings({
        limit: 100,
        ...(query ? { q: query } : {}),
        ...(categoryId === "all" ? {} : { categoryId }),
        ...(status === "all" ? {} : { status }),
        ...(featured === "all" ? {} : { featured }),
        sort,
      });
      setGroups(
        groupByStatus(data?.listings || [], LISTING_COLUMNS, (item) =>
          normalizeListingStatus(item.status)
        )
      );
    } catch (err) {
      setError(err.message || "Unable to load listings.");
    } finally {
      setLoading(false);
    }
  }, [categoryId, featured, query, sort, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const performMove = async (item, from, to) => {
    const success =
      normalizeListingStatus(from) === "pending"
        ? await reviewAdminListing(item.id, to)
        : await setAdminListingStatus(item.id, to);
    toast.success(
      to === "approved"
        ? "Listing approved and published."
        : to === "rejected"
          ? "Listing rejected and hidden."
          : "Listing returned to pending review."
    );
    if (detailId === item.id && success) setDetail(success);
    await load();
    return null;
  };

  const handleFeature = async (item) => {
    setFeatureBusyId(item.id);
    try {
      const updated = await setAdminListingFeatured(item.id, !item.isFeatured);
      toast.success(updated?.isFeatured ? "Listing featured." : "Listing unfeatured.");
      await load();
    } catch (err) {
      toast.error(err.message || "Unable to update featured status.");
    } finally {
      setFeatureBusyId(null);
    }
  };

  const openDetail = async (id) => {
    setDetailId(id);
    setDetail(null);
    setDetailLoading(true);
    try {
      setDetail(await getAdminListing(id));
    } catch (err) {
      toast.error(err.message || "Unable to load listing details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const visibleColumns =
    status === "all"
      ? LISTING_COLUMNS
      : LISTING_COLUMNS.filter(
          (column) => column.status === normalizeListingStatus(status)
        );

  const renderCard = (item, { move, from }) => {
    const normalized = normalizeListingStatus(from);

    return (
      <div className="space-y-2.5">
        <div className="flex gap-2.5">
          <ListingImage src={item.images?.[0]} alt={item.title} />
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="line-clamp-2 text-sm font-semibold leading-snug">{item.title}</p>
            <p className="text-sm font-bold text-primary">{formatPrice(item.price)}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={STATUS_META[item.status]?.variant || "outline"}>
            {STATUS_META[item.status]?.label || item.status}
          </Badge>
          {item.isFeatured ? (
            <Badge variant="warning" className="gap-1">
              <Star className="size-3 fill-current" /> Featured
            </Badge>
          ) : null}
        </div>
        <div className="space-y-0.5 text-xs text-muted-foreground">
          <p className="flex items-center gap-1 truncate">
            <Store className="size-3 shrink-0" />
            <span className="truncate">{item.seller?.name || "Unknown seller"}</span>
          </p>
          <p className="truncate">{item.category?.name || "Uncategorized"}</p>
          <p>{formatAdminDate(item.createdAt)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 border-t pt-2">
          <Button variant="outline" size="xs" onClick={() => void openDetail(item.id)}>
            <Eye className="size-3.5" /> Details
          </Button>
          {item.seller?.id ? (
            <Button variant="ghost" size="xs" onClick={() => setSellerId(item.seller.id)}>
              Seller
            </Button>
          ) : null}
          {normalized === "pending" ? (
            <>
              <Button variant="secondary" size="xs" onClick={() => move(item, "approved")}>
                <CheckCircle2 className="size-3.5 text-success" /> Approve
              </Button>
              <Button variant="ghost" size="xs" onClick={() => move(item, "rejected")}>
                <XCircle className="size-3.5 text-destructive" /> Reject
              </Button>
            </>
          ) : null}
          {normalized === "approved" ? (
            <>
              <Button
                variant="ghost"
                size="xs"
                disabled={featureBusyId === item.id}
                onClick={() => void handleFeature(item)}
              >
                <Star className={`size-3.5 ${item.isFeatured ? "fill-warning text-warning" : ""}`} />
                {item.isFeatured ? "Unfeature" : "Feature"}
              </Button>
              <Button variant="ghost" size="xs" onClick={() => move(item, "rejected")}>
                <Trash2 className="size-3.5 text-destructive" /> Remove
              </Button>
            </>
          ) : null}
          {normalized === "rejected" ? (
            <Button variant="outline" size="xs" onClick={() => move(item, "approved")}>
              <CheckCircle2 className="size-3.5" /> Restore
            </Button>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <>
      <AdminKanbanBoard
        columns={visibleColumns}
        groups={groups}
        onGroupsChange={setGroups}
        onMove={performMove}
        canTransition={canMove}
        confirmTransition={confirmFor}
        normalizeStatus={(item) => normalizeListingStatus(item.status)}
        renderCardContent={renderCard}
        loading={loading}
        error={error}
        onRetry={() => void load()}
        skeletonColumns={4}
        toolbar={
          <KanbanToolbar
            title="Listing Moderation Board"
            description="Approve pending submissions, feature active items or remove inappropriate listings. Featured status is managed independently."
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search title, seller or category"
            onRefresh={() => void load()}
            refreshing={loading}
            filters={[
              {
                key: "status",
                label: "Status",
                value: status,
                onChange: (value) => { setStatus(value); },
                options: [
                  { value: "all", label: "All statuses" },
                  { value: "pending", label: "Pending" },
                  { value: "active", label: "Active" },
                  { value: "rejected", label: "Rejected" },
                  { value: "sold", label: "Sold" },
                ],
              },
              {
                key: "category",
                label: "Category",
                value: categoryId,
                onChange: setCategoryId,
                options: [
                  { value: "all", label: "All categories" },
                  ...categories.map((category) => ({
                    value: category.id,
                    label: category.name,
                  })),
                ],
              },
              {
                key: "featured",
                label: "Featured",
                value: featured,
                onChange: setFeatured,
                options: [
                  { value: "all", label: "All listings" },
                  { value: "true", label: "Featured only" },
                  { value: "false", label: "Not featured" },
                ],
              },
              {
                key: "sort",
                label: "Sort listings",
                value: sort,
                onChange: setSort,
                options: [
                  { value: "newest", label: "Newest" },
                  { value: "oldest", label: "Oldest" },
                  { value: "price_asc", label: "Price: low to high" },
                  { value: "price_desc", label: "Price: high to low" },
                ],
              },
            ]}
            actions={<Badge variant="outline" className="gap-1"><ListChecks className="size-3" /> {Object.values(groups || {}).flat().length} shown</Badge>}
          />
        }
      />

      <Dialog open={Boolean(detailId)} onOpenChange={(open) => !open && setDetailId(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Listing details</DialogTitle>
            <DialogDescription>Full submission and moderation state.</DialogDescription>
          </DialogHeader>
          {detailLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-5 w-2/3" />
            </div>
          ) : detail ? (
            <div className="max-h-[70vh] space-y-3 overflow-y-auto pr-1">
              {detail.images?.length ? (
                <div className="flex gap-2 overflow-x-auto rounded-lg bg-muted p-2">
                  {detail.images.map((url) => (
                    <img key={url} src={url} alt={detail.title} className="size-24 rounded-md object-cover" />
                  ))}
                </div>
              ) : null}
              <DetailRow label="Title">{detail.title}</DetailRow>
              <DetailRow label="Price">{formatPrice(detail.price)}</DetailRow>
              <DetailRow label="Category">{detail.category?.name}</DetailRow>
              <DetailRow label="Seller">{detail.seller?.name}</DetailRow>
              <DetailRow label="Condition">{CONDITION_LABELS[detail.condition] || detail.condition}</DetailRow>
              <DetailRow label="Location">{detail.location}</DetailRow>
              <DetailRow label="Status">
                <Badge variant={STATUS_META[detail.status]?.variant || "outline"}>
                  {STATUS_META[detail.status]?.label || detail.status}
                </Badge>
              </DetailRow>
              <DetailRow label="Featured">{detail.isFeatured ? "Yes" : "No"}</DetailRow>
              <DetailRow label="Created">{formatAdminDate(detail.createdAt)}</DetailRow>
              <DetailRow label="Description">{detail.description}</DetailRow>
              {detail.seller?.id ? (
                <div className="flex justify-end border-t pt-3">
                  <Button variant="outline" size="sm" onClick={() => setSellerId(detail.seller.id)}>
                    <Store className="size-4" /> View seller profile
                  </Button>
                </div>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Listing not found.</p>
          )}
        </DialogContent>
      </Dialog>

      <SellerDetailDialog
        sellerId={sellerId}
        open={Boolean(sellerId)}
        onOpenChange={(open) => !open && setSellerId(null)}
      />
    </>
  );
}
