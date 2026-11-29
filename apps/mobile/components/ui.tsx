/** The app's reusable controls. */
import Ionicons from "@expo/vector-icons/Ionicons";
import { Image, type ImageStyle } from "expo-image";
import type { ComponentProps, ReactNode } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  type StyleProp,
  TextInput,
  View,
  type ViewStyle,
} from "react-native";
import { colors, fonts, MAX_WIDTH, radius, space, TOUCH } from "@/constants/theme";
import { mediaFor, useContent } from "@/hooks/useContent";
import { imageSource } from "@/services/demo";
import { useFavourites, type FavouriteKind, useIsSaved } from "@/stores/favourites";
import { Txt } from "./Txt";

export type IconName = ComponentProps<typeof Ionicons>["name"];
export const Icon = Ionicons;

/** Centres content and keeps lines readable on wide screens. */
export function Column({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[ui.column, style]}>{children}</View>;
}

export function Card({
  children,
  onPress,
  style,
  label,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  label?: string;
}) {
  if (!onPress) return <View style={[ui.card, style]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [ui.card, style, pressed && ui.pressed]}
    >
      {children}
    </Pressable>
  );
}

export function Button({
  title,
  onPress,
  icon,
  tone = "primary",
  busy,
  disabled,
}: {
  title: string;
  onPress: () => void;
  icon?: IconName;
  tone?: "primary" | "secondary" | "dark";
  busy?: boolean;
  disabled?: boolean;
}) {
  const fg = tone === "dark" ? colors.white : colors.ink;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      style={({ pressed }) => [
        ui.button,
        tone === "primary" && { backgroundColor: colors.orange },
        tone === "secondary" && { backgroundColor: colors.paper },
        tone === "dark" && { backgroundColor: colors.ink },
        (pressed || disabled) && ui.pressed,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Icon name={icon} size={18} color={fg} />}
          <Txt variant="item" color={fg} style={{ flexShrink: 1 }}>
            {title}
          </Txt>
        </>
      )}
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[ui.chip, selected && ui.chipOn]}
    >
      <Txt variant="label" color={selected ? colors.white : colors.ink}>
        {label}
      </Txt>
    </Pressable>
  );
}

export interface Option<T> {
  value: T;
  label: string;
}

/** A horizontal single-choice filter. Pressing the selected chip clears it. */
export function ChipRow<T extends string>({
  options,
  value,
  onChange,
  all = "All",
  label,
}: {
  options: Option<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
  all?: string | null;
  label: string;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={label}
      contentContainerStyle={ui.chips}
      style={{ flexGrow: 0 }}
    >
      {all && <Chip label={all} selected={value === null} onPress={() => onChange(null)} />}
      {options.map((o) => (
        <Chip
          key={o.value}
          label={o.label}
          selected={value === o.value}
          onPress={() => onChange(value === o.value && all ? null : o.value)}
        />
      ))}
    </ScrollView>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <View style={ui.search}>
      <Icon name="search" size={20} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        autoCorrect={false}
        style={ui.input}
      />
      {!!value && (
        <Pressable
          onPress={() => onChange("")}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          style={ui.iconButton}
        >
          <Icon name="close-circle" size={20} color={colors.muted} />
        </Pressable>
      )}
    </View>
  );
}

export function SaveButton({
  kind,
  id,
  name,
  onDark,
}: {
  kind: FavouriteKind;
  id: string;
  name: string;
  onDark?: boolean;
}) {
  const saved = useIsSaved(id);
  const toggle = useFavourites((s) => s.toggle);
  const { bundle } = useContent();
  return (
    <Pressable
      onPress={() => bundle && toggle(kind, id, bundle.event.id)}
      accessibilityRole="button"
      accessibilityState={{ selected: saved }}
      accessibilityLabel={saved ? `Remove ${name} from My Plan` : `Save ${name} to My Plan`}
      style={({ pressed }) => [ui.iconButton, ui.save, saved && ui.saveOn, pressed && ui.pressed]}
    >
      <Icon
        name={saved ? "bookmark" : "bookmark-outline"}
        size={20}
        color={saved ? colors.white : onDark ? colors.ink : colors.purple}
      />
    </Pressable>
  );
}

export function Pill({
  label,
  background = colors.cream,
  color = colors.ink,
  icon,
}: {
  label: string;
  background?: string;
  color?: string;
  icon?: IconName;
}) {
  return (
    <View style={[ui.pill, { backgroundColor: background }]}>
      {icon && <Icon name={icon} size={13} color={color} />}
      <Txt variant="label" color={color}>
        {label}
      </Txt>
    </View>
  );
}

