"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, ClipboardList, ExternalLink, LoaderCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge.jsx";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";
import { formatPrice } from "@/lib/listings.js";
import {
  cancelBuyerCheckout,
  canContinuePaymentOrder,
  canCancelCheckoutOrder,
  continueBuyerCheckout,
  canRemoveBuyerOrderHistory,
  DASHBOARD_PAYMENT_LABELS,
  DASHBOARD_PAYMENT_VARIANTS,
  getDashboardPaymentStatus,
  getPaidOrdersQuery,
  getBuyerOrders,
  removeBuyerOrderHistory,
  getSellerOrders,
  ORDER_STATUS_LABELS,
} from "@/lib/orders.js";

export function OrdersPanel({ role, compact = true }) {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancellingOrderId, setCancellingOrderId] = useState(null);
  const [continuingOrderId, setContinuingOrderId] = useState(null);
  const [removingOrderId, setRemovingOrderId] = useState(null);
  const [cancelError, setCancelError] = useState(null);
  const cancelRequestInFlight = useRef(false);
  const continueRequestInFlight = useRef(false);
  const removeRequestInFlight = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const limit = compact ? 5 : 20;
      const result = role === "seller"
        ? await getSellerOrders(getPaidOrdersQuery({ page, limit }))
        : await getBuyerOrders({ page, limit });
      setOrders(result?.orders || []);
      setPagination(result?.pagination || null);
    } catch (err) {
      setError(err.message || "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  }, [compact, page, role]);

  useEffect(() => { void load(); }, [load]);

  const handleContinuePayment = async (order) => {
    if (!canContinuePaymentOrder(order) || continueRequestInFlight.current) return;
    const id = String(order.id || order._id);
    continueRequestInFlight.current = true;
    setContinuingOrderId(id);
    try {
      const result = await continueBuyerCheckout(id);
      if (result.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
        return;
      }
      if (result.alreadyPaid) toast.success("Payment is confirmed.");
      await load();
    } catch (err) {
      toast.error(err.message || "Unable to continue checkout.");
      await load();
    } finally {
      continueRequestInFlight.current = false;
      setContinuingOrderId(null);
    }
  };

  const handleRemoveHistory = async (order) => {
    if (!canRemoveBuyerOrderHistory(order) || removeRequestInFlight.current) return;
    const id = String(order.id || order._id);
    removeRequestInFlight.current = true;
    setRemovingOrderId(id);
    try {
      await removeBuyerOrderHistory(id);
      toast.success("Cancelled checkout and its order history were removed.");
      await load();
    } catch (err) {
      toast.error(err.message || "Unable to remove this order from history.");
    } finally {
      removeRequestInFlight.current = false;
      setRemovingOrderId(null);
    }
  };

  const confirmCancelCheckout = async () => {
    if (!cancelTarget || cancelRequestInFlight.current || !canCancelCheckoutOrder(cancelTarget)) return;
    const id = String(cancelTarget.id || cancelTarget._id);
    cancelRequestInFlight.current = true;
    setCancellingOrderId(id);
    setCancelError(null);
    try {
      await cancelBuyerCheckout(id);
      toast.success("Checkout cancelled. The listing is available again.");
      setCancelTarget(null);
      await load();
    } catch (err) {
      const message = err.message || "Unable to cancel checkout.";
      setCancelError(message);
      toast.error(message);
      if (err.status === 409 || err.status === 404) setCancelTarget(null);
      await load();
    } finally {
      cancelRequestInFlight.current = false;
      setCancellingOrderId(null);
    }
  };

  const title = role === "seller" ? "Seller Orders" : "My Orders";
  const detailPath = role === "seller" ? "/dashboard/seller/orders" : "/dashboard/buyer/orders";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><ClipboardList className="size-5" />{title}</CardTitle>
        <CardDescription>
          {role === "seller" ? "Track paid purchases and update fulfillment." : "Purchases, payment and delivery updates appear here."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {loading ? <Skeleton className="h-24 w-full" /> : error ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4 text-sm">
            <span className="flex items-center gap-2 text-destructive"><AlertCircle className="size-4" />{error}</span>
            <Button variant="outline" size="sm" onClick={load}><RefreshCw className="size-4" />Retry</Button>
          </div>
        ) : orders.length === 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">{role === "seller" ? "No paid purchases yet." : "No purchases yet. Browse the marketplace to find something."}</p>
            {role === "buyer" ? <Button variant="outline" size="sm" asChild><Link href="/listings">Browse listings</Link></Button> : null}
          </div>
        ) : (
          <div className="space-y-2">
            {orders.map((order) => {
              const id = order.id || order._id;
              const canCancel = role === "buyer" && canCancelCheckoutOrder(order);
              const canContinue = role === "buyer" && canContinuePaymentOrder(order);
              const canRemoveHistory = role === "buyer" && canRemoveBuyerOrderHistory(order);
              const dashboardPaymentStatus = getDashboardPaymentStatus(order);
              const displayOrderStatus = order.dashboardOrderStatus || order.status;
              const awaitingPayment = role === "buyer" &&
                displayOrderStatus === "pending" && dashboardPaymentStatus === "pending";
              return (
                <div key={id} className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <Link className="font-medium hover:underline" href={`${detailPath}/${id}`}>{order.listing?.title || "Marketplace item"}</Link>
                    <p className="text-sm text-muted-foreground">{formatPrice(order.amount)} · {new Date(order.createdAt).toLocaleDateString()}</p>
                    {role === "seller" ? <p className="text-xs text-muted-foreground">Buyer: {order.buyer?.name || "Buyer"}</p> : null}
                    {canCancel ? <p className="pt-1 text-xs text-muted-foreground">Stripe checkout is open.</p> : null}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Badge variant={order.status === "cancelled" ? "destructive" : "secondary"}>
                        {awaitingPayment ? "Awaiting Payment" : ORDER_STATUS_LABELS[displayOrderStatus] || displayOrderStatus}
                      </Badge>
                      {!awaitingPayment ? (
                        <Badge variant={DASHBOARD_PAYMENT_VARIANTS[dashboardPaymentStatus] || "outline"}>
                          {DASHBOARD_PAYMENT_LABELS[dashboardPaymentStatus] || dashboardPaymentStatus}
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 sm:shrink-0">
                    {canContinue ? (
                      <Button
                        variant="default"
                        size="sm"
                        disabled={Boolean(continuingOrderId || cancellingOrderId)}
                        onClick={() => void handleContinuePayment(order)}
                      >
                        {continuingOrderId === String(id) ? <LoaderCircle className="size-4 animate-spin" /> : null}
                        {continuingOrderId === String(id) ? "Opening Checkout…" : "Continue Payment"}
                      </Button>
                    ) : null}
                    {canCancel ? (
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={Boolean(cancellingOrderId || continuingOrderId)}
                        onClick={() => { setCancelError(null); setCancelTarget(order); }}
                      >
                        Cancel Checkout
                      </Button>
                    ) : canRemoveHistory ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={Boolean(removingOrderId || continuingOrderId || cancellingOrderId)}
                        onClick={() => void handleRemoveHistory(order)}
                      >
                        {removingOrderId === String(id) ? <LoaderCircle className="size-4 animate-spin" /> : null}
                        {removingOrderId === String(id) ? "Removing…" : "Remove History"}
                      </Button>
                    ) : !canContinue ? (
                      <Button variant="outline" size="sm" asChild><Link href={`${detailPath}/${id}`}><ExternalLink className="size-4" />Details</Link></Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {!compact && pagination?.pages > 1 ? (
          <div className="flex items-center justify-between gap-3 pt-2">
            <p className="text-xs text-muted-foreground">Page {pagination.page} of {pagination.pages}</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</Button>
              <Button variant="outline" size="sm" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)}>Next</Button>
            </div>
          </div>
        ) : null}
        {compact && orders.length > 0 ? <Button variant="link" className="px-0" asChild><Link href={detailPath}>View {role === "seller" ? "seller " : ""}order history</Link></Button> : null}
      </CardContent>

      <Dialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open && !cancellingOrderId) {
            setCancelTarget(null);
            setCancelError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel checkout?</DialogTitle>
            <DialogDescription>
              Stripe will close this checkout and release the listing reservation. You will not be charged.
            </DialogDescription>
          </DialogHeader>
          {cancelError ? <p role="alert" className="text-sm text-destructive">{cancelError}</p> : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={Boolean(cancellingOrderId)}
              onClick={() => { setCancelTarget(null); setCancelError(null); }}
            >
              Keep checkout
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={!cancelTarget || Boolean(cancellingOrderId)}
              onClick={() => void confirmCancelCheckout()}
            >
              {cancellingOrderId ? <LoaderCircle className="size-4 animate-spin" /> : null}
              {cancellingOrderId ? "Cancelling…" : "Cancel checkout"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
