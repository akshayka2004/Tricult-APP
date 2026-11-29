import {
  ACTIVITY_CATEGORIES,
  type ActivityCategory,
  formatDayKey,
  labelFor,
} from "@tricult/shared";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { ActivityRow } from "@/components/cards";
import { Screen } from "@/components/Screen";
import { Txt } from "@/components/Txt";
import { Button, ChipRow, Empty, SearchField } from "@/components/ui";
import { colors, space } from "@/constants/theme";
import { filterActivities, groupByDay, programmeDays, type TimeOfDay } from "@/features/programme";
import { useBundle } from "@/hooks/useContent";
import { useTrackSearch } from "@/hooks/useTrack";

const TIMES: Array<{ value: TimeOfDay; label: string }> = [
  { value: "morning", label: "Morning" },
  { value: "afternoon", label: "Afternoon" },
  { value: "evening", label: "Evening" },
];

export default function Programme() {
  const bundle = useBundle();
  const zone = bundle.event.timezone;
  const params = useLocalSearchParams<{ category?: string; culture?: string; place?: string }>();
  const initial = ACTIVITY_CATEGORIES.find((c) => c === params.category) ?? null;

  const [query, setQuery] = useState("");
  const [day, setDay] = useState<string | null>(null);
  const [category, setCategory] = useState<ActivityCategory | null>(initial);
  const [time, setTime] = useState<TimeOfDay | null>(null);
  const [cultureId, setCulture] = useState<string | null>(params.culture ?? null);
  const [mapPointId, setPlace] = useState<string | null>(params.place ?? null);
  const [more, setMore] = useState(!!(params.culture || params.place));
  useTrackSearch(query);

  const all = bundle.activities;
  const results = filterActivities(
    all,
    { query, day, time, categories: category ? [category] : [], cultureId, mapPointId },
    zone,
  );
  const usedCategories = ACTIVITY_CATEGORIES.filter(
    (c) => c === category || all.some((a) => a.category === c),
  );
  const cultures = bundle.cultures.filter((c) => all.some((a) => a.cultureId === c.id));
  const places = bundle.mapPoints.filter((p) => all.some((a) => a.mapPointId === p.id));
  const extra = [time, cultureId, mapPointId].filter(Boolean).length;
  const filtered = !!(query || day || category || extra);

  const reset = () => {
    setQuery("");
    setDay(null);
    setCategory(null);
    setTime(null);
    setCulture(null);
    setPlace(null);
  };

  return (
    <Screen padded={false}>
      <View style={{ paddingTop: space.md, gap: space.sm }}>
        <View style={{ paddingHorizontal: space.lg }}>
          <SearchField value={query} onChange={setQuery} placeholder="Search activities" />
        </View>
        <ChipRow
          label="Day"
          all="All days"
          value={day}
          onChange={setDay}
          options={programmeDays(all, zone).map((d) => ({ value: d, label: formatDayKey(d) }))}
        />
        <ChipRow
          label="Category"
          value={category}
          onChange={setCategory}
          options={usedCategories.map((c) => ({ value: c, label: labelFor(c) }))}
        />
        {more && (
          <>
            <ChipRow
              label="Time of day"
              all="Any time"
              value={time}
              onChange={setTime}
              options={TIMES}
            />
            {cultures.length > 0 && (
              <ChipRow
                label="Culture"
                all="Any culture"
                value={cultureId}
                onChange={setCulture}
                options={cultures.map((c) => ({ value: c.id, label: c.name }))}
              />
            )}
            {places.length > 0 && (
              <ChipRow
                label="Location"
                all="Anywhere"
                value={mapPointId}
                onChange={setPlace}
                options={places.map((p) => ({ value: p.id, label: p.name }))}
              />
            )}
          </>
        )}
        <View
          style={{
            flexDirection: "row",
            gap: space.sm,
            paddingHorizontal: space.lg,
            flexWrap: "wrap",
          }}
        >
          <Button
            tone="secondary"
            icon="options-outline"
            title={more ? "Fewer filters" : `More filters${extra ? ` (${extra})` : ""}`}
            onPress={() => setMore(!more)}
          />
          {filtered && <Button tone="secondary" title="Clear" onPress={reset} />}
        </View>
        <Txt variant="small" color={colors.muted} style={{ paddingHorizontal: space.lg }}>
          {results.length} of {all.length} activities. Times are event local time.
        </Txt>
      </View>

      <View style={{ padding: space.lg, gap: space.md }}>
        {results.length === 0 && (
          <Empty
            icon="calendar-outline"
            title={all.length ? "Nothing matches" : "Programme coming soon"}
            message={
              all.length ? "Change or clear the filters." : "No activities are published yet."
            }
            action={filtered ? "Clear filters" : undefined}
            onAction={reset}
          />
        )}
        {groupByDay(results, zone).map((group) => (
          <View key={group.day} style={{ gap: space.md }}>
            <Txt variant="heading">{formatDayKey(group.day)}</Txt>
            {group.data.map((a) => (
              <ActivityRow key={a.id} activity={a} />
            ))}
          </View>
        ))}
      </View>
    </Screen>
  );
}
