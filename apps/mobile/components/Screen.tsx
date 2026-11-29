/** Page frame: loading, offline and "nothing published" states in one place. */
import { formatDateTime } from "@tricult/shared";
import { type ReactNode, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, space, TOUCH } from "@/constants/theme";
import { useContent } from "@/hooks/useContent";
import { API_URL } from "@/services/config";
import { LightStatusBar } from "./LightStatusBar";
import { Txt } from "./Txt";
import { Column, Empty, Icon } from "./ui";

export function OfflineBanner() {
  const { stale, checkedAt, bundle, refresh } = useContent();
  if (!stale || !bundle) return null;
  return (
    <Pressable
      onPress={refresh}
      accessibilityRole="button"
      accessibilityLabel="Offline. Showing saved information. Try again"
      style={styles.banner}
    >
      <Icon name="cloud-offline-outline" size={18} color={colors.ink} />
      <Txt variant="label" style={{ flex: 1 }}>
        Offline. Saved information
        {checkedAt
          ? ` from ${formatDateTime(new Date(checkedAt).toISOString(), bundle.event.timezone)}`
          : ""}
        . Tap to retry.
      </Txt>
    </Pressable>
  );
}

function Skeleton() {
  return (
    <View accessibilityLabel="Loading" style={{ padding: space.lg, gap: space.md }}>
      {[180, 28, 88, 88, 88].map((height, i) => (
        <View
          key={i}
          style={{ height, borderRadius: 14, backgroundColor: colors.line, opacity: 0.6 }}
        />
      ))}
    </View>
  );
}

/** Renders children only when published content is available. */
export function ContentGate({ children }: { children: ReactNode }) {
  const { bundle, loading, unpublished, refresh, refreshing } = useContent();
  const insets = useSafeAreaInsets();
  if (bundle) return <>{children}</>;
  return (
    <View style={[styles.fill, { paddingTop: insets.top + space.xl }]}>
      {loading || refreshing ? (
        <Skeleton />
      ) : unpublished ? (
        <Empty
          icon="calendar-outline"
          title="Coming soon"
          message="The organiser has not published an event yet."
          action="Check again"
          onAction={refresh}
        />
      ) : (
        <Empty
          icon="cloud-offline-outline"
          title="Cannot connect"
          message={
            API_URL
              ? "Event information could not be downloaded. Check your connection and try again."
              : "This build has no event service address configured."
          }
          action="Try again"
          onAction={refresh}
        />
      )}
    </View>
  );
}

/** A scrolling page with pull-to-refresh. */
export function Screen({
  children,
  header,
  padded = true,
  topColor,
}: {
  children: ReactNode;
  /** Full-width block above the content, for example a coloured title band. */
  header?: ReactNode;
  padded?: boolean;
  /** Dark colour of the title band; keeps it behind the status bar while scrolling. */
  topColor?: string;
}) {
  const { refresh, refreshing } = useContent();
  const insets = useSafeAreaInsets();
  const [scrolled, setScrolled] = useState(false);
  const scroll = (
    <ScrollView
      onScroll={topColor ? (e) => setScrolled(e.nativeEvent.contentOffset.y > 4) : undefined}
      scrollEventThrottle={32}
      style={styles.fill}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: space.xxl }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.purple} />
      }
    >
      {header}
      <OfflineBanner />
      <Column style={padded ? styles.content : undefined}>{children}</Column>
    </ScrollView>
  );
  if (!topColor) return scroll;
  return (
    <View style={styles.fill}>
      <LightStatusBar />
      {scroll}
      {scrolled && (
        <View style={[styles.statusBar, { height: insets.top, backgroundColor: topColor }]} />
      )}
    </View>
  );
}

/** Coloured title band used by the tab landing screens. */
export function TitleBand({
  title,
  subtitle,
  background = colors.purple,
  foreground = colors.white,
  children,
}: {
  title: string;
  subtitle?: string;
  background?: string;
  foreground?: string;
  children?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: background, paddingTop: insets.top + space.md }}>
      <Column style={styles.band}>
        <Txt variant="title" color={foreground}>
          {title}
        </Txt>
        {subtitle && <Txt color={foreground}>{subtitle}</Txt>}
        {children}
      </Column>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.cream },
  statusBar: { position: "absolute", top: 0, left: 0, right: 0 },
  content: { padding: space.lg, gap: space.lg },
  band: { paddingHorizontal: space.lg, paddingBottom: space.lg, gap: space.sm },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    minHeight: TOUCH,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    backgroundColor: colors.warnSoft,
  },
});
