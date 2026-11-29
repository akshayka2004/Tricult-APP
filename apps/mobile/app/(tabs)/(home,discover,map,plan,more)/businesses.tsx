import { BUSINESS_TYPES, type BusinessType, type EventModule, matchesQuery } from "@tricult/shared";
import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { BusinessRow } from "@/components/cards";
import { Screen } from "@/components/Screen";
import { Txt } from "@/components/Txt";
import { ChipRow, Empty, SearchField, Section } from "@/components/ui";
import { colors, space } from "@/constants/theme";
import { hasModule, useBundle } from "@/hooks/useContent";
import { useTrackSearch } from "@/hooks/useTrack";

const TYPES: Record<BusinessType, { label: string; title: string; module: EventModule }> = {
  VENDOR: { label: "Shops", title: "Shopping", module: "shopping" },
  EXHIBITOR: { label: "Exhibitors", title: "Exhibitors and brands", module: "business" },
  FOOD: { label: "Food", title: "Food", module: "food" },
};

const TIER_ORDER = ["TITLE", "GOLD", "SILVER", "PARTNER", "NONE"];

export default function Businesses() {
  const bundle = useBundle();
  const params = useLocalSearchParams<{ type?: string }>();
  const available = BUSINESS_TYPES.filter((t) => hasModule(bundle, TYPES[t].module));
  const [type, setType] = useState<BusinessType | null>(
    available.find((t) => t === params.type) ?? null,
  );
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [place, setPlace] = useState<string | null>(null);
  useTrackSearch(query);

  const ofType = bundle.businesses.filter((b) => !type || b.type === type);
  const groupOf = (b: (typeof ofType)[number]) => b.cuisine ?? b.category;
  const categories = [...new Set(ofType.map(groupOf))].sort();
  const places = bundle.mapPoints.filter((p) => ofType.some((b) => b.mapPointId === p.id));
  const results = ofType.filter(
    (b) =>
      (!category || groupOf(b) === category) &&
      (!place || b.mapPointId === place) &&
      matchesQuery(query, [
        b.name,
        b.category,
        b.cuisine,
        b.description,
        b.boothNumber,
        ...bundle.products.filter((p) => p.businessId === b.id).map((p) => p.name),
      ]),
  );
  const filtered = !!(query || category || place);
  const featured = filtered
    ? []
    : results
        .filter((b) => b.featured || b.sponsorTier !== "NONE")
        .sort((a, b) => TIER_ORDER.indexOf(a.sponsorTier) - TIER_ORDER.indexOf(b.sponsorTier));
  const rest = results.filter((b) => !featured.includes(b));
  const title = type ? TYPES[type].title : "Directory";

  const changeType = (value: BusinessType | null) => {
    setType(value);
    setCategory(null);
    setPlace(null);
  };

  return (
    <Screen padded={false}>
      <Stack.Screen options={{ title }} />
      <View style={{ paddingTop: space.md, gap: space.sm }}>
        <View style={{ paddingHorizontal: space.lg }}>
          <SearchField value={query} onChange={setQuery} placeholder="Search names and products" />
        </View>
        {available.length > 1 && (
          <ChipRow
            label="Listing type"
            value={type}
            onChange={changeType}
            options={available.map((t) => ({ value: t, label: TYPES[t].label }))}
          />
        )}
        {categories.length > 1 && (
          <ChipRow
            label="Category"
            all="All categories"
            value={category}
            onChange={setCategory}
            options={categories.map((c) => ({ value: c, label: c }))}
          />
        )}
        {places.length > 1 && (
          <ChipRow
            label="Location"
            all="Anywhere"
            value={place}
            onChange={setPlace}
            options={places.map((p) => ({ value: p.id, label: p.name }))}
          />
        )}
        {type === "FOOD" && (
          <Txt variant="small" color={colors.muted} style={{ paddingHorizontal: space.lg }}>
            Dietary and allergen details appear only where the organiser has verified them. Ask the
            stall before ordering if you have an allergy.
          </Txt>
        )}
      </View>
      <View style={{ padding: space.lg, gap: space.lg }}>
        {featured.length > 0 && (
          <Section title="Featured">
            {featured.map((b) => (
              <BusinessRow key={b.id} business={b} />
            ))}
          </Section>
        )}
        {rest.length > 0 && (
          <Section title={featured.length ? "Everyone else" : `${rest.length} listed`}>
            {rest.map((b) => (
              <BusinessRow key={b.id} business={b} />
            ))}
          </Section>
        )}
        {!results.length && (
          <Empty
            icon="storefront-outline"
            title={filtered ? "Nothing matches" : "Coming soon"}
            action={filtered ? "Clear filters" : undefined}
            onAction={() => {
              setQuery("");
              setCategory(null);
              setPlace(null);
            }}
          />
        )}
      </View>
    </Screen>
  );
}
