import { apiFetch, API_ENDPOINTS } from "./api.js";

export const CONDITION_OPTIONS = [
  { value: "new", label: "New" },
  { value: "like-new", label: "Like New" },
  { value: "used", label: "Used" },
  { value: "refurbished", label: "Refurbished" },
];

export const CONDITION_LABELS = Object.fromEntries(
  CONDITION_OPTIONS.map((item) => [item.value, item.label])
);

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: Low to high" },
  { value: "price_desc", label: "Price: High to low" },
  { value: "views", label: "Most viewed" },
];

export const STATUS_META = {
  pending: { label: "Pending review", variant: "secondary" },
  approved: { label: "Approved", variant: "default" },
  rejected: { label: "Rejected", variant: "destructive" },
  sold: { label: "Sold", variant: "outline" },
  active: { label: "Active", variant: "default" },
};

export const getListingSaleStatus = (listing) => {
  if (listing?.status === "sold" && listing.availabilityStatus !== "reserved") {
    return { label: "Sold", variant: "outline", reservationPending: false };
  }
  if (listing?.status === "approved" || listing?.availabilityStatus === "reserved") {
    return { label: "Available", variant: "default", reservationPending: listing.availabilityStatus === "reserved" };
  }
  return null;
};

export const formatPrice = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "$0.00";
  const currency = (process.env.NEXT_PUBLIC_CURRENCY || "USD").toUpperCase();
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: numeric % 1 === 0 ? 0 : 2,
  }).format(numeric);
};

export const buildQueryString = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, raw] of Object.entries(params)) {
    if (raw === undefined || raw === null || raw === "") continue;
    search.set(key, String(raw));
  }
  const str = search.toString();
  return str ? `?${str}` : "";
};

export const getCategories = async () => {
  const data = await apiFetch(API_ENDPOINTS.categories);
  return data?.categories || [];
};

export const getListings = (params = {}) =>
  apiFetch(`${API_ENDPOINTS.listings}${buildQueryString(params)}`);

export const getCategoryListings = (categoryId, params = {}) =>
  apiFetch(
    `${API_ENDPOINTS.listingsByCategory(categoryId)}${buildQueryString(params)}`
  );

export const getListingById = async (id) => {
  const data = await apiFetch(API_ENDPOINTS.listingById(id));
  return data?.listing || null;
};

export const getSellerListings = (params = {}) =>
  apiFetch(`${API_ENDPOINTS.sellerListings}${buildQueryString(params)}`);

export const getSellerListingById = async (id) => {
  const data = await apiFetch(API_ENDPOINTS.sellerListingById(id));
  return data?.listing || null;
};

export const createSellerListing = async (payload) => {
  const data = await apiFetch(API_ENDPOINTS.sellerListings, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data?.listing;
};

export const uploadSellerImage = async ({ image, name }) => {
  const data = await apiFetch(API_ENDPOINTS.sellerImageUpload, {
    method: "POST",
    body: JSON.stringify({ image, name }),
  });
  return data?.image?.url;
};

export const updateSellerListing = async (id, payload) => {
  const data = await apiFetch(API_ENDPOINTS.sellerListingById(id), {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return data?.listing;
};

export const updateSellerListingStatus = async (id, status) => {
  const data = await apiFetch(`${API_ENDPOINTS.sellerListingById(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return data?.listing;
};

export const deleteSellerListing = (id) =>
  apiFetch(API_ENDPOINTS.sellerListingById(id), {
    method: "DELETE",
  });
