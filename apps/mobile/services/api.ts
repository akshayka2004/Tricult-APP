import type { ApiError, ContentBundle } from "@tricult/shared";
import { API_URL } from "./config";

const TIMEOUT_MS = 12_000;

export class RequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function request(path: string, init: RequestInit = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(`${API_URL}${path}`, { ...init, signal: controller.signal });
  } catch {
    throw new RequestError("The event service cannot be reached.", 0);
  } finally {
    clearTimeout(timer);
  }
}

async function failure(response: Response) {
  const body = (await response.json().catch(() => null)) as ApiError | null;
  return new RequestError(body?.message ?? "The request did not work.", response.status);
}

/** Returns null when the saved version is still current. */
export async function fetchBundle(knownVersion?: string): Promise<ContentBundle | null> {
  const response = await request("/v1/bundle", {
    headers: knownVersion ? { "If-None-Match": `"${knownVersion}"` } : undefined,
    // The app keeps its own copy; the platform HTTP cache would hide 304 answers.
    cache: "no-store",
  });
  if (response.status === 304) return null;
  if (!response.ok) throw await failure(response);
  return (await response.json()) as ContentBundle;
}

export async function post(path: string, body: unknown) {
  const response = await request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw await failure(response);
}
