"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AlertCircle, ArrowRight, LayoutGrid, Loader2, PackageOpen, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { ListingStateCard } from "@/components/listings/listing-grid.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";
import { cn } from "@/lib/utils.js";
import {
  KANBAN_COLUMNS,
  KANBAN_LIMIT,
  canMoveKanbanOrder,
  groupOrdersForKanban,
  moveOrderInKanban,
} from "@/lib/kanban.js";
import {
  ORDER_STATUS_LABELS,
  getPaidOrdersQuery,
  getSellerOrders,
  updateSellerOrderStatus,
} from "@/lib/orders.js";
import { formatPrice } from "@/lib/listings.js";

const orderIdOf = (order) => String(order.id || order._id);

/**
 * Drag-and-drop order board for the seller dashboard.
 *
 * Cards move between columns with native HTML5 drag events; a drop calls
 * PATCH /api/seller/orders/:id/status optimistically and rolls back with a
 * toast when the server rejects the transition (409).
 */
export function OrdersKanban() {
  const [groups, setGroups] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dragging, setDragging] = useState(null); // { id, from } of the card in flight
  const [overColumn, setOverColumn] = useState(null);
  const [movingId, setMovingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getSellerOrders(getPaidOrdersQuery({ page: 1, limit: KANBAN_LIMIT }));
      setGroups(groupOrdersForKanban(result?.orders || []));
    } catch (err) {
      setError(err.message || "Unable to load your orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDrop = async (targetColumn) => {
    const move = dragging;
    setDragging(null);
    setOverColumn(null);
    if (!move || movingId) return;
    if (move.from === targetColumn) return;

    if (!canMoveKanbanOrder(move.from, targetColumn)) {
      toast.error("That move is not allowed.", {
        description: "Orders progress To Ship → Shipped → Delivered.",
      });
      return;
    }

    const previous = groups;
    setMovingId(move.id);
    setGroups((current) => moveOrderInKanban(current, move.id, targetColumn));

    try {
      await updateSellerOrderStatus(move.id, targetColumn);
      toast.success(`Order marked ${ORDER_STATUS_LABELS[targetColumn] || targetColumn}.`);
    } catch (err) {
      setGroups(previous);
      toast.error(err.message || "Unable to update this order.");
    } finally {
      setMovingId(null);
    }
  };

  const handleDragOver = (columnStatus, event) => {
    if (!dragging) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (overColumn !== columnStatus) setOverColumn(columnStatus);
  };

  const handleDropEvent = (columnStatus, event) => {
    event.preventDefault();
    void handleDrop(columnStatus);
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <LayoutGrid className="size-5" /> Order Board
          </CardTitle>
          <CardDescription>
            Drag an order to the next column to update fulfillment — To Ship → Shipped →
            Delivered.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={cn("size-4", loading && "animate-spin")} />
            Refresh
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard/seller/orders">
              Full history <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {loading && !groups ? (
          <div className="flex gap-4 overflow-x-auto pb-2">
            {KANBAN_COLUMNS.map((column) => (
              <div key={column.status} className="min-w-[16rem] flex-1 space-y-2">
                <Skeleton className="h-9 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-lg" />
                <Skeleton className="h-24 w-full rounded-lg" />
              </div>
            ))}
          </div>
        ) : error && !groups ? (
          <ListingStateCard
            icon={AlertCircle}
            tone="error"
            title="Unable to load the order board"
            description={error}
            action={
              <Button variant="outline" onClick={() => void load()}>
                <RefreshCw className="size-4" />
                Try again
              </Button>
            }
          />
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-2">
            {KANBAN_COLUMNS.map((column) => {
              const items = groups?.[column.status] || [];
              const isValidTarget = Boolean(dragging && canMoveKanbanOrder(dragging.from, column.status));
              const isOver = overColumn === column.status;

              return (
                <div
                  key={column.status}
                  aria-label={`${column.label} column, ${items.length} order${items.length === 1 ? "" : "s"}`}
                  onDragOver={(event) => handleDragOver(column.status, event)}
                  onDragLeave={() => {
                    if (overColumn === column.status) setOverColumn(null);
                  }}
                  onDrop={(event) => handleDropEvent(column.status, event)}
                  className={cn(
                    "flex min-w-[16rem] flex-1 flex-col rounded-xl border bg-muted/30 transition-colors",
                    isOver && isValidTarget
                      ? "border-brand-orange bg-brand-orange-soft ring-2 ring-brand-orange/30"
                      : isOver
                        ? "border-dashed opacity-80"
                        : ""
                  )}
                >
                  <div className="flex items-center justify-between gap-2 border-b px-3 py-2.5">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      <span className={cn("size-2 rounded-full", column.accent)} aria-hidden="true" />
                      {column.label}
                    </span>
                    <Badge variant="secondary">{items.length}</Badge>
                  </div>

                  <div className="flex min-h-28 flex-1 flex-col gap-2 p-2">
                    {items.length === 0 ? (
                      <p className="m-auto px-2 text-center text-xs text-muted-foreground">
                        {column.empty}
                      </p>
                    ) : (
                      items.map((order) => {
                        const id = orderIdOf(order);
                        const status = order.dashboardOrderStatus || order.status;
                        const isMoving = movingId === id;
                        const isDragging = dragging?.id === id;

                        return (
                          <div
                            key={id}
                            draggable={!movingId}
                            onDragStart={(event) => {
                              event.dataTransfer.effectAllowed = "move";
                              event.dataTransfer.setData("text/plain", id);
                              setDragging({ id, from: column.status });
                            }}
                            onDragEnd={() => {
                              setDragging(null);
                              setOverColumn(null);
                            }}
                            className={cn(
                              "cursor-grab rounded-lg border bg-card p-3 shadow-xs transition-opacity active:cursor-grabbing",
                              isDragging && "opacity-40",
                              isMoving && "opacity-60"
                            )}
                            title={
                              column.status === "cancelled"
                                ? undefined
                                : "Drag to the next column to update status"
                            }
                          >
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                href={`/dashboard/seller/orders/${id}`}
                                className="line-clamp-2 text-sm font-medium hover:underline"
                              >
                                {order.listing?.title || "Marketplace item"}
                              </Link>
                              {isMoving ? (
                                <Loader2 className="size-3.5 shrink-0 animate-spin text-muted-foreground" />
                              ) : null}
                            </div>

                            <p className="mt-1 text-sm font-bold text-primary">
                              {formatPrice(order.amount)}
                            </p>

                            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-muted-foreground">
                              <span>Buyer: {order.buyer?.name || "Buyer"}</span>
                              <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                            </div>

                            {column.status === "cancelled" && status !== "cancelled" ? (
                              <Badge variant="outline" className="mt-2">
                                {ORDER_STATUS_LABELS[status] || status}
                              </Badge>
                            ) : null}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!loading && !error && groups ? (
          <div className="flex items-center justify-between pt-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <PackageOpen className="size-3.5" />
              Showing {Object.values(groups).flat().length} paid order
              {Object.values(groups).flat().length === 1 ? "" : "s"} on the board.
            </span>
            <span>Cancelled and refunded orders are read-only.</span>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
