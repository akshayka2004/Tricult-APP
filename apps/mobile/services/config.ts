import Constants from "expo-constants";
import { Platform } from "react-native";

function resolveApiUrl(): string {
  const configured = Constants.expoConfig?.extra?.apiUrl as string | undefined;
  if (configured) return configured.replace(/\/$/, "");
  // Development fallback: the API runs on the computer serving the app.
  if (__DEV__) {
    const host = Constants.expoConfig?.hostUri?.split(":")[0];
    if (host) return `http://${host}:4000`;
    return Platform.OS === "android" ? "http://10.0.2.2:4000" : "http://localhost:4000";
  }
  return "";
}

export const API_URL = resolveApiUrl();
export const APP_VERSION = Constants.expoConfig?.version ?? "";

/**
 * In development the API may describe media with "localhost", which a phone cannot reach,
 * so such addresses are rewritten to the host the app already uses.
 */
export function mediaUrl(url: string): string {
  return __DEV__ ? url.replace(/^https?:\/\/(localhost|127\.0\.0\.1):\d+/, API_URL) : url;
}
