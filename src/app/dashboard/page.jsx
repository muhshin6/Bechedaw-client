"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSession } from "@/components/auth/session-provider.jsx";
import { LoadingState } from "@/components/auth/role-guard.jsx";
import { dashboardPathForRole } from "@/lib/dashboard-routing.js";
import { Button } from "@/components/ui/button.jsx";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";

export default function DashboardIndex() {
  const { user, status } = useSession();
  const router = useRouter();
  const target = dashboardPathForRole(user?.role);

  useEffect(() => {
    if (status === "authenticated" && !user?.isBanned && target) {
      router.replace(target);
    }
  }, [status, user?.isBanned, target, router]);

  if (status === "authenticated" && (user?.isBanned || !target)) {
    return (
      <main className="mx-auto max-w-lg px-4 py-14 sm:px-6">
        <Card>
          <CardHeader>
            <CardTitle>Dashboard unavailable</CardTitle>
            <CardDescription>
              {user?.isBanned
                ? "Your account has been suspended."
                : `Your account role (${user?.role || "unknown"}) does not match an active dashboard.`}
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button variant="outline" asChild>
              <Link href="/listings">Browse listings</Link>
            </Button>
          </CardFooter>
        </Card>
      </main>
    );
  }

  return <LoadingState label="Opening your dashboard..." />;
}
