import { formatDayKey, MAP_RELEASED } from "@tricult/shared";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { ActivityRow, BusinessRow, CultureCard } from "@/components/cards";
import { ReminderControl } from "@/components/ReminderControl";
import { Screen, TitleBand } from "@/components/Screen";
import { Txt } from "@/components/Txt";
import { Button, ChipRow, Empty, Row, SaveButton, Section } from "@/components/ui";
import { colors, radius, space } from "@/constants/theme";
import { groupByDay, planConflicts } from "@/features/programme";
import { hasModule, useBundle } from "@/hooks/useContent";
import { useFavourites } from "@/stores/favourites";

type Tab = "schedule" | "places";

export default function Plan() {
  const bundle = useBundle();
  const items = useFavourites((s) => s.items);
  const remove = useFavourites((s) => s.remove);
  const [tab, setTab] = useState<Tab>("schedule");

  const mine = items.filter((f) => f.eventId === bundle.event.id);
  const saved = new Set(mine.map((f) => f.id));
  const activities = bundle.activities.filter((a) => saved.has(a.id));
  const cultures = bundle.cultures.filter((c) => saved.has(c.id));
  const businesses = bundle.businesses.filter((b) => saved.has(b.id));
  const savedPoints = bundle.mapPoints.filter((p) => saved.has(p.id));
  const points = MAP_RELEASED ? savedPoints : [];
  const listed = new Set(
    [...activities, ...cultures, ...businesses, ...savedPoints].map((x) => x.id),
  );
  const missing = mine.filter((f) => !listed.has(f.id)).map((f) => f.id);
  const conflicts = planConflicts(activities);
  const places = cultures.length + businesses.length + points.length;

  return (
    <Screen
      topColor={colors.cobalt}
      header={
        <TitleBand
          title="My Plan"
          subtitle="Saved on this phone. No account needed."
          background={colors.cobalt}
        />
      }
    >
      <View style={{ marginHorizontal: -space.lg }}>
        <ChipRow<Tab>
          label="Show"
          all={null}
          value={tab}
          onChange={(v) => v && setTab(v)}
          options={[
            { value: "schedule", label: `Schedule (${activities.length})` },
            { value: "places", label: `Places (${places})` },
          ]}
        />
      </View>

      {missing.length > 0 && (
        <View
          style={{
            backgroundColor: colors.warnSoft,
            borderRadius: radius.md,
            padding: space.lg,
            gap: space.sm,
          }}
        >
          <Txt>
            {missing.length} saved item{missing.length === 1 ? " is" : "s are"} no longer listed.
          </Txt>
          <Button tone="secondary" title="Remove from my plan" onPress={() => remove(missing)} />
        </View>
      )}

      {tab === "schedule" && !activities.length && (
        <Empty
          icon="calendar-outline"
          title="No sessions saved"
          message="Tap the bookmark on any activity to build your own schedule."
          action={hasModule(bundle, "programme") ? "Browse programme" : undefined}
          onAction={() => router.push("/programme")}
        />
      )}
      {tab === "schedule" && conflicts.size > 0 && (
        <View
          accessibilityRole="alert"
          style={{ backgroundColor: colors.dangerSoft, borderRadius: radius.md, padding: space.lg }}
        >
          <Txt variant="item" color={colors.danger}>
            Some saved sessions overlap. They are marked below.
          </Txt>
        </View>
      )}
      {tab === "schedule" &&
        groupByDay(activities, bundle.event.timezone).map((group) => (
          <Section key={group.day} title={formatDayKey(group.day)}>
            {group.data.map((a) => (
              <View key={a.id} style={{ gap: space.xs }}>
                <ActivityRow activity={a} />
                {conflicts.has(a.id) && (
                  <Txt variant="label" color={colors.danger}>
                    Overlaps with {conflicts.get(a.id)!.join(", ")}
                  </Txt>
                )}
                {a.activityStatus !== "CANCELLED" && <ReminderControl activity={a} />}
              </View>
            ))}
          </Section>
        ))}

      {tab === "places" && !places && (
        <Empty
          icon="bookmark-outline"
          title="No places saved"
          message="Save culture zones, stalls and exhibitors to find them quickly."
          action="Discover"
          onAction={() => router.navigate("/(tabs)/(discover)/discover")}
        />
      )}
      {tab === "places" && cultures.length > 0 && (
        <Section title="Culture zones">
          {cultures.map((c) => (
            <CultureCard key={c.id} culture={c} />
          ))}
        </Section>
      )}
      {tab === "places" && businesses.length > 0 && (
        <Section title="Stalls and businesses">
          {businesses.map((b) => (
            <BusinessRow key={b.id} business={b} />
          ))}
        </Section>
      )}
      {tab === "places" && points.length > 0 && (
        <Section title="Locations">
          {points.map((p) => (
            <View key={p.id} style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
              <View style={{ flex: 1 }}>
                <Row
                  icon="location-outline"
                  title={p.name}
                  subtitle={p.boothNumber ? `Booth ${p.boothNumber}` : undefined}
                  onPress={() =>
                    router.navigate({ pathname: "/(tabs)/(map)/map", params: { point: p.id } })
                  }
                />
              </View>
              <SaveButton kind="mapPoint" id={p.id} name={p.name} />
            </View>
          ))}
        </Section>
      )}
    </Screen>
  );
}
