"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { cn } from "@/lib/utils.js";
import { KanbanSearch } from "./kanban-search.jsx";
import { KanbanFilters } from "./kanban-filters.jsx";

export function KanbanToolbar({
  title,
  description,
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  filters = [],
  onRefresh,
  refreshing = false,
  actions,
}) {
  return (
    <div className="flex flex-col gap-4 border-b p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          {title ? <h2 className="text-base font-semibold tracking-tight">{title}</h2> : null}
          {description ? (
            <p className="text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          {onRefresh ? (
            <Button variant="outline" size="sm" onClick={onRefresh} disabled={refreshing}>
              <RefreshCw className={cn("size-4", refreshing && "animate-spin")} />
              Refresh
            </Button>
          ) : null}
        </div>
      </div>
      {search || filters.length ? (
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          {onSearchChange ? (
            <KanbanSearch
              value={search}
              onChange={onSearchChange}
              placeholder={searchPlaceholder}
              className="w-full lg:max-w-sm"
            />
          ) : <span />}
          <KanbanFilters filters={filters} />
        </div>
      ) : null}
    </div>
  );
}
