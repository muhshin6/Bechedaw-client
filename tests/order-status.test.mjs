import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cancelBuyerCheckout,
  canRemoveBuyerOrderHistory,
  canContinuePaymentOrder,
  canCancelCheckoutOrder,
  continueBuyerCheckout,
  DASHBOARD_PAYMENT_LABELS,
  getDashboardPaymentStatus,
  getPaidOrdersQuery,
  getPaymentStatusLabel,
  getPaymentStatusVariant,
  removeBuyerOrderHistory,
} from "../src/lib/orders.js";
import { getListingSaleStatus } from "../src/lib/listings.js";
import { cancelCurrentSellerApplication } from "../src/lib/applications.js";

test("seller dashboard shows only paid payments as Paid", () => {
  assert.deepEqual(getPaidOrdersQuery({ page: 2, limit: 20 }), {
    page: 2,
    limit: 20,
    paymentStatus: "paid",
  });
  assert.equal(getPaymentStatusLabel("paid", "seller"), "Paid");
  assert.equal(getPaymentStatusLabel("unpaid", "seller"), "Unpaid");
  assert.equal(getPaymentStatusLabel("failed", "seller"), "Unpaid");
  assert.equal(getPaymentStatusVariant("paid", "seller"), "default");
  assert.equal(getPaymentStatusVariant("failed", "seller"), "secondary");
});

test("buyer order details keep the explicit failed payment status", () => {
  assert.equal(getPaymentStatusLabel("failed", "buyer"), "Failed");
  assert.equal(getPaymentStatusVariant("failed", "buyer"), "destructive");
});

test("browse listings show Available until payment completes, then Sold", () => {
  assert.equal(getListingSaleStatus({ status: "approved" }).label, "Available");
  assert.equal(getListingSaleStatus({ status: "sold" }).label, "Sold");
  assert.deepEqual(
    getListingSaleStatus({ status: "approved", availabilityStatus: "reserved" }),
    { label: "Available", variant: "default", reservationPending: true }
  );
});

test("Buyer Dashboard cancellation is limited to unpaid orders with an open checkout", () => {
  assert.equal(canCancelCheckoutOrder({
    status: "pending",
    paymentStatus: "unpaid",
    canCancelCheckout: true,
  }), true);
  assert.equal(canCancelCheckoutOrder({
    status: "pending",
    paymentStatus: "unpaid",
    canCancelCheckout: false,
  }), false);
  assert.equal(canCancelCheckoutOrder({
    status: "pending",
    paymentStatus: "paid",
    canCancelCheckout: true,
  }), false);
  assert.equal(canCancelCheckoutOrder({
    status: "confirmed",
    paymentStatus: "unpaid",
    canCancelCheckout: true,
  }), false);
  assert.equal(canCancelCheckoutOrder({
    status: "shipped",
    paymentStatus: "paid",
    canCancelCheckout: true,
  }), false);
  assert.equal(canCancelCheckoutOrder({
    status: "delivered",
    paymentStatus: "paid",
    canCancelCheckout: true,
  }), false);
  assert.equal(canCancelCheckoutOrder({
    status: "cancelled",
    paymentStatus: "failed",
    canCancelCheckout: true,
  }), false);
});

test("Continue Payment is available only for unpaid pending orders", () => {
  assert.equal(canContinuePaymentOrder({
    status: "pending",
    paymentStatus: "unpaid",
    canContinuePayment: true,
  }), true);
  assert.equal(canContinuePaymentOrder({
    status: "pending",
    paymentStatus: "unpaid",
    canContinuePayment: false,
  }), false);
  assert.equal(canContinuePaymentOrder({
    status: "confirmed",
    paymentStatus: "paid",
    canContinuePayment: true,
  }), false);
  assert.equal(canContinuePaymentOrder({
    status: "cancelled",
    paymentStatus: "failed",
    canContinuePayment: true,
  }), false);
  assert.equal(canContinuePaymentOrder({
    status: "cancelled",
    paymentStatus: "failed",
    dashboardOrderStatus: "pending",
    dashboardPaymentStatus: "pending",
    canContinuePayment: true,
  }), true);
});

