/** Phone reminders. The web build has no scheduled notifications, so the control is hidden. */
export const remindersSupported: boolean = false;

export async function scheduleReminder(
  _title: string,
  _body: string,
  _at: Date,
  _activityId: string,
): Promise<string | null> {
  return null;
}

export async function cancelReminder(_notificationId: string): Promise<void> {}
