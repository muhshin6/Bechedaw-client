"use client";

import { Badge } from "@/components/ui/badge.jsx";
import { cn } from "@/lib/utils.js";
import { KanbanEmptyState } from "./kanban-empty-state.jsx";

export function AdminKanbanColumn({
  column,
  items = [],
  isOver = false,
  isValidTarget = false,
  onDragOver,
  onDragLeave,
  onDrop,
  children,
}) {
  return (
    <section
      aria-label={`${column.label} column, ${items.length} item${items.length === 1 ? "" : "s"}`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn(
        "flex min-w-[17rem] flex-1 flex-col rounded-xl border bg-muted/25 transition-colors",
        isOver && isValidTarget
          ? "border-brand-orange bg-brand-orange-soft ring-2 ring-brand-orange/30"
          : isOver
            ? "border-dashed opacity-80"
            : ""
      )}
    >
      <header className="flex items-center justify-between gap-2 border-b px-3 py-2.5">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <span className={cn("size-2 rounded-full", column.accent)} aria-hidden="true" />
          {column.label}
        </span>
        <Badge variant="secondary">{items.length}</Badge>
      </header>
      <div className="flex min-h-32 flex-1 flex-col gap-2.5 p-2.5">
        {items.length === 0 ? (
          <KanbanEmptyState description={column.empty} />
        ) : (
          items.map((item) => children(item))
        )}
      </div>
    </section>
  );
}
