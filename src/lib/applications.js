import { apiFetch, API_ENDPOINTS } from "./api.js";

export const APPLICATION_STATUS_META = {
  pending: { label: "Pending review", variant: "secondary" },
  approved: { label: "Approved", variant: "default" },
  rejected: { label: "Rejected", variant: "destructive" },
};

export const getCurrentSellerApplication = async () => {
  const data = await apiFetch(API_ENDPOINTS.buyer.currentApplication);
  return data?.application || null;
};

export const submitSellerApplication = async (payload) => {
  const data = await apiFetch(API_ENDPOINTS.buyer.applications, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data?.application;
};

export const cancelCurrentSellerApplication = async () => {
  const data = await apiFetch(API_ENDPOINTS.buyer.currentApplication, {
    method: "DELETE",
  });
  return data?.cancelled === true;
};
