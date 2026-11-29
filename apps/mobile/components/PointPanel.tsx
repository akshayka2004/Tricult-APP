/** Details of the chosen map location. */
import { labelFor, type MapPoint } from "@tricult/shared";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { colors, radius, space, TOUCH } from "@/constants/theme";
import { upcoming } from "@/features/programme";
import { useBundle, useNow } from "@/hooks/useContent";
import { ActivityRow, BusinessRow, CultureCard } from "./cards";
import { Txt } from "./Txt";
import { Column, Icon, Pill, Sample, SaveButton } from "./ui";

export function PointPanel({ point, onClose }: { point: MapPoint; onClose: () => void }) {
  const bundle = useBundle();
  const now = useNow(60_000);
  const cultures = bundle.cultures.filter((c) => c.mapPointId === point.id);
  const businesses = bundle.businesses.filter((b) => b.mapPointId === point.id);
  const activities = upcoming(
    bundle.activities.filter((a) => a.mapPointId === point.id),
    now,
  ).slice(0, 3);
  const offers = bundle.offers.filter((o) => businesses.some((b) => b.id === o.businessId));

  return (
    <View style={styles.sheet} accessibilityViewIsModal={false}>
      <Column style={styles.head}>
        <View style={{ flex: 1 }}>
          <Txt variant="heading">{point.name}</Txt>
          <Txt variant="small" color={colors.muted}>
            {[labelFor(point.category), point.boothNumber && `Booth ${point.boothNumber}`]
              .filter(Boolean)
              .join(" · ")}
          </Txt>
        </View>
        <SaveButton kind="mapPoint" id={point.id} name={point.name} />
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close location details"
          style={styles.close}
        >
          <Icon name="close" size={24} color={colors.ink} />
        </Pressable>
      </Column>
      <ScrollView contentContainerStyle={styles.body}>
        <Column style={{ gap: space.md }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.xs }}>
            {point.isStepFree && (
              <Pill label="Step-free access" icon="accessibility" background={colors.lime} />
            )}
            <Sample show={point.isDemo} />
          </View>
          {point.description && <Txt>{point.description}</Txt>}
          {point.openingHours && <Txt variant="small">Open: {point.openingHours}</Txt>}
          {point.accessibilityNotes && (
            <Txt variant="small">Access: {point.accessibilityNotes}</Txt>
          )}
          {offers.map((o) => (
            <View key={o.id} style={styles.offer}>
              <Txt variant="item">{o.title}</Txt>
              {o.priceText && <Txt variant="small">{o.priceText}</Txt>}
            </View>
          ))}
          {businesses.map((b) => (
            <View key={b.id} style={{ gap: space.xs }}>
              <BusinessRow business={b} />
              {b.description && (
                <Txt variant="small" color={colors.muted} numberOfLines={3}>
                  {b.description}
                </Txt>
              )}
            </View>
          ))}
          {cultures.map((c) => (
            <CultureCard key={c.id} culture={c} />
          ))}
          {activities.map((a) => (
            <ActivityRow key={a.id} activity={a} showDay />
          ))}
        </Column>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    maxHeight: "55%",
    backgroundColor: colors.paper,
    borderTopWidth: 2,
    borderTopColor: colors.ink,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    paddingTop: space.md,
  },
  close: { width: TOUCH, height: TOUCH, alignItems: "center", justifyContent: "center" },
  body: { padding: space.lg },
  offer: { backgroundColor: colors.acid, borderRadius: radius.sm, padding: space.md },
});
