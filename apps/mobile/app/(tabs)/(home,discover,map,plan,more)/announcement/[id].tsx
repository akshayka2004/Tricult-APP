import { formatDateTime, labelFor } from "@tricult/shared";
import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { ActivityRow } from "@/components/cards";
import { Gone } from "@/components/detail";
import { Screen } from "@/components/Screen";
import { Txt } from "@/components/Txt";
import { Photo, Pill, Sample, Section } from "@/components/ui";
import { colors, radius, space } from "@/constants/theme";
import { useBundle } from "@/hooks/useContent";
import { useTrackView } from "@/hooks/useTrack";

export default function AnnouncementDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const bundle = useBundle();
  const announcement = bundle.announcements.find((a) => a.id === id);
  useTrackView("announcement_view", announcement?.id);
  if (!announcement) return <Gone />;
  const activity = bundle.activities.find((a) => a.id === announcement.activityId);
  return (
    <Screen>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.xs }}>
        {announcement.priority !== "NORMAL" && (
          <Pill
            label={labelFor(announcement.priority)}
            background={announcement.priority === "URGENT" ? colors.danger : colors.warnSoft}
            color={announcement.priority === "URGENT" ? colors.white : colors.ink}
          />
        )}
        <Pill label={labelFor(announcement.category)} background={colors.paper} />
        <Sample show={announcement.isDemo} />
      </View>
      <Txt variant="title">{announcement.title}</Txt>
      <Txt variant="small" color={colors.muted}>
        {formatDateTime(announcement.publishedAt, bundle.event.timezone)}
      </Txt>
      {announcement.imageMediaId && (
        <Photo
          mediaId={announcement.imageMediaId}
          style={{ width: "100%", aspectRatio: 16 / 9, borderRadius: radius.md }}
        />
      )}
      <Txt>{announcement.body}</Txt>
      {activity && (
        <Section title="Related activity">
          <ActivityRow activity={activity} showDay />
        </Section>
      )}
    </Screen>
  );
}
