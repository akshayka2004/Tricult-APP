/**
 * Published content. One document is downloaded, saved on the device and refreshed while the
 * app is open, so organiser changes appear without an update and everything works offline.
 */
import { QueryClient, useQuery } from "@tanstack/react-query";
import type { ContentBundle } from "@tricult/shared";
import { Image } from "expo-image";
import { fetchBundle, RequestError } from "./api";
import { mediaUrl } from "./config";
import { DEMO, demoBundle } from "./demo";
import { storage } from "./storage";

const CACHE_KEY = "tricult.content.v1";
export const REFRESH_MS = 30_000;

export interface Snapshot {
  /** Null when the organiser has not published an event. */
  bundle: ContentBundle | null;
  /** When the content was last confirmed with the server. */
  checkedAt: number;
}

const KEY = ["content"] as const;

export const queryClient = new QueryClient({
  defaultOptions: { queries: { gcTime: Infinity, retry: 1 } },
});

/** Puts the saved copy in memory before the first screen draws. */
export async function restoreContent() {
  if (DEMO) return;
  try {
    const saved = await storage.getItem(CACHE_KEY);
    if (saved) {
      const snapshot = JSON.parse(saved) as Snapshot;
      queryClient.setQueryData(KEY, snapshot, { updatedAt: 0 });
    }
  } catch {
    await storage.removeItem(CACHE_KEY);
  }
}

/** Saves the map and key artwork for offline use. */
function warmImages(bundle: ContentBundle) {
  const { event, cultures, businesses, media } = bundle;
  const ids = [
    event.mapMediaId,
    event.heroMediaId,
    event.logoMediaId,
    ...cultures.map((c) => c.coverMediaId),
    ...businesses.flatMap((b) => [b.logoMediaId, b.coverMediaId]),
  ];
  const urls = ids.flatMap((id) => (id && media[id] ? [mediaUrl(media[id].url)] : []));
  if (urls.length) Image.prefetch(urls, "disk").catch(() => {});
}

async function load(): Promise<Snapshot> {
  if (DEMO) return { bundle: demoBundle, checkedAt: Date.now() };
  const previous = queryClient.getQueryData<Snapshot>(KEY);
  try {
    const fresh = await fetchBundle(previous?.bundle?.version);
    const snapshot: Snapshot = {
      bundle: fresh ?? previous?.bundle ?? null,
      checkedAt: Date.now(),
    };
    if (fresh) warmImages(fresh);
    await storage.setItem(CACHE_KEY, JSON.stringify(snapshot));
    return snapshot;
  } catch (error) {
    // "No published event" is an answer, not a network failure.
    if (!(error instanceof RequestError) || error.status !== 404) throw error;
    await storage.removeItem(CACHE_KEY);
    return { bundle: null, checkedAt: Date.now() };
  }
}

export function useContentQuery() {
  return useQuery({
    queryKey: KEY,
    queryFn: load,
    refetchInterval: DEMO ? false : REFRESH_MS,
    staleTime: 10_000,
    // Built-in content needs no network.
    networkMode: DEMO ? "always" : "online",
  });
}
