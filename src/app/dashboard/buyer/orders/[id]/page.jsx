"use client";

import { useParams } from "next/navigation";
import { RoleGuard } from "@/components/auth/role-guard.jsx";
import { OrderDetails } from "@/components/orders/order-details.jsx";

function Content() {
  const { id } = useParams();
  return <OrderDetails role="buyer" orderId={id} />;
}

export default function BuyerOrderDetailsPage() {
  return <RoleGuard allow={["buyer"]}><Content /></RoleGuard>;
}
