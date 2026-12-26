// Requests go to same-origin `/api/*`, proxied to the backend by next.config.mjs.
export const API_BASE_URL = "";

export const API_ENDPOINTS = {
  health: "/api/health",
  auth: {
    signUp: "/api/auth/sign-up/email",
    signIn: "/api/auth/sign-in/email",
    signOut: "/api/auth/sign-out",
    session: "/api/auth/get-session",
    token: "/api/auth/token",
  },
  me: "/api/me",
  meImage: "/api/me/image",
  assistant: {
    query: "/api/assistant/query",
  },
  contact: "/api/contact",
  categories: "/api/categories",
  listings: "/api/listings",
  listingsByCategory: (id) => `/api/listings/category/${id}`,
  listingById: (id) => `/api/listings/${id}`,
  listingReviews: (id) => `/api/listings/${id}/reviews`,
  sellerListings: "/api/seller/listings",
  sellerListingById: (id) => `/api/seller/listings/${id}`,
  sellerImageUpload: "/api/seller/images",
  sellerOrders: "/api/seller/orders",
  sellerProfile: "/api/seller/profile",
  sellerOrderById: (id) => `/api/seller/orders/${id}`,
  buyer: {
    applications: "/api/buyer/applications",
    currentApplication: "/api/buyer/applications/current",
    orders: "/api/buyer/orders",
    orderById: (id) => `/api/buyer/orders/${id}`,
    continueOrderCheckout: (id) => `/api/buyer/orders/${id}/checkout`,
    cancelOrderCheckout: (id) => `/api/buyer/orders/${id}/cancel`,
    removeOrderHistory: (id) => `/api/buyer/orders/${id}/history`,
    orderReview: (id) => `/api/buyer/orders/${id}/review`,
    wishlist: "/api/buyer/wishlist",
    wishlistItem: (id) => `/api/buyer/wishlist/${id}`,
  },
  admin: {
    status: "/api/admin/status",
    notifications: "/api/admin/notifications",
    auditLogs: "/api/admin/audit-logs",
    images: "/api/admin/images",
    sellers: "/api/admin/sellers",
    sellerById: (id) => `/api/admin/sellers/${id}`,
    sellerStatus: (id) => `/api/admin/sellers/${id}/status`,
    users: "/api/admin/users",
    userById: (id) => `/api/admin/users/${id}`,
    userOrders: (id) => `/api/admin/users/${id}/orders`,
    userPromote: (id) => `/api/admin/users/${id}/promote`,
    userStatus: (id) => `/api/admin/users/${id}/status`,
    analytics: "/api/admin/analytics",
    categories: "/api/admin/categories",
    categoryById: (id) => `/api/admin/categories/${id}`,
    categoryStatus: (id) => `/api/admin/categories/${id}/status`,
    applications: "/api/admin/applications",
    applicationById: (id) => `/api/admin/applications/${id}`,
    applicationReview: (id) => `/api/admin/applications/${id}/review`,
    applicationReconsider: (id) => `/api/admin/applications/${id}/reconsider`,
    listings: "/api/admin/listings",
    listingById: (id) => `/api/admin/listings/${id}`,
    listingReview: (id) => `/api/admin/listings/${id}/review`,
    listingStatus: (id) => `/api/admin/listings/${id}/status`,
    listingFeatured: (id) => `/api/admin/listings/${id}/featured`,
    orders: "/api/admin/orders",
    orderById: (id) => `/api/admin/orders/${id}`,
    orderStatus: (id) => `/api/admin/orders/${id}/status`,
    orderRefund: (id) => `/api/admin/orders/${id}/refund`,
    transactions: "/api/admin/transactions",
    transactionsExport: "/api/admin/transactions/export",
    reviews: "/api/admin/reviews",
    reviewById: (id) => `/api/admin/reviews/${id}`,
  },
};

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch(path, options = {}) {
  const url = path.startsWith("http")
    ? path
    : `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    throw new ApiError(
      payload?.error || payload?.message || `Request failed: ${response.status}`,
      response.status,
      payload?.code
    );
  }

  return payload;
}
