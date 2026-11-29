import { MAP_RELEASED } from "@tricult/shared";
import { useState } from "react";
import { ScrollView, StyleSheet, Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LightStatusBar } from "@/components/LightStatusBar";
import { Stripes, Sunburst } from "@/components/Motif";
import { Txt } from "@/components/Txt";
import { Button, Column, Icon, type IconName } from "@/components/ui";
import { colors, radius, space } from "@/constants/theme";
import { useSettings } from "@/stores/settings";
import { DEMO } from "@/services/demo";

const STEPS: Array<{
  title: string;
  background: string;
  points: Array<[IconName, string]>;
}> = [
  {
    title: "Discover many cultures",
    background: colors.purple,
    points: [
      ["compass-outline", "Explore culture zones, performances and workshops."],
      ["storefront-outline", "Find stalls, food, exhibitors and offers."],
      MAP_RELEASED
        ? ["map-outline", "See where everything is on the venue map."]
        : ["location-outline", "Check booth numbers, facilities and event information."],
    ],
  },
  {
    title: "Make your own plan",
    background: colors.cobalt,
    points: [
      ["bookmark-outline", "Save what you like. No account needed."],
      ["alert-circle-outline", "See when two saved sessions clash."],
      ["cloud-offline-outline", "Keep the essentials when the network drops."],
    ],
  },
];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const insets = useSafeAreaInsets();
  const finish = useSettings((s) => s.finishOnboarding);
  const share = useSettings((s) => s.shareUsage);
  const setShare = useSettings((s) => s.setShareUsage);
  const page = STEPS[step]!;
  const last = step === STEPS.length - 1;

  return (
    <View style={[styles.fill, { backgroundColor: page.background }]}>
      <LightStatusBar />
      <Sunburst size={260} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 96, paddingBottom: insets.bottom + space.xl },
        ]}
      >
        <Column style={{ gap: space.xl }}>
          <View style={{ gap: space.sm }}>
            <Txt variant="accent" color={colors.acid}>
              TRICULT
            </Txt>
            <Txt variant="hero" color={colors.white}>
              {page.title}
            </Txt>
          </View>
          <Stripes />
          <View style={styles.panel}>
            {page.points.map(([icon, text]) => (
              <View key={text} style={styles.point}>
                <Icon name={icon} size={24} color={colors.purple} />
                <Txt style={{ flex: 1 }}>{text}</Txt>
              </View>
            ))}
            {last && !DEMO && (
              <View style={[styles.point, styles.consent]}>
                <Txt variant="small" style={{ flex: 1 }}>
                  Share anonymous usage counts to help organisers and stalls. Nothing identifies
                  you. It is off unless you switch it on.
                </Txt>
                <Switch
                  value={share}
                  onValueChange={setShare}
                  accessibilityLabel="Share anonymous usage counts"
                  trackColor={{ true: colors.purple }}
                />
              </View>
            )}
          </View>
          <Button
            title={last ? "Start exploring" : "Next"}
            onPress={() => (last ? finish() : setStep(step + 1))}
          />
          <Txt variant="label" color={colors.white} center>
            Step {step + 1} of {STEPS.length}
          </Txt>
        </Column>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: "hidden" },
  content: { flexGrow: 1, paddingHorizontal: space.xl, justifyContent: "flex-end" },
  panel: {
    backgroundColor: colors.paper,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.lg,
  },
  point: { flexDirection: "row", alignItems: "center", gap: space.md },
  consent: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space.lg },
});
