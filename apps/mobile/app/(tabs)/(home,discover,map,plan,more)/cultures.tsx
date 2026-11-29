import { matchesQuery } from "@tricult/shared";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { CultureCard } from "@/components/cards";
import { Screen } from "@/components/Screen";
import { ChipRow, Empty, SearchField } from "@/components/ui";
import { space } from "@/constants/theme";
import { useBundle } from "@/hooks/useContent";
import { useTrackSearch } from "@/hooks/useTrack";

export default function Cultures() {
  const { cultures } = useBundle();
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  useTrackSearch(query);

  const tags = [...new Set(cultures.flatMap((c) => c.tags))].sort();
  const results = cultures.filter(
    (c) =>
      (!tag || c.tags.includes(tag)) &&
      matchesQuery(query, [c.name, c.shortDescription, c.background, ...c.tags, ...c.highlights]),
  );

  return (
    <Screen padded={false}>
      <View style={{ paddingTop: space.md, gap: space.sm }}>
        <View style={{ paddingHorizontal: space.lg }}>
          <SearchField value={query} onChange={setQuery} placeholder="Search cultures" />
        </View>
        {tags.length > 0 && (
          <ChipRow
            label="Tag"
            value={tag}
            onChange={setTag}
            options={tags.map((t) => ({ value: t, label: t }))}
          />
        )}
      </View>
      <View style={styles.grid}>
        {results.map((c) => (
          <View key={c.id} style={styles.cell}>
            <CultureCard culture={c} />
          </View>
        ))}
        {!results.length && (
          <View style={{ flex: 1 }}>
            <Empty
              icon="color-palette-outline"
              title={cultures.length ? "Nothing matches" : "Coming soon"}
              action={cultures.length ? "Clear filters" : undefined}
              onAction={() => {
                setQuery("");
                setTag(null);
              }}
            />
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.md, padding: space.lg },
  cell: { flexGrow: 1, flexBasis: 280 },
});
