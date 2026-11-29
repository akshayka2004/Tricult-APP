import {
  type ContentBundle,
  countdownTo,
  FACILITY_CATEGORIES,
  formatDay,
  formatDayKey,
} from "@tricult/shared";
import { type Href, router } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActivityRow, AnnouncementCard, BusinessRow, CultureCard } from "@/components/cards";
import { Stripes, Sunburst } from "@/components/Motif";
import { Screen } from "@/components/Screen";
import { Txt } from "@/components/Txt";
import { Button, Card, Column, Icon, type IconName, Photo, Pill, Section } from "@/components/ui";
import { colors, radius, space, TOUCH } from "@/constants/theme";
import { highlightDay, upcoming } from "@/features/programme";
import { hasModule, useBundle, useNow } from "@/hooks/useContent";

function Countdown({ bundle, now }: { bundle: ContentBundle; now: number }) {
  const { startAt, endAt, timezone } = bundle.event;
  if (!startAt) return null;
  const left = countdownTo(startAt, now);
  if (!left) {
    const over = endAt && Date.parse(endAt) <= now;
    return (
      <Pill label={over ? "This edition has ended" : "Happening now"} background={colors.lime} />
    );
  }
  const parts = [
    [left.days, "days"],
    [left.hours, "hours"],
    [left.minutes, "min"],
  ] as const;
  return (
    <View
      accessible
      accessibilityLabel={`Starts in ${left.days} days, ${left.hours} hours and ${left.minutes} minutes, on ${formatDay(startAt, timezone)}`}
      style={styles.countdown}
    >
      {parts.map(([value, unit]) => (
        <View key={unit} style={styles.count}>
          <Txt variant="title" center>
            {value}
          </Txt>
          <Txt variant="label" center>
            {unit}
          </Txt>
        </View>
      ))}
    </View>
  );
}

function Header() {
  const bundle = useBundle();
  const { event } = bundle;
  const insets = useSafeAreaInsets();
  const now = useNow(30_000);
  const dates = event.startAt
    ? [
        formatDay(event.startAt, event.timezone),
        event.endAt && formatDay(event.endAt, event.timezone),
      ]
        .filter(Boolean)
        .filter((d, i, all) => all.indexOf(d) === i)
        .join(" – ")
    : "Dates to be announced";
  return (
    <View>
      <View style={[styles.hero, { paddingTop: insets.top + space.lg }]}>
        <Sunburst size={230} />
        <Column style={{ gap: space.md }}>
          {event.logoMediaId ? (
            <Photo mediaId={event.logoMediaId} style={styles.logo} colour="transparent" contain />
          ) : null}
          <Txt variant="hero" color={colors.white}>
            {event.name}
          </Txt>
          {event.tagline && (
            <Txt variant="accent" color={colors.acid} style={{ maxWidth: "85%" }}>
              {event.tagline}
            </Txt>
          )}
          <Txt variant="item" color={colors.white}>
            {dates} · {event.venueName ?? "Venue to be announced"}
          </Txt>
          <Countdown bundle={bundle} now={now} />
          {event.isDemo && (
            <Pill
              label="Demonstration content"
              icon="information-circle"
              background={colors.acid}
            />
          )}
        </Column>
      </View>
      <Stripes height={8} />
    </View>
  );
}

function Shortcut({
  icon,
  label,
  href,
  background,
}: {
  icon: IconName;
  label: string;
  href: Href;
  background: string;
}) {
  return (
    <Card
      onPress={() => router.push(href)}
      label={label}
      style={[styles.shortcut, { backgroundColor: background }]}
    >
      <Icon name={icon} size={24} color={colors.ink} />
      <Txt variant="label" center>
        {label}
      </Txt>
    </Card>
  );
}

