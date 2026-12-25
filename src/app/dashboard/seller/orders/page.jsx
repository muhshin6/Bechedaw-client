"use client";

import { RoleGuard } from "@/components/auth/role-guard.jsx";
import { OrdersPanel } from "@/components/orders/orders-panel.jsx";

export default function SellerOrdersPage() {
  return <RoleGuard allow={["seller"]}><main className="mx-auto max-w-5xl px-4 py-10 sm:px-6"><OrdersPanel role="seller" compact={false} /></main></RoleGuard>;
}
