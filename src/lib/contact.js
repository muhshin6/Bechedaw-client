import { API_ENDPOINTS, apiFetch } from "./api.js";

/**
 * Sends a contact-form message to POST /api/contact.
 * The server validates, rate limits, and delivers it over SMTP.
 */
export async function sendContactMessage({ name, email, message }) {
  return apiFetch(API_ENDPOINTS.contact, {
    method: "POST",
    body: JSON.stringify({ name, email, message }),
  });
}
