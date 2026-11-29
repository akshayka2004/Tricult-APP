/** Anonymous, batched usage counts. Losing some while offline is acceptable. */
import type { AnalyticsBatch, AnalyticsType } from "@tricult/shared";
import { useSettings } from "@/stores/settings";
import { post } from "./api";
import { DEMO } from "./demo";

const MAX_QUEUE = 50;
const DELAY_MS = 10_000;

let queue: AnalyticsBatch["events"] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

export function track(type: AnalyticsType, targetId?: string, query?: string) {
  if (DEMO || !useSettings.getState().shareUsage) return;
  queue.push({ type, targetId, query: query?.slice(0, 60) });
  if (queue.length > MAX_QUEUE) queue = queue.slice(-MAX_QUEUE);
  timer ??= setTimeout(flushAnalytics, DELAY_MS);
}

export async function flushAnalytics() {
  if (timer) clearTimeout(timer);
  timer = null;
  if (!queue.length || !useSettings.getState().shareUsage) {
    queue = [];
    return;
  }
  const batch = queue;
  queue = [];
  try {
    await post("/v1/analytics", { events: batch });
  } catch {
    queue = [...batch, ...queue].slice(-MAX_QUEUE);
  }
}
