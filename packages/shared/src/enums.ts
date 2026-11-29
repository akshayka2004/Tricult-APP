/** Value lists shared by the database, API, dashboard and app. Prisma enums mirror these. */

export const CONTENT_STATUSES = ["DRAFT", "IN_REVIEW", "PUBLISHED", "ARCHIVED"] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const MAP_CATEGORIES = [
  "CULTURE_ZONE",
  "VENDOR",
  "EXHIBITOR",
  "FOOD",
  "GAMING",
  "STAGE",
  "ENTRY",
  "RESTROOM",
  "DRINKING_WATER",
  "FIRST_AID",
  "HELP_DESK",
  "PARKING",
  "LOST_AND_FOUND",
  "ACCESSIBILITY",
  "QUIET_SPACE",
  "PRAYER_SPACE",
  "OTHER",
] as const;
export type MapCategory = (typeof MAP_CATEGORIES)[number];

/** Map categories listed in the app under Facilities. */
export const FACILITY_CATEGORIES: readonly MapCategory[] = [
  "RESTROOM",
  "DRINKING_WATER",
  "FIRST_AID",
  "HELP_DESK",
  "PARKING",
  "LOST_AND_FOUND",
  "ACCESSIBILITY",
  "QUIET_SPACE",
  "PRAYER_SPACE",
];

export const ACTIVITY_CATEGORIES = [
  "PERFORMANCE",
  "DEMONSTRATION",
  "WORKSHOP",
  "COMPETITION",
  "GAMING",
  "EXHIBITION",
  "TALK",
  "INTERACTIVE",
  "OTHER",
] as const;
export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number];

export const ACTIVITY_STATUSES = ["SCHEDULED", "DELAYED", "CANCELLED", "COMPLETED"] as const;
export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number];

export const REGISTRATION_STATUSES = ["NOT_REQUIRED", "OPEN", "CLOSED", "FULL"] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

export const BUSINESS_TYPES = ["VENDOR", "EXHIBITOR", "FOOD"] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];

export const SPONSOR_TIERS = ["NONE", "TITLE", "GOLD", "SILVER", "PARTNER"] as const;
export type SponsorTier = (typeof SPONSOR_TIERS)[number];

export const AVAILABILITIES = ["UNSPECIFIED", "AVAILABLE", "LIMITED", "SOLD_OUT"] as const;
export type Availability = (typeof AVAILABILITIES)[number];

export const ANNOUNCEMENT_CATEGORIES = [
  "GENERAL",
  "SCHEDULE",
  "CANCELLATION",
  "VENUE",
  "TRANSPORT",
  "SAFETY",
  "PROMOTION",
] as const;
export type AnnouncementCategory = (typeof ANNOUNCEMENT_CATEGORIES)[number];

export const PRIORITIES = ["NORMAL", "IMPORTANT", "URGENT"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const INFO_PAGE_KINDS = [
  "ABOUT",
  "VENUE",
  "ENTRY",
  "TRANSPORT",
  "PARKING",
  "ACCESSIBILITY",
  "EMERGENCY",
  "CONTACT",
] as const;
export type InfoPageKind = (typeof INFO_PAGE_KINDS)[number];

/** Modules the organiser can switch off for an event. */
export const EVENT_MODULES = [
  "cultures",
  "programme",
  "map",
  "shopping",
  "business",
  "food",
] as const;
export type EventModule = (typeof EVENT_MODULES)[number];

export const ROLES = [
  "SUPER_ADMIN",
  "OPERATIONS_ADMIN",
  "CONTENT_MANAGER",
  "CONTENT_MODERATOR",
] as const;
export type Role = (typeof ROLES)[number];

export const ANALYTICS_TYPES = [
  "activity_view",
  "culture_view",
  "vendor_view",
  "exhibitor_view",
  "food_view",
  "offer_view",
  "announcement_view",
  "search",
  "map_open",
  "map_point_select",
  "favourite_add",
  "favourite_remove",
] as const;
export type AnalyticsType = (typeof ANALYTICS_TYPES)[number];

const LABEL_OVERRIDES: Record<string, string> = {
  IN_REVIEW: "In review",
  NOT_REQUIRED: "Not required",
  FOOD: "Food",
  LOST_AND_FOUND: "Lost and found",
  UNSPECIFIED: "Not stated",
};

/** "DRINKING_WATER" -> "Drinking water". */
export function labelFor(value: string): string {
  const override = LABEL_OVERRIDES[value];
  if (override) return override;
  const words = value.replace(/_/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
