"use client";

import { BarChart3, PieChart } from "lucide-react";
import { AdminStateCard } from "@/components/admin/admin-shared.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import { cn } from "@/lib/utils.js";

const SERIES_META = {
  total: { label: "Total", color: "bg-brand-orange" },
  approved: { label: "Approved", color: "bg-success" },
  rejected: { label: "Rejected", color: "bg-destructive" },
  completed: { label: "Completed", color: "bg-success" },
  paid: { label: "Paid", color: "bg-info" },
};

const STATUS_COLORS = {
  pending: "bg-warning",
  approved: "bg-success",
  active: "bg-success",
  rejected: "bg-destructive",
  sold: "bg-info",
  confirmed: "bg-info",
  shipped: "bg-brand-orange",
  delivered: "bg-success",
  cancelled: "bg-muted-foreground",
  refunded: "bg-destructive",
};

const STATUS_LABELS = {
  pending: "Pending",
  approved: "Approved",
  active: "Active",
  rejected: "Rejected",
  sold: "Sold",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

const PANEL_CLASS = "rounded-2xl border-border/70 shadow-sm";

function ChartHeading({ icon: Icon, title, rangeLabel }) {
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-2">
      <CardTitle className="flex items-center gap-2.5 text-base font-semibold">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-primary">
          <Icon className="size-4" />
        </span>
        {title}
      </CardTitle>
      {rangeLabel ? (
        <span className="inline-flex items-center rounded-lg bg-brand-orange px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm shadow-brand-orange/20">
          {rangeLabel}
        </span>
      ) : null}
    </div>
  );
}

export function MonthlyTrendChart({
  title,
  description,
  rows = [],
  keys = ["total"],
  className,
  rangeLabel,
}) {
  const max = Math.max(1, ...rows.flatMap((row) => keys.map((key) => Number(row[key] || 0))));
  const hasData = rows.some((row) => keys.some((key) => Number(row[key] || 0) > 0));

  return (
    <Card className={cn("flex flex-col", PANEL_CLASS, className)}>
      <CardHeader className="pb-3">
        <ChartHeading icon={BarChart3} title={title} rangeLabel={rangeLabel} />
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-end">
        {!hasData ? (
          <AdminStateCard
            title="No activity in this period"
            description="Create or select a wider date range to see trends."
          />
        ) : (
          <>
            <div className="flex h-48 items-end gap-2 border-b pb-2" role="img" aria-label={title}>
              {rows.map((row) => (
                <div
                  key={row._id}
                  className="flex h-full min-w-0 flex-1 flex-col justify-end gap-0.5"
                  title={`${row._id}: ${keys.map((key) => `${SERIES_META[key]?.label || key} ${row[key] || 0}`).join(", ")}`}
                >
                  <div className="flex h-full items-end justify-center gap-0.5">
                    {keys.map((key) => {
                      const value = Number(row[key] || 0);
                      const height = (value / max) * 100;
                      return (
                        <div
                          key={key}
                          className={`w-full max-w-5 min-w-1.5 rounded-t-sm ${SERIES_META[key]?.color || "bg-primary"}`}
                          style={{ height: `${value ? Math.max(4, height) : 0}%` }}
                          aria-label={`${row._id} ${SERIES_META[key]?.label || key}: ${value}`}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-1.5 flex justify-between gap-2 text-[10px] text-muted-foreground">
              {rows.map((row) => (
                <span key={row._id} className="min-w-0 flex-1 truncate text-center">
                  {row._id.slice(5)}
                </span>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
              {keys.map((key) => (
                <span key={key} className="inline-flex items-center gap-1.5">
                  <span className={`size-2 rounded-full ${SERIES_META[key]?.color || "bg-primary"}`} />
                  {SERIES_META[key]?.label || key}
                </span>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function StatusDistributionChart({
  title,
  description,
  items = [],
  emptyLabel,
  className,
}) {
  const total = items.reduce((sum, item) => sum + (item.count || 0), 0);
  return (
    <Card className={cn("flex flex-col", PANEL_CLASS, className)}>
      <CardHeader className="pb-3">
        <ChartHeading icon={PieChart} title={title} />
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {!items.length || total === 0 ? (
          <AdminStateCard title="No data yet" description={emptyLabel || "Records will appear here."} />
        ) : (
          <div className="space-y-3" role="img" aria-label={title}>
            {items.map((item) => {
              const percent = Math.round(((item.count || 0) / total) * 100);
              return (
                <div key={String(item._id)} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="inline-flex items-center gap-2 font-medium">
                      <span
                        className={`size-2 rounded-full ${STATUS_COLORS[item._id] || "bg-muted-foreground"}`}
                      />
                      {STATUS_LABELS[item._id] || item._id}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {item.count} ({percent}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full ${STATUS_COLORS[item._id] || "bg-primary"}`}
                      style={{ width: `${Math.max(2, percent)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
