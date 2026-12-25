// Kanban board model for the seller dashboard.
//
// Two boards share this module:
//   1. Orders pipeline — mirrors order.service.js (updateSellerOrderStatus):
//      an order must be `confirmed` before `shipped`, `shipped` before
//      `delivered`. Cancelled/refunded orders are read-only.
//   2. Listings pipeline — mirrors listing.service.js (updateSellerListingStatus):
//      sellers mark items sold, undo a sold mark, and resubmit rejected
//      listings. Approval decisions (pending -> approved/rejected) are
//      admin-only, so `pending` has no outgoing moves.

/* -------------------------------- Orders -------------------------------- */

export const KANBAN_COLUMNS = [
  {
    status: "confirmed",
    label: "To Ship",
    accent: "bg-brand-orange",
    empty: "All caught up — nothing waiting to ship.",
  },
  {
    status: "shipped",
    label: "Shipped",
    accent: "bg-sky-500",
    empty: "Nothing in transit right now.",
  },
  {
    status: "delivered",
    label: "Delivered",
    accent: "bg-emerald-600",
    empty: "No delivered orders yet.",
  },
  {
    status: "cancelled",
    label: "Cancelled",
    accent: "bg-muted-foreground",
    empty: "No cancelled or refunded orders.",
  },
];

// Allowed drag targets per source column. The server enforces the same rule
// with a 409, so a bad drop shows a toast and the card snaps back.
export const KANBAN_TRANSITIONS = {
  confirmed: ["shipped"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export const KANBAN_LIMIT = 50;

export const canMoveKanbanOrder = (from, to) =>
  Array.isArray(KANBAN_TRANSITIONS[from]) && KANBAN_TRANSITIONS[from].includes(to);

/**
 * Maps an order onto a board column. Active pipeline states map directly;
 * a transient `pending` counts as To Ship, and every terminal/unknown state
 * (cancelled, refunded, failed) lands in the read-only Cancelled column.
 */
export const kanbanColumnForOrder = (order) => {
  const status = order?.dashboardOrderStatus || order?.status;
  if (status === "confirmed" || status === "shipped" || status === "delivered") return status;
  if (status === "pending") return "confirmed";
  return "cancelled";
};

/** Groups a flat order list into `{ confirmed: [], shipped: [], delivered: [], cancelled: [] }`. */
export const groupOrdersForKanban = (orders = []) => {
  const groups = Object.fromEntries(KANBAN_COLUMNS.map((column) => [column.status, []]));
  for (const order of orders) {
    groups[kanbanColumnForOrder(order)].push(order);
  }
  return groups;
};

/* ----------------------------- Listings board ----------------------------- */

export const LISTING_KANBAN_COLUMNS = [
  {
    status: "pending",
    label: "Pending review",
    accent: "bg-amber-500",
    empty: "No listings awaiting review.",
  },
  {
    status: "approved",
    label: "Active",
    accent: "bg-emerald-600",
    empty: "No active listings yet.",
  },
  {
    status: "sold",
    label: "Sold",
    accent: "bg-sky-500",
    empty: "Nothing sold yet.",
  },
  {
    status: "rejected",
    label: "Rejected",
    accent: "bg-destructive",
    empty: "No rejected listings.",
  },
];

// Mirrors SELLER_STATUS_TRANSITIONS in the server's listing.service.js.
export const LISTING_KANBAN_TRANSITIONS = {
  pending: [],
  approved: ["sold"],
  active: ["sold"],
  sold: ["approved"],
  rejected: ["pending"],
};

export const canMoveListingKanban = (from, to) =>
  Array.isArray(LISTING_KANBAN_TRANSITIONS[from]) &&
  LISTING_KANBAN_TRANSITIONS[from].includes(to);

/** Maps any listing status (incl. the legacy `active` alias) onto a board column. */
export const listingKanbanColumnForStatus = (status) => {
  if (status === "approved" || status === "active") return "approved";
  if (status === "pending" || status === "sold" || status === "rejected") return status;
  return "pending";
};

/** Groups a flat listing list into `{ pending: [], approved: [], sold: [], rejected: [] }`. */
export const groupListingsForKanban = (listings = []) => {
  const groups = Object.fromEntries(LISTING_KANBAN_COLUMNS.map((column) => [column.status, []]));
  for (const listing of listings) {
    groups[listingKanbanColumnForStatus(listing.status)].push(listing);
  }
  return groups;
};

/* ------------------------------ Shared move ------------------------------ */

/**
 * Returns a new grouping with the item whose `id`/`_id` matches `itemId`
 * relocated to `toColumn`. Pure: the input groups and their arrays are
 * never mutated.
 */
const relocateInGroups = (groups, itemId, toColumn) => {
  const id = String(itemId);
  const next = {};
  let moving = null;

  for (const [column, items] of Object.entries(groups)) {
    next[column] = [];
    for (const item of items) {
      if (String(item.id || item._id) === id) {
        moving = item;
      } else {
        next[column].push(item);
      }
    }
  }

  if (moving && Array.isArray(next[toColumn])) next[toColumn] = [...next[toColumn], moving];
  return next;
};

export const moveOrderInKanban = (groups, orderId, toColumn) =>
  relocateInGroups(groups, orderId, toColumn);

export const moveListingInKanban = (groups, listingId, toColumn) =>
  relocateInGroups(groups, listingId, toColumn);
