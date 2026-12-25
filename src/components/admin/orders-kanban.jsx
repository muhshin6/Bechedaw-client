"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Ban,
  Eye,
  Package,
  RotateCcw,
  Search,
  ShoppingBag,
} from "lucide-react";
import {
  getAdminOrder,
  getAdminOrders,
  refundAdminOrder,
  setAdminOrderStatus,
} from "@/lib/admin.js";
import {
  ORDER_COLUMNS,
  ORDER_TRANSITIONS,
  groupByStatus,
} from "@/lib/admin-kanban.js";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_VARIANTS,
} from "@/lib/orders.js";
import {
  DetailRow,
  UserAvatar,
  formatAdminDate,
  formatAdminDateTime,
  formatAdminMoney,
} from "@/components/admin/admin-shared.jsx";
import {
  AdminKanbanBoard,
  KanbanToolbar,
} from "@/components/admin/kanban/index.js";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.jsx";
import { Input } from "@/components/ui/input.jsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";

const canMove = (from, to) => Boolean(ORDER_TRANSITIONS[from]?.includes(to));

const confirmFor = (item, from, to) => {
  if (to === "cancelled") {
    return {
      title: "Cancel this unpaid order?",
      description: `Order ${item.id.slice(0, 8)} will be cancelled and its Stripe checkout session expired.`,
      confirmLabel: "Cancel order",
      destructive: true,
    };
  }
  return {
    title: `Mark order ${ORDER_STATUS_LABELS[to] || to}?`,
    description: `Order ${item.id.slice(0, 8)} will move from ${ORDER_STATUS_LABELS[from] || from} to ${ORDER_STATUS_LABELS[to] || to}.`,
    confirmLabel: "Update status",
  };
};

const REFUND_CONFIRM = {
  title: "Issue a provider-confirmed refund?",
  description:
    "Stripe must confirm the refund before the payment and order are marked refunded. This action cannot be undone.",
  confirmLabel: "Issue refund",
  destructive: true,
};

