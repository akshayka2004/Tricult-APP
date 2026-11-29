/** Map geometry and category presentation. */
import type { MapCategory, MapPoint } from "@tricult/shared";
import type { IconName } from "../components/ui";
import { colors } from "../constants/theme";

export const MAP_STYLE: Record<MapCategory, { icon: IconName; colour: string }> = {
  CULTURE_ZONE: { icon: "color-palette", colour: colors.purple },
  VENDOR: { icon: "bag-handle", colour: colors.orange },
  EXHIBITOR: { icon: "briefcase", colour: colors.cobalt },
  FOOD: { icon: "restaurant", colour: colors.pink },
  GAMING: { icon: "game-controller", colour: colors.lime },
  STAGE: { icon: "mic", colour: colors.acid },
  ENTRY: { icon: "log-in", colour: colors.ink },
  RESTROOM: { icon: "male-female", colour: colors.cobalt },
  DRINKING_WATER: { icon: "water", colour: colors.cobalt },
  FIRST_AID: { icon: "medkit", colour: colors.danger },
  HELP_DESK: { icon: "help", colour: colors.ink },
  PARKING: { icon: "car", colour: colors.muted },
  LOST_AND_FOUND: { icon: "search", colour: colors.muted },
  ACCESSIBILITY: { icon: "accessibility", colour: colors.cobalt },
  QUIET_SPACE: { icon: "leaf", colour: colors.lime },
  PRAYER_SPACE: { icon: "moon", colour: colors.purple },
  OTHER: { icon: "location", colour: colors.muted },
};

export const clamp = (value: number, min: number, max: number) => {
  "worklet";
  return Math.min(max, Math.max(min, value));
};

/** Furthest the plan can be dragged from centre on one axis. */
export const panLimit = (content: number, view: number, scale: number) => {
  "worklet";
  return Math.max(0, (content * scale - view) / 2);
};

/** Offset that puts a marker at the centre of the view, without showing past the edges. */
export function centreOn(
  point: Pick<MapPoint, "positionX" | "positionY">,
  content: { width: number; height: number },
  view: { width: number; height: number },
  scale: number,
) {
  const axis = (percent: number, size: number, window: number) => {
    const limit = panLimit(size, window, scale);
    return clamp(-scale * (percent / 100 - 0.5) * size, -limit, limit);
  };
  return {
    x: axis(point.positionX, content.width, view.width),
    y: axis(point.positionY, content.height, view.height),
  };
}

/** Straight-line distance in metres between two coordinates. */
export function distanceMetres(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
      Math.cos(rad(b.latitude)) *
      Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return Math.round(2 * 6_371_000 * Math.asin(Math.sqrt(h)));
}
