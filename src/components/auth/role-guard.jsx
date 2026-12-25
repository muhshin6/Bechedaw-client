"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton.jsx";
import { dashboardKeyForRole } from "@/lib/dashboard-routing.js";
import { useSession } from "./session-provider.jsx";

export function LoadingState({ label = "Loading..." }) {
  return (
    <main className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="w-full max-w-md space-y-3" role="status" aria-label={label}>
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </main>
  );
}

export function RoleGuard({ allow, children }) {
  const { user, status } = useSession();
  const router = useRouter();

  // Guards declare canonical dashboard keys ("buyer"/"seller"/"admin").
  // Legacy "user" accounts are routed as buyers; all other roles stay strict.
  const forbidden =
    status === "authenticated" &&
    allow &&
    !allow.includes(dashboardKeyForRole(user?.role));

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
    else if (status === "authenticated" && (user?.isBanned || forbidden)) {
      router.replace("/unauthorized");
    }
  }, [status, user?.isBanned, forbidden, router]);

  if (status !== "authenticated" || user?.isBanned || forbidden) {
    return <LoadingState />;
  }

  return children;
}
