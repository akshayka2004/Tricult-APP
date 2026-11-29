/** Decorative brand marks drawn with plain views. Hidden from screen readers. */
import { View } from "react-native";
import { colors } from "@/constants/theme";

const STRIPES = [colors.orange, colors.pink, colors.acid, colors.cobalt, colors.lime];

export function Stripes({ height = 6 }: { height?: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: "row", height }}
    >
      {STRIPES.map((colour) => (
        <View key={colour} style={{ flex: 1, backgroundColor: colour }} />
      ))}
    </View>
  );
}

/** Concentric half-discs used in the corner of coloured header blocks. */
export function Sunburst({ size = 180 }: { size?: number }) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: "absolute",
        right: -size / 2.6,
        top: -size / 2.6,
        width: size,
        height: size,
      }}
    >
      {[colors.orange, colors.pink, colors.acid, colors.purple].map((colour, i) => {
        const d = size - i * (size / 4.6);
        const offset = (size - d) / 2;
        return (
          <View
            key={colour}
            style={{
              position: "absolute",
              left: offset,
              top: offset,
              width: d,
              height: d,
              borderRadius: d / 2,
              backgroundColor: colour,
            }}
          />
        );
      })}
    </View>
  );
}
