/** Programme filtering and grouping, independent of the screens that show it. */
import {
  type Activity,
  type ActivityCategory,
  dayKey,
  findConflicts,
  labelFor,
  matchesQuery,
  zonedParts,
} from "@tricult/shared";

export type TimeOfDay = "morning" | "afternoon" | "evening";

export interface ProgrammeFilters {
  query?: string;
  day?: string | null;
  time?: TimeOfDay | null;
  categories?: readonly ActivityCategory[];
  cultureId?: string | null;
  mapPointId?: string | null;
}

export const categoryName = (a: Activity) => a.customCategory || labelFor(a.category);

export function timeOfDay(activity: Activity, timeZone: string): TimeOfDay {
  const { hour } = zonedParts(activity.startAt, timeZone);
  return hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
}

export function filterActivities(
  activities: readonly Activity[],
  filters: ProgrammeFilters,
  timeZone: string,
) {
  const { query, day, time, categories, cultureId, mapPointId } = filters;
  return activities.filter(
    (a) =>
      (!day || dayKey(a.startAt, timeZone) === day) &&
      (!time || timeOfDay(a, timeZone) === time) &&
      (!categories?.length || categories.includes(a.category)) &&
      (!cultureId || a.cultureId === cultureId) &&
      (!mapPointId || a.mapPointId === mapPointId) &&
      (!query || matchesQuery(query, [a.title, a.description, a.host, categoryName(a)])),
  );
}

export const programmeDays = (activities: readonly Activity[], timeZone: string) =>
  [...new Set(activities.map((a) => dayKey(a.startAt, timeZone)))].sort();

export function groupByDay(activities: readonly Activity[], timeZone: string) {
  const sorted = [...activities].sort(
    (a, b) => Date.parse(a.startAt) - Date.parse(b.startAt) || a.title.localeCompare(b.title),
  );
  return programmeDays(sorted, timeZone).map((day) => ({
    day,
    data: sorted.filter((a) => dayKey(a.startAt, timeZone) === day),
  }));
}

/** Today's activities, or the next day that has any. */
export function highlightDay(activities: readonly Activity[], timeZone: string, now = Date.now()) {
  const today = dayKey(now, timeZone);
  const day = programmeDays(activities, timeZone).find((d) => d >= today);
  if (!day) return null;
  return { day, isToday: day === today, items: filterActivities(activities, { day }, timeZone) };
}

export const upcoming = (activities: readonly Activity[], now = Date.now()) =>
  activities
    .filter((a) => a.activityStatus !== "CANCELLED" && Date.parse(a.endAt) > now)
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));

/** Clashing titles for each saved activity. */
export function planConflicts(saved: readonly Activity[]) {
  const titles = new Map(saved.map((a) => [a.id, a.title]));
  return new Map(
    [...findConflicts(saved)].map(([id, others]) => [id, others.map((o) => titles.get(o)!)]),
  );
}
