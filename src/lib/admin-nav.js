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

/** `section` only drives sidebar grouping/labels; hrefs and order are contract-tested. */
export const ADMIN_NAV = [
  { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard, badge: null, section: "Home" },
  {
    href: "/dashboard/admin/users",
    label: "User Management",
    icon: Users,
    badge: null,
    section: "Management",
  },
  {
    href: "/dashboard/admin/sellers",
    label: "Seller Management",
    icon: Store,
    badge: "pendingApplications",
    section: "Management",
  },
  {
    href: "/dashboard/admin/listings",
    label: "Listing Management",
    icon: ListChecks,
    badge: "pendingListings",
    section: "Management",
  },
  {
    href: "/dashboard/admin/categories",
    label: "Category Management",
    icon: Tags,
    badge: null,
    section: "Management",
  },
  {
    href: "/dashboard/admin/orders",
    label: "Order Management",
    icon: ShoppingBag,
    badge: "pendingOrders",
    section: "Management",
  },
  {
    href: "/dashboard/admin/transactions",
    label: "Transaction Management",
    icon: ReceiptText,
    badge: null,
    section: "Management",
  },
  {
    href: "/dashboard/admin/reviews",
    label: "Review Management",
    icon: Star,
    badge: null,
    section: "Management",
  },
];
