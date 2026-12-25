import { apiFetch, API_ENDPOINTS } from "./api.js";

export const getListingReviews = (id) => apiFetch(API_ENDPOINTS.listingReviews(id));

export const getBuyerOrderReview = (id) => apiFetch(API_ENDPOINTS.buyer.orderReview(id));

export const createBuyerOrderReview = async (id, payload) => {
  const result = await apiFetch(API_ENDPOINTS.buyer.orderReview(id), {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return result?.review;
};
