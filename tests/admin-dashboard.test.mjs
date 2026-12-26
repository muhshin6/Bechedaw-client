import assert from "node:assert/strict";
import { test } from "node:test";
import {
  LISTING_TRANSITIONS,
  ORDER_TRANSITIONS,
  SELLER_TRANSITIONS,
  groupByStatus,
  moveInGroups,
  normalizeListingStatus,
  replaceInGroups,
} from "../src/lib/admin-kanban.js";
import {
  getAdminNotifications,
  getAdminOrders,
  getAdminReviews,
  getAdminTransactions,
  getAdminTransactionsCsvUrl,
  promoteAdminUser,
  refundAdminOrder,
  reconsiderAdminApplication,
  setAdminListingFeatured,
  setAdminOrderStatus,
} from "../src/lib/admin.js";
import { ADMIN_NAV } from "../src/lib/admin-nav.js";

test("admin Kanban transition maps mirror server-validated lifecycle rules", () => {
  assert.deepEqual(SELLER_TRANSITIONS.pending, ["approved", "rejected"]);
  assert.deepEqual(SELLER_TRANSITIONS.approved, ["rejected"]);
  assert.deepEqual(SELLER_TRANSITIONS.rejected, ["pending"]);
  assert.deepEqual(LISTING_TRANSITIONS.sold, []);
  assert.deepEqual(ORDER_TRANSITIONS.pending, ["cancelled"]);
  assert.deepEqual(ORDER_TRANSITIONS.confirmed, ["shipped"]);
  assert.deepEqual(ORDER_TRANSITIONS.shipped, ["delivered"]);
  assert.deepEqual(ORDER_TRANSITIONS.delivered, []);
  assert.equal(normalizeListingStatus("active"), "approved");
});

test("grouping and optimistic moves are pure and preserve other columns", () => {
  const columns = [{ status: "pending" }, { status: "approved" }];
  const items = [
    { id: "a", status: "pending" },
    { id: "b", status: "pending" },
  ];
  const groups = groupByStatus(items, columns);
  assert.deepEqual(groups.pending.map((item) => item.id), ["a", "b"]);

  const moved = moveInGroups(groups, "a", "approved");
  assert.deepEqual(moved.pending.map((item) => item.id), ["b"]);
  assert.deepEqual(moved.approved.map((item) => item.id), ["a"]);
  assert.equal(groups.pending.length, 2, "original grouping is unchanged");

  const replaced = replaceInGroups(moved, { id: "a", status: "approved", isFeatured: true });
  assert.equal(replaced.approved[0].isFeatured, true);
});

test("new admin API helpers target real admin endpoints and methods", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url: String(url), options });
    return new Response(JSON.stringify({ ok: true, order: { id: "o1" } }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  try {
    await getAdminNotifications();
    await getAdminOrders({ q: "cs_test", status: "paid", limit: 100 });
    await getAdminTransactions({ status: "paid", method: "stripe" });
    await getAdminReviews({ rating: 5 });
    await promoteAdminUser("u1");
    await reconsiderAdminApplication("a1");
    await setAdminListingFeatured("l1", true);
    await setAdminOrderStatus("o1", "shipped");
    await refundAdminOrder("o1");

    const parseUrl = (value) => new URL(value, "http://localhost:3000");
    assert.match(requests[0].url, /\/api\/admin\/notifications$/);
    assert.equal(parseUrl(requests[1].url).searchParams.get("q"), "cs_test");
    assert.equal(parseUrl(requests[2].url).searchParams.get("method"), "stripe");
    assert.equal(parseUrl(requests[3].url).searchParams.get("rating"), "5");
    assert.equal(requests[4].options.method, "POST");
    assert.match(requests[4].url, /\/api\/admin\/users\/u1\/promote$/);
    assert.equal(requests[5].options.method, "POST");
    assert.match(requests[5].url, /\/api\/admin\/applications\/a1\/reconsider$/);
    assert.deepEqual(JSON.parse(requests[6].options.body), { isFeatured: true });
    assert.deepEqual(JSON.parse(requests[7].options.body), { status: "shipped" });
    assert.equal(requests[8].options.method, "POST");
    assert.match(requests[8].url, /\/api\/admin\/orders\/o1\/refund$/);

    const csvUrl = getAdminTransactionsCsvUrl({ status: "paid" });
    assert.match(csvUrl, /\/api\/admin\/transactions\/export\?status=paid/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("admin sidebar declares all eight required routes", () => {
  assert.deepEqual(
    ADMIN_NAV.map((item) => item.href),
    [
      "/dashboard/admin",
      "/dashboard/admin/users",
      "/dashboard/admin/sellers",
      "/dashboard/admin/listings",
      "/dashboard/admin/categories",
      "/dashboard/admin/orders",
      "/dashboard/admin/transactions",
      "/dashboard/admin/reviews",
    ]
  );
});
