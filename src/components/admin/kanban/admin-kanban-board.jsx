"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card.jsx";
import { ADMIN_PANEL_CLASS, ConfirmDialog } from "@/components/admin/admin-shared.jsx";
import { AdminErrorState } from "@/components/admin/admin-shared.jsx";
import {
  itemId,
  moveInGroups,
  replaceInGroups,
} from "@/lib/admin-kanban.js";
import { AdminKanbanCard } from "./kanban-card.jsx";
import { AdminKanbanColumn } from "./kanban-column.jsx";
import { KanbanLoadingSkeleton } from "./kanban-loading-skeleton.jsx";

/**
 * Reusable optimistic Kanban board.
 * `groups` is owned by the page (populated from the API), never local-only.
 * Dropping or using a card's move menu validates the transition, asks for
 * confirmation when required, updates the UI optimistically, calls `onMove`
 * (which must persist to MongoDB), and rolls back on failure.
 */
export function AdminKanbanBoard({
  columns,
  groups,
  onGroupsChange,
  onMove,
  canTransition,
  normalizeStatus = (item) => item.status,
  confirmTransition,
  renderCardContent,
  toolbar,
  loading = false,
  error = null,
  onRetry,
  skeletonColumns = 4,
  footer,
}) {
  const [dragging, setDragging] = useState(null); // { id, from }
  const [overColumn, setOverColumn] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [pendingConfirm, setPendingConfirm] = useState(null);

  const findItem = useCallback(
    (id) => Object.values(groups || {}).flat().find((entry) => itemId(entry) === String(id)),
    [groups]
  );

  const execute = async (
    item,
    from,
    to,
    actionOverride,
    skipConfirm = false,
    confirmOverride = null
  ) => {
    if (!item || from === to) return;
    if (!actionOverride && !canTransition(from, to)) return;
    const config = skipConfirm
      ? null
      : confirmOverride || confirmTransition?.(item, from, to);
    if (config) {
      setPendingConfirm({ item, from, to, actionOverride, config });
      return;
    }

    const id = itemId(item);
    const snapshot = groups;
    setBusyId(id);
    onGroupsChange(moveInGroups(snapshot, id, to));
    try {
      const updated = actionOverride
        ? await actionOverride(item, to)
        : await onMove(item, from, to);
      if (updated) onGroupsChange((current) => replaceInGroups(current, updated));
    } catch (err) {
      onGroupsChange(snapshot);
      toast.error(err?.message || "Unable to update this item.");
    } finally {
      setBusyId(null);
    }
  };

  const move = (item, to, actionOverride, confirmOverride) => {
    const from = normalizeStatus(item);
    return execute(item, from, to, actionOverride, false, confirmOverride);
  };

  const handleDrop = (targetColumn) => {
    const current = dragging;
    setDragging(null);
    setOverColumn(null);
    if (!current || current.from === targetColumn) return;
    const item = findItem(current.id);
    if (item) void execute(item, current.from, targetColumn);
  };

  const handleDragOver = (columnStatus, event) => {
    if (!dragging) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (overColumn !== columnStatus) setOverColumn(columnStatus);
  };

  return (
    <Card className={`overflow-hidden ${ADMIN_PANEL_CLASS}`}>
      {toolbar}
      {loading && !groups ? (
        <KanbanLoadingSkeleton columns={skeletonColumns} />
      ) : error && !groups ? (
        <div className="p-5">
          <AdminErrorState message={error} onRetry={onRetry} />
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto p-4 sm:p-5">
          {columns.map((column) => {
            const items = groups?.[column.status] || [];
            const isValidTarget = Boolean(
              dragging && canTransition(dragging.from, column.status)
            );
            const isOver = overColumn === column.status;

            return (
              <AdminKanbanColumn
                key={column.status}
                column={column}
                items={items}
                isOver={isOver}
                isValidTarget={isValidTarget}
                onDragOver={(event) => handleDragOver(column.status, event)}
                onDragLeave={() => {
                  if (overColumn === column.status) setOverColumn(null);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  handleDrop(column.status);
                }}
              >
                {(item) => {
                  const from = normalizeStatus(item);
                  const validTargets = columns.filter((target) =>
                    canTransition(from, target.status)
                  );
                  return (
                    <AdminKanbanCard
                      key={itemId(item)}
                      item={item}
                      column={column}
                      validTargets={validTargets}
                      busy={busyId === itemId(item)}
                      dragging={dragging?.id === itemId(item)}
                      onDragStart={() => setDragging({ id: itemId(item), from })}
                      onDragEnd={() => {
                        setDragging(null);
                        setOverColumn(null);
                      }}
                      onMove={(target) => move(item, target)}
                    >
                      {renderCardContent(item, {
                        move,
                        column,
                        from,
                        validTargets,
                      })}
                    </AdminKanbanCard>
                  );
                }}
              </AdminKanbanColumn>
            );
          })}
        </div>
      )}
      {footer ? <div className="border-t px-4 py-3 sm:px-5">{footer}</div> : null}

      <ConfirmDialog
        open={Boolean(pendingConfirm)}
        onOpenChange={(open) => !open && setPendingConfirm(null)}
        title={pendingConfirm?.config?.title || "Confirm status change"}
        description={pendingConfirm?.config?.description}
        confirmLabel={pendingConfirm?.config?.confirmLabel || "Confirm"}
        destructive={pendingConfirm?.config?.destructive}
        pending={Boolean(busyId)}
        onConfirm={() => {
          const request = pendingConfirm;
          setPendingConfirm(null);
          if (request) {
            void execute(
              request.item,
              request.from,
              request.to,
              request.actionOverride,
              true,
              request.config
            );
          }
        }}
      />
    </Card>
  );
}
