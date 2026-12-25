"use client";

import { RoleGuard } from "@/components/auth/role-guard.jsx";
import { AdminShell } from "@/components/admin/admin-shell.jsx";

const ADMIN = ["admin"];

export default function AdminLayout({ children }) {
  return (
    <RoleGuard allow={ADMIN}>
      <AdminShell>{children}</AdminShell>
    </RoleGuard>
  );
}
