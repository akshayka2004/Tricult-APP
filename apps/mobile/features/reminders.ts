import type { Activity } from "@tricult/shared";

export const REMINDER_LEAD_MINUTES = 15;

/** When to remind, or null if that moment has passed or the activity is off. */
export function planReminder(activity: Activity, now = Date.now()): Date | null {
  if (activity.activityStatus === "CANCELLED") return null;
  const at = Date.parse(activity.startAt) - REMINDER_LEAD_MINUTES * 60_000;
  return at > now ? new Date(at) : null;
}

/** Reminders that no longer match the programme. `activity` is set when one should be re-made. */
export function reminderChanges(
  reminders: Record<string, { at: string }>,
  activities: Activity[],
  now = Date.now(),
) {
  const byId = new Map(activities.map((a) => [a.id, a]));
  return Object.entries(reminders).flatMap(([id, reminder]) => {
    const activity = byId.get(id);
    const at = activity ? planReminder(activity, now) : null;
    if (at?.toISOString() === reminder.at) return [];
    // A reminder that has already fired is left alone.
    if (activity && !at && Date.parse(reminder.at) <= now) return [];
    return [{ id, activity: at ? activity! : null }];
  });
}
