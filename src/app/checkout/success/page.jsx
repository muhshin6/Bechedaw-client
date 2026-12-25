"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Clock3, RefreshCw } from "lucide-react";
import { RoleGuard } from "@/components/auth/role-guard.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";
import { formatPrice } from "@/lib/listings.js";
import { getBuyerOrder, ORDER_STATUS_LABELS } from "@/lib/orders.js";

function PaymentResult() {
  const [orderId, setOrderId] = useState(null);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = async (id = orderId) => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try { setOrder(await getBuyerOrder(id)); }
    catch (err) { setError(err.message || "Unable to load the order."); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("orderId");
    setOrderId(id);
    if (id) void refresh(id);
    else { setError("No order was included with this payment return."); setLoading(false); }
  }, []);

  const paid = order?.paymentStatus === "paid";
  const failed = order?.paymentStatus === "failed" || order?.status === "cancelled";

  return (
    <main className="mx-auto max-w-xl px-4 py-14">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">{paid ? <CheckCircle2 className="size-5 text-primary" /> : failed ? <AlertCircle className="size-5 text-destructive" /> : <Clock3 className="size-5 text-muted-foreground" />}{paid ? "Payment received" : failed ? "Payment was not completed" : "Checking payment"}</CardTitle>
          <CardDescription>{error || (paid ? "Your order is confirmed and the seller can prepare it." : failed ? "No payment was collected. The listing is available again." : "Stripe has returned you to Bechedaw. Payment confirmation may take a moment.")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? <Skeleton className="h-20 w-full" /> : order ? <div className="rounded-lg border p-4"><p className="font-medium">{order.listing?.title}</p><p className="text-sm text-muted-foreground">{formatPrice(order.amount)}</p><Badge variant="secondary" className="mt-2">{ORDER_STATUS_LABELS[order.status] || order.status}</Badge></div> : null}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={loading || !orderId} onClick={() => void refresh()}><RefreshCw className="size-4" />Refresh status</Button>
            {order ? <Button asChild><Link href={`/dashboard/buyer/orders/${order.id || order._id}`}>View order</Link></Button> : null}
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

export default function CheckoutSuccessPage() {
  return <RoleGuard allow={["buyer"]}><PaymentResult /></RoleGuard>;
}
