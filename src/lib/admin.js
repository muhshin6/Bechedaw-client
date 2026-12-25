import { apiFetch, API_BASE_URL, API_ENDPOINTS } from "./api.js";
import { buildQueryString } from "./listings.js";

/* Notifications & audit */
export const getAdminNotifications = () => apiFetch(API_ENDPOINTS.admin.notifications);
export const getAdminAuditLogs = (params = {}) =>
  apiFetch(`${API_ENDPOINTS.admin.auditLogs}${buildQueryString(params)}`);

/* Shared image upload */
export const uploadAdminImage = async ({ image, name }) => {
  const data = await apiFetch(API_ENDPOINTS.admin.images, {
    method: "POST",
    body: JSON.stringify({ image, name }),
  });
  return data?.image?.url || null;
};

/* Categories */
export const getAdminCategories = (params = {}) =>
  apiFetch(`${API_ENDPOINTS.admin.categories}${buildQueryString(params)}`);

export const createAdminCategory = (payload) =>
  apiFetch(API_ENDPOINTS.admin.categories, {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateAdminCategory = (id, payload) =>
  apiFetch(API_ENDPOINTS.admin.categoryById(id), {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

export const setAdminCategoryActive = (id, isActive) =>
  apiFetch(API_ENDPOINTS.admin.categoryStatus(id), {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });

export const deleteAdminCategory = (id) =>
  apiFetch(API_ENDPOINTS.admin.categoryById(id), { method: "DELETE" });

/* Seller applications */
export const getAdminApplications = (params = {}) =>
  apiFetch(`${API_ENDPOINTS.admin.applications}${buildQueryString(params)}`);

export const getAdminApplication = async (id) => {
  const data = await apiFetch(API_ENDPOINTS.admin.applicationById(id));
  return data?.application || null;
};

export const reviewAdminApplication = async (id, status) => {
  const data = await apiFetch(API_ENDPOINTS.admin.applicationReview(id), {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return data?.application;
};

export const reconsiderAdminApplication = async (id) => {
  const data = await apiFetch(API_ENDPOINTS.admin.applicationReconsider(id), {
    method: "POST",
  });
  return data?.application;
};

/* Registered sellers */
export const getAdminSellers = (params = {}) =>
  apiFetch(`${API_ENDPOINTS.admin.sellers}${buildQueryString(params)}`);

export const getAdminSellerDetails = (id) =>
  apiFetch(API_ENDPOINTS.admin.sellerById(id));

export const setAdminSellerStatus = async (id, status) => {
  const data = await apiFetch(API_ENDPOINTS.admin.sellerStatus(id), {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return data?.seller || null;
};

/* User management and marketplace analytics */
export const getAdminUsers = (params = {}) =>
  apiFetch(`${API_ENDPOINTS.admin.users}${buildQueryString(params)}`);

export const getAdminUser = async (id) => {
  const data = await apiFetch(API_ENDPOINTS.admin.userById(id));
  return data?.user || null;
};

export const getAdminUserOrders = (id, params = {}) =>
  apiFetch(`${API_ENDPOINTS.admin.userOrders(id)}${buildQueryString(params)}`);

export const promoteAdminUser = async (id) => {
  const data = await apiFetch(API_ENDPOINTS.admin.userPromote(id), {
    method: "POST",
  });
  return data?.user || null;
};

export const setAdminUserBanned = async (id, isBanned) => {
  const data = await apiFetch(API_ENDPOINTS.admin.userStatus(id), {
    method: "PATCH",
    body: JSON.stringify({ isBanned }),
  });
  return data?.user || null;
};

export const getAdminAnalytics = (params = {}) =>
  apiFetch(`${API_ENDPOINTS.admin.analytics}${buildQueryString(params)}`);

/* Listing moderation */
export const getAdminListings = (params = {}) =>
  apiFetch(`${API_ENDPOINTS.admin.listings}${buildQueryString(params)}`);

export const getAdminListing = async (id) => {
  const data = await apiFetch(API_ENDPOINTS.admin.listingById(id));
  return data?.listing || null;
};

export const reviewAdminListing = async (id, status) => {
  const data = await apiFetch(API_ENDPOINTS.admin.listingReview(id), {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return data?.listing;
};

export const setAdminListingStatus = async (id, status) => {
  const data = await apiFetch(API_ENDPOINTS.admin.listingStatus(id), {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return data?.listing;
};

export const setAdminListingFeatured = async (id, isFeatured) => {
  const data = await apiFetch(API_ENDPOINTS.admin.listingFeatured(id), {
    method: "PATCH",
    body: JSON.stringify({ isFeatured }),
  });
  return data?.listing;
};

/* Orders */
export const getAdminOrders = (params = {}) =>
  apiFetch(`${API_ENDPOINTS.admin.orders}${buildQueryString(params)}`);

export const getAdminOrder = async (id) => {
  const data = await apiFetch(API_ENDPOINTS.admin.orderById(id));
  return data?.order || null;
};

export const setAdminOrderStatus = async (id, status) => {
  const data = await apiFetch(API_ENDPOINTS.admin.orderStatus(id), {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return data?.order;
};

export const refundAdminOrder = async (id) => {
  const data = await apiFetch(API_ENDPOINTS.admin.orderRefund(id), {
    method: "POST",
  });
  return data?.order;
};

/* Transactions */
export const getAdminTransactions = (params = {}) =>
  apiFetch(`${API_ENDPOINTS.admin.transactions}${buildQueryString(params)}`);

export const getAdminTransactionsCsvUrl = (params = {}) =>
  `${API_BASE_URL}${API_ENDPOINTS.admin.transactionsExport}${buildQueryString(params)}`;

/* Reviews */
export const getAdminReviews = (params = {}) =>
  apiFetch(`${API_ENDPOINTS.admin.reviews}${buildQueryString(params)}`);

export const deleteAdminReview = (id) =>
  apiFetch(API_ENDPOINTS.admin.reviewById(id), { method: "DELETE" });
