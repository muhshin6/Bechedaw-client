import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getAdminAnalytics,
  getAdminUser,
  getAdminUsers,
  setAdminUserBanned,
} from "../src/lib/admin.js";

test("admin management API helpers call user and analytics endpoints", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url: String(url), options });
    const body = requests.length === 1
      ? { users: [{ id: "user-1" }], pagination: { page: 2 } }
      : requests.length === 2
        ? { user: { id: "user-1", role: "buyer" } }
        : requests.length === 3
          ? { user: { id: "user-1", isBanned: true } }
          : { totals: { users: 3, successfulRevenue: 20 }, topSellingListings: [] };
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  try {
    const listed = await getAdminUsers({ q: "sam", role: "buyer", page: 2, limit: 10 });
    assert.equal(listed.users[0].id, "user-1");
    assert.equal(listed.pagination.page, 2);
    const listUrl = new URL(requests[0].url, "http://localhost:3000");
    assert.equal(listUrl.pathname, "/api/admin/users");
    assert.equal(listUrl.searchParams.get("q"), "sam");
    assert.equal(listUrl.searchParams.get("role"), "buyer");
    assert.equal(listUrl.searchParams.get("page"), "2");

    assert.equal((await getAdminUser("user-1")).role, "buyer");
    assert.match(requests[1].url, /\/api\/admin\/users\/user-1$/);

    assert.equal((await setAdminUserBanned("user-1", true)).isBanned, true);
    assert.equal(requests[2].options.method, "PATCH");
    assert.deepEqual(JSON.parse(requests[2].options.body), { isBanned: true });
    assert.match(requests[2].url, /\/api\/admin\/users\/user-1\/status$/);

    assert.equal((await getAdminAnalytics()).totals.successfulRevenue, 20);
    assert.equal(requests[3].options.method, undefined);
    assert.match(requests[3].url, /\/api\/admin\/analytics$/);
    assert.equal(requests[0].options.credentials, "include");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
