import type { ConfigContext, ExpoConfig } from "expo/config";

/**
 * APP_VARIANT chooses the build flavour: development, preview or production.
 *
 * `in.tricult.app.dev` and its siblings are PROVISIONAL identifiers. Set APP_IDENTIFIER to the
 * one the legal publisher confirms before the first store upload; it can never change after.
 */
const VARIANT = process.env.APP_VARIANT ?? "development";
const PROVISIONAL_ID = "in.tricult.app";
/** Must match MAP_RELEASED in packages/shared (a test checks). */
const MAP_RELEASED: boolean = false;
/** A self-contained test build with fixed demonstration content and no server. */
const DEMO = process.env.EXPO_PUBLIC_DEMO_CONTENT === "true";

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

/** One entry of Apple's privacy manifest: never linked to a person, never used to track. */
const collected = (type: string, purpose: string) => ({
  NSPrivacyCollectedDataType: `NSPrivacyCollectedDataType${type}`,
  NSPrivacyCollectedDataTypeLinked: false,
  NSPrivacyCollectedDataTypeTracking: false,
  NSPrivacyCollectedDataTypePurposes: [`NSPrivacyCollectedDataTypePurpose${purpose}`],
});

const accessed = (category: string, reason: string) => ({
  NSPrivacyAccessedAPIType: `NSPrivacyAccessedAPICategory${category}`,
  NSPrivacyAccessedAPITypeReasons: [reason],
});

/**
 * Added by the notifications library for launcher icon badges, push messages and install
 * tracking. Reminders are local and show no badge, so none of these is needed. Remove the push
 * entry when remote notifications are introduced.
 */
const UNUSED_BY_NOTIFICATIONS = [
  "com.google.android.c2dm.permission.RECEIVE",
  "com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE",
  "android.permission.READ_APP_BADGE",
  "com.sec.android.provider.badge.permission.READ",
  "com.sec.android.provider.badge.permission.WRITE",
  "com.htc.launcher.permission.READ_SETTINGS",
  "com.htc.launcher.permission.UPDATE_SHORTCUT",
  "com.sonyericsson.home.permission.BROADCAST_BADGE",
  "com.sonymobile.home.permission.PROVIDER_INSERT_BADGE",
  "com.anddoes.launcher.permission.UPDATE_COUNT",
  "com.majeur.launcher.permission.UPDATE_BADGE",
  "com.huawei.android.launcher.permission.CHANGE_BADGE",
  "com.huawei.android.launcher.permission.READ_SETTINGS",
  "com.huawei.android.launcher.permission.WRITE_SETTINGS",
  "com.oppo.launcher.permission.READ_SETTINGS",
  "com.oppo.launcher.permission.WRITE_SETTINGS",
  "me.everything.badger.permission.BADGE_COUNT_READ",
  "me.everything.badger.permission.BADGE_COUNT_WRITE",
];

export default ({ config }: ConfigContext): ExpoConfig => {
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  if (DEMO && VARIANT === "production") {
    throw new Error("Demonstration content cannot be built for production.");
  }
  const needsServer = VARIANT !== "development" && !DEMO;
  if (needsServer && process.env.EAS_BUILD && !apiUrl?.startsWith("https://")) {
    throw new Error("Preview and production builds need EXPO_PUBLIC_API_URL with https://");
  }
  const id = identifier();
  return {
    ...config,
    name: VARIANT === "production" ? "TRICULT" : DEMO ? "TRICULT Test" : `TRICULT (${VARIANT})`,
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
      // Mirrors docs/PRIVACY_POLICY_DRAFT.md. Keep it, the app screen and App Privacy answers alike.
      privacyManifests: {
        NSPrivacyTracking: false,
        NSPrivacyTrackingDomains: [],
        NSPrivacyCollectedDataTypes: DEMO
          ? []
          : [
              collected("ProductInteraction", "Analytics"),
              collected("SearchHistory", "Analytics"),
              collected("OtherUserContent", "AppFunctionality"),
            ],
        NSPrivacyAccessedAPITypes: [
          accessed("UserDefaults", "CA92.1"),
          accessed("FileTimestamp", "C617.1"),
          accessed("SystemBootTime", "35F9.1"),
          accessed("DiskSpace", "E174.1"),
        ],
      },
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
        "android.permission.READ_EXTERNAL_STORAGE",
        "android.permission.WRITE_EXTERNAL_STORAGE",
        ...UNUSED_BY_NOTIFICATIONS,
        ...(MAP_RELEASED
          ? []
          : [
              "android.permission.ACCESS_FINE_LOCATION",
              "android.permission.ACCESS_COARSE_LOCATION",
            ]),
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
      ...(MAP_RELEASED
        ? ([
            [
              "expo-location",
              {
                locationWhenInUsePermission:
                  "TRICULT uses your location, if you allow it, to list the nearest places in the venue.",
                isAndroidBackgroundLocationEnabled: false,
              },
            ],
          ] satisfies ExpoConfig["plugins"])
        : []),
      ["expo-notifications", { color: "#5B1FBF", icon: "./assets/monochrome-icon.png" }],
    ],
    extra: { apiUrl, variant: VARIANT },
  };
};
