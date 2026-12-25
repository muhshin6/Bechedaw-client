/**
 * Pure, client-side dashboard routing helpers.
 *
 * Authorization is enforced by the API; these helpers only decide which
 * dashboard a signed-in user is sent to and which pages may render.
 *
 * Accounts created before the default role changed from "user" to "buyer"
 * still have `role: "user"` in the database. They use the buyer dashboard and
 * buyer-only APIs; no role value is rewritten or persisted here.
 */

export const DASHBOARD_ROUTES = Object.freeze({
  admin: "/dashboard/admin",
  seller: "/dashboard/seller",
  buyer: "/dashboard/buyer",
});

const LEGACY_BUYER_ROLE = "user";

export const isBuyerRole = (role) =>
  role === "buyer" || role === LEGACY_BUYER_ROLE;

/** Map a stored role to its dashboard key, or null when none applies. */
export function dashboardKeyForRole(role) {
  if (role === "admin" || role === "seller") return role;
  if (isBuyerRole(role)) return "buyer";
  return null;
}

/** Resolve the dashboard path for a role; null for unknown/banned roles. */
export function dashboardPathForRole(role) {
  const key = dashboardKeyForRole(role);
  return key ? DASHBOARD_ROUTES[key] : null;
}

/** Check whether a stored role may render a given dashboard key. */
export function roleCanAccessDashboard(role, dashboardKey) {
  return dashboardKeyForRole(role) === dashboardKey;
}
