import { MAP_RELEASED } from "@tricult/shared";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, type IconName } from "@/components/ui";
import { colors, fonts } from "@/constants/theme";
import { useContent } from "@/hooks/useContent";

const TABS: Array<{ name: string; title: string; icon: IconName; active: IconName }> = [
  { name: "(home)", title: "Home", icon: "home-outline", active: "home" },
  { name: "(discover)", title: "Discover", icon: "compass-outline", active: "compass" },
  { name: "(map)", title: "Map", icon: "map-outline", active: "map" },
  { name: "(plan)", title: "My Plan", icon: "bookmark-outline", active: "bookmark" },
  { name: "(more)", title: "More", icon: "menu-outline", active: "menu" },
];

/** Without this, finishing onboarding opens whichever tab the router resolves first. */
export const unstable_settings = { anchor: "(home)" };

export default function TabsLayout() {
  const { bundle } = useContent();
  const insets = useSafeAreaInsets();
  const mapOff = !MAP_RELEASED || (bundle ? !bundle.event.enabledModules.includes("map") : false);
  return (
    <Tabs
      // Android back from another tab returns to Home before leaving the app.
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.purple,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.paper,
          borderTopColor: colors.ink,
          borderTopWidth: 2,
          height: 64 + insets.bottom,
          paddingTop: 4,
          paddingBottom: insets.bottom + 6,
        },
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 15 },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            ...(tab.name === "(map)" && mapOff ? { href: null } : {}),
            tabBarIcon: ({ focused, color }) => (
              <Icon name={focused ? tab.active : tab.icon} size={22} color={color as string} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
