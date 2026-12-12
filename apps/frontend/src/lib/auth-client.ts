import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  /** Same-origin `/api/auth` in the browser (proxied to backend via Next.js rewrites) */
  baseURL: typeof window !== "undefined" ? window.location.origin : undefined,
  fetchOptions: { credentials: "include" },
});
