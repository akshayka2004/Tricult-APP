/** Pieces shared by the detail screens. */
import { router } from "expo-router";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { colors, radius, space } from "@/constants/theme";
import { hasModule, mediaFor, useBundle } from "@/hooks/useContent";
import { Txt } from "./Txt";
import { Empty, Icon, type IconName, Photo, Row, Section } from "./ui";

/** Shown when a link points at something the organiser has since removed. */
export function Gone() {
  return (
    <Empty
      icon="eye-off-outline"
      title="No longer listed"
      message="The organiser has removed or hidden this item."
      action="Go back"
      onAction={() => (router.canGoBack() ? router.back() : router.replace("/"))}
    />
  );
}

export function Fact({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <View style={styles.fact} accessible accessibilityLabel={`${label}: ${value}`}>
      <Icon name={icon} size={20} color={colors.purple} />
      <View style={{ flex: 1 }}>
        <Txt variant="label" color={colors.muted}>
          {label}
        </Txt>
        <Txt>{value}</Txt>
      </View>
    </View>
  );
}

export const Panel = ({ children }: { children: ReactNode }) => (
  <View style={styles.panel}>{children}</View>
);

export function TextSection({ title, body }: { title: string; body: string | null }) {
  if (!body) return null;
  return (
    <Section title={title}>
      <Txt>{body}</Txt>
    </Section>
  );
}

export function Gallery({ ids }: { ids: string[] }) {
  const bundle = useBundle();
  const images = ids.flatMap((id) => mediaFor(bundle, id) ?? []);
  if (!images.length) return null;
  return (
    <Section title="Gallery">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: space.md }}
      >
        {images.map((m) => (
          <View key={m.id} style={{ width: 240, gap: space.xs }}>
            <Photo mediaId={m.id} style={styles.shot} />
            <Txt variant="label" color={colors.muted}>
              © {m.rightsOwner}
            </Txt>
          </View>
        ))}
      </ScrollView>
    </Section>
  );
}

/** A link to a location on the venue map, or its description when the map is switched off. */
export function PlaceRow({ id, booth }: { id: string | null; booth?: string | null }) {
  const bundle = useBundle();
  const point = bundle.mapPoints.find((p) => p.id === id);
  const boothNumber = booth ?? point?.boothNumber;
  const mapOn = hasModule(bundle, "map") && !!bundle.event.mapMediaId;
  if (!point) {
    return boothNumber ? <Fact icon="location-outline" label="Booth" value={boothNumber} /> : null;
  }
  const subtitle = [boothNumber && `Booth ${boothNumber}`, mapOn ? "Show on map" : null]
    .filter(Boolean)
    .join(" · ");
  if (!mapOn) {
    return (
      <Fact
        icon="location-outline"
        label="Location"
        value={[point.name, subtitle].filter(Boolean).join(" · ")}
      />
    );
  }
  return (
    <Row
      icon="map-outline"
      title={point.name}
      subtitle={subtitle}
      onPress={() =>
        router.navigate({ pathname: "/(tabs)/(map)/map", params: { point: point.id } })
      }
    />
  );
}

const styles = StyleSheet.create({
  fact: { flexDirection: "row", gap: space.md, alignItems: "flex-start" },
  panel: {
    backgroundColor: colors.paper,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: space.lg,
    gap: space.md,
  },
  shot: { width: 240, height: 160, borderRadius: radius.md },
});
