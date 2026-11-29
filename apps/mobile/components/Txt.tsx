import { StyleSheet, Text, type TextProps } from "react-native";
import { colors, fonts } from "@/constants/theme";

const styles = StyleSheet.create({
  hero: { fontFamily: fonts.display, fontSize: 52, lineHeight: 60, textTransform: "uppercase" },
  title: { fontFamily: fonts.display, fontSize: 32, lineHeight: 40, textTransform: "uppercase" },
  heading: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, textTransform: "uppercase" },
  item: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 23 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  accent: { fontFamily: fonts.accent, fontSize: 20, lineHeight: 30 },
});

export type TxtProps = TextProps & {
  variant?: keyof typeof styles;
  color?: string;
  center?: boolean;
};

const HEADINGS = new Set(["hero", "title", "heading"]);

export function Txt({ variant = "body", color = colors.ink, center, style, ...props }: TxtProps) {
  return (
    <Text
      accessibilityRole={HEADINGS.has(variant) ? "header" : undefined}
      // Large display type is already big; limit extra scaling so layouts hold.
      maxFontSizeMultiplier={HEADINGS.has(variant) ? 1.3 : 2}
      {...props}
      style={[styles[variant], { color }, center && { textAlign: "center" }, style]}
    />
  );
}
