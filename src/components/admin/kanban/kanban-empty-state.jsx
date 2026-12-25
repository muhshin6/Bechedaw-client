"use client";

import { Inbox } from "lucide-react";

export function KanbanEmptyState({ title = "Nothing here", description }) {
  return (
    <div className="flex min-h-28 flex-col items-center justify-center gap-1.5 px-3 py-6 text-center">
      <Inbox className="size-5 text-muted-foreground/70" />
      <p className="text-xs font-medium">{title}</p>
      {description ? (
        <p className="text-xs text-muted-foreground">{description}</p>
      ) : null}
    </div>
  );
}
