import type { Activity } from "@tricult/shared";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { planReminder, reminderChanges } from "@/features/reminders";
import { cancelReminder, scheduleReminder } from "@/services/reminders";
import { persisted } from "./persist";

export interface Reminder {
  notificationId: string;
  at: string;
}

export type ReminderResult = "set" | "denied" | "too-late";

interface State {
  byActivity: Record<string, Reminder>;
  enable: (activity: Activity, body: string) => Promise<ReminderResult>;
  disable: (activityId: string) => Promise<void>;
  /** Moves or removes reminders after the programme changes. */
  sync: (activities: Activity[], describe: (a: Activity) => string) => Promise<void>;
}

export const useReminders = create<State>()(
  persist(
    (set, get) => ({
      byActivity: {},
      async enable(activity, body) {
        const at = planReminder(activity);
        if (!at) return "too-late";
        const notificationId = await scheduleReminder(activity.title, body, at, activity.id);
        if (!notificationId) return "denied";
        set({
          byActivity: {
            ...get().byActivity,
            [activity.id]: { notificationId, at: at.toISOString() },
          },
        });
        return "set";
      },
      async disable(activityId) {
        const reminder = get().byActivity[activityId];
        if (!reminder) return;
        await cancelReminder(reminder.notificationId);
        const byActivity = { ...get().byActivity };
        delete byActivity[activityId];
        set({ byActivity });
      },
      async sync(activities, describe) {
        for (const change of reminderChanges(get().byActivity, activities)) {
          await get().disable(change.id);
          if (change.activity) await get().enable(change.activity, describe(change.activity));
        }
      },
    }),
    { name: "tricult.reminders.v1", storage: persisted },
  ),
);
