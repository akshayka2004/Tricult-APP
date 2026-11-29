/** How each kind of content appears in lists. */
import {
  type Activity,
  type Announcement,
  type Business,
  type Culture,
  formatDateTime,
  formatTime,
  liveState,
} from "@tricult/shared";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { colors, radius, space } from "@/constants/theme";
import { categoryName } from "@/features/programme";
import { useBundle, useNow } from "@/hooks/useContent";
import { Txt } from "./Txt";
import { Card, Icon, Photo, Pill, Sample, SaveButton } from "./ui";

export function ActivityBadges({ activity }: { activity: Activity }) {
  const { event } = useBundle();
  const state = liveState(activity, useNow());
  return (
    <>
      {state === "cancelled" && (
        <Pill
          label="Cancelled"
          icon="close-circle"
          background={colors.danger}
          color={colors.white}
        />
      )}
      {state === "live" && <Pill label="Happening now" background={colors.lime} />}
      {state === "ended" && <Pill label="Ended" />}
      {state !== "cancelled" && activity.previousStartAt && (
        <Pill
          label={`Time changed, was ${formatTime(activity.previousStartAt, event.timezone)}`}
          icon="time-outline"
          background={colors.warnSoft}
        />
      )}
      {state !== "cancelled" && activity.activityStatus === "DELAYED" && (
        <Pill label="Delayed" background={colors.warnSoft} />
      )}
      <Sample show={activity.isDemo} />
    </>
  );
}

export function ActivityRow({ activity, showDay }: { activity: Activity; showDay?: boolean }) {
  const { event, mapPoints } = useBundle();
  const place = mapPoints.find((p) => p.id === activity.mapPointId);
  const cancelled = activity.activityStatus === "CANCELLED";
  const when = showDay
    ? formatDateTime(activity.startAt, event.timezone)
    : formatTime(activity.startAt, event.timezone);
  return (
    <Card style={styles.activity}>
      <Pressable
        onPress={() => router.push(`/activity/${activity.id}`)}
        accessibilityRole="button"
        accessibilityLabel={`${activity.title}, ${when}${cancelled ? ", cancelled" : ""}`}
        style={({ pressed }) => [styles.activityMain, pressed && { opacity: 0.7 }]}
      >
        <View style={[styles.time, cancelled && { backgroundColor: colors.dangerSoft }]}>
          <Txt variant="item" center>
            {formatTime(activity.startAt, event.timezone).replace(" ", "\n")}
          </Txt>
        </View>
        <View style={styles.grow}>
          <Txt
            variant="item"
            numberOfLines={2}
            style={cancelled && { textDecorationLine: "line-through" }}
          >
            {activity.title}
          </Txt>
          <Txt variant="small" color={colors.muted} numberOfLines={2}>
            {[showDay ? when.split(",")[0] : null, categoryName(activity), place?.name]
              .filter(Boolean)
              .join(" · ")}
          </Txt>
          <View style={styles.pills}>
            <ActivityBadges activity={activity} />
          </View>
        </View>
      </Pressable>
      <View style={styles.saveSlot}>
        <SaveButton kind="activity" id={activity.id} name={activity.title} />
      </View>
    </Card>
  );
}

export function CultureCard({ culture, width }: { culture: Culture; width?: number }) {
  const accent = culture.accentColor ?? colors.purple;
  return (
    <View style={[{ width }, width === undefined && { alignSelf: "stretch" }]}>
      <Card onPress={() => router.push(`/culture/${culture.id}`)} label={culture.name}>
        <Photo
          mediaId={culture.coverMediaId}
          colour={accent}
          style={{ width: "100%", aspectRatio: 3 / 2 }}
          decorative
        />
        <View style={[styles.accentBar, { backgroundColor: accent }]} />
        <View style={styles.cardBody}>
          <Txt variant="heading" numberOfLines={2}>
            {culture.name}
          </Txt>
          <Txt variant="small" color={colors.muted} numberOfLines={2}>
            {culture.shortDescription}
          </Txt>
          <Sample show={culture.isDemo} />
        </View>
      </Card>
      <View style={styles.floatingSave}>
        <SaveButton kind="culture" id={culture.id} name={culture.name} onDark />
      </View>
    </View>
  );
}

