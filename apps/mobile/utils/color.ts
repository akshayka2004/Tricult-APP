import { colors } from "../constants/theme";

function luminance(hex: string) {
  const channel = (i: number) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

/** Black-leaning or white text, whichever reads better on the organiser's chosen colour. */
export function readableOn(background: string) {
  if (contrast(background, colors.white) >= 4.5) return colors.white;
  if (contrast(background, colors.ink) >= 4.5) return colors.ink;
  return "#000000";
}
