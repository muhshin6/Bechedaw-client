"use client";

import { Skeleton } from "@/components/ui/skeleton.jsx";

export function KanbanLoadingSkeleton({ columns = 3, cards = 2 }) {
  return (
    <div
      className="flex gap-4 overflow-x-auto p-4 sm:p-5"
      role="status"
      aria-label="Loading board"
    >
      {Array.from({ length: columns }).map((_, columnIndex) => (
        <div key={columnIndex} className="min-w-[17rem] flex-1 space-y-3">
          <Skeleton className="h-10 w-full rounded-lg" />
          {Array.from({ length: cards }).map((__, cardIndex) => (
            <Skeleton key={cardIndex} className="h-32 w-full rounded-lg" />
          ))}
        </div>
      ))}
    </div>
  );
}
