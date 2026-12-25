import { apiFetch, API_ENDPOINTS } from "./api.js";

export const askAssistant = (message) =>
  apiFetch(API_ENDPOINTS.assistant.query, {
    method: "POST",
    body: JSON.stringify({ message }),
  });

export const isSafeAssistantListingUrl = (url) =>
  typeof url === "string" && /^\/listings\/[0-9a-fA-F]{24}$/.test(url);

export const ASSISTANT_SUGGESTIONS = [
  "Show me laptops under 1000",
  "What furniture is available?",
  "Any items in Dhaka?",
];
