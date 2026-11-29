/** The organiser's venue image with zoom, pan and tappable markers. */
import type { MapPoint, PublicMedia } from "@tricult/shared";
import { Image } from "expo-image";
import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { colors, radius, TOUCH } from "@/constants/theme";
import { centreOn, clamp, MAP_STYLE, panLimit } from "@/features/map";
import { mediaUrl } from "@/services/config";
import { readableOn } from "@/utils/color";
import { Icon } from "./ui";

const MAX_SCALE = 5;

function Marker({
  point,
  scale,
  selected,
  onPress,
}: {
  point: MapPoint;
  scale: SharedValue<number>;
  selected: boolean;
  onPress: () => void;
}) {
  // Markers keep the same size on screen at every zoom level.
  const steady = useAnimatedStyle(() => ({ transform: [{ scale: 1 / scale.value }] }));
  const { icon, colour } = MAP_STYLE[point.category];
  const size = selected ? 36 : 28;
  return (
    <Animated.View
      style={[
        styles.anchor,
        { left: `${point.positionX}%`, top: `${point.positionY}%`, zIndex: selected ? 2 : 1 },
        steady,
      ]}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={point.name}
        style={styles.hit}
      >
        <View
          style={[
            styles.dot,
            { width: size, height: size, backgroundColor: colour },
            selected && styles.selected,
          ]}
        >
          <Icon name={icon} size={selected ? 18 : 14} color={readableOn(colour)} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function VenueMap({
  media,
  points,
  selectedId,
  onSelect,
}: {
  media: PublicMedia;
  points: MapPoint[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const [view, setView] = useState({ width: 0, height: 0 });
  const ratio = (media.width ?? 4) / (media.height ?? 3);
  const width = Math.min(view.width, view.height * ratio);
  const height = width / ratio;
  const reduced = useReducedMotion();

  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const start = useSharedValue({ scale: 1, x: 0, y: 0 });

  const settle = useCallback(
    (next: number, nx: number, ny: number) => {
      const duration = reduced ? 0 : 250;
      const lx = panLimit(width, view.width, next);
      const ly = panLimit(height, view.height, next);
      scale.value = withTiming(next, { duration });
      x.value = withTiming(clamp(nx, -lx, lx), { duration });
      y.value = withTiming(clamp(ny, -ly, ly), { duration });
    },
    [height, reduced, scale, view, width, x, y],
  );

  const selected = points.find((p) => p.id === selectedId);
  const sx = selected?.positionX;
  const sy = selected?.positionY;
  useEffect(() => {
    if (sx === undefined || sy === undefined || !width) return;
    const next = Math.max(scale.value, 2);
    const offset = centreOn({ positionX: sx, positionY: sy }, { width, height }, view, next);
    settle(next, offset.x, offset.y);
    // Recentre only when the chosen marker or the layout changes.
  }, [selectedId, sx, sy, width, height]);

  const zoomBy = (factor: number) => {
    const next = clamp(scale.value * factor, 1, MAX_SCALE);
    const k = next / scale.value;
    settle(next, x.value * k, y.value * k);
  };

  const remember = () => {
    "worklet";
    start.value = { scale: scale.value, x: x.value, y: y.value };
  };
  const move = (nx: number, ny: number) => {
    "worklet";
    const lx = panLimit(width, view.width, scale.value);
    const ly = panLimit(height, view.height, scale.value);
    x.value = clamp(nx, -lx, lx);
    y.value = clamp(ny, -ly, ly);
  };
  const pan = Gesture.Pan()
    .minDistance(6)
    .averageTouches(true)
    .onStart(remember)
    .onUpdate((e) => {
      move(start.value.x + e.translationX, start.value.y + e.translationY);
    });
  const pinch = Gesture.Pinch()
    .onStart(remember)
    .onUpdate((e) => {
      scale.value = clamp(start.value.scale * e.scale, 1, MAX_SCALE);
      const k = scale.value / start.value.scale;
      move(start.value.x * k, start.value.y * k);
    });

  const transform = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));

  return (
    <View
      style={styles.frame}
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setView({ width: w, height: h });
      }}
    >
      <GestureDetector gesture={Gesture.Simultaneous(pan, pinch)}>
        <View style={styles.surface} collapsable={false}>
          {width > 0 && (
            <Animated.View style={[{ width, height }, transform]}>
              <Image
                source={mediaUrl(media.url)}
                alt={media.altText}
                accessible
                accessibilityLabel={media.altText}
                cachePolicy="memory-disk"
                contentFit="fill"
                style={{ width, height }}
              />
              {points.map((p) => (
                <Marker
                  key={p.id}
                  point={p}
                  scale={scale}
                  selected={p.id === selectedId}
                  onPress={() => onSelect(p.id)}
                />
              ))}
            </Animated.View>
          )}
        </View>
      </GestureDetector>
      <View style={styles.controls}>
        {(
          [
            ["add", "Zoom in", () => zoomBy(1.5)],
            ["remove", "Zoom out", () => zoomBy(1 / 1.5)],
            [
              "scan",
              "Show the whole map",
              () => {
                onSelect(null);
                settle(1, 0, 0);
              },
            ],
          ] as const
        ).map(([icon, label, action]) => (
          <Pressable
            key={label}
            onPress={action}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={styles.control}
          >
            <Icon name={icon} size={22} color={colors.ink} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, overflow: "hidden", backgroundColor: colors.cream },
  surface: { flex: 1, alignItems: "center", justifyContent: "center" },
  anchor: {
    position: "absolute",
    width: TOUCH,
    height: TOUCH,
    marginLeft: -TOUCH / 2,
    marginTop: -TOUCH / 2,
  },
  hit: { flex: 1, alignItems: "center", justifyContent: "center" },
  dot: {
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  selected: { borderColor: colors.ink, borderWidth: 3 },
  controls: { position: "absolute", right: 12, top: 12, gap: 8 },
  control: {
    width: TOUCH,
    height: TOUCH,
    borderRadius: radius.pill,
    backgroundColor: colors.paper,
    borderWidth: 1.5,
    borderColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
});
