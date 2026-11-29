import {
  labelFor,
  MAP_CATEGORIES,
  MAP_RELEASED,
  type MapCategory,
  type MapPoint,
  matchesQuery,
} from "@tricult/shared";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PointPanel } from "@/components/PointPanel";
import { OfflineBanner } from "@/components/Screen";
import { Txt } from "@/components/Txt";
import { Button, ChipRow, Column, Empty, Row, SearchField } from "@/components/ui";
import { VenueMap } from "@/components/VenueMap";
import { colors, space } from "@/constants/theme";
import { distanceMetres, MAP_STYLE } from "@/features/map";
import { mediaFor, useBundle } from "@/hooks/useContent";
import { useTrackSearch, useTrackView } from "@/hooks/useTrack";
import { track } from "@/services/analytics";

type Mode = "map" | "list";
type Position = { latitude: number; longitude: number };

/** Links to the map go Home while the map is held back from the release. */
export default function MapRoute() {
  return MAP_RELEASED ? <MapScreen /> : <Redirect href="/" />;
}

function MapScreen() {
  const bundle = useBundle();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ point?: string }>();
  const media = mediaFor(bundle, bundle.event.mapMediaId);

  const [mode, setMode] = useState<Mode>(media ? "map" : "list");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<MapCategory | null>(null);
  const [selectedId, setSelected] = useState<string | null>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const [locationNote, setLocationNote] = useState<string | null>(null);
  useTrackSearch(query);
  useTrackView("map_open", bundle.event.id);

  // A "Show on map" link selects its marker, then the parameter is cleared.
  useEffect(() => {
    if (!params.point) return;
    setSelected(params.point);
    setCategory(null);
    setQuery("");
    if (media) setMode("map");
    router.setParams({ point: undefined });
  }, [params.point]);

  const select = (id: string | null) => {
    setSelected(id);
    if (id) track("map_point_select", id);
  };

  const companies = (p: MapPoint) =>
    bundle.businesses.filter((b) => b.mapPointId === p.id).map((b) => b.name);
  const results = bundle.mapPoints.filter(
    (p) =>
      (!category || p.category === category) &&
      matchesQuery(query, [
        p.name,
        p.description,
        p.boothNumber,
        labelFor(p.category),
        ...companies(p),
      ]),
  );
  const selected = bundle.mapPoints.find((p) => p.id === selectedId) ?? null;
  const shown = selected && !results.includes(selected) ? [...results, selected] : results;
  const hasCoordinates = bundle.mapPoints.some((p) => p.latitude != null && p.longitude != null);
  const distance = (p: MapPoint) =>
    position && p.latitude != null && p.longitude != null
      ? distanceMetres(position, { latitude: p.latitude, longitude: p.longitude })
      : null;
  const listed = position
    ? [...results].sort((a, b) => (distance(a) ?? Infinity) - (distance(b) ?? Infinity))
    : results;

  const locate = async () => {
    setLocationNote(null);
    try {
      // Loaded on demand: the native location module is left out while the map is off.
      const Location: typeof import("expo-location") = require("expo-location");
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setLocationNote("Location is off. The list and map work without it.");
        return;
      }
      const result = await Location.getCurrentPositionAsync({});
      setPosition(result.coords);
    } catch {
      setLocationNote("Your location could not be found.");
    }
  };

  return (
    <View style={styles.fill}>
      <View style={[styles.header, { paddingTop: insets.top + space.sm }]}>
        <Column style={{ gap: space.sm }}>
          <View style={{ paddingHorizontal: space.lg, gap: space.sm }}>
            <SearchField
              value={query}
              onChange={(v) => {
                setQuery(v);
                if (v) setMode("list");
              }}
              placeholder="Search places and stalls"
            />
          </View>
          {media && (
            <ChipRow<Mode>
              label="View"
              all={null}
              value={mode}
              onChange={(v) => v && setMode(v)}
              options={[
                { value: "map", label: "Map" },
                { value: "list", label: `List (${results.length})` },
              ]}
            />
          )}
          <ChipRow
            label="Location category"
            value={category}
            onChange={setCategory}
            options={MAP_CATEGORIES.filter((c) =>
              bundle.mapPoints.some((p) => p.category === c),
            ).map((c) => ({ value: c, label: labelFor(c) }))}
          />
        </Column>
      </View>
      <OfflineBanner />
      {mode === "map" && media ? (
        <VenueMap media={media} points={shown} selectedId={selectedId} onSelect={select} />
      ) : (
        <ScrollView style={styles.fill} keyboardShouldPersistTaps="handled">
          <Column style={{ padding: space.lg, gap: space.sm }}>
            {!media && (
              <Txt color={colors.muted}>
                The venue map has not been published yet. Locations are listed below.
              </Txt>
            )}
            {hasCoordinates && !position && (
              <Button
                tone="secondary"
                icon="locate"
                title="Sort by distance from me"
                onPress={locate}
              />
            )}
            {locationNote && <Txt variant="small">{locationNote}</Txt>}
            {listed.map((p) => {
              const metres = distance(p);
              return (
                <Row
                  key={p.id}
                  icon={MAP_STYLE[p.category].icon}
                  title={p.name}
                  subtitle={[
                    labelFor(p.category),
                    p.boothNumber && `Booth ${p.boothNumber}`,
                    metres !== null && `about ${metres} m away`,
                    p.isStepFree && "Step-free",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  onPress={() => {
                    select(p.id);
                    if (media) setMode("map");
                  }}
                />
              );
            })}
            {!results.length && (
              <Empty
                icon="location-outline"
                title="No locations found"
                action={query || category ? "Clear filters" : undefined}
                onAction={() => {
                  setQuery("");
                  setCategory(null);
                }}
              />
            )}
          </Column>
        </ScrollView>
      )}
      {selected && <PointPanel point={selected} onClose={() => setSelected(null)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  header: {
    paddingBottom: space.sm,
    backgroundColor: colors.paper,
    borderBottomWidth: 2,
    borderBottomColor: colors.ink,
  },
});
