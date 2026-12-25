"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Ban,
  CheckCircle2,
  Eye,
  RotateCcw,
  ShieldCheck,
  Store,
  XCircle,
} from "lucide-react";
import {
  getAdminApplication,
  getAdminApplications,
  getAdminSellers,
  reconsiderAdminApplication,
  reviewAdminApplication,
  setAdminSellerStatus,
  setAdminUserBanned,
} from "@/lib/admin.js";
import {
  SELLER_COLUMNS,
  SELLER_TRANSITIONS,
  groupByStatus,
} from "@/lib/admin-kanban.js";
import { SellerDetailDialog } from "@/components/admin/seller-manager.jsx";
import {
  ConfirmDialog,
  DetailRow,
  UserAvatar,
  formatAdminDate,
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
import { Skeleton } from "@/components/ui/skeleton.jsx";

const STATUS_VARIANT = {
  pending: "warning",
  approved: "success",
  rejected: "destructive",
};

const canMove = (from, to) => Boolean(SELLER_TRANSITIONS[from]?.includes(to));

const confirmFor = (item, from, to) => {
  if (from === "pending" && to === "approved") {
    return {
      title: "Approve seller application?",
      description: `"${item.user?.name || item.businessName}" will become an approved seller and can publish listings.`,
      confirmLabel: "Approve",
    };
  }
  if (from === "pending" && to === "rejected") {
    return {
      title: "Reject seller application?",
      description: `"${item.user?.name || item.businessName}" will be marked rejected and cannot publish listings.`,
      confirmLabel: "Reject",
      destructive: true,
    };
  }
  if (from === "approved" && to === "rejected") {
    return {
      title: "Reject approved seller?",
      description: `"${item.name}" will lose approved seller access. Their application record will be marked rejected.`,
      confirmLabel: "Reject seller",
      destructive: true,
    };
  }
  if (from === "rejected" && to === "pending") {
    return {
      title: "Reconsider application?",
      description: `"${item.user?.name || item.businessName}" will return to the pending queue for review.`,
      confirmLabel: "Reconsider",
    };
  }
  return null;
};

export function SellersKanban() {
  const [groups, setGroups] = useState(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [applicationId, setApplicationId] = useState(null);
  const [application, setApplication] = useState(null);
  const [applicationLoading, setApplicationLoading] = useState(false);
  const [sellerId, setSellerId] = useState(null);
  const [banTarget, setBanTarget] = useState(null);
  const [detailReview, setDetailReview] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { ...(query ? { q: query } : {}), sort, limit: 100 };
      const [pendingRes, approvedRes, rejectedRes] = await Promise.all([
        getAdminApplications({ ...params, status: "pending" }),
        getAdminSellers({ ...params, status: "approved" }),
        getAdminApplications({ ...params, status: "rejected" }),
      ]);
      setGroups({
        pending: pendingRes?.applications || [],
        approved: approvedRes?.sellers || [],
        rejected: rejectedRes?.applications || [],
      });
    } catch (err) {
      setError(err.message || "Unable to load seller board.");
    } finally {
      setLoading(false);
    }
  }, [query, sort]);

  useEffect(() => {
    void load();
  }, [load]);

  const performMove = async (item, from, to) => {
    let message;
    if (from === "pending" && (to === "approved" || to === "rejected")) {
      await reviewAdminApplication(item.id, to);
      message = to === "approved" ? "Seller application approved." : "Seller application rejected.";
    } else if (from === "approved" && to === "rejected") {
      await setAdminSellerStatus(item.id, "rejected");
      message = "Seller moved to rejected applications.";
    } else if (from === "rejected" && to === "pending") {
      await reconsiderAdminApplication(item.id);
      message = "Application returned to pending review.";
    } else {
      throw new Error("That status transition is not allowed.");
    }
    toast.success(message);
    await load();
    return null;
  };

  const openApplication = async (id) => {
    setApplicationId(id);
    setApplication(null);
    setApplicationLoading(true);
    try {
      setApplication(await getAdminApplication(id));
    } catch (err) {
      toast.error(err.message || "Unable to load application details.");
    } finally {
      setApplicationLoading(false);
    }
  };

  const handleDetailReview = async () => {
    if (!detailReview || !application) return;
    setBusy(true);
    try {
      await performMove(application, "pending", detailReview);
      if (applicationId === application.id) {
        setApplication(await getAdminApplication(application.id));
      }
      setDetailReview(null);
    } catch (err) {
      toast.error(err.message || "Unable to review application.");
    } finally {
      setBusy(false);
    }
  };

  const handleBanToggle = async () => {
    if (!banTarget) return;
    setBusy(true);
    try {
      const next = !banTarget.isBanned;
      await setAdminUserBanned(banTarget.id, next);
      toast.success(next ? "Seller suspended." : "Seller reinstated.");
      setBanTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message || "Unable to update seller access.");
    } finally {
      setBusy(false);
    }
  };

  const renderCard = (item, { move, from }) => {
    const isApplication = from !== "approved";
    const name = isApplication ? item.user?.name || "Unknown applicant" : item.name || "Seller";
    const email = isApplication ? item.user?.email || "" : item.email || "";
    const avatar = isApplication ? item.user?.profileImage : item.profileImage;
    const date = item.createdAt || (isApplication ? item.reviewedAt : item.registeredAt);

    return (
      <div className="space-y-2.5">
        <div className="flex items-start gap-2.5">
          <UserAvatar name={name} src={avatar} className="size-9" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{name}</p>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          </div>
        </div>

        {isApplication ? (
          <div className="space-y-1 text-xs">
            <p className="truncate font-medium">{item.businessName}</p>
            <p className="line-clamp-2 text-muted-foreground">{item.businessDescription}</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1.5 rounded-md bg-muted/40 p-2 text-center">
            <div>
              <p className="text-sm font-semibold tabular-nums">{item.totalListings || 0}</p>
              <p className="text-[10px] text-muted-foreground">Listings</p>
            </div>
            <div>
              <p className="text-sm font-semibold tabular-nums">{item.totalSales || 0}</p>
              <p className="text-[10px] text-muted-foreground">Sales</p>
            </div>
            <div>
              <p className="text-sm font-semibold tabular-nums">{formatAdminMoney(item.revenue)}</p>
              <p className="text-[10px] text-muted-foreground">Revenue</p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span>
            {isApplication
              ? item.legacyRegistration ? "Legacy registration" : "Seller application"
              : item.businessName || "Approved seller"}
          </span>
          <span>{formatAdminDate(date)}</span>
        </div>

        {item.isBanned ? <Badge variant="destructive">Suspended</Badge> : null}
        {from === "rejected" && item.reviewedByName ? (
          <p className="text-[11px] text-muted-foreground">Reviewed by {item.reviewedByName}</p>
        ) : null}

        <div className="flex flex-wrap items-center gap-1.5 border-t pt-2">
          <Button
            variant="outline"
            size="xs"
            onClick={() =>
              isApplication
                ? void openApplication(item.id)
                : setSellerId(item.id)
            }
          >
            <Eye className="size-3.5" /> Details
          </Button>
          {from === "pending" ? (
            <>
              <Button variant="secondary" size="xs" onClick={() => move(item, "approved")}>
                <CheckCircle2 className="size-3.5 text-success" /> Approve
              </Button>
              <Button variant="ghost" size="xs" onClick={() => move(item, "rejected")}>
                <XCircle className="size-3.5 text-destructive" /> Reject
              </Button>
            </>
          ) : null}
          {from === "rejected" ? (
            <Button variant="outline" size="xs" onClick={() => move(item, "pending")}>
              <RotateCcw className="size-3.5" /> Reconsider
            </Button>
          ) : null}
          {from === "approved" ? (
            <>
              <Button variant="ghost" size="xs" onClick={() => move(item, "rejected")}>
                <XCircle className="size-3.5 text-destructive" /> Reject
              </Button>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setBanTarget(item)}
              >
                {item.isBanned ? (
                  <ShieldCheck className="size-3.5" />
                ) : (
                  <Ban className="size-3.5" />
                )}
                {item.isBanned ? "Unban" : "Suspend"}
              </Button>
            </>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <>
      <AdminKanbanBoard
        columns={SELLER_COLUMNS}
        groups={groups}
        onGroupsChange={setGroups}
        onMove={performMove}
        canTransition={canMove}
        confirmTransition={confirmFor}
        normalizeStatus={(item) =>
          item.status || (item.sellerStatus || "pending")
        }
        renderCardContent={renderCard}
        loading={loading}
        error={error}
        onRetry={() => void load()}
        skeletonColumns={3}
        toolbar={
          <KanbanToolbar
            title="Seller Pipeline"
            description="Drag cards between columns or use the move handle. All transitions run the same server-side approval, rejection and reconsideration logic."
            search={search}
            onSearchChange={(value) => { setSearch(value); }}
            searchPlaceholder="Search applicant or business"
            onRefresh={() => void load()}
            refreshing={loading}
            filters={[
              {
                key: "sort",
                label: "Sort sellers",
                value: sort,
                onChange: setSort,
                options: [
                  { value: "newest", label: "Newest" },
                  { value: "oldest", label: "Oldest" },
                  { value: "name", label: "Name A–Z" },
                ],
              },
            ]}
            actions={<Badge variant="outline" className="gap-1"><Store className="size-3" /> {Object.values(groups || {}).flat().length} total</Badge>}
          />
        }
        footer={
          <p className="text-xs text-muted-foreground">
            Approving or rejecting an application syncs the user's seller access. Suspending a seller
            bans their account without deleting their listings.
          </p>
        }
      />

      <Dialog open={Boolean(applicationId)} onOpenChange={(open) => !open && setApplicationId(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Application details</DialogTitle>
            <DialogDescription>Submitted seller verification information.</DialogDescription>
          </DialogHeader>
          {applicationLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-2/3" />
            </div>
          ) : application ? (
            <div className="space-y-3">
              <DetailRow label="Applicant">{application.user?.name}</DetailRow>
              <DetailRow label="Email">{application.user?.email}</DetailRow>
              <DetailRow label="Business">{application.businessName}</DetailRow>
              <DetailRow label="Registration path">
                {application.legacyRegistration ? "Legacy seller registration" : "Seller application"}
              </DetailRow>
              <DetailRow label="Description">{application.businessDescription}</DetailRow>
              <DetailRow label="NID / Document">{application.nidOrDocument}</DetailRow>
              <DetailRow label="Submitted">{formatAdminDate(application.createdAt)}</DetailRow>
              <DetailRow label="Status">
                <Badge variant={STATUS_VARIANT[application.status] || "outline"}>
                  {application.status}
                </Badge>
              </DetailRow>
              <DetailRow label="Reviewed by">{application.reviewedByName || "—"}</DetailRow>
              <DetailRow label="Reviewed at">{formatAdminDate(application.reviewedAt)}</DetailRow>
              {application.status === "pending" ? (
                <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
                  <Button variant="outline" onClick={() => setDetailReview("rejected")}>
                    <XCircle className="size-4 text-destructive" /> Reject
                  </Button>
                  <Button onClick={() => setDetailReview("approved")}>
                    <CheckCircle2 className="size-4" /> Approve
                  </Button>
                </div>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Application not found.</p>
          )}
        </DialogContent>
      </Dialog>

      <SellerDetailDialog
        sellerId={sellerId}
        open={Boolean(sellerId)}
        onOpenChange={(open) => !open && setSellerId(null)}
      />

      <ConfirmDialog
        open={Boolean(detailReview)}
        onOpenChange={(open) => !busy && !open && setDetailReview(null)}
        title={detailReview === "approved" ? "Approve application?" : "Reject application?"}
        description={
          detailReview === "approved"
            ? "The applicant will become an approved seller and can publish listings."
            : "The applicant will be marked rejected and cannot publish listings."
        }
        confirmLabel={detailReview === "approved" ? "Approve" : "Reject"}
        destructive={detailReview === "rejected"}
        onConfirm={handleDetailReview}
        pending={busy}
      />

      <ConfirmDialog
        open={Boolean(banTarget)}
        onOpenChange={(open) => !busy && !open && setBanTarget(null)}
        title={banTarget?.isBanned ? "Reinstate seller?" : "Suspend seller?"}
        description={
          banTarget?.isBanned
            ? `"${banTarget?.name}" will regain access to their seller account.`
            : `"${banTarget?.name}" will be blocked from authenticated APIs until reinstated.`
        }
        confirmLabel={banTarget?.isBanned ? "Reinstate" : "Suspend"}
        destructive={!banTarget?.isBanned}
        onConfirm={handleBanToggle}
        pending={busy}
      />

    </>
  );
}
