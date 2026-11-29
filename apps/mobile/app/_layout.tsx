import { Anton_400Regular } from "@expo-google-fonts/anton/400Regular";
import { BricolageGrotesque_400Regular } from "@expo-google-fonts/bricolage-grotesque/400Regular";
import { BricolageGrotesque_600SemiBold } from "@expo-google-fonts/bricolage-grotesque/600SemiBold";
import { BricolageGrotesque_700Bold } from "@expo-google-fonts/bricolage-grotesque/700Bold";
import { Shrikhand_400Regular } from "@expo-google-fonts/shrikhand/400Regular";
import NetInfo from "@react-native-community/netinfo";
import { focusManager, onlineManager, QueryClientProvider } from "@tanstack/react-query";
import { formatDateTime } from "@tricult/shared";
import { useFonts } from "expo-font";
import { DefaultTheme, router, SplashScreen, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { colors } from "@/constants/theme";
import { useContent } from "@/hooks/useContent";
import { flushAnalytics } from "@/services/analytics";
import { queryClient, restoreContent } from "@/services/content";
import { remindersSupported } from "@/services/reminders";
import { useFavourites } from "@/stores/favourites";
import { useReminders } from "@/stores/reminders";
import { useSettings } from "@/stores/settings";

SplashScreen.preventAutoHideAsync().catch(() => {});

onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(state.isConnected !== false)),
);

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.purple,
    background: colors.cream,
    card: colors.paper,
    text: colors.ink,
    border: colors.line,
  },
};

/** Loads saved content, favourites and settings before anything is drawn. */
function useRestored() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    Promise.all([
      restoreContent(),
      useSettings.persist.rehydrate(),
      useFavourites.persist.rehydrate(),
      useReminders.persist.rehydrate(),
    ])
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);
  return ready;
}

/** Keeps saved reminders in step with the published programme. */
function ReminderSync() {
  const { bundle } = useContent();
  const sync = useReminders((s) => s.sync);
  useEffect(() => {
    if (!remindersSupported || !bundle) return;
    sync(
      bundle.activities,
      (a) => `Starts ${formatDateTime(a.startAt, bundle.event.timezone)}`,
    ).catch(() => {});
  }, [bundle, sync]);
  return null;
}

function Navigation() {
  const onboarded = useSettings((s) => s.onboarded);
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={onboarded}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
      <Stack.Protected guard={!onboarded}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const restored = useRestored();
  const [fontsLoaded, fontError] = useFonts({
    Anton_400Regular,
    BricolageGrotesque_400Regular,
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
    Shrikhand_400Regular,
  });
  // System fonts are an acceptable fallback; a font failure must not block the app.
  const ready = restored && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (Platform.OS !== "web") focusManager.setFocused(state === "active");
      if (state !== "active") flushAnalytics();
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!ready || !remindersSupported) return;
    // Opens the activity when its reminder is tapped.
    let remove = () => {};
    import("expo-notifications").then((Notifications) => {
      const listener = Notifications.addNotificationResponseReceivedListener((response) => {
        const id = response.notification.request.content.data?.activityId;
        if (typeof id === "string") router.push(`/activity/${id}`);
      });
      remove = () => listener.remove();
    });
    return () => remove();
  }, [ready]);

  if (!ready) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={theme}>
          <StatusBar style="dark" />
          <ReminderSync />
          <Navigation />
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