export function BusinessRow({ business }: { business: Business }) {
  const { offers } = useBundle();
  const hasOffer = offers.some((o) => o.businessId === business.id);
  const sponsor = business.sponsorTier !== "NONE";
  return (
    <Card style={styles.activity}>
      <Pressable
        onPress={() => router.push(`/business/${business.id}`)}
        accessibilityRole="button"
        accessibilityLabel={business.name}
        style={({ pressed }) => [styles.activityMain, pressed && { opacity: 0.7 }]}
      >
        <Photo
          mediaId={business.logoMediaId ?? business.coverMediaId}
          style={styles.logo}
          decorative
        />
        <View style={styles.grow}>
          <Txt variant="item" numberOfLines={2}>
            {business.name}
          </Txt>
          <Txt variant="small" color={colors.muted} numberOfLines={2}>
            {[
              business.cuisine ?? business.category,
              business.boothNumber && `Booth ${business.boothNumber}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </Txt>
          <View style={styles.pills}>
            {sponsor && <Pill label="Sponsor" background={colors.orange} />}
            {hasOffer && <Pill label="Offer" icon="pricetag" background={colors.cream} />}
            <Sample show={business.isDemo} />
          </View>
        </View>
      </Pressable>
      <View style={styles.saveSlot}>
        <SaveButton kind="business" id={business.id} name={business.name} />
      </View>
    </Card>
  );
}

export function AnnouncementCard({
  announcement,
  compact,
}: {
  announcement: Announcement;
  compact?: boolean;
}) {
  const { event } = useBundle();
  const urgent = announcement.priority === "URGENT";
  const important = announcement.priority === "IMPORTANT";
  return (
    <Card
      onPress={() => router.push(`/announcement/${announcement.id}`)}
      label={`${urgent ? "Urgent. " : ""}${announcement.title}`}
      style={[
        styles.announcement,
        important && { backgroundColor: colors.warnSoft },
        urgent && { backgroundColor: colors.danger, borderColor: colors.danger },
      ]}
    >
      <Icon
        name={urgent ? "warning" : announcement.pinned ? "pin" : "megaphone-outline"}
        size={22}
        color={urgent ? colors.white : colors.purple}
      />
      <View style={styles.grow}>
        <Txt variant="item" color={urgent ? colors.white : colors.ink}>
          {announcement.title}
        </Txt>
        <Txt
          variant="small"
          color={urgent ? colors.white : colors.muted}
          numberOfLines={compact ? 1 : 3}
        >
          {announcement.body}
        </Txt>
        {!compact && (
          <Txt variant="label" color={urgent ? colors.white : colors.muted}>
            {formatDateTime(announcement.publishedAt, event.timezone)}
          </Txt>
        )}
      </View>
      <Icon name="chevron-forward" size={18} color={urgent ? colors.white : colors.muted} />
    </Card>
  );
}

const styles = StyleSheet.create({
  activity: { flexDirection: "row", alignItems: "center" },
  activityMain: { flex: 1, flexDirection: "row", gap: space.md, padding: space.md },
  time: {
    width: 64,
    alignSelf: "flex-start",
    paddingVertical: space.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.cream,
  },
  grow: { flex: 1, gap: 2 },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: space.xs, marginTop: space.xs },
  saveSlot: { paddingRight: space.sm },
  accentBar: { height: 6 },
  cardBody: { padding: space.md, gap: space.xs },
  floatingSave: { position: "absolute", top: space.sm, right: space.sm },
  logo: { width: 64, height: 64, borderRadius: radius.sm },
  announcement: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.md },
});
