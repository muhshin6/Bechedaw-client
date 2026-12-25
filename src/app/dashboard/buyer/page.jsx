"use client";

import { RoleGuard } from "@/components/auth/role-guard.jsx";
import { SellerApplicationPanel } from "@/components/buyer/seller-application.jsx";
import { WishlistPanel } from "@/components/buyer/wishlist-panel.jsx";
import { OrdersPanel } from "@/components/orders/orders-panel.jsx";
import { Badge } from "@/components/ui/badge.jsx";

const BUYER = ["buyer"];

function BuyerContent() {
  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Buyer Dashboard</h1>
          <p className="text-sm text-muted-foreground">Keep track of your marketplace activity.</p>
        </div>
        <Badge variant="secondary" className="capitalize">Buyer</Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <OrdersPanel role="buyer" />

        <WishlistPanel />
      </div>

      <SellerApplicationPanel />
    </main>
  );
}

export default function BuyerDashboard() {
  return (
    <RoleGuard allow={BUYER}>
      <BuyerContent />
    </RoleGuard>
  );
}