/** Marks demonstration content so nobody mistakes it for confirmed information. */
export const Sample = ({ show }: { show: boolean }) =>
  show ? <Pill label="Sample" background={colors.acid} /> : null;

export function Section({
  title,
  action,
  onAction,
  children,
  colour = colors.ink,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  children: ReactNode;
  colour?: string;
}) {
  return (
    <View style={{ gap: space.md }}>
      <View style={ui.sectionHead}>
        <Txt variant="heading" color={colour} style={{ flex: 1 }}>
          {title}
        </Txt>
        {action && onAction && (
          <Pressable
            onPress={onAction}
            accessibilityRole="link"
            accessibilityLabel={`${action}: ${title}`}
            style={ui.link}
          >
            <Txt variant="label" color={colour === colors.ink ? colors.purple : colour}>
              {action} →
            </Txt>
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

export function Empty({
  icon = "search",
  title,
  message,
  action,
  onAction,
}: {
  icon?: IconName;
  title: string;
  message?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={ui.empty}>
      <Icon name={icon} size={36} color={colors.purple} />
      <Txt variant="heading" center>
        {title}
      </Txt>
      {message && (
        <Txt color={colors.muted} center>
          {message}
        </Txt>
      )}
      {action && onAction && <Button title={action} onPress={onAction} />}
    </View>
  );
}

/** An image from the media library, with a colour block when there is none. */
export function Photo({
  mediaId,
  style,
  colour = colors.purple,
  contain,
  decorative,
}: {
  mediaId: string | null | undefined;
  style?: StyleProp<ImageStyle>;
  colour?: string;
  contain?: boolean;
  decorative?: boolean;
}) {
  const { bundle } = useContent();
  const media = bundle ? mediaFor(bundle, mediaId) : null;
  if (!media) return <View style={[{ backgroundColor: colour }, style as StyleProp<ViewStyle>]} />;
  return (
    <Image
      source={imageSource(media)}
      alt={decorative ? "" : media.altText}
      accessible={!decorative}
      accessibilityLabel={decorative ? undefined : media.altText}
      cachePolicy="memory-disk"
      contentFit={contain ? "contain" : "cover"}
      transition={150}
      style={[{ backgroundColor: colour }, style]}
    />
  );
}

export function Row({
  icon,
  title,
  subtitle,
  onPress,
  external,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  onPress: () => void;
  external?: boolean;
}) {
  return (
    <Card onPress={onPress} style={ui.row}>
      <View style={ui.rowIcon}>
        <Icon name={icon} size={20} color={colors.purple} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt variant="item">{title}</Txt>
        {subtitle && (
          <Txt variant="small" color={colors.muted} numberOfLines={2}>
            {subtitle}
          </Txt>
        )}
      </View>
      <Icon name={external ? "open-outline" : "chevron-forward"} size={18} color={colors.muted} />
    </Card>
  );
}

/** Opens a web, phone or email link in the system app. Other schemes are ignored. */
export function openLink(url: string) {
  if (/^(https?:|mailto:|tel:)/i.test(url)) Linking.openURL(url).catch(() => {});
}

const ui = StyleSheet.create({
  column: { width: "100%", maxWidth: MAX_WIDTH, alignSelf: "center" },
  card: {
    backgroundColor: colors.paper,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: "hidden",
  },
  pressed: { opacity: 0.7 },
  button: {
    minHeight: TOUCH + 4,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.ink,
    flexDirection: "row",
    gap: space.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  chips: { gap: space.sm, paddingHorizontal: space.lg },
  chip: {
    minHeight: TOUCH - 4,
    justifyContent: "center",
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
  },
  chipOn: { backgroundColor: colors.purple, borderColor: colors.purple },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingLeft: space.md,
    minHeight: TOUCH + 4,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.ink,
    backgroundColor: colors.paper,
  },
  input: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.ink,
    paddingVertical: space.sm,
    minWidth: 0,
  },
  iconButton: { width: TOUCH, height: TOUCH, alignItems: "center", justifyContent: "center" },
  save: { borderRadius: radius.pill, backgroundColor: colors.paper },
  saveOn: { backgroundColor: colors.purple },
  pill: {
    flexDirection: "row",
    gap: 4,
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: space.sm },
  link: { minHeight: TOUCH, justifyContent: "center", paddingLeft: space.sm },
  empty: { alignItems: "center", gap: space.md, padding: space.xxl },
  row: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.md },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.cream,
    alignItems: "center",
    justifyContent: "center",
  },
});
