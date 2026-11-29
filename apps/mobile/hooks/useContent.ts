import { onlineManager } from "@tanstack/react-query";
import type { ContentBundle, EventModule, PublicMedia } from "@tricult/shared";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useContentQuery } from "@/services/content";
import { DEMO } from "@/services/demo";

export function useContent() {
  const query = useContentQuery();
  const online = useSyncExternalStore(
    (listener) => onlineManager.subscribe(listener),
    () => onlineManager.isOnline(),
    () => true,
  );
  const [refreshing, setRefreshing] = useState(false);
  const refetch = query.refetch;
  /** Refresh started by the person, so only that shows a spinner. */
  const refresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  return {
    bundle: query.data?.bundle ?? null,
    /** The server answered that nothing is published. */
    unpublished: query.data ? query.data.bundle === null : false,
    checkedAt: query.data?.checkedAt ?? null,
    loading: !query.data && !query.isError && (online || DEMO),
    /** The latest attempt failed, so what is shown is the saved copy. */
    stale: !DEMO && (!online || query.isError),
    error: query.error,
    refresh,
    refreshing,
  };
}

/** For screens rendered only once content exists (see ContentGate). */
export function useBundle(): ContentBundle {
  const { bundle } = useContent();
  if (!bundle) throw new Error("Content is not loaded");
  return bundle;
}

export const hasModule = (bundle: ContentBundle, module: EventModule) =>
  bundle.event.enabledModules.includes(module);

export const mediaFor = (
  bundle: ContentBundle,
  id: string | null | undefined,
): PublicMedia | null => (id ? bundle.media[id] : null) ?? null;

/** Re-renders on an interval so countdowns and "happening now" stay correct. */
export function useNow(everyMs = 30_000) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return now;
}
