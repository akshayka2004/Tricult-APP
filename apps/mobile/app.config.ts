import type { ConfigContext, ExpoConfig } from "expo/config";

/**
 * APP_VARIANT chooses the build flavour: development, preview or production.
 *
 * `in.tricult.app.dev` and its siblings are PROVISIONAL identifiers. Set APP_IDENTIFIER to the
 * one the legal publisher confirms before the first store upload; it can never change after.
 */
const VARIANT = process.env.APP_VARIANT ?? "development";
const PROVISIONAL_ID = "in.tricult.app";

const identifier = () => {
  if (VARIANT === "production") {
    const confirmed = process.env.APP_IDENTIFIER;
    // Refuse to produce a store build under a provisional identifier by accident.
    if (!confirmed && process.env.EAS_BUILD) {
      throw new Error("Set APP_IDENTIFIER to the publisher's confirmed identifier.");
    }
    return confirmed ?? PROVISIONAL_ID;
  }
  return `${PROVISIONAL_ID}.${VARIANT === "preview" ? "preview" : "dev"}`;
};

export default ({ config }: ConfigContext): ExpoConfig => {
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  if (VARIANT !== "development" && process.env.EAS_BUILD && !apiUrl?.startsWith("https://")) {
    throw new Error("Preview and production builds need EXPO_PUBLIC_API_URL with https://");
  }
  const id = identifier();
  return {
    ...config,
    name: VARIANT === "production" ? "TRICULT" : `TRICULT (${VARIANT})`,
    slug: "tricult",
    scheme: "tricult",
    version: "1.0.0",
    orientation: "default",
    userInterfaceStyle: "light",
    icon: "./assets/icon.png",
    backgroundColor: "#F4EAD6",
    ios: {
      bundleIdentifier: id,
      supportsTablet: true,
      buildNumber: "1",
      infoPlist: { ITSAppUsesNonExemptEncryption: false },
    },
    android: {
      package: id,
      versionCode: 1,
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        monochromeImage: "./assets/monochrome-icon.png",
        backgroundColor: "#5B1FBF",
      },
      // Only what the app uses. Location is optional and asked for when needed.
      blockedPermissions: [
        "android.permission.ACCESS_BACKGROUND_LOCATION",
        "android.permission.RECORD_AUDIO",
        "android.permission.SYSTEM_ALERT_WINDOW",
      ],
    },
    web: { bundler: "metro", output: "single", favicon: "./assets/favicon.png" },
    plugins: [
      "./plugins/withShortNativePaths",
      "expo-router",
      "expo-font",
      "expo-image",
      "expo-sqlite",
      "expo-status-bar",
      [
        "expo-splash-screen",
        { image: "./assets/splash.png", imageWidth: 220, backgroundColor: "#5B1FBF" },
      ],
      [
        "expo-location",
        {
          locationWhenInUsePermission:
            "TRICULT uses your location, if you allow it, to list the nearest places in the venue.",
          isAndroidBackgroundLocationEnabled: false,
        },
      ],
      ["expo-notifications", { color: "#5B1FBF", icon: "./assets/monochrome-icon.png" }],
    ],
    extra: { apiUrl, variant: VARIANT },
  };
};
