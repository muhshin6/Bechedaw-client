// Shared board definitions for the three admin Kanban modules.
// Every transition map mirrors the server-side validation in admin.service.js.

export const SELLER_COLUMNS = [
  {
    status: "pending",
    label: "Pending Applications",
    accent: "bg-warning",
    empty: "No seller applications awaiting review.",
  },
  {
    status: "approved",
    label: "Approved Sellers",
    accent: "bg-success",
    empty: "No approved sellers yet.",
  },
  {
    status: "rejected",
    label: "Rejected Applications",
    accent: "bg-destructive",
    empty: "No rejected applications.",
  },
];

export const SELLER_TRANSITIONS = {
  pending: ["approved", "rejected"],
  approved: ["rejected"],
  rejected: ["pending"],
};

export const LISTING_COLUMNS = [
  {
    status: "pending",
    label: "Pending Review",
    accent: "bg-warning",
    empty: "No listings waiting for approval.",
  },
  {
    status: "approved",
    label: "Active Listings",
    accent: "bg-success",
    empty: "No active listings.",
  },
  {
    status: "rejected",
    label: "Rejected Listings",
    accent: "bg-destructive",
    empty: "No rejected listings.",
  },
  {
    status: "sold",
    label: "Sold Listings",
    accent: "bg-info",
    empty: "No sold listings yet.",
  },
];

export const LISTING_TRANSITIONS = {
  pending: ["approved", "rejected"],
  approved: ["rejected"],
  active: ["rejected"],
  rejected: ["approved", "pending"],
  sold: [],
};

export const ORDER_COLUMNS = [
  {
    status: "pending",
    label: "Pending",
    accent: "bg-warning",
    empty: "No unpaid checkouts.",
  },
  {
    status: "confirmed",
    label: "Confirmed / Paid",
    accent: "bg-info",
    empty: "No paid orders awaiting shipment.",
  },
  {
    status: "shipped",
    label: "Shipped",
    accent: "bg-brand-orange",
    empty: "No orders in transit.",
  },
  {
    status: "delivered",
    label: "Delivered",
    accent: "bg-success",
    empty: "No delivered orders.",
  },
  {
    status: "cancelled",
    label: "Cancelled",
    accent: "bg-muted-foreground",
    empty: "No cancelled orders.",
  },
  {
    status: "refunded",
    label: "Refunded",
    accent: "bg-destructive",
    empty: "No refunded orders.",
  },
];

export const ORDER_TRANSITIONS = {
  pending: ["cancelled"],
  confirmed: ["shipped"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
  refunded: [],
};

export const normalizeListingStatus = (status) =>
  status === "active" ? "approved" : status;

export const groupByStatus = (items = [], columns, normalize = (item) => item.status) => {
  const groups = Object.fromEntries(columns.map((column) => [column.status, []]));
  for (const item of items) {
    const key = normalize(item);
    if (groups[key]) groups[key].push(item);
  }
  return groups;
};

export const itemId = (item) => String(item?.id || item?._id || "");

/** Pure relocation of an item between columns without mutating the input. */
export const moveInGroups = (groups, id, target) => {
  const next = {};
  let moving = null;
  for (const [column, items] of Object.entries(groups)) {
    next[column] = [];
    for (const item of items) {
      if (itemId(item) === String(id)) moving = item;
      else next[column].push(item);
    }
  }
  if (moving && Array.isArray(next[target])) next[target] = [moving, ...next[target]];
  return next;
};

export const replaceInGroups = (groups, updated) => {
  if (!updated) return groups;
  const id = itemId(updated);
  const next = {};
  for (const [column, items] of Object.entries(groups)) {
    next[column] = items.map((item) => (itemId(item) === id ? updated : item));
  }
  return next;
};
