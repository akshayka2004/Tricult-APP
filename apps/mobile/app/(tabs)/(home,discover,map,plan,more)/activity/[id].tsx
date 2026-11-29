import { formatDay, formatDuration, formatTimeRange, labelFor } from "@tricult/shared";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { ActivityBadges, ActivityRow } from "@/components/cards";
import { Fact, Gone, Panel, PlaceRow, TextSection } from "@/components/detail";
import { Screen } from "@/components/Screen";
import { Txt } from "@/components/Txt";
import { Button, openLink, Photo, Pill, Row, SaveButton, Section } from "@/components/ui";
import { colors, space } from "@/constants/theme";
import { categoryName, planConflicts } from "@/features/programme";
import { useBundle } from "@/hooks/useContent";
import { useTrackView } from "@/hooks/useTrack";
import { useFavourites } from "@/stores/favourites";
import { ReminderControl } from "@/components/ReminderControl";

export default function ActivityDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const bundle = useBundle();
  const activity = bundle.activities.find((a) => a.id === id);
  const favourites = useFavourites((s) => s.items);
  useTrackView("activity_view", activity?.id);
  if (!activity) return <Gone />;

  const zone = bundle.event.timezone;
  const culture = bundle.cultures.find((c) => c.id === activity.cultureId);
  const saved = bundle.activities.filter((a) => favourites.some((f) => f.id === a.id));
  const isSaved = saved.some((a) => a.id === activity.id);
  const clashes = planConflicts(isSaved ? saved : [...saved, activity]).get(activity.id) ?? [];
  const cancelled = activity.activityStatus === "CANCELLED";
  const related = bundle.activities
    .filter(
      (a) =>
        a.id !== activity.id &&
        a.activityStatus !== "CANCELLED" &&
        (a.cultureId ? a.cultureId === activity.cultureId : a.category === activity.category),
    )
    .slice(0, 3);
  const registration = {
    NOT_REQUIRED: "No registration needed",
    OPEN: "Registration open",
    CLOSED: "Registration closed",
    FULL: "Fully booked",
  }[activity.registrationStatus];

  return (
    <Screen
      header={
        activity.coverMediaId ? (
          <Photo mediaId={activity.coverMediaId} style={{ width: "100%", aspectRatio: 16 / 9 }} />
        ) : undefined
      }
    >
      <Stack.Screen options={{ title: categoryName(activity) }} />
      <View style={{ flexDirection: "row", gap: space.md, alignItems: "flex-start" }}>
        <Txt variant="title" style={{ flex: 1 }}>
          {activity.title}
        </Txt>
        <SaveButton kind="activity" id={activity.id} name={activity.title} />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.xs }}>
        <Pill label={categoryName(activity)} background={colors.paper} />
        <ActivityBadges activity={activity} />
      </View>
      {activity.changeNote && (
        <Panel>
          <Txt variant="item" color={cancelled ? colors.danger : colors.ink}>
            {activity.changeNote}
          </Txt>
        </Panel>
      )}

      <Panel>
        <Fact
          icon="calendar-outline"
          label="When"
          value={`${formatDay(activity.startAt, zone)}, ${formatTimeRange(activity.startAt, activity.endAt, zone)}`}
        />
        <Fact
          icon="hourglass-outline"
          label="Duration"
          value={formatDuration(activity.startAt, activity.endAt)}
        />
        {activity.host && <Fact icon="person-outline" label="Hosted by" value={activity.host} />}
        <Fact icon="ticket-outline" label="Registration" value={registration} />
        {activity.capacity && (
          <Fact icon="people-outline" label="Capacity" value={`${activity.capacity} places`} />
        )}
      </Panel>
      <PlaceRow id={activity.mapPointId} />

      {activity.registrationUrl && activity.registrationStatus === "OPEN" && !cancelled && (
        <Button
          title="Register"
          icon="open-outline"
          onPress={() => openLink(activity.registrationUrl!)}
        />
      )}
      {!cancelled && <ReminderControl activity={activity} />}
      {clashes.length > 0 && !cancelled && (
        <Panel>
          <Txt variant="item" color={colors.danger}>
            {isSaved ? "Clashes with your plan" : "Would clash with your plan"}
          </Txt>
          <Txt>{clashes.join(", ")}</Txt>
        </Panel>
      )}

      <TextSection title="About" body={activity.description} />
      {culture && (
        <Row
          icon="color-palette-outline"
          title={culture.name}
          subtitle={`${labelFor("CULTURE_ZONE")}`}
          onPress={() => router.push(`/culture/${culture.id}`)}
        />
      )}
      {related.length > 0 && (
        <Section title="You may also like">
          {related.map((a) => (
            <ActivityRow key={a.id} activity={a} showDay />
          ))}
        </Section>
      )}
    </Screen>
  );
}
