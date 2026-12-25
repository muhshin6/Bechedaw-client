"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";
import { getAdminSellerDetails } from "@/lib/admin.js";
import {
  DetailRow,
  UserAvatar,
  formatAdminDate,
  formatAdminMoney,
} from "@/components/admin/admin-shared.jsx";
import { STATUS_META } from "@/lib/listings.js";
import { ORDER_STATUS_LABELS } from "@/lib/orders.js";

export function SellerDetailDialog({ sellerId, open, onOpenChange }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!sellerId || !open) return;
    let active = true;
    setLoading(true);
    setError(null);
    getAdminSellerDetails(sellerId)
      .then((result) => active && setData(result))
      .catch((err) => active && setError(err.message || "Unable to load seller details."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [sellerId, open]);

  const seller = data?.seller;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Seller profile</DialogTitle>
          <DialogDescription>Listings, paid sales and account standing.</DialogDescription>
        </DialogHeader>
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-10 w-1/2" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : seller ? (
          <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
            <div className="flex items-center gap-3">
              <UserAvatar name={seller.name} src={seller.profileImage} className="size-12" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{seller.name}</p>
                <p className="truncate text-sm text-muted-foreground">{seller.email}</p>
              </div>
              <Badge variant={seller.isBanned ? "destructive" : "success"}>
                {seller.isBanned ? "Banned" : "Active"}
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ["Total listings", seller.totalListings],
                ["Active", seller.activeListings],
                ["Paid sales", seller.totalSales],
                ["Revenue", formatAdminMoney(seller.revenue)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg border bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
                </div>
              ))}
            </div>
            <div className="space-y-2.5">
              <DetailRow label="Seller status">{seller.sellerStatus}</DetailRow>
              <DetailRow label="Business">{seller.businessName}</DetailRow>
              <DetailRow label="Registered">{formatAdminDate(seller.createdAt)}</DetailRow>
              {seller.phone ? <DetailRow label="Phone">{seller.phone}</DetailRow> : null}
            </div>
            <div className="space-y-2 border-t pt-4">
              <h3 className="text-sm font-semibold">Recent listings</h3>
              {data.listings?.length ? (
                <div className="space-y-1.5">
                  {data.listings.map((listing) => (
                    <div key={listing.id} className="flex items-center justify-between gap-2 rounded-md border p-2.5 text-sm">
                      <span className="truncate font-medium">{listing.title}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">{formatAdminMoney(listing.price)}</span>
                        <Badge variant={STATUS_META[listing.status]?.variant || "outline"}>
                          {STATUS_META[listing.status]?.label || listing.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No listings submitted yet.</p>
              )}
            </div>
            <div className="space-y-2 border-t pt-4">
              <h3 className="text-sm font-semibold">Recent paid sales</h3>
              {data.orders?.length ? (
                <div className="space-y-1.5">
                  {data.orders.map((order) => (
                    <div key={order._id} className="flex items-center justify-between gap-2 rounded-md border p-2.5 text-sm">
                      <span className="truncate font-medium">{order.listingTitle}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{formatAdminMoney(order.amount)}</span>
                        <Badge variant="outline">{ORDER_STATUS_LABELS[order.status] || order.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No paid sales recorded yet.</p>
              )}
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
