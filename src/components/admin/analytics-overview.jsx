"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { animate, motion, useReducedMotion } from "motion/react";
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
import { getAdminAnalytics, getAdminOrders } from "@/lib/admin.js";
import {
  AdminErrorState,
  AdminStateCard,
  AdminTableSkeleton,
  UserAvatar,
  formatAdminDate,
  formatAdminMoney,
} from "@/components/admin/admin-shared.jsx";
import { MonthlyTrendChart, StatusDistributionChart } from "@/components/admin/admin-charts.jsx";
import { ORDER_STATUS_LABELS } from "@/lib/orders.js";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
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
import { cn } from "@/lib/utils.js";

const MONTH_OPTIONS = [
  { value: "3", label: "Last 3 months" },
  { value: "6", label: "Last 6 months" },
  { value: "12", label: "Last 12 months" },
  { value: "24", label: "Last 24 months" },
];

const ORDER_STATUS_VARIANT = {
  pending: "warning",
  confirmed: "info",
  shipped: "info",
  delivered: "success",
  cancelled: "secondary",
  refunded: "outline",
};

const PANEL_CLASS = "rounded-2xl border-border/70 shadow-sm";

/* Entrance animations (MotionConfig reducedMotion="user" disables transforms
   for visitors who prefer reduced motion). */
const VIEWPORT_ONCE = { once: true, amount: 0.15 };

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: VIEWPORT_ONCE,
  transition: { duration: 0.4, delay, ease: "easeOut" },
});

const STAGGER_CONTAINER = {
  initial: "hidden",
  whileInView: "show",
  viewport: VIEWPORT_ONCE,
  variants: {
    hidden: {},
    show: { transition: { staggerChildren: 0.08 } },
  },
};

const STAGGER_ITEM = {
  variants: {
    hidden: { opacity: 0, y: 18 },
    show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
  },
};

function TrendBadge({ current, previous, pill = false }) {
  const toneClass = (positive) =>
    pill
      ? cn(
          "gap-0.5 bg-white text-[10px] shadow-xs",
          positive ? "text-success" : "text-destructive"
        )
      : "gap-0.5 text-[10px]";

  if (!previous) {
    return current ? (
      <Badge variant="success" className={toneClass(true)}>
        <ArrowUpRight className="size-3" /> New
      </Badge>
    ) : null;
  }
  const delta = Math.round(((current - previous) / previous) * 100);
  if (delta === 0) {
    return (
      <Badge variant="secondary" className={pill ? "bg-white text-[10px] text-muted-foreground shadow-xs" : "text-[10px]"}>
        0% vs prior
      </Badge>
    );
  }
  return (
    <Badge variant={delta > 0 ? "success" : "destructive"} className={toneClass(delta > 0)}>
      {delta > 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
      {Math.abs(delta)}% vs prior
    </Badge>
  );
}

/** Highlighted hero card with the orange gradient used across the dashboard concept. */
function useCountUp(target, duration = 1.4) {
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);

  useEffect(() => {
    const to = Number(target);
    if (!Number.isFinite(to)) return;
    if (reduceMotion) {
      fromRef.current = to;
      setDisplay(to);
      return;
    }
    const controls = animate(fromRef.current, to, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(latest),
      onComplete: () => {
        fromRef.current = to;
      },
    });
    return () => controls.stop();
  }, [target, duration, reduceMotion]);

  return display;
}

function FeaturedMetricCard({ label, amount, icon: Icon = CircleDollarSign, trend, detail }) {
  const count = useCountUp(amount);
  const value = formatAdminMoney(count);
  return (
    <Card className="relative h-full overflow-hidden gap-0 border-0 bg-gradient-to-br from-brand-orange via-brand-orange to-brand-orange-hover p-0 text-white shadow-lg shadow-brand-orange/25">
      <svg
        aria-hidden="true"
        viewBox="0 0 400 220"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
      >
        <path
          d="M-20 150 C 60 90 130 190 210 130 S 350 70 420 120"
          fill="none"
          stroke="white"
          strokeWidth="2.5"
        />
        <path
          d="M-20 195 C 80 145 150 225 240 175 S 360 125 420 165"
          fill="none"
          stroke="white"
          strokeWidth="1.5"
          opacity="0.55"
        />
      </svg>
      <div className="relative p-6">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-medium text-white/85">{label}</p>
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/20">
            <Icon className="size-4" />
          </span>
        </div>
        <p className="mt-4 text-4xl font-bold tracking-tight tabular-nums">{value}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {trend}
          {detail ? <span className="text-xs text-white/85">{detail}</span> : null}
        </div>
      </div>
    </Card>
  );
}