export function AdminOrdersKanban() {
  const [groups, setGroups] = useState(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [detailId, setDetailId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminOrders({
        limit: 100,
        ...(query ? { q: query } : {}),
        ...(status === "all" ? {} : { status }),
        ...(paymentStatus === "all" ? {} : { paymentStatus }),
        ...(fromDate ? { from: fromDate } : {}),
        ...(toDate ? { to: toDate } : {}),
        sort,
      });
      setGroups(groupByStatus(data?.orders || [], ORDER_COLUMNS));
    } catch (err) {
      setError(err.message || "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  }, [fromDate, paymentStatus, query, sort, status, toDate]);

  useEffect(() => {
    void load();
  }, [load]);

  const performMove = async (item, _from, to) => {
    await setAdminOrderStatus(item.id, to);
    toast.success(`Order marked ${ORDER_STATUS_LABELS[to] || to}.`);
    await load();
    return null;
  };

  const handleRefund = (item, move) => {
    move(
      item,
      "refunded",
      async () => {
        const updated = await refundAdminOrder(item.id);
        toast.success("Payment provider confirmed the refund.");
        if (detailId === item.id && updated) setDetail(updated);
        await load();
        return null;
      },
      REFUND_CONFIRM
    );
  };

  const openDetail = async (id) => {
    setDetailId(id);
    setDetail(null);
    setDetailLoading(true);
    try {
      setDetail(await getAdminOrder(id));
    } catch (err) {
      toast.error(err.message || "Unable to load order details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const renderCard = (item, { move, from }) => {
    const isPaid = item.paymentStatus === "paid";
    const canRefund = isPaid && !["refunded", "cancelled"].includes(item.status);

    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold">#{item.id.slice(0, 8)}</span>
          <span className="text-sm font-bold text-primary">{formatAdminMoney(item.amount)}</span>
        </div>

        <div className="flex items-center gap-2 rounded-md bg-muted/40 p-2">
          {item.listingImage ? (
            <img
              src={item.listingImage}
              alt={item.listingTitle}
              className="size-10 shrink-0 rounded object-cover"
            />
          ) : (
            <div className="grid size-10 shrink-0 place-items-center rounded bg-muted">
              <Package className="size-4 text-muted-foreground" />
            </div>
          )}
          <p className="line-clamp-2 min-w-0 text-xs font-medium">{item.listingTitle}</p>
        </div>

        <div className="space-y-1 text-xs text-muted-foreground">
          <p className="flex items-center gap-1.5 truncate">
            <UserAvatar name={item.buyer?.name} src={item.buyer?.profileImage} className="size-5" />
            <span className="truncate">Buyer: <span className="text-foreground">{item.buyer?.name || "Buyer"}</span></span>
          </p>
          <p className="truncate">Seller: <span className="text-foreground">{item.seller?.name || "Seller"}</span></p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <Badge variant={PAYMENT_STATUS_VARIANTS[item.paymentStatus] || "outline"}>
            {PAYMENT_STATUS_LABELS[item.paymentStatus] || item.paymentStatus}
          </Badge>
          <span className="text-[11px] text-muted-foreground">{formatAdminDate(item.createdAt)}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t pt-2">
          <Button variant="outline" size="xs" onClick={() => void openDetail(item.id)}>
            <Eye className="size-3.5" /> Details
          </Button>
          {canMove(from, "shipped") ? (
            <Button variant="secondary" size="xs" onClick={() => move(item, "shipped")}>
              Ship
            </Button>
          ) : null}
          {canMove(from, "delivered") ? (
            <Button variant="secondary" size="xs" onClick={() => move(item, "delivered")}>
              Deliver
            </Button>
          ) : null}
          {from === "pending" ? (
            <Button variant="ghost" size="xs" onClick={() => move(item, "cancelled")}>
              <Ban className="size-3.5 text-destructive" /> Cancel
            </Button>
          ) : null}
          {canRefund ? (
            <Button variant="ghost" size="xs" onClick={() => handleRefund(item, move)}>
              <RotateCcw className="size-3.5" /> Refund
            </Button>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <>
      <AdminKanbanBoard
        columns={ORDER_COLUMNS}
        groups={groups}
        onGroupsChange={setGroups}
        onMove={performMove}
        canTransition={canMove}
        confirmTransition={confirmFor}
        renderCardContent={renderCard}
        loading={loading}
        error={error}
        onRetry={() => void load()}
        skeletonColumns={6}
        toolbar={
          <KanbanToolbar
            title="Order Fulfilment Board"
            description="Move paid orders through fulfilment. Cancellations expire unpaid checkouts; refunds require provider confirmation."
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search order ID, buyer, seller or item"
            onRefresh={() => void load()}
            refreshing={loading}
            filters={[
              {
                key: "status",
                label: "Order status",
                value: status,
                onChange: setStatus,
                options: [
                  { value: "all", label: "All statuses" },
                  ...ORDER_COLUMNS.map((column) => ({
                    value: column.status,
                    label: column.label,
                  })),
                ],
              },
              {
                key: "paymentStatus",
                label: "Payment status",
                value: paymentStatus,
                onChange: setPaymentStatus,
                options: [
                  { value: "all", label: "All payments" },
                  { value: "paid", label: "Paid" },
                  { value: "unpaid", label: "Unpaid" },
                  { value: "failed", label: "Failed" },
                  { value: "refunded", label: "Refunded" },
                ],
              },
              {
                key: "sort",
                label: "Sort orders",
                value: sort,
                onChange: setSort,
                options: [
                  { value: "newest", label: "Newest" },
                  { value: "oldest", label: "Oldest" },
                ],
              },
            ]}
            actions={<Badge variant="outline" className="gap-1"><ShoppingBag className="size-3" /> {Object.values(groups || {}).flat().length} shown</Badge>}
          />
        }
        footer={
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span>Date range:</span>
            <Input
              type="date"
              aria-label="Orders from date"
              className="h-8 w-40"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
            />
            <span>to</span>
            <Input
              type="date"
              aria-label="Orders to date"
              className="h-8 w-40"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
            />
            {fromDate || toDate ? (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => { setFromDate(""); setToDate(""); }}
              >
                <Search className="size-3" /> Clear dates
              </Button>
            ) : null}
          </div>
        }
      />

      <Dialog open={Boolean(detailId)} onOpenChange={(open) => !open && setDetailId(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Order details</DialogTitle>
            <DialogDescription>Fulfilment, payment record and shipping information.</DialogDescription>
          </DialogHeader>
          {detailLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-2/3" />
            </div>
          ) : detail ? (
            <div className="max-h-[70vh] space-y-3 overflow-y-auto pr-1">
              <DetailRow label="Order ID"><span className="font-mono text-xs">{detail.id}</span></DetailRow>
              <DetailRow label="Status">
                <Badge variant="outline">{ORDER_STATUS_LABELS[detail.status] || detail.status}</Badge>
              </DetailRow>
              <DetailRow label="Payment">
                <Badge variant={PAYMENT_STATUS_VARIANTS[detail.paymentStatus] || "outline"}>
                  {PAYMENT_STATUS_LABELS[detail.paymentStatus] || detail.paymentStatus}
                </Badge>
              </DetailRow>
              <DetailRow label="Amount">{formatAdminMoney(detail.amount)}</DetailRow>
              <DetailRow label="Buyer">{detail.buyer?.name} ({detail.buyer?.email})</DetailRow>
              <DetailRow label="Seller">{detail.seller?.name} ({detail.seller?.email})</DetailRow>
              <DetailRow label="Listing">{detail.listingTitle}</DetailRow>
              <DetailRow label="Shipping address">{detail.shippingAddress}</DetailRow>
              <DetailRow label="Created">{formatAdminDateTime(detail.createdAt)}</DetailRow>
              {detail.payment ? (
                <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
                  <p className="text-xs font-semibold">Payment record</p>
                  <DetailRow label="Transaction">{detail.payment.transactionId}</DetailRow>
                  <DetailRow label="Method">{detail.payment.method}</DetailRow>
                  <DetailRow label="Status">{detail.payment.status}</DetailRow>
                  {detail.payment.gatewayResponse?.refundId ? (
                    <DetailRow label="Refund ID">{detail.payment.gatewayResponse.refundId}</DetailRow>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Order not found.</p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
