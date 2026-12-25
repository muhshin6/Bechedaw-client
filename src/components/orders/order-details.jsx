"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, CheckCircle2, PackageCheck, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";
import { OrderReviewForm } from "@/components/orders/review-form.jsx";
import { formatPrice } from "@/lib/listings.js";
import {
  getBuyerOrder,
  getSellerOrder,
  ORDER_STATUS_LABELS,
  getPaymentStatusLabel,
  getPaymentStatusVariant,
  updateSellerOrderStatus,
} from "@/lib/orders.js";

export function OrderDetails({ role, orderId }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setOrder(role === "seller" ? await getSellerOrder(orderId) : await getBuyerOrder(orderId));
    } catch (err) {
      setError(err.message || "Unable to load this order.");
    } finally {
      setLoading(false);
    }
  }, [orderId, role]);

  useEffect(() => { void load(); }, [load]);

  const updateStatus = async (status) => {
    setSaving(true);
    try {
      setOrder(await updateSellerOrderStatus(orderId, status));
      toast.success(`Order marked ${status}.`);
    } catch (err) {
      toast.error(err.message || "Unable to update order.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <main className="mx-auto max-w-3xl space-y-5 px-4 py-10"><Skeleton className="h-8 w-40" /><Skeleton className="h-72 w-full rounded-xl" /></main>;
  if (error || !order) return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Card><CardHeader><CardTitle className="flex items-center gap-2"><AlertCircle className="size-5 text-destructive" />Order unavailable</CardTitle><CardDescription>{error || "This order could not be found."}</CardDescription></CardHeader><CardContent><Button variant="outline" onClick={load}><RefreshCw className="size-4" />Retry</Button></CardContent></Card>
    </main>
  );

  const canShip = role === "seller" && order.status === "confirmed" && order.paymentStatus === "paid";
  const canDeliver = role === "seller" && order.status === "shipped";
  const backHref = role === "seller" ? "/dashboard/seller" : "/dashboard/buyer";
  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 py-10 sm:px-6">
      <Button variant="ghost" size="sm" asChild><Link href={backHref}><ArrowLeft className="size-4" />Dashboard</Link></Button>
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center justify-between gap-3">
            <span>{order.listing?.title || "Marketplace order"}</span>
            <Badge variant={order.status === "cancelled" ? "destructive" : "secondary"}>{ORDER_STATUS_LABELS[order.status] || order.status}</Badge>
          </CardTitle>
          <CardDescription>Order #{String(order.id || order._id).slice(-8)} · placed {new Date(order.createdAt).toLocaleString()}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2">
            <div><p className="text-xs text-muted-foreground">Order total</p><p className="text-lg font-semibold">{formatPrice(order.amount)}</p></div>
            <div><p className="text-xs text-muted-foreground">Payment</p><Badge variant={getPaymentStatusVariant(order.paymentStatus, role)} className="mt-1">{getPaymentStatusLabel(order.paymentStatus, role)}</Badge></div>
            {role === "buyer" ? <div><p className="text-xs text-muted-foreground">Seller</p><p className="font-medium">{order.seller?.name || "Seller"}</p></div> : <div><p className="text-xs text-muted-foreground">Buyer</p><p className="font-medium">{order.buyer?.name || "Buyer"}</p></div>}
            <div className="sm:col-span-2"><p className="text-xs text-muted-foreground">Shipping address</p><p className="whitespace-pre-line text-sm">{order.shippingAddress}</p></div>
          </div>
          {order.paymentStatus === "unpaid" && order.status === "pending" ? <p className="rounded-md bg-muted p-3 text-sm text-muted-foreground">Checkout is awaiting payment. The listing is reserved until the Stripe checkout expires.</p> : null}
          {order.status === "cancelled" ? <p className="rounded-md bg-muted p-3 text-sm text-muted-foreground">Checkout expired or payment failed. The listing is available again.</p> : null}
          {canShip ? <Button disabled={saving} onClick={() => updateStatus("shipped")}><PackageCheck className="size-4" />{saving ? "Updating…" : "Mark as shipped"}</Button> : null}
          {canDeliver ? <Button disabled={saving} onClick={() => updateStatus("delivered")}><CheckCircle2 className="size-4" />{saving ? "Updating…" : "Mark as delivered"}</Button> : null}
        </CardContent>
      </Card>
      {role === "buyer" ? <OrderReviewForm orderId={orderId} /> : null}
    </main>
  );
}
