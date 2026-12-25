import {
  LayoutDashboard,
  ListChecks,
  ReceiptText,
  ShoppingBag,
  Star,
  Store,
  Tags,
  Users,
} from "lucide-react";

export const ADMIN_NAV = [
  { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard, badge: null },
  { href: "/dashboard/admin/users", label: "User Management", icon: Users, badge: null },
  {
    href: "/dashboard/admin/sellers",
    label: "Seller Management",
    icon: Store,
    badge: "pendingApplications",
  },
  {
    href: "/dashboard/admin/listings",
    label: "Listing Management",
    icon: ListChecks,
    badge: "pendingListings",
  },
  { href: "/dashboard/admin/categories", label: "Category Management", icon: Tags, badge: null },
  {
    href: "/dashboard/admin/orders",
    label: "Order Management",
    icon: ShoppingBag,
    badge: "pendingOrders",
  },
  { href: "/dashboard/admin/transactions", label: "Transaction Management", icon: ReceiptText, badge: null },
  { href: "/dashboard/admin/reviews", label: "Review Management", icon: Star, badge: null },
];
