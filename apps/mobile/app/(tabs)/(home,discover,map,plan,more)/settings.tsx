import { formatDateTime } from "@tricult/shared";
import { router } from "expo-router";
import { useState } from "react";
import { Switch, View } from "react-native";
import { Fact, Panel } from "@/components/detail";
import { Screen } from "@/components/Screen";
import { Txt } from "@/components/Txt";
import { Button, openLink, Section } from "@/components/ui";
import { colors, space } from "@/constants/theme";
import { useBundle, useContent } from "@/hooks/useContent";
import { APP_VERSION } from "@/services/config";
import { useFavourites } from "@/stores/favourites";
import { useReminders } from "@/stores/reminders";
import { useSettings } from "@/stores/settings";
import { DEMO } from "@/services/demo";

export default function Settings() {
  const { event } = useBundle();
  const { checkedAt, refresh, refreshing, stale } = useContent();
  const share = useSettings((s) => s.shareUsage);
  const setShare = useSettings((s) => s.setShareUsage);
  const count = useFavourites((s) => s.items.length);
  const clear = useFavourites((s) => s.clear);
  const [confirming, setConfirming] = useState(false);

  const clearAll = async () => {
    const { byActivity, disable } = useReminders.getState();
    for (const id of Object.keys(byActivity)) await disable(id);
    clear();
    setConfirming(false);
  };

  return (
    <Screen>
      {!DEMO && (
        <>
          <Section title="Privacy">
            <Panel>
              <View style={{ flexDirection: "row", gap: space.md, alignItems: "center" }}>
                <Txt variant="item" style={{ flex: 1 }}>
                  Share anonymous usage counts
                </Txt>
                <Switch
                  value={share}
                  onValueChange={setShare}
                  accessibilityLabel="Share anonymous usage counts"
                  trackColor={{ true: colors.purple }}
                />
              </View>
              <Txt variant="small" color={colors.muted}>
                Counts which pages are opened and what is searched, so organisers and stalls can see
                interest. No name, account or device identifier is sent. Saved items stay on this
                phone.
              </Txt>
              <Button
                tone="secondary"
                icon="shield-checkmark-outline"
                title="How privacy works"
                onPress={() => router.push("/privacy")}
              />
            </Panel>
          </Section>
          <Section title="Event information">
            <Panel>
              <Fact
                icon={stale ? "cloud-offline-outline" : "cloud-done-outline"}
                label="Last updated"
                value={
                  checkedAt
                    ? formatDateTime(new Date(checkedAt).toISOString(), event.timezone)
                    : "Not yet"
                }
              />
              <Fact icon="globe-outline" label="Times are shown for" value={event.timezone} />
              <Button
                tone="secondary"
                icon="refresh"
                title="Refresh now"
                busy={refreshing}
                onPress={refresh}
              />
            </Panel>
          </Section>
        </>
      )}
      {DEMO && (
        <Button
          tone="secondary"
          icon="shield-checkmark-outline"
          title="How privacy works"
          onPress={() => router.push("/privacy")}
        />
      )}
      <Section title="Saved items">
        <Panel>
          <Txt>{count} saved on this phone.</Txt>
          {count > 0 &&
            (confirming ? (
              <>
                <Txt variant="item" color={colors.danger}>
                  Remove every saved item and reminder? This cannot be undone.
                </Txt>
                <Button tone="dark" title="Yes, remove all" onPress={clearAll} />
                <Button tone="secondary" title="Keep them" onPress={() => setConfirming(false)} />
              </>
            ) : (
              <Button
                tone="secondary"
                icon="trash-outline"
                title="Remove all"
                onPress={() => setConfirming(true)}
              />
            ))}
        </Panel>
      </Section>
      <Txt variant="small" color={colors.muted} center>
        Version {APP_VERSION}
      </Txt>
    </Screen>
  );
}