export default function Home() {
  const bundle = useBundle();
  const { event, announcements, cultures, businesses, activities } = bundle;
  const now = useNow(60_000);

  const important = announcements.filter((a) => a.priority !== "NORMAL" || a.pinned).slice(0, 2);
  const latest = announcements.filter((a) => !important.includes(a)).slice(0, 2);
  const featuredCultures = cultures.filter((c) => c.featured);
  const showCultures = (featuredCultures.length ? featuredCultures : cultures).slice(0, 6);
  const highlights = highlightDay(activities, event.timezone, now);
  const featuredToday = highlights?.items.filter((a) => a.featured) ?? [];
  const todayList = (featuredToday.length ? featuredToday : (highlights?.items ?? [])).slice(0, 3);
  const featuredBusinesses = businesses
    .filter((b) => b.type !== "FOOD" && (b.featured || b.sponsorTier !== "NONE"))
    .slice(0, 4);
  const play = upcoming(activities, now).filter(
    (a) => a.category === "GAMING" || a.category === "COMPETITION" || a.category === "INTERACTIVE",
  );
  const next = upcoming(activities, now)
    .filter((a) => !todayList.includes(a))
    .slice(0, 3);
  const hasFacilities = bundle.mapPoints.some((p) => FACILITY_CATEGORIES.includes(p.category));

  return (
    <Screen header={<Header />} topColor={colors.purple}>
      {important.map((a) => (
        <AnnouncementCard key={a.id} announcement={a} compact />
      ))}

      <View style={styles.quick}>
        {hasModule(bundle, "map") && (
          <Shortcut icon="map" label="Map" href="/(tabs)/(map)/map" background={colors.acid} />
        )}
        {hasModule(bundle, "shopping") && (
          <Shortcut
            icon="bag-handle"
            label="Shop"
            href="/businesses?type=VENDOR"
            background={colors.orange}
          />
        )}
        {hasModule(bundle, "food") && (
          <Shortcut
            icon="restaurant"
            label="Food"
            href="/businesses?type=FOOD"
            background={colors.lime}
          />
        )}
        {hasModule(bundle, "programme") && (
          <Shortcut
            icon="game-controller"
            label="Play"
            href="/programme?category=GAMING"
            background={colors.paper}
          />
        )}
      </View>

      {showCultures.length > 0 && (
        <Section title="Culture zones" action="See all" onAction={() => router.push("/cultures")}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.bleed}
            contentContainerStyle={styles.carousel}
          >
            {showCultures.map((c) => (
              <CultureCard key={c.id} culture={c} width={250} />
            ))}
          </ScrollView>
        </Section>
      )}

      {highlights && todayList.length > 0 && (
        <Section
          title={highlights.isToday ? "Today" : `Coming ${formatDayKey(highlights.day)}`}
          action="Programme"
          onAction={() => router.push("/programme")}
        >
          {todayList.map((a) => (
            <ActivityRow key={a.id} activity={a} />
          ))}
        </Section>
      )}

      {featuredBusinesses.length > 0 && (
        <Section
          title="Shops and brands"
          action="Directory"
          onAction={() => router.push("/businesses")}
        >
          {featuredBusinesses.map((b) => (
            <BusinessRow key={b.id} business={b} />
          ))}
        </Section>
      )}

      {play.length > 0 && (
        <View style={styles.play}>
          <Txt variant="title">Join in</Txt>
          <Txt>
            {play.length} game{play.length === 1 ? "" : "s"}, challenge
            {play.length === 1 ? "" : "s"} and hands-on sessions still to come.
          </Txt>
          {play.slice(0, 2).map((a) => (
            <ActivityRow key={a.id} activity={a} showDay />
          ))}
          <Button
            title="Games and activities"
            tone="dark"
            icon="game-controller"
            onPress={() => router.push("/programme?category=GAMING")}
          />
        </View>
      )}

      {next.length > 0 && (
        <Section title="Up next" action="Programme" onAction={() => router.push("/programme")}>
          {next.map((a) => (
            <ActivityRow key={a.id} activity={a} showDay />
          ))}
        </Section>
      )}

      {latest.length > 0 && (
        <Section
          title="Latest news"
          action="All updates"
          onAction={() => router.push("/announcements")}
        >
          {latest.map((a) => (
            <AnnouncementCard key={a.id} announcement={a} compact />
          ))}
        </Section>
      )}

      <Section title="Good to know">
        <View style={styles.quick}>
          {hasFacilities && (
            <Shortcut
              icon="location"
              label="Facilities"
              href="/facilities"
              background={colors.paper}
            />
          )}
          <Shortcut
            icon="megaphone"
            label="Updates"
            href="/announcements"
            background={colors.paper}
          />
          {bundle.faqs.length > 0 && (
            <Shortcut icon="help-circle" label="FAQs" href="/faqs" background={colors.paper} />
          )}
          {bundle.infoPages.some((p) => p.kind === "EMERGENCY") && (
            <Shortcut
              icon="medkit"
              label="Emergency"
              href="/information/EMERGENCY"
              background={colors.dangerSoft}
            />
          )}
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.purple,
    paddingHorizontal: space.lg,
    paddingBottom: space.xl,
    overflow: "hidden",
  },
  logo: { width: 120, height: 48 },
  countdown: { flexDirection: "row", gap: space.sm },
  count: {
    minWidth: 76,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    backgroundColor: colors.cream,
  },
  quick: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  shortcut: {
    flexGrow: 1,
    flexBasis: 72,
    minHeight: TOUCH + 28,
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    padding: space.sm,
    borderColor: colors.ink,
    borderWidth: 1.5,
  },
  bleed: { marginHorizontal: -space.lg },
  carousel: { gap: space.md, paddingHorizontal: space.lg },
  play: { backgroundColor: colors.acid, borderRadius: radius.lg, padding: space.lg, gap: space.md },
});
