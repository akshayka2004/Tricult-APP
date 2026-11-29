import { type Activity, formatDateTime } from "@tricult/shared";
import { useState } from "react";
import { Linking, View } from "react-native";
import { colors, space } from "@/constants/theme";
import { planReminder, REMINDER_LEAD_MINUTES } from "@/features/reminders";
import { useBundle } from "@/hooks/useContent";
import { remindersSupported } from "@/services/reminders";
import { useReminders } from "@/stores/reminders";
import { Txt } from "./Txt";
import { Button } from "./ui";

/** Optional on-device reminder. Hidden where the platform cannot schedule one. */
export function ReminderControl({ activity }: { activity: Activity }) {
  const { event } = useBundle();
  const reminder = useReminders((s) => s.byActivity[activity.id]);
  const enable = useReminders((s) => s.enable);
  const disable = useReminders((s) => s.disable);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!remindersSupported || (!reminder && !planReminder(activity))) return null;

  const toggle = async () => {
    setBusy(true);
    try {
      if (reminder) await disable(activity.id);
      else {
        const result = await enable(
          activity,
          `Starts ${formatDateTime(activity.startAt, event.timezone)}`,
        );
        setDenied(result === "denied");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: space.sm }}>
      <Button
        tone="secondary"
        busy={busy}
        icon={reminder ? "notifications-off-outline" : "notifications-outline"}
        title={reminder ? "Turn off reminder" : `Remind me ${REMINDER_LEAD_MINUTES} minutes before`}
        onPress={toggle}
      />
      {denied && (
        <>
          <Txt variant="small" color={colors.danger}>
            Notifications are turned off for this app.
          </Txt>
          <Button
            tone="secondary"
            title="Open phone settings"
            onPress={() => Linking.openSettings()}
          />
        </>
      )}
    </View>
  );
}
