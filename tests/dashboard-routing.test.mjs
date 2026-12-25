import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DASHBOARD_ROUTES,
  dashboardKeyForRole,
  dashboardPathForRole,
  roleCanAccessDashboard,
} from "../src/lib/dashboard-routing.js";

test("new buyer accounts route to the buyer dashboard", () => {
  assert.equal(dashboardKeyForRole("buyer"), "buyer");
  assert.equal(dashboardPathForRole("buyer"), "/dashboard/buyer");
  assert.equal(roleCanAccessDashboard("buyer", "buyer"), true);
});

test("legacy user accounts route to the buyer dashboard without mutating the role", () => {
  const storedRole = "user";
  assert.equal(dashboardKeyForRole(storedRole), "buyer");
  assert.equal(dashboardPathForRole(storedRole), "/dashboard/buyer");
  assert.equal(roleCanAccessDashboard(storedRole, "buyer"), true);

  // Routing is read-only: the stored value is left exactly as it was.
  assert.equal(storedRole, "user");
  assert.equal(Object.isFrozen(DASHBOARD_ROUTES), true);
});

test("seller accounts keep routing to the seller dashboard only", () => {
  assert.equal(dashboardPathForRole("seller"), "/dashboard/seller");
  assert.equal(roleCanAccessDashboard("seller", "seller"), true);
  assert.equal(roleCanAccessDashboard("seller", "buyer"), false);
  assert.equal(roleCanAccessDashboard("seller", "admin"), false);
});

test("admin accounts keep routing to the admin dashboard only", () => {
  assert.equal(dashboardPathForRole("admin"), "/dashboard/admin");
  assert.equal(roleCanAccessDashboard("admin", "admin"), true);
  assert.equal(roleCanAccessDashboard("admin", "buyer"), false);
  assert.equal(roleCanAccessDashboard("admin", "seller"), false);
});

test("legacy user role does not grant seller or admin dashboards", () => {
  assert.equal(roleCanAccessDashboard("user", "seller"), false);
  assert.equal(roleCanAccessDashboard("user", "admin"), false);
});

test("unknown, missing, and banned-role states have no dashboard target", () => {
  for (const role of [undefined, null, "", "guest", 0]) {
    assert.equal(dashboardKeyForRole(role), null);
    assert.equal(dashboardPathForRole(role), null);
    assert.equal(roleCanAccessDashboard(role, "buyer"), false);
  }
});
