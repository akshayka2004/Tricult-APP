import { formatDateTime, labelFor, type Offer, type Product } from "@tricult/shared";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import { Fact, Gallery, Gone, Panel, PlaceRow, TextSection } from "@/components/detail";
import { Screen } from "@/components/Screen";
import { Txt } from "@/components/Txt";
import { openLink, Photo, Pill, Row, Sample, SaveButton, Section } from "@/components/ui";
import { colors, radius, space } from "@/constants/theme";
import { useBundle } from "@/hooks/useContent";
import { useTrackView } from "@/hooks/useTrack";
import { track } from "@/services/analytics";

const VIEW = { VENDOR: "vendor_view", EXHIBITOR: "exhibitor_view", FOOD: "food_view" } as const;
const KIND = { VENDOR: "Shop", EXHIBITOR: "Exhibitor", FOOD: "Food stall" } as const;

function OfferCard({ offer }: { offer: Offer }) {
  const { event } = useBundle();
  return (
    <View
      style={{
        backgroundColor: colors.acid,
        borderRadius: radius.md,
        padding: space.lg,
        gap: space.xs,
      }}
    >
      <Txt variant="item">{offer.title}</Txt>
      {offer.priceText && <Txt variant="heading">{offer.priceText}</Txt>}
      {offer.description && <Txt variant="small">{offer.description}</Txt>}
      {offer.validUntil && (
        <Txt variant="label">Until {formatDateTime(offer.validUntil, event.timezone)}</Txt>
      )}
      <Sample show={offer.isDemo} />
    </View>
  );
}

function ProductCard({ product }: { product: Product }) {
  return (
    <Panel>
      {product.imageMediaId && (
        <Photo
          mediaId={product.imageMediaId}
          style={{ width: "100%", aspectRatio: 3 / 2, borderRadius: radius.sm }}
        />
      )}
      <View style={{ flexDirection: "row", gap: space.md }}>
        <Txt variant="item" style={{ flex: 1 }}>
          {product.name}
        </Txt>
        {product.priceText && <Txt variant="item">{product.priceText}</Txt>}
      </View>
      {product.description && (
        <Txt variant="small" color={colors.muted}>
          {product.description}
        </Txt>
      )}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.xs }}>
        {product.category && <Pill label={product.category} />}
        {product.availability !== "UNSPECIFIED" && (
          <Pill
            label={labelFor(product.availability)}
            background={product.availability === "SOLD_OUT" ? colors.dangerSoft : colors.cream}
          />
        )}
        {product.dietaryTags.map((t) => (
          <Pill key={t} label={t} icon="leaf-outline" background={colors.lime} />
        ))}
      </View>
      {product.allergens.length > 0 && (
        <Txt variant="small" color={colors.danger}>
          Allergens: {product.allergens.join(", ")}
        </Txt>
      )}
    </Panel>
  );
}

export default function BusinessDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const bundle = useBundle();
  const business = bundle.businesses.find((b) => b.id === id);
  useTrackView(business ? VIEW[business.type] : "vendor_view", business?.id);

  const offers = bundle.offers.filter((o) => o.businessId === business?.id);
  const offerKey = offers.map((o) => o.id).join();
  useEffect(() => {
    for (const offerId of offerKey.split(",").filter(Boolean)) track("offer_view", offerId);
  }, [offerKey]);

  if (!business) return <Gone />;
  const products = bundle.products.filter((p) => p.businessId === business.id);
  const links = [
    business.website && (["globe-outline", "Website", business.website] as const),
    business.phone &&
      (["call-outline", business.phone, `tel:${business.phone.replace(/\s/g, "")}`] as const),
    business.email && (["mail-outline", business.email, `mailto:${business.email}`] as const),
    business.instagramUrl && (["logo-instagram", "Instagram", business.instagramUrl] as const),
    business.facebookUrl && (["logo-facebook", "Facebook", business.facebookUrl] as const),
    business.youtubeUrl && (["logo-youtube", "YouTube", business.youtubeUrl] as const),
    business.linkedinUrl && (["logo-linkedin", "LinkedIn", business.linkedinUrl] as const),
  ].filter((l) => !!l);

  return (
    <Screen
      header={
        business.coverMediaId ? (
          <Photo
            mediaId={business.coverMediaId}
            style={{ width: "100%", aspectRatio: 16 / 9, maxHeight: 300 }}
          />
        ) : undefined
      }
    >
      <Stack.Screen options={{ title: KIND[business.type] }} />
      <View style={{ flexDirection: "row", gap: space.md, alignItems: "flex-start" }}>
        {business.logoMediaId && (
          <Photo
            mediaId={business.logoMediaId}
            contain
            colour={colors.paper}
            style={{ width: 64, height: 64, borderRadius: radius.sm }}
          />
        )}
        <Txt variant="title" style={{ flex: 1 }}>
          {business.name}
        </Txt>
        <SaveButton kind="business" id={business.id} name={business.name} />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.xs }}>
        <Pill label={business.category} background={colors.paper} />
        {business.cuisine && <Pill label={business.cuisine} background={colors.paper} />}
        {business.sponsorTier !== "NONE" && (
          <Pill label={`${labelFor(business.sponsorTier)} sponsor`} background={colors.orange} />
        )}
        <Sample show={business.isDemo} />
      </View>
      <PlaceRow id={business.mapPointId} booth={business.boothNumber} />
      {business.operatingHours && (
        <Fact icon="time-outline" label="Open" value={business.operatingHours} />
      )}
      {offers.length > 0 && (
        <Section title="Offers">
          {offers.map((o) => (
            <OfferCard key={o.id} offer={o} />
          ))}
        </Section>
      )}
      <TextSection title="About" body={business.description} />
      {products.length > 0 && (
        <Section title={business.type === "FOOD" ? "Menu" : "Products and services"}>
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
          {business.type === "FOOD" && (
            <Txt variant="small" color={colors.muted}>
              Absence of an allergen here does not mean a dish is free of it. Ask the stall.
            </Txt>
          )}
        </Section>
      )}
      <Gallery ids={business.galleryMediaIds} />
      {links.length > 0 && (
        <Section title="Contact">
          {links.map(([icon, label, url]) => (
            <Row key={url} icon={icon} title={label} external onPress={() => openLink(url)} />
          ))}
        </Section>
      )}
    </Screen>
  );
}
