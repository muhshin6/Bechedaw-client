"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  Clock3,
  Package,
  ShoppingBag,
  Store,
  Users,
} from "lucide-react";
import { getAdminAnalytics } from "@/lib/admin.js";
import {
  AdminErrorState,
  AdminStateCard,
  formatAdminMoney,
} from "@/components/admin/admin-shared.jsx";
import { MonthlyTrendChart, StatusDistributionChart } from "@/components/admin/admin-charts.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";

const MONTH_OPTIONS = [
  { value: "3", label: "Last 3 months" },
  { value: "6", label: "Last 6 months" },
  { value: "12", label: "Last 12 months" },
  { value: "24", label: "Last 24 months" },
];

function TrendBadge({ current, previous }) {
  if (!previous) {
    return current ? (
      <Badge variant="success" className="gap-0.5 text-[10px]">
        <ArrowUpRight className="size-3" /> New
      </Badge>
    ) : null;
  }
  const delta = Math.round(((current - previous) / previous) * 100);
  if (delta === 0) {
    return <Badge variant="secondary" className="text-[10px]">0% vs prior</Badge>;
  }
  return (
    <Badge variant={delta > 0 ? "success" : "destructive"} className="gap-0.5 text-[10px]">
      {delta > 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
      {Math.abs(delta)}% vs prior
    </Badge>
  );
}

function MetricCard({ icon: Icon, label, value, detail, trend }) {
  return (
    <Card className="transition-shadow hover:shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardDescription className="text-xs font-medium">{label}</CardDescription>
        <span className="grid size-8 place-items-center rounded-lg bg-muted/60 text-muted-foreground">
          <Icon className="size-4" />
        </span>
      </CardHeader>
      <CardContent className="space-y-1">
        <p className="text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
        <div className="flex flex-wrap items-center gap-1.5">
          {trend}
          {detail ? <span className="text-xs text-muted-foreground">{detail}</span> : null}
        </div>
      </CardContent>
    </Card>
  );
}

function SalesChart({ title, description, items, nameKey }) {
  const maxUnits = Math.max(1, ...items.map((item) => item.unitsSold || 0));
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <BarChart3 className="size-4 text-primary" /> {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <AdminStateCard title="No paid sales yet" description="Verified paid orders will appear here." />
        ) : (
          <div className="space-y-4" role="img" aria-label={title}>
            {items.map((item) => (
              <div key={item.listingId || item.sellerId} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
                  <span className="min-w-0 flex-1 truncate font-medium">{item[nameKey]}</span>
                  <span className="text-muted-foreground">
                    {item.unitsSold} paid {item.unitsSold === 1 ? "order" : "orders"}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.max(7, (item.unitsSold / maxUnits) * 100)}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">{formatAdminMoney(item.revenue)}</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function AnalyticsOverview() {
  const [months, setMonths] = useState("12");
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setAnalytics(await getAdminAnalytics({ months }));
    } catch (err) {
      setError(err.message || "Unable to load marketplace analytics.");
    } finally {
      setLoading(false);
    }
  }, [months]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !analytics) {
    return (
      <section className="space-y-4" aria-label="Marketplace analytics loading">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-28" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </section>
    );
  }
  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;

  const totals = analytics?.totals || {};
  const comparison = analytics?.periodComparison || {};
  const monthlyListings = analytics?.monthlyListings || [];
  const monthlyOrders = analytics?.monthlyOrders || [];

  return (
    <section className="space-y-5" aria-label="Marketplace analytics">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Marketplace overview</h2>
          <p className="text-sm text-muted-foreground">
            Live aggregates from MongoDB. Revenue reflects verified paid payments only.
          </p>
        </div>
        <Select value={months} onValueChange={setMonths}>
          <SelectTrigger className="w-44" aria-label="Analytics date range">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MONTH_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={Users}
          label="Total Users"
          value={totals.users || 0}
          trend={<TrendBadge current={comparison.currentUsers || 0} previous={comparison.previousUsers || 0} />}
          detail="last 30 days"
        />
        <MetricCard
          icon={Store}
          label="Total Sellers"
          value={totals.sellers || 0}
          detail={`${totals.pendingSellers || 0} pending · ${totals.approvedSellers || 0} approved`}
        />
        <MetricCard
          icon={Package}
          label="Total Listings"
          value={totals.listings || 0}
          detail="all submitted"
        />
        <MetricCard
          icon={CheckCircle2}
          label="Active Listings"
          value={totals.activeListings || 0}
          detail="published & available"
        />
        <MetricCard
          icon={Clock3}
          label="Pending Listings"
          value={totals.pendingListings || 0}
          detail="awaiting moderation"
        />
        <MetricCard
          icon={ShoppingBag}
          label="Sold Listings"
          value={totals.soldListings || 0}
          detail="marked as sold"
        />
        <MetricCard
          icon={ClipboardList}
          label="Total Orders"
          value={totals.orders || 0}
          detail={`${totals.successfulPayments || 0} successfully paid`}
        />
        <MetricCard
          icon={CircleDollarSign}
          label="Total Revenue"
          value={formatAdminMoney(totals.successfulRevenue)}
          trend={
            <TrendBadge
              current={comparison.currentRevenue || 0}
              previous={comparison.previousRevenue || 0}
            />
          }
          detail="verified payments"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <MonthlyTrendChart
          title="Monthly Listings Trend"
          description="Listings created, approved and rejected per month."
          rows={monthlyListings}
          keys={["total", "approved", "rejected"]}
        />
        <MonthlyTrendChart
          title="Monthly Orders Trend"
          description="Order volume and completed fulfilment per month."
          rows={monthlyOrders}
          keys={["total", "completed"]}
        />
        <StatusDistributionChart
          title="Order Status Distribution"
          description="Share of orders in each lifecycle state."
          items={analytics?.orderStatusDistribution || []}
          emptyLabel="Orders will be broken down by status once created."
        />
        <StatusDistributionChart
          title="Listing Status Distribution"
          description="Share of listings by moderation state."
          items={analytics?.listingStatusDistribution || []}
          emptyLabel="Listings will be broken down by status once submitted."
        />
        <SalesChart
          title="Top-selling listings"
          description="Ranked by orders with verified successful payments."
          items={analytics?.topSellingListings || []}
          nameKey="title"
        />
        <SalesChart
          title="Top-selling sellers"
          description="Seller totals include verified paid orders only."
          items={analytics?.topSellingSellers || []}
          nameKey="name"
        />
      </div>
    </section>
  );
}
