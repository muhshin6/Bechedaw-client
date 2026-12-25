import { apiFetch, API_ENDPOINTS } from "./api.js";

export const getWishlist = async () => {
  const result = await apiFetch(API_ENDPOINTS.buyer.wishlist);
  return result?.listings || [];
};

export const addWishlistItem = (listingId) =>
  apiFetch(API_ENDPOINTS.buyer.wishlistItem(listingId), { method: "POST" });

export const removeWishlistItem = (listingId) =>
  apiFetch(API_ENDPOINTS.buyer.wishlistItem(listingId), { method: "DELETE" });
