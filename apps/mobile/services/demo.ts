/**
 * A test build can carry its content inside the app, so it works on any phone with no server.
 * Nothing is sent anywhere. Regenerate the content with scripts/make-demo-content.mjs.
 */
import type { ContentBundle, PublicMedia } from "@tricult/shared";
import { mediaUrl } from "./config";

export const DEMO = process.env.EXPO_PUBLIC_DEMO_CONTENT === "true";

// The condition is written inline so ordinary builds leave the demonstration files out.
const content: { demoBundle: ContentBundle; demoMedia: Record<string, number> } | null =
  process.env.EXPO_PUBLIC_DEMO_CONTENT === "true" ? require("../demo/content") : null;

export const demoBundle = content?.demoBundle ?? null;

export const imageSource = (media: PublicMedia): number | string =>
  content ? content.demoMedia[media.id]! : mediaUrl(media.url);
