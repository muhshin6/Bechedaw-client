import { apiFetch, API_ENDPOINTS } from "./api.js";
import { buildQueryString } from "./listings.js";

export const createCheckoutOrder = async (payload) =>
  apiFetch(API_ENDPOINTS.buyer.orders, {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const getBuyerOrders = (params = {}) =>
  apiFetch(`${API_ENDPOINTS.buyer.orders}${buildQueryString(params)}`);

export const getBuyerOrder = async (id) => {
  const data = await apiFetch(API_ENDPOINTS.buyer.orderById(id));
  return data?.order || null;
};

export const cancelBuyerCheckout = async (id) => {
  const data = await apiFetch(API_ENDPOINTS.buyer.cancelOrderCheckout(id), {
    method: "POST",
  });
  return data?.order || null;
};

export const continueBuyerCheckout = async (id) => {
  const data = await apiFetch(API_ENDPOINTS.buyer.continueOrderCheckout(id), {
    method: "POST",
  });
  return {
    order: data?.order || null,
    checkoutUrl: data?.checkoutUrl || null,
    alreadyPaid: data?.alreadyPaid === true,
  };
};

export const removeBuyerOrderHistory = async (id) => {
  const data = await apiFetch(API_ENDPOINTS.buyer.removeOrderHistory(id), {
    method: "DELETE",
  });
  return data?.removed === true;
};

export const canRemoveBuyerOrderHistory = (order) =>
  order?.status === "cancelled" &&
  order.paymentStatus === "failed" &&
  order.dashboardOrderStatus === "cancelled";

export const canContinuePaymentOrder = (order) =>
  (order?.dashboardOrderStatus || order?.status) === "pending" &&
  (order.dashboardPaymentStatus === "pending" || order.paymentStatus === "unpaid") &&
  order.canContinuePayment === true;

export const canCancelCheckoutOrder = (order) =>
  order?.status === "pending" &&
  order.paymentStatus === "unpaid" &&
  order.canCancelCheckout === true;

export const getPaidOrdersQuery = ({ page, limit }) => ({
  page,
  limit,
  paymentStatus: "paid",
});

export const DASHBOARD_PAYMENT_LABELS = {
  unpaid: "Awaiting Payment",
  pending: "Awaiting Payment",
  processing: "Processing",
  paid: "Paid",
  failed: "Failed",
  cancelled: "Cancelled",
  expired: "Expired",
  refunded: "Refunded",
  unavailable: "Checkout unavailable",
  verification_unavailable: "Status unavailable",
};

export const DASHBOARD_PAYMENT_VARIANTS = {
  unpaid: "secondary",
  pending: "secondary",
  processing: "secondary",
  paid: "default",
  failed: "destructive",
  cancelled: "destructive",
  expired: "outline",
  refunded: "outline",
  unavailable: "outline",
  verification_unavailable: "outline",
};

export const getDashboardPaymentStatus = (order) =>
  order?.dashboardPaymentStatus || order?.paymentStatus || "verification_unavailable";

export const getSellerOrders = (params = {}) =>
  apiFetch(`${API_ENDPOINTS.sellerOrders}${buildQueryString(params)}`);

export const getSellerOrder = async (id) => {
  const data = await apiFetch(API_ENDPOINTS.sellerOrderById(id));
  return data?.order || null;
};

export const updateSellerOrderStatus = async (id, status) => {
  const data = await apiFetch(`${API_ENDPOINTS.sellerOrderById(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return data?.order || null;
};

export const ORDER_STATUS_LABELS = {
  pending: "Awaiting Payment",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export const PAYMENT_STATUS_LABELS = {
  unpaid: "Unpaid",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

export const PAYMENT_STATUS_VARIANTS = {
  unpaid: "secondary",
  paid: "default",
  failed: "destructive",
  refunded: "outline",
};

export const getPaymentStatusLabel = (status, role) => {
  if (role === "seller" && ["unpaid", "failed"].includes(status)) return "Unpaid";
  return PAYMENT_STATUS_LABELS[status] || status;
};

export const getPaymentStatusVariant = (status, role) => {
  if (role === "seller" && ["unpaid", "failed"].includes(status)) return "secondary";
  return PAYMENT_STATUS_VARIANTS[status] || "outline";
};
