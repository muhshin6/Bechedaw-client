"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertCircle, CircleHelp, LoaderCircle } from "lucide-react";
import { RoleGuard } from "@/components/auth/role-guard.jsx";
import { Button } from "@/components/ui/button.jsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.jsx";
import { cancelBuyerCheckout } from "@/lib/orders.js";

function CheckoutCancelledContent() {
  const [orderId, setOrderId] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setOrderId(new URLSearchParams(window.location.search).get("orderId"));
  }, []);

  const cancelCheckout = async () => {
    if (!orderId || cancelling || cancelled) return;
    setCancelling(true);
    setError(null);
    try {
      await cancelBuyerCheckout(orderId);
      setCancelled(true);
    } catch (err) {
      setError(err.message || "Unable to cancel checkout.");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <main className="mx-auto max-w-xl px-4 py-14">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {error ? <AlertCircle className="size-5 text-destructive" /> : <CircleHelp className="size-5" />}
            {cancelled ? "Checkout cancelled" : "Cancel checkout"}
          </CardTitle>
          <CardDescription>
            {cancelled
              ? "The Stripe session is closed and the listing is available again."
              : "Cancel the unpaid Stripe session and release the listing reservation now."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
          <div className="flex flex-wrap gap-2">
            {!cancelled ? (
              <Button disabled={!orderId || cancelling} onClick={() => void cancelCheckout()}>
                {cancelling ? <LoaderCircle className="size-4 animate-spin" /> : null}
                {cancelling ? "Cancelling checkout…" : "Cancel checkout"}
              </Button>
            ) : null}
            <Button variant={cancelled ? "default" : "outline"} asChild>
              <Link href="/listings">Browse listings</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/dashboard/buyer/orders">My orders</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

export default function CheckoutCancelledPage() {
  return <RoleGuard allow={["buyer"]}><CheckoutCancelledContent /></RoleGuard>;
}
