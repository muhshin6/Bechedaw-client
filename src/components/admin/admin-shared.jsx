"use client";

import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Inbox,
  RefreshCw,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar.jsx";
import { Button } from "@/components/ui/button.jsx";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";
import { cn } from "@/lib/utils.js";

/** Shared panel styling so every admin surface matches the overview cards. */
export const ADMIN_PANEL_CLASS = "rounded-2xl border-border/70 shadow-sm";

export const formatAdminDate = (value, options = {}) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric", ...options });
};

export const formatAdminDateTime = (value) =>
  formatAdminDate(value, { hour: "2-digit", minute: "2-digit" });

export const formatAdminMoney = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "$0.00";
  const currency = (process.env.NEXT_PUBLIC_CURRENCY || "USD").toUpperCase();
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(numeric);
  } catch {
    return `${numeric.toFixed(2)} ${currency}`;
  }
};

export const initialsOf = (name) =>
  String(name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";

export function UserAvatar({ name, src, className }) {
  return (
    <Avatar className={className}>
      {src ? <AvatarImage src={src} alt={name || "User"} /> : null}
      <AvatarFallback>{initialsOf(name)}</AvatarFallback>
    </Avatar>
  );
}

export function DetailRow({ label, children }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[9rem_1fr]">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="break-words text-sm">{children || "—"}</span>
    </div>
  );
}

export function AdminTableSkeleton({ rows = 5, columns = 4 }) {
  return (
    <div className="space-y-2" role="status" aria-label="Loading admin data">
      <Skeleton className="h-9 w-full" />
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex gap-4">
          {Array.from({ length: columns }).map((__, column) => (
            <Skeleton key={column} className="h-8 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function AdminStateCard({
  icon: Icon = Inbox,
  title,
  description,
  action,
  tone = "default",
}) {
  return (
    <Card className={cn("mx-auto max-w-lg text-center", ADMIN_PANEL_CLASS)}>
      <CardHeader className="items-center">
        <div
          className={
            tone === "error"
              ? "flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive"
              : "flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground"
          }
        >
          <Icon className="size-6" />
        </div>
        <CardTitle className="mt-2">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {action ? <CardFooter className="justify-center">{action}</CardFooter> : null}
    </Card>
  );
}

export function AdminErrorState({ message, onRetry }) {
  return (
    <AdminStateCard
      icon={AlertCircle}
      tone="error"
      title="Unable to load data"
      description={message || "Please try again."}
      action={
        onRetry ? (
          <Button variant="outline" onClick={onRetry}>
            <RefreshCw className="size-4" />
            Try again
          </Button>
        ) : null
      }
    />
  );
}

export function AdminPagination({ pagination, onPageChange }) {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages, total } = pagination;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
      <p className="text-sm text-muted-foreground">
        Page {page} of {pages} ({total} {total === 1 ? "item" : "items"})
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="size-4" />
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  onConfirm,
  pending = false,
  destructive = false,
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={pending}
            onClick={onConfirm}
          >
            {pending ? "Working..." : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
