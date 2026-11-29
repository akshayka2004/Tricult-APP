/** Browser-side calls to the API through the dashboard's own server. */
import type { ApiError } from "@tricult/shared";

export class RequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details: NonNullable<ApiError["details"]> = [],
  ) {
    super(message);
  }
}

export async function api<T = unknown>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const { method = "GET", body } = options;
  const form = body instanceof FormData;
  const response = await fetch(`/api/admin/${path}`, {
    method,
    headers: body && !form ? { "content-type": "application/json" } : undefined,
    body: body ? (form ? body : JSON.stringify(body)) : undefined,
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401) {
      // The cookie outlived the session; clear it so sign-in is shown.
      await fetch("/api/session", { method: "DELETE" });
      window.location.assign("/login");
    }
    throw new RequestError(data?.message ?? "The request failed", response.status, data?.details);
  }
  return data as T;
}

/** "?a=1&b=2" from the values that are set. */
export function query(values: Record<string, string | number | null | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== null && value !== undefined && value !== "") params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}
