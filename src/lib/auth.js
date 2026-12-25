import { apiFetch, API_ENDPOINTS } from "./api.js";

export const signIn = (credentials) =>
  apiFetch(API_ENDPOINTS.auth.signIn, {
    method: "POST",
    body: JSON.stringify(credentials),
  });

export const signUp = (details) =>
  apiFetch(API_ENDPOINTS.auth.signUp, {
    method: "POST",
    body: JSON.stringify(details),
  });

export const signOut = () =>
  apiFetch(API_ENDPOINTS.auth.signOut, { method: "POST" });

export const getSessionUser = async () => {
  const result = await apiFetch(API_ENDPOINTS.auth.session);
  return result?.user || null;
};

/** Merges BetterAuth's session user with the profile loaded from MongoDB. */
export const getCurrentUser = async () => {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return null;

  const profile = await apiFetch(API_ENDPOINTS.me);
  return { ...profile.user, ...sessionUser };
};

export const updateProfile = (details) =>
  apiFetch(API_ENDPOINTS.me, {
    method: "PATCH",
    body: JSON.stringify(details),
  });

export const uploadProfileImage = ({ image, name }) =>
  apiFetch(API_ENDPOINTS.meImage, {
    method: "POST",
    body: JSON.stringify({ image, name }),
  });

export const updateSellerProfile = (details) =>
  apiFetch(API_ENDPOINTS.sellerProfile, {
    method: "PATCH",
    body: JSON.stringify(details),
  });
