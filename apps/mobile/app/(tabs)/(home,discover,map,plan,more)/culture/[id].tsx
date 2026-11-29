import { router, Stack, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { ActivityRow, BusinessRow } from "@/components/cards";
import { Fact, Gallery, Gone, PlaceRow, TextSection } from "@/components/detail";
import { Stripes } from "@/components/Motif";
import { Screen } from "@/components/Screen";
import { Txt } from "@/components/Txt";
import { Button, Column, Photo, Sample, SaveButton, Section } from "@/components/ui";
import { colors, space } from "@/constants/theme";
import { upcoming } from "@/features/programme";
import { useBundle, useNow } from "@/hooks/useContent";
import { useTrackView } from "@/hooks/useTrack";
import { readableOn } from "@/utils/color";

export default function CultureDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const bundle = useBundle();
  const now = useNow(60_000);
  const culture = bundle.cultures.find((c) => c.id === id);
  useTrackView("culture_view", culture?.id);
  if (!culture) return <Gone />;

  const accent = culture.accentColor ?? colors.purple;
  const text = readableOn(accent);
  const activities = bundle.activities.filter((a) => a.cultureId === culture.id);
  const soon = upcoming(activities, now);
  const performances = soon.filter((a) => a.category === "PERFORMANCE");
  const workshops = soon.filter((a) => a.category === "WORKSHOP");
  const other = soon.filter((a) => a.category !== "PERFORMANCE" && a.category !== "WORKSHOP");
  const nearby = bundle.businesses.filter(
    (b) => culture.mapPointId && b.mapPointId === culture.mapPointId,
  );
  const groups = [
    ["Performances", performances],
    ["Workshops", workshops],
    ["Related activities", other],
  ] as const;

  return (
    <Screen
      header={
        <View>
          <Photo
            mediaId={culture.coverMediaId}
            colour={accent}
            style={{ width: "100%", aspectRatio: 16 / 10, maxHeight: 320 }}
          />
          <View style={{ backgroundColor: accent }}>
            <Column style={{ padding: space.lg, gap: space.sm }}>
              <View style={{ flexDirection: "row", gap: space.md, alignItems: "flex-start" }}>
                <Txt variant="title" color={text} style={{ flex: 1 }}>
                  {culture.name}
                </Txt>
                <SaveButton kind="culture" id={culture.id} name={culture.name} onDark />
              </View>
              <Txt color={text}>{culture.shortDescription}</Txt>
              <Sample show={culture.isDemo} />
            </Column>
          </View>
          <Stripes />
        </View>
      }
    >
      <Stack.Screen options={{ title: culture.name }} />
      <PlaceRow id={culture.mapPointId} />
      {culture.operatingSchedule && (
        <Fact icon="time-outline" label="Open" value={culture.operatingSchedule} />
      )}
      <TextSection title="Background" body={culture.background} />
      {culture.highlights.length > 0 && (
        <Section title="Highlights">
          {culture.highlights.map((h) => (
            <Fact key={h} icon="sparkles-outline" label="Highlight" value={h} />
          ))}
        </Section>
      )}
      <Gallery ids={culture.galleryMediaIds} />
      <TextSection title="Traditional food" body={culture.foodNotes} />
      <TextSection title="Crafts and merchandise" body={culture.craftNotes} />
      {groups.map(
        ([title, items]) =>
          items.length > 0 && (
            <Section key={title} title={title}>
              {items.map((a) => (
                <ActivityRow key={a.id} activity={a} showDay />
              ))}
            </Section>
          ),
      )}
      {activities.length > 0 && (
        <Button
          tone="secondary"
          icon="calendar-outline"
          title="Full programme for this zone"
          onPress={() => router.push(`/programme?culture=${culture.id}`)}
        />
      )}
      {nearby.length > 0 && (
        <Section title="Stalls in this zone">
          {nearby.map((b) => (
            <BusinessRow key={b.id} business={b} />
          ))}
        </Section>
      )}
    </Screen>
  );
}
