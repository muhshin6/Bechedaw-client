"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  CircleDollarSign,
  Download,
  Eye,
  ReceiptText,
  Search,
  ShieldCheck,
} from "lucide-react";
import {
  getAdminTransactions,
  getAdminTransactionsCsvUrl,
} from "@/lib/admin.js";
import {
  ADMIN_PANEL_CLASS,
  AdminErrorState,
  AdminPagination,
  AdminStateCard,
  AdminTableSkeleton,
  DetailRow,
  UserAvatar,
  formatAdminDate,
  formatAdminDateTime,
  formatAdminMoney,
} from "@/components/admin/admin-shared.jsx";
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

const STATUS_VARIANT = {
  paid: "success",
  pending: "warning",
  failed: "destructive",
  refunded: "outline",
};

export function TransactionsManager() {
  const [data, setData] = useState(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [method, setMethod] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const filterParams = {
    ...(query ? { q: query } : {}),
    ...(status === "all" ? {} : { status }),
    ...(method === "all" ? {} : { method }),
    ...(fromDate ? { from: fromDate } : {}),
    ...(toDate ? { to: toDate } : {}),
    sort,
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await getAdminTransactions({ ...filterParams, page, limit: 10 }));
    } catch (err) {
      setError(err.message || "Unable to load transactions.");
    } finally {
      setLoading(false);
    }
  }, [fromDate, method, page, query, sort, status, toDate]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const response = await fetch(getAdminTransactionsCsvUrl(filterParams), {
        credentials: "include",
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error || `Export failed: ${response.status}`);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "bechedaw-transactions.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("Transactions exported to CSV.");
    } catch (err) {
      toast.error(err.message || "Unable to export transactions.");
    } finally {
      setExporting(false);
    }
  };

  const transactions = data?.transactions || [];
  const summary = data?.summary || {};
  const methods = data?.methods || [];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            icon: CircleDollarSign,
            label: "Verified Platform Revenue",
            value: formatAdminMoney(summary.totalRevenue),
            detail: "Confirmed paid payments only",
          },
          {
            icon: ShieldCheck,
            label: "Verified Payments",
            value: summary.verifiedPayments || 0,
            detail: "Matching paid orders",
          },
          {
            icon: ReceiptText,
            label: "Transaction Records",
            value: summary.totalRecords || 0,
            detail: "Matching current filters",
          },
        ].map((metric) => (
          <Card key={metric.label} className={ADMIN_PANEL_CLASS}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardDescription className="text-xs font-medium">{metric.label}</CardDescription>
              <metric.icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold tabular-nums">{metric.value}</p>
              <p className="text-xs text-muted-foreground">{metric.detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className={ADMIN_PANEL_CLASS}>
        <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ReceiptText className="size-5 text-primary" /> Transactions
            </CardTitle>
            <CardDescription>
              Actual payment records. Revenue excludes unpaid, failed and refunded payments.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" disabled={exporting} onClick={handleExport}>
              <Download className="size-4" /> {exporting ? "Exporting..." : "Export CSV"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-52 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                aria-label="Search transactions"
                placeholder="Search transaction ID, order ID, buyer or seller"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <Select value={status} onValueChange={(value) => { setStatus(value); setPage(1); }}>
              <SelectTrigger className="w-36" aria-label="Filter by payment status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
                <SelectItem value="refunded">Refunded</SelectItem>
              </SelectContent>
            </Select>
            <Select value={method} onValueChange={(value) => { setMethod(value); setPage(1); }}>
              <SelectTrigger className="w-36" aria-label="Filter by payment method">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All methods</SelectItem>
                {methods.map((item) => (
                  <SelectItem key={item} value={item}>{item}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="date"
              aria-label="Transactions from date"
              className="w-40"
              value={fromDate}
              onChange={(event) => { setFromDate(event.target.value); setPage(1); }}
            />
            <Input
              type="date"
              aria-label="Transactions to date"
              className="w-40"
              value={toDate}
              onChange={(event) => { setToDate(event.target.value); setPage(1); }}
            />
            <Select value={sort} onValueChange={(value) => { setSort(value); setPage(1); }}>
              <SelectTrigger className="w-36" aria-label="Sort transactions">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest</SelectItem>
                <SelectItem value="oldest">Oldest</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <AdminTableSkeleton columns={7} />
          ) : error ? (
            <AdminErrorState message={error} onRetry={() => void load()} />
          ) : transactions.length === 0 ? (
            <AdminStateCard
              title="No transactions found"
              description="No payment records match the current filters."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="py-2 pr-4 font-medium">Transaction ID</th>
                    <th className="py-2 pr-4 font-medium">Order ID</th>
                    <th className="py-2 pr-4 font-medium">Buyer</th>
                    <th className="py-2 pr-4 font-medium">Seller</th>
                    <th className="py-2 pr-4 font-medium">Amount</th>
                    <th className="py-2 pr-4 font-medium">Method</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 pr-4 font-medium">Date</th>
                    <th className="py-2 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((item) => (
                    <tr key={item.id} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="py-3 pr-4 font-mono text-xs">{item.transactionId.slice(0, 18)}</td>
                      <td className="py-3 pr-4 font-mono text-xs">{item.orderId.slice(0, 8)}</td>
                      <td className="py-3 pr-4">{item.buyer?.name || "Buyer"}</td>
                      <td className="py-3 pr-4">{item.seller?.name || "Seller"}</td>
                      <td className="py-3 pr-4 font-semibold">{formatAdminMoney(item.amount)}</td>
                      <td className="py-3 pr-4 capitalize">{item.method}</td>
                      <td className="py-3 pr-4">
                        <Badge variant={STATUS_VARIANT[item.status] || "outline"}>{item.status}</Badge>
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">{formatAdminDate(item.createdAt)}</td>
                      <td className="py-3 text-right">
                        <Button variant="outline" size="xs" onClick={() => setSelected(item)}>
                          <Eye className="size-3.5" /> Details
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <AdminPagination pagination={data?.pagination} onPageChange={setPage} />
        </CardContent>
      </Card>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Transaction details</DialogTitle>
            <DialogDescription>Verified payment gateway record.</DialogDescription>
          </DialogHeader>
          {selected ? (
            <div className="space-y-3">
              <DetailRow label="Transaction ID">
                <span className="break-all font-mono text-xs">{selected.transactionId}</span>
              </DetailRow>
              <DetailRow label="Order ID">
                <span className="font-mono text-xs">{selected.orderId}</span>
              </DetailRow>
              <DetailRow label="Amount">{formatAdminMoney(selected.amount)}</DetailRow>
              <DetailRow label="Method"><span className="capitalize">{selected.method}</span></DetailRow>
              <DetailRow label="Status">
                <Badge variant={STATUS_VARIANT[selected.status] || "outline"}>{selected.status}</Badge>
              </DetailRow>
              <DetailRow label="Listing">{selected.listingTitle || "—"}</DetailRow>
              <DetailRow label="Buyer">
                <span className="inline-flex items-center gap-2">
                  <UserAvatar name={selected.buyer?.name} className="size-5" />
                  {selected.buyer?.name}
                </span>
              </DetailRow>
              <DetailRow label="Seller">
                <span className="inline-flex items-center gap-2">
                  <UserAvatar name={selected.seller?.name} className="size-5" />
                  {selected.seller?.name}
                </span>
              </DetailRow>
              <DetailRow label="Date">{formatAdminDateTime(selected.createdAt)}</DetailRow>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