test("Buyer Dashboard payment badges cover all purchase outcomes", () => {
  const cases = [
    [{ paymentStatus: "unpaid", dashboardPaymentStatus: "pending" }, "Awaiting Payment"],
    [{ paymentStatus: "unpaid", dashboardPaymentStatus: "processing" }, "Processing"],
    [{ paymentStatus: "paid" }, "Paid"],
    [{ paymentStatus: "failed" }, "Failed"],
    [{ status: "cancelled", paymentStatus: "failed", dashboardPaymentStatus: "cancelled" }, "Cancelled"],
    [{ paymentStatus: "unpaid", dashboardPaymentStatus: "expired" }, "Expired"],
  ];

  for (const [order, label] of cases) {
    const status = getDashboardPaymentStatus(order);
    assert.equal(DASHBOARD_PAYMENT_LABELS[status], label);
  }
});

test("Remove History is available only for explicitly cancelled checkouts", () => {
  assert.equal(canRemoveBuyerOrderHistory({
    status: "cancelled",
    paymentStatus: "failed",
    dashboardOrderStatus: "cancelled",
  }), true);
  assert.equal(canRemoveBuyerOrderHistory({
    status: "cancelled",
    paymentStatus: "failed",
    dashboardOrderStatus: "pending",
  }), false);
  assert.equal(canRemoveBuyerOrderHistory({
    status: "confirmed",
    paymentStatus: "paid",
    dashboardOrderStatus: "confirmed",
  }), false);
});

test("buyer checkout cancellation uses the existing cancel API endpoint", async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl;
  let requestOptions;
  globalThis.fetch = async (url, options) => {
    requestUrl = String(url);
    requestOptions = options;
    return new Response(JSON.stringify({ order: { id: "order-123" } }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  try {
    const order = await cancelBuyerCheckout("order-123");
    assert.equal(order.id, "order-123");
    assert.match(requestUrl, /\/api\/buyer\/orders\/order-123\/cancel$/);
    assert.equal(requestOptions.method, "POST");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Continue Payment uses the buyer-owned checkout resume endpoint", async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl;
  let requestOptions;
  globalThis.fetch = async (url, options) => {
    requestUrl = String(url);
    requestOptions = options;
    return new Response(JSON.stringify({
      order: { id: "order-456" },
      checkoutUrl: "https://checkout.stripe.test/session-456",
    }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  try {
    const result = await continueBuyerCheckout("order-456");
    assert.equal(result.order.id, "order-456");
    assert.equal(result.checkoutUrl, "https://checkout.stripe.test/session-456");
    assert.match(requestUrl, /\/api\/buyer\/orders\/order-456\/checkout$/);
    assert.equal(requestOptions.method, "POST");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Remove History uses the buyer order history endpoint", async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl;
  let requestOptions;
  globalThis.fetch = async (url, options) => {
    requestUrl = String(url);
    requestOptions = options;
    return new Response(JSON.stringify({ removed: true }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  try {
    assert.equal(await removeBuyerOrderHistory("order-789"), true);
    assert.match(requestUrl, /\/api\/buyer\/orders\/order-789\/history$/);
    assert.equal(requestOptions.method, "DELETE");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("pending seller application cancellation uses the current application endpoint", async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl;
  let requestOptions;
  globalThis.fetch = async (url, options) => {
    requestUrl = String(url);
    requestOptions = options;
    return new Response(JSON.stringify({ cancelled: true }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  try {
    assert.equal(await cancelCurrentSellerApplication(), true);
    assert.match(requestUrl, /\/api\/buyer\/applications\/current$/);
    assert.equal(requestOptions.method, "DELETE");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
