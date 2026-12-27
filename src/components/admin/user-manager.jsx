"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Ban,
  Eye,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import {
  getAdminUser,
  getAdminUserOrders,
  getAdminUsers,
  promoteAdminUser,
  setAdminUserBanned,
} from "@/lib/admin.js";
import {
  ADMIN_PANEL_CLASS,
  AdminErrorState,
  AdminPagination,
  AdminStateCard,
  AdminTableSkeleton,
  ConfirmDialog,
  DetailRow,
  UserAvatar,
  formatAdminDate,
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
import { Skeleton } from "@/components/ui/skeleton.jsx";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_VARIANTS } from "@/lib/orders.js";

const ROLE_LABEL = {
  admin: "Admin",
  buyer: "Buyer",
  seller: "Seller",
  user: "Legacy buyer",
};

const SELLER_STATUS_VARIANT = {
  pending: "warning",
  approved: "success",
  rejected: "destructive",
};

export function UserManager() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [pendingAction, setPendingAction] = useState(null); // { type, user }
  const [busy, setBusy] = useState(false);
  const mutationInFlight = useRef(false);

  const [detailId, setDetailId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [orders, setOrders] = useState([]);
  const [ordersPage, setOrdersPage] = useState(1);
  const [ordersPagination, setOrdersPagination] = useState(null);
  const [ordersLoading, setOrdersLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminUsers({
        ...(role === "all" ? {} : { role }),
        ...(status === "all" ? {} : { status }),
        ...(query ? { q: query } : {}),
        sort,
        page,
        limit: 10,
      });
      setUsers(data?.users || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      setError(err.message || "Unable to load users.");
    } finally {
      setLoading(false);
    }
  }, [page, query, role, sort, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const loadUserOrders = useCallback(async (id, targetPage = 1) => {
    setOrdersLoading(true);
    try {
      const data = await getAdminUserOrders(id, { page: targetPage, limit: 5 });
      setOrders(data?.orders || []);
      setOrdersPagination(data?.pagination || null);
      setOrdersPage(targetPage);
    } catch (err) {
      toast.error(err.message || "Unable to load order history.");
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const openDetails = async (id) => {
    setDetailId(id);
    setDetail(null);
    setDetailError(null);
    setOrders([]);
    setOrdersPagination(null);
    setDetailLoading(true);
    try {
      const [user] = await Promise.all([getAdminUser(id), loadUserOrders(id, 1)]);
      setDetail(user);
    } catch (err) {
      setDetailError(err.message || "Unable to load user details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleAction = async () => {
    if (!pendingAction || mutationInFlight.current) return;
    mutationInFlight.current = true;
    setBusy(true);
    const { type, user } = pendingAction;
    try {
      if (type === "ban") {
        const updated = await setAdminUserBanned(user.id, !user.isBanned);
        toast.success(user.isBanned ? "User unbanned." : "User banned.");
        if (detailId === user.id && updated) setDetail(updated);
      } else if (type === "promote") {
        const updated = await promoteAdminUser(user.id);
        toast.success("User promoted to approved seller.");
        if (detailId === user.id && updated) setDetail(updated);
      }
      setPendingAction(null);
      await load();
    } catch (err) {
      toast.error(err.message || "Unable to complete this action.");
    } finally {
      mutationInFlight.current = false;
      setBusy(false);
    }
  };

  const actionConfig = pendingAction
    ? pendingAction.type === "promote"
      ? {
          title: "Promote to approved seller?",
          description: `"${pendingAction.user.name}" will gain approved seller access and can publish listings immediately.`,
          confirmLabel: "Promote user",
          destructive: false,
        }
      : {
          title: pendingAction.user.isBanned ? "Unban this user?" : "Ban this user?",
          description: pendingAction.user.isBanned
            ? "This user will regain access to their account."
            : "This user will be blocked from authenticated marketplace APIs.",
          confirmLabel: pendingAction.user.isBanned ? "Unban user" : "Ban user",
          destructive: !pendingAction.user.isBanned,
        }
    : {};

  return (
    <Card className={ADMIN_PANEL_CLASS}>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Users className="size-5 text-primary" /> User Management
          </CardTitle>
          <CardDescription>
            Search accounts, inspect order history, manage access and promote eligible buyers.
          </CardDescription>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <div className="relative sm:w-60">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              aria-label="Search users by name or email"
              placeholder="Search name or email"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Select value={role} onValueChange={(value) => { setRole(value); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-36" aria-label="Filter users by role">
              <SelectValue placeholder="Role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              <SelectItem value="admin">Admins</SelectItem>
              <SelectItem value="buyer">Buyers</SelectItem>
              <SelectItem value="seller">Sellers</SelectItem>
              <SelectItem value="user">Legacy buyers</SelectItem>
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={(value) => { setStatus(value); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-32" aria-label="Filter users by account status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="banned">Banned</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={(value) => { setSort(value); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-36" aria-label="Sort users">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="oldest">Oldest first</SelectItem>
              <SelectItem value="name">Name A–Z</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent>
        {loading ? (
          <AdminTableSkeleton columns={6} />
        ) : error ? (
          <AdminErrorState message={error} onRetry={() => void load()} />
        ) : users.length === 0 ? (
          <AdminStateCard title="No users found" description="No accounts match the current filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">User</th>
                  <th className="py-2 pr-4 font-medium">Email</th>
                  <th className="py-2 pr-4 font-medium">Role</th>
                  <th className="py-2 pr-4 font-medium">Seller status</th>
                  <th className="py-2 pr-4 font-medium">Account</th>
                  <th className="py-2 pr-4 font-medium">Joined</th>
                  <th className="py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        <UserAvatar name={user.name} src={user.profileImage} className="size-8" />
                        <span className="font-medium">{user.name || "Unnamed user"}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{user.email}</td>
                    <td className="py-3 pr-4">
                      <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                        {ROLE_LABEL[user.role] || user.role}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4">
                      {user.sellerStatus ? (
                        <Badge variant={SELLER_STATUS_VARIANT[user.sellerStatus] || "outline"}>
                          {user.sellerStatus}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant={user.isBanned ? "destructive" : "success"}>
                        {user.isBanned ? "Banned" : "Active"}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{formatAdminDate(user.createdAt)}</td>
                    <td className="py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Button variant="outline" size="xs" onClick={() => void openDetails(user.id)}>
                          <Eye className="size-3.5" /> Details
                        </Button>
                        {["buyer", "user"].includes(user.role) &&
                        !user.isBanned &&
                        user.sellerStatus !== "approved" ? (
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => setPendingAction({ type: "promote", user })}
                          >
                            <UserPlus className="size-3.5" /> Promote
                          </Button>
                        ) : null}
                        {user.role !== "admin" ? (
                          <Button
                            variant={user.isBanned ? "outline" : "destructive"}
                            size="xs"
                            onClick={() => setPendingAction({ type: "ban", user })}
                          >
                            {user.isBanned ? (
                              <ShieldCheck className="size-3.5" />
                            ) : (
                              <Ban className="size-3.5" />
                            )}
                            {user.isBanned ? "Unban" : "Ban"}
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <AdminPagination pagination={pagination} onPageChange={setPage} />
      </CardContent>

      <Dialog open={Boolean(detailId)} onOpenChange={(open) => !open && setDetailId(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>User details</DialogTitle>
            <DialogDescription>Account profile and marketplace order history.</DialogDescription>
          </DialogHeader>
          {detailLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ) : detailError ? (
            <p className="text-sm text-destructive">{detailError}</p>
          ) : detail ? (
            <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
              <div className="flex items-center gap-3">
                <UserAvatar name={detail.name} src={detail.profileImage} className="size-12" />
                <div>
                  <p className="font-semibold">{detail.name || "Unnamed user"}</p>
                  <p className="text-sm text-muted-foreground">{detail.email}</p>
                </div>
              </div>
              <div className="space-y-2.5">
                <DetailRow label="Role">{ROLE_LABEL[detail.role] || detail.role}</DetailRow>
                <DetailRow label="Seller status">{detail.sellerStatus || "—"}</DetailRow>
                <DetailRow label="Account status">{detail.isBanned ? "Banned" : "Active"}</DetailRow>
                <DetailRow label="Joined">{formatAdminDate(detail.createdAt, { hour: "2-digit", minute: "2-digit" })}</DetailRow>
                {detail.businessName ? <DetailRow label="Business">{detail.businessName}</DetailRow> : null}
                {detail.phone ? <DetailRow label="Phone">{detail.phone}</DetailRow> : null}
                {detail.address ? <DetailRow label="Address">{detail.address}</DetailRow> : null}
              </div>
              <div className="space-y-3 border-t pt-4">
                <h3 className="text-sm font-semibold">Order history</h3>
                {ordersLoading ? (
                  <AdminTableSkeleton rows={3} columns={4} />
                ) : orders.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No orders associated with this account.</p>
                ) : (
                  <div className="space-y-2">
                    {orders.map((order) => (
                      <div key={order.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{order.listingTitle}</p>
                          <p className="text-xs text-muted-foreground">
                            {order.id.slice(0, 8)} · {order.buyerName} → {order.sellerName} · {formatAdminDate(order.createdAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{formatAdminMoney(order.amount)}</span>
                          <Badge variant={PAYMENT_STATUS_VARIANTS[order.paymentStatus] || "outline"}>
                            {ORDER_STATUS_LABELS[order.status] || order.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                    <AdminPagination pagination={ordersPagination} onPageChange={(next) => void loadUserOrders(detail.id, next)} />
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        onOpenChange={(open) => !busy && !open && setPendingAction(null)}
        {...actionConfig}
        onConfirm={handleAction}
        pending={busy}
      />
    </Card>
  );
}
