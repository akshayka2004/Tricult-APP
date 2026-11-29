/** One stack per tab. The detail screens in this folder are shared by all five. */
import { Stack } from "expo-router";
import { ContentGate } from "@/components/Screen";
import { colors, fonts } from "@/constants/theme";

export const unstable_settings = {
  home: { anchor: "index" },
  discover: { anchor: "discover" },
  map: { anchor: "map" },
  plan: { anchor: "plan" },
  more: { anchor: "more" },
};

const TITLES: Record<string, string> = {
  "activity/[id]": "Activity",
  "culture/[id]": "Culture zone",
  "business/[id]": "Details",
  "announcement/[id]": "Announcement",
  "information/[kind]": "Information",
  programme: "Programme",
  cultures: "Culture zones",
  businesses: "Directory",
  facilities: "Facilities",
  announcements: "Announcements",
  faqs: "FAQs",
  settings: "Settings",
  feedback: "Feedback",
  privacy: "Privacy",
};

/** Tab landing screens draw their own title band. */
const ROOTS = ["index", "discover", "map", "plan", "more"];

export default function SectionStack() {
  return (
    <ContentGate>
      <Stack
        screenOptions={({ route }) => ({
          headerShown: !ROOTS.includes(route.name),
          headerStyle: { backgroundColor: colors.paper },
          headerTintColor: colors.purple,
          headerTitleStyle: { fontFamily: fonts.bold, color: colors.ink },
          headerBackButtonDisplayMode: "minimal",
          contentStyle: { backgroundColor: colors.cream },
        })}
      >
        {Object.entries(TITLES).map(([name, title]) => (
          <Stack.Screen key={name} name={name} options={{ title }} />
        ))}
      </Stack>
    </ContentGate>
  );
}
