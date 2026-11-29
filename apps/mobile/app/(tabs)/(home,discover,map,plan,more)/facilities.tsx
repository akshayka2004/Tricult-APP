import { FACILITY_CATEGORIES, labelFor } from "@tricult/shared";
import { router } from "expo-router";
import { View } from "react-native";
import { Panel } from "@/components/detail";
import { Screen } from "@/components/Screen";
import { Txt } from "@/components/Txt";
import { Button, Empty, Icon, Pill, Sample, Section } from "@/components/ui";
import { colors, space } from "@/constants/theme";
import { MAP_STYLE } from "@/features/map";
import { hasModule, useBundle } from "@/hooks/useContent";

export default function Facilities() {
  const bundle = useBundle();
  const mapOn = hasModule(bundle, "map") && !!bundle.event.mapMediaId;
  const groups = FACILITY_CATEGORIES.map((category) => ({
    category,
    points: bundle.mapPoints.filter((p) => p.category === category),
  })).filter((g) => g.points.length);
  const stepFree = bundle.mapPoints.filter(
    (p) => p.isStepFree && !FACILITY_CATEGORIES.includes(p.category),
  );

  return (
    <Screen>
      {bundle.infoPages.some((p) => p.kind === "ACCESSIBILITY") && (
        <Button
          tone="secondary"
          icon="accessibility-outline"
          title="Accessibility information"
          onPress={() => router.push("/information/ACCESSIBILITY")}
        />
      )}
      {!groups.length && <Empty icon="location-outline" title="No facilities listed yet" />}
      {[
        ...groups.map((g) => ({ title: labelFor(g.category), points: g.points })),
        ...(stepFree.length ? [{ title: "Other step-free places", points: stepFree }] : []),
      ].map((group) => (
        <Section key={group.title} title={group.title}>
          {group.points.map((p) => (
            <Panel key={p.id}>
              <View style={{ flexDirection: "row", gap: space.md, alignItems: "center" }}>
                <Icon name={MAP_STYLE[p.category].icon} size={22} color={colors.purple} />
                <Txt variant="item" style={{ flex: 1 }}>
                  {p.name}
                </Txt>
              </View>
              {p.isStepFree && (
                <Pill label="Step-free access" icon="accessibility" background={colors.lime} />
              )}
              <Sample show={p.isDemo} />
              {p.description && <Txt variant="small">{p.description}</Txt>}
              {p.openingHours && <Txt variant="small">Open: {p.openingHours}</Txt>}
              {p.accessibilityNotes && <Txt variant="small">Access: {p.accessibilityNotes}</Txt>}
              {mapOn && (
                <Button
                  tone="secondary"
                  icon="map-outline"
                  title="Show on map"
                  onPress={() =>
                    router.navigate({ pathname: "/(tabs)/(map)/map", params: { point: p.id } })
                  }
                />
              )}
            </Panel>
          ))}
        </Section>
      ))}
    </Screen>
  );
}
