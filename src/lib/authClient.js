import { createAuthClient } from "better-auth/client";

export const authClient = createAuthClient({
  // Uses window.location.origin (/api/auth) so OAuth and session cookies stay first-party.
  fetchOptions: {
    credentials: "include",
  },
});
