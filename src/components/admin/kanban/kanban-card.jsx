"use client";

import { GripVertical, Loader2, MoveRight } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.jsx";
import { cn } from "@/lib/utils.js";

/**
 * Card wrapper with a native drag handle and a keyboard-accessible move menu.
 * The menu only lists transitions allowed by the board's rules; the server
 * validates the same transitions before persisting.
 */
export function AdminKanbanCard({
  item,
  column,
  validTargets = [],
  onMove,
  onDragStart,
  onDragEnd,
  busy = false,
  dragging = false,
  children,
  className,
}) {
  return (
    <div
      draggable={!busy && validTargets.length > 0}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(item.id || item._id));
        onDragStart?.(event);
      }}
      onDragEnd={onDragEnd}
      className={cn(
        "rounded-lg border bg-card p-3 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md",
        validTargets.length ? "cursor-grab active:cursor-grabbing" : "cursor-default",
        dragging && "opacity-40",
        busy && "pointer-events-none opacity-60",
        className
      )}
      aria-label={`${column.label} card`}
    >
      <div className="mb-2 flex items-center justify-between gap-2 border-b border-border/60 pb-1.5">
        <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          {column.label}
        </span>
        <div className="flex items-center gap-1">
          {busy ? <Loader2 className="size-3.5 animate-spin text-muted-foreground" /> : null}
          {validTargets.length ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Move card to another status"
                  title="Move card (keyboard accessible)"
                  className="rounded p-0.5 text-muted-foreground hover:bg-accent-soft hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <GripVertical className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Move to</DropdownMenuLabel>
                {validTargets.map((target) => (
                  <DropdownMenuItem key={target.status} onSelect={() => onMove?.(target.status)}>
                    <MoveRight className="size-3.5" />
                    {target.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      </div>
      {children}
    </div>
  );
}