function HeroMetricCard({ icon: Icon, label, value, trend, detail }) {
  return (
    <Card className={cn("h-full gap-0 py-0 transition-shadow hover:shadow-md", PANEL_CLASS)}>
      <div className="flex h-full flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-primary">
            <Icon className="size-4.5" />
          </span>
        </div>
        <p className="mt-4 text-3xl font-bold tracking-tight tabular-nums">{value}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {trend}
          {detail ? <span className="text-xs text-muted-foreground">{detail}</span> : null}
        </div>
      </div>
    </Card>
  );
}

function StatTile({ icon: Icon, label, value, detail }) {
  return (
    <Card className={cn("h-full gap-3 py-5 transition-shadow hover:shadow-md", PANEL_CLASS)}>
      <CardHeader className="px-5 pb-0">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-primary">
            <Icon className="size-4" />
          </span>
          <CardDescription className="text-xs font-medium">{label}</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="px-5">
        <p className="text-2xl font-bold tracking-tight tabular-nums">{value}</p>
        {detail ? <p className="mt-1 text-xs text-muted-foreground">{detail}</p> : null}
      </CardContent>
    </Card>
  );
}

function SalesChart({ title, description, items, nameKey, className }) {
  const maxUnits = Math.max(1, ...items.map((item) => item.unitsSold || 0));
  return (
    <Card className={cn(PANEL_CLASS, className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2.5 text-base font-semibold">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-primary">
            <BarChart3 className="size-4" />
          </span>
          {title}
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

function RecentOrdersCard({ orders, loading }) {
  return (
    <Card className={PANEL_CLASS}>
      <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2.5 text-base font-semibold">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-primary">
              <ClipboardList className="size-4" />
            </span>
            Recent Orders
          </CardTitle>
          <CardDescription>Latest marketplace orders and their fulfilment state.</CardDescription>
        </div>
        <Button variant="orange" size="sm" asChild className="gap-1.5 text-white">
          <Link href="/dashboard/admin/orders">
            View All Orders <ArrowUpRight className="size-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <AdminTableSkeleton rows={3} columns={6} />
        ) : orders.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No recent orders to show.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Order ID</th>
                  <th className="py-2 pr-4 font-medium">Buyer</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-4 font-medium">Listing</th>
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 pr-4 font-medium">Amount</th>
                  <th className="py-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} className="border-b border-border/60 last:border-0 hover:bg-muted/30">
                    <td className="py-3 pr-4 font-mono text-xs font-semibold">
                      #{String(order.id).slice(0, 8)}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <UserAvatar
                          name={order.buyer?.name}
                          src={order.buyer?.profileImage}
                          className="size-7"
                        />
                        <span className="font-medium">{order.buyer?.name || "Buyer"}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant={ORDER_STATUS_VARIANT[order.status] || "outline"}>
                        {ORDER_STATUS_LABELS[order.status] || order.status}
                      </Badge>
                    </td>
                    <td className="max-w-52 truncate py-3 pr-4 text-muted-foreground">
                      {order.listingTitle}
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">
                      {formatAdminDate(order.createdAt)}
                    </td>
                    <td className="py-3 pr-4 font-semibold tabular-nums">
                      {formatAdminMoney(order.amount)}
                    </td>
                    <td className="py-3 text-right">
                      <Button variant="orange" size="xs" asChild className="text-white">
                        <Link href="/dashboard/admin/orders">Details</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
  const [recentOrders, setRecentOrders] = useState(null);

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

  // Recent orders are decorative context; failures never block the overview.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getAdminOrders({ limit: 5, sort: "newest" });
        if (active) setRecentOrders(data?.orders || []);
      } catch {
        if (active) setRecentOrders([]);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading && !analytics) {
    return (
      <section className="space-y-5" aria-label="Marketplace analytics loading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-2">
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          <Skeleton className="h-10 w-44" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
        <Skeleton className="h-56 rounded-2xl" />
      </section>
    );
  }
  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;

  const totals = analytics?.totals || {};
  const comparison = analytics?.periodComparison || {};
  const monthlyListings = analytics?.monthlyListings || [];
  const monthlyOrders = analytics?.monthlyOrders || [];
  const rangeLabel = MONTH_OPTIONS.find((option) => option.value === months)?.label;

  return (
    <section className="space-y-6" aria-label="Marketplace analytics">
      {/* Page heading with the orange range control */}
      <motion.div
        className="flex flex-wrap items-end justify-between gap-3"
        {...fadeUp()}
      >
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Marketplace Overview</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Live aggregates from MongoDB. Revenue reflects verified paid payments only.
          </p>
        </div>
        <Select value={months} onValueChange={setMonths}>
          <SelectTrigger
            className="h-10 w-44 rounded-xl border-0 bg-brand-orange px-4 text-sm font-semibold text-white shadow-sm shadow-brand-orange/20 hover:bg-brand-orange-hover focus-visible:ring-brand-orange/40 *:data-[slot=select-value]:text-white [&_svg]:text-white/80"
            aria-label="Analytics date range"
          >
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
      </motion.div>

      {/* Hero metrics */}
      <motion.div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" {...STAGGER_CONTAINER}>
        <motion.div {...STAGGER_ITEM}>
          <FeaturedMetricCard
            label="Total Revenue"
            amount={totals.successfulRevenue || 0}
            trend={
              <TrendBadge
                current={comparison.currentRevenue || 0}
                previous={comparison.previousRevenue || 0}
                pill
              />
            }
            detail="verified payments"
          />
        </motion.div>
        <motion.div {...STAGGER_ITEM}>
          <HeroMetricCard
            icon={ShoppingBag}
            label="Total Orders"
            value={totals.orders || 0}
            detail={`${totals.successfulPayments || 0} successfully paid`}
          />
        </motion.div>
        <motion.div {...STAGGER_ITEM}>
          <HeroMetricCard
            icon={Users}
            label="Total Users"
            value={totals.users || 0}
            trend={
              <TrendBadge
                current={comparison.currentUsers || 0}
                previous={comparison.previousUsers || 0}
              />
            }
            detail="last 30 days"
          />
        </motion.div>
      </motion.div>

      {/* Supporting metrics */}
      <motion.div
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
        {...STAGGER_CONTAINER}
      >
        <motion.div {...STAGGER_ITEM}>
          <StatTile
            icon={Store}
            label="Total Sellers"
            value={totals.sellers || 0}
            detail={`${totals.pendingSellers || 0} pending · ${totals.approvedSellers || 0} approved`}
          />
        </motion.div>
        <motion.div {...STAGGER_ITEM}>
          <StatTile
            icon={Package}
            label="Total Listings"
            value={totals.listings || 0}
            detail="all submitted"
          />
        </motion.div>
        <motion.div {...STAGGER_ITEM}>
          <StatTile
            icon={CheckCircle2}
            label="Active Listings"
            value={totals.activeListings || 0}
            detail="published & available"
          />
        </motion.div>
        <motion.div {...STAGGER_ITEM}>
          <StatTile
            icon={Clock3}
            label="Pending Listings"
            value={totals.pendingListings || 0}
            detail="awaiting moderation"
          />
        </motion.div>
        <motion.div {...STAGGER_ITEM}>
          <StatTile
            icon={ShoppingBag}
            label="Sold Listings"
            value={totals.soldListings || 0}
            detail="marked as sold"
          />
        </motion.div>
      </motion.div>

      {/* Charts: wide trend + narrow distribution, mirroring the concept layout */}
      <motion.div className="grid gap-4 lg:grid-cols-3" {...fadeUp(0.06)}>
        <MonthlyTrendChart
          className="lg:col-span-2"
          rangeLabel={rangeLabel}
          title="Monthly Listings Trend"
          description="Listings created, approved and rejected per month."
          rows={monthlyListings}
          keys={["total", "approved", "rejected"]}
        />
        <StatusDistributionChart
          title="Order Status Distribution"
          description="Share of orders in each lifecycle state."
          items={analytics?.orderStatusDistribution || []}
          emptyLabel="Orders will be broken down by status once created."
        />
      </motion.div>
      <motion.div className="grid gap-4 lg:grid-cols-3" {...fadeUp(0.06)}>
        <MonthlyTrendChart
          className="lg:col-span-2"
          rangeLabel={rangeLabel}
          title="Monthly Orders Trend"
          description="Order volume and completed fulfilment per month."
          rows={monthlyOrders}
          keys={["total", "completed"]}
        />
        <StatusDistributionChart
          title="Listing Status Distribution"
          description="Share of listings by moderation state."
          items={analytics?.listingStatusDistribution || []}
          emptyLabel="Listings will be broken down by status once submitted."
        />
      </motion.div>

      <motion.div className="grid gap-4 lg:grid-cols-2" {...fadeUp(0.06)}>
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
      </motion.div>

      {/* Recent orders table */}
      <motion.div {...fadeUp(0.06)}>
        <RecentOrdersCard orders={recentOrders || []} loading={recentOrders === null} />
      </motion.div>
    </section>
  );
}
