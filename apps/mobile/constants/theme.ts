/** TRICULT identity. Colour carries the character; text pairs below meet WCAG AA. */
export const colors = {
  orange: "#FF5A14",
  purple: "#5B1FBF",
  pink: "#FF2E86",
  acid: "#E6FF3A",
  cobalt: "#1D43D8",
  ink: "#140C18",
  cream: "#F4EAD6",
  lime: "#86DB2C",
  white: "#FFFFFF",
  paper: "#FFFAEF",
  muted: "#5C5062",
  line: "#E0D2B6",
  danger: "#A3122E",
  dangerSoft: "#FFE1E6",
  warnSoft: "#FFF0C2",
} as const;

export const fonts = {
  display: "Anton_400Regular",
  accent: "Shrikhand_400Regular",
  body: "BricolageGrotesque_400Regular",
  medium: "BricolageGrotesque_600SemiBold",
  bold: "BricolageGrotesque_700Bold",
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 14, lg: 22, pill: 999 } as const;
/** Smallest comfortable touch target. */
export const TOUCH = 44;
/** Content stays readable on tablets. */
export const MAX_WIDTH = 720;
