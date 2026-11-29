import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";

/** White status bar icons while a screen with a dark top is showing. */
export function LightStatusBar() {
  return useIsFocused() ? <StatusBar style="light" /> : null;
}
