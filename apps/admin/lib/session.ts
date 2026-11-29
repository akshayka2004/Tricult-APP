/** Server-only: the administrator's token lives in an HttpOnly cookie, never in page scripts. */
export const SESSION_COOKIE = "tricult_admin";

export const API_URL = (process.env.API_INTERNAL_URL || "http://localhost:4000").replace(/\/$/, "");

export const secureCookies = () => process.env.NODE_ENV === "production";

/**
 * Blocks cross-site requests that would ride on the cookie. SameSite=Strict already does this
 * in current browsers; the origin check is a second line.
 */
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
