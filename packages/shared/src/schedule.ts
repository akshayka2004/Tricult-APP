/** Programme rules used by the app (My Plan) and the dashboard (overlap warnings). */
import type { ActivityStatus, Priority } from "./enums";

export interface Slot {
  id: string;
  startAt: string;
  endAt: string;
  activityStatus: ActivityStatus;
  mapPointId?: string | null;
}

const overlaps = (a: Slot, b: Slot) =>
  Date.parse(a.startAt) < Date.parse(b.endAt) && Date.parse(b.startAt) < Date.parse(a.endAt);

/**
 * For each activity id, the ids it clashes with. Cancelled activities never clash.
 * With `samePlaceOnly`, only activities booked into the same location are reported.
 */
export function findConflicts(
  slots: readonly Slot[],
  options: { samePlaceOnly?: boolean } = {},
): Map<string, string[]> {
  const active = slots
    .filter((s) => s.activityStatus !== "CANCELLED")
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
  const result = new Map<string, string[]>();
  const add = (from: string, to: string) => result.set(from, [...(result.get(from) ?? []), to]);

  for (let i = 0; i < active.length; i++) {
    const a = active[i]!;
    for (let j = i + 1; j < active.length; j++) {
      const b = active[j]!;
      if (Date.parse(b.startAt) >= Date.parse(a.endAt)) break;
      if (!overlaps(a, b)) continue;
      if (options.samePlaceOnly && (!a.mapPointId || a.mapPointId !== b.mapPointId)) continue;
      add(a.id, b.id);
      add(b.id, a.id);
    }
  }
  return result;
}

export type LiveState = "upcoming" | "live" | "ended" | "cancelled";

export function liveState(slot: Slot, now: number = Date.now()): LiveState {
  if (slot.activityStatus === "CANCELLED") return "cancelled";
  if (slot.activityStatus === "COMPLETED" || now >= Date.parse(slot.endAt)) return "ended";
  return now >= Date.parse(slot.startAt) ? "live" : "upcoming";
}

const PRIORITY_RANK: Record<Priority, number> = { URGENT: 2, IMPORTANT: 1, NORMAL: 0 };

export interface Rankable {
  priority: Priority;
  pinned: boolean;
  publishedAt: string;
}

/** Urgent first, then pinned, then important, then newest. */
export function sortAnnouncements<T extends Rankable>(items: readonly T[]): T[] {
  return [...items].sort(
    (a, b) =>
      Number(b.priority === "URGENT") - Number(a.priority === "URGENT") ||
      Number(b.pinned) - Number(a.pinned) ||
      PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] ||
      Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
  );
}

const fold = (value: string) => value.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** True when every word of the query appears in one of the texts. */
export function matchesQuery(query: string, texts: ReadonlyArray<string | null | undefined>) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const haystack = fold(texts.filter(Boolean).join(" "));
  return words.every((w) => haystack.includes(w));
}
