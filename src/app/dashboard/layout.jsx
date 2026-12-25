"use client";

import { RoleGuard } from "@/components/auth/role-guard.jsx";

export default function DashboardLayout({ children }) {
  return <RoleGuard>{children}</RoleGuard>;
}
