"use client";

import { useParams } from "next/navigation";
import { RoleGuard } from "@/components/auth/role-guard.jsx";
import { OrderDetails } from "@/components/orders/order-details.jsx";

function Content() {
  const { id } = useParams();
  return <OrderDetails role="seller" orderId={id} />;
}

export default function SellerOrderDetailsPage() {
  return <RoleGuard allow={["seller"]}><Content /></RoleGuard>;
}
