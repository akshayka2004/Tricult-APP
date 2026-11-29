import { FACILITY_CATEGORIES, type InfoPageKind } from "@tricult/shared";
import { router } from "expo-router";
import { View } from "react-native";
import { Screen, TitleBand } from "@/components/Screen";
import { openLink, Row, Section, type IconName } from "@/components/ui";
import { colors, space } from "@/constants/theme";
import { useBundle } from "@/hooks/useContent";
import { DEMO } from "@/services/demo";

export const INFO_ICONS: Record<InfoPageKind, IconName> = {
  ABOUT: "information-circle-outline",
  VENUE: "business-outline",
  ENTRY: "enter-outline",
  TRANSPORT: "bus-outline",
  PARKING: "car-outline",
  ACCESSIBILITY: "accessibility-outline",
  EMERGENCY: "medkit-outline",
  CONTACT: "chatbubbles-outline",
};

export default function More() {
  const bundle = useBundle();
  const { event, infoPages } = bundle;
  const emergency = infoPages.filter((p) => p.kind === "EMERGENCY");
  const pages = infoPages.filter((p) => p.kind !== "EMERGENCY");
  const hasFacilities = bundle.mapPoints.some((p) => FACILITY_CATEGORIES.includes(p.category));

  return (
    <Screen
      topColor={colors.ink}
      header={
        <TitleBand
          title="More"
          subtitle={`${event.name} · ${event.edition}`}
          background={colors.ink}
        />
      }
    >
      {emergency.length > 0 && (
        <View>
          {emergency.map((p) => (
            <Row
              key={p.id}
              icon="medkit"
              title={p.title}
              subtitle="Emergency information"
              onPress={() => router.push("/information/EMERGENCY")}
            />
          ))}
        </View>
      )}
      <Section title="Event">
        <View style={{ gap: space.sm }}>
          <Row
            icon="megaphone-outline"
            title="Announcements"
            onPress={() => router.push("/announcements")}
          />
          {pages.map((p) => (
            <Row
              key={p.id}
              icon={INFO_ICONS[p.kind]}
              title={p.title}
              onPress={() => router.push(`/information/${p.kind}`)}
            />
          ))}
          {hasFacilities && (
            <Row
              icon="location-outline"
              title="Facilities"
              onPress={() => router.push("/facilities")}
            />
          )}
          {bundle.faqs.length > 0 && (
            <Row icon="help-circle-outline" title="FAQs" onPress={() => router.push("/faqs")} />
          )}
        </View>
      </Section>
      <Section title="App">
        <View style={{ gap: space.sm }}>
          <Row icon="settings-outline" title="Settings" onPress={() => router.push("/settings")} />
          <Row
            icon="shield-checkmark-outline"
            title="Privacy"
            onPress={() => router.push("/privacy")}
          />
          {!DEMO && (
            <Row
              icon="create-outline"
              title="Send feedback"
              onPress={() => router.push("/feedback")}
            />
          )}
          {event.supportEmail && (
            <Row
              icon="mail-outline"
              title="Contact support"
              subtitle={event.supportEmail}
              external
              onPress={() => openLink(`mailto:${event.supportEmail}`)}
            />
          )}
        </View>
      </Section>
    </Screen>
  );
}
