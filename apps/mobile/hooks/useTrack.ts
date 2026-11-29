import type { AnalyticsType } from "@tricult/shared";
import { useEffect, useRef } from "react";
import { track } from "@/services/analytics";

/** Counts a view once each time a different item is opened. */
export function useTrackView(type: AnalyticsType, id?: string) {
  useEffect(() => {
    if (id) track(type, id);
  }, [type, id]);
}

/** Records what people search for after they pause typing. */
export function useTrackSearch(query: string) {
  const last = useRef("");
  useEffect(() => {
    const value = query.trim().toLowerCase();
    if (value.length < 3 || value === last.current) return;
    const timer = setTimeout(() => {
      last.current = value;
      track("search", undefined, value);
    }, 1500);
    return () => clearTimeout(timer);
  }, [query]);
}
