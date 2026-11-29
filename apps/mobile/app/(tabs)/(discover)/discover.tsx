import { type EventModule, FACILITY_CATEGORIES, matchesQuery } from "@tricult/shared";
import { type Href, router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ActivityRow, BusinessRow, CultureCard } from "@/components/cards";
import { Screen, TitleBand } from "@/components/Screen";
import { Txt } from "@/components/Txt";
import { Card, Empty, Icon, type IconName, Row, SearchField, Section } from "@/components/ui";
import { colors, space } from "@/constants/theme";
import { filterActivities } from "@/features/programme";
import { hasModule, useBundle } from "@/hooks/useContent";
import { useTrackSearch } from "@/hooks/useTrack";

interface Tile {
  label: string;
  icon: IconName;
  href: Href;
  background: string;
  foreground?: string;
  module: EventModule | null;
}

const TILES: Tile[] = [
  {
    label: "Culture zones",
    icon: "color-palette",
    href: "/cultures",
    background: colors.purple,
    foreground: colors.white,
    module: "cultures",
  },
  {
    label: "Programme",
    icon: "calendar",
    href: "/programme",
    background: colors.orange,
    module: "programme",
  },
  {
    label: "Performances",
    icon: "mic",
    href: "/programme?category=PERFORMANCE",
    background: colors.pink,
    module: "programme",
  },
  {
    label: "Workshops",
    icon: "construct",
    href: "/programme?category=WORKSHOP",
    background: colors.acid,
    module: "programme",
  },
  {
    label: "Gaming",
    icon: "game-controller",
    href: "/programme?category=GAMING",
    background: colors.ink,
    foreground: colors.lime,
    module: "programme",
  },
  {
    label: "Shopping",
    icon: "bag-handle",
    href: "/businesses?type=VENDOR",
    background: colors.lime,
    module: "shopping",
  },
  {
    label: "Exhibitors",
    icon: "briefcase",
    href: "/businesses?type=EXHIBITOR",
    background: colors.cobalt,
    foreground: colors.white,
    module: "business",
  },
  {
    label: "Food",
    icon: "restaurant",
    href: "/businesses?type=FOOD",
    background: colors.paper,
    module: "food",
  },
  {
    label: "Facilities",
    icon: "location",
    href: "/facilities",
    background: colors.paper,
    module: null,
  },
];

const LIMIT = 6;

export default function Discover() {
  const bundle = useBundle();
  const [query, setQuery] = useState("");
  useTrackSearch(query);
  const searching = query.trim().length > 0;

  const cultures = bundle.cultures.filter((c) =>
    matchesQuery(query, [c.name, c.shortDescription, ...c.tags, ...c.highlights]),
  );
  const activities = filterActivities(bundle.activities, { query }, bundle.event.timezone);
  const productsBy = (id: string) =>
    bundle.products.filter((p) => p.businessId === id).map((p) => p.name);
  const businesses = bundle.businesses.filter((b) =>
    matchesQuery(query, [
      b.name,
      b.category,
      b.cuisine,
      b.description,
      b.boothNumber,
      ...productsBy(b.id),
    ]),
  );
  const facilities = bundle.mapPoints.filter(
    (p) => FACILITY_CATEGORIES.includes(p.category) && matchesQuery(query, [p.name, p.description]),
  );
  const nothing =
    !cultures.length && !activities.length && !businesses.length && !facilities.length;
  const more = (total: number) =>
    total > LIMIT ? (
      <Txt variant="small" color={colors.muted}>
        {total - LIMIT} more. Add another word to narrow the search.
      </Txt>
    ) : null;

  return (
    <Screen
      topColor={colors.purple}
      header={
        <TitleBand title="Discover">
          <SearchField value={query} onChange={setQuery} placeholder="Search the whole event" />
        </TitleBand>
      }
    >
      {!searching && (
        <View style={styles.grid}>
          {TILES.filter((t) => !t.module || hasModule(bundle, t.module)).map((t) => (
            <Card
              key={t.label}
              label={t.label}
              onPress={() => router.push(t.href)}
              style={[styles.tile, { backgroundColor: t.background }]}
            >
              <Icon name={t.icon} size={30} color={t.foreground ?? colors.ink} />
              <Txt variant="heading" color={t.foreground ?? colors.ink}>
                {t.label}
              </Txt>
            </Card>
          ))}
        </View>
      )}

      {searching && nothing && (
        <Empty title="No matches" message="Try a shorter or different word." />
      )}
      {searching && cultures.length > 0 && (
        <Section title={`Culture zones (${cultures.length})`}>
          {cultures.slice(0, LIMIT).map((c) => (
            <CultureCard key={c.id} culture={c} />
          ))}
          {more(cultures.length)}
        </Section>
      )}
      {searching && activities.length > 0 && (
        <Section title={`Activities (${activities.length})`}>
          {activities.slice(0, LIMIT).map((a) => (
            <ActivityRow key={a.id} activity={a} showDay />
          ))}
          {more(activities.length)}
        </Section>
      )}
      {searching && businesses.length > 0 && (
        <Section title={`Stalls and businesses (${businesses.length})`}>
          {businesses.slice(0, LIMIT).map((b) => (
            <BusinessRow key={b.id} business={b} />
          ))}
          {more(businesses.length)}
        </Section>
      )}
      {searching && facilities.length > 0 && (
        <Section title={`Facilities (${facilities.length})`}>
          {facilities.slice(0, LIMIT).map((p) => (
            <Row
              key={p.id}
              icon="location-outline"
              title={p.name}
              subtitle={p.description ?? undefined}
              onPress={() =>
                router.navigate(
                  hasModule(bundle, "map")
                    ? { pathname: "/(tabs)/(map)/map", params: { point: p.id } }
                    : "/facilities",
                )
              }
            />
          ))}
          {more(facilities.length)}
        </Section>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.md },
  tile: {
    flexGrow: 1,
    flexBasis: 150,
    minHeight: 112,
    padding: space.md,
    justifyContent: "space-between",
    gap: space.md,
    borderColor: colors.ink,
    borderWidth: 1.5,
  },
});
