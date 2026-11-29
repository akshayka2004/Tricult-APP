/** Content resources managed in the CMS. `key` is also the API path segment. */
import {
  ACTIVITY_CATEGORIES,
  ACTIVITY_STATUSES,
  ANNOUNCEMENT_CATEGORIES,
  AVAILABILITIES,
  BUSINESS_TYPES,
  EVENT_MODULES,
  INFO_PAGE_KINDS,
  MAP_CATEGORIES,
  PRIORITIES,
  REGISTRATION_STATUSES,
  SPONSOR_TIERS,
} from "./enums";
import type { FieldDef } from "./fields";

export const RESOURCE_KEYS = [
  "cultures",
  "activities",
  "map-points",
  "businesses",
  "products",
  "offers",
  "announcements",
  "faqs",
  "info-pages",
] as const;
export type ResourceKey = (typeof RESOURCE_KEYS)[number];

export interface ResourceDef {
  key: ResourceKey;
  label: string;
  singular: string;
  /** Field shown as the item's name. */
  titleField: string;
  /** Text fields searched by `?q=`. */
  searchFields: readonly string[];
  /** Fields that can be used as exact-match query filters. */
  filterFields: readonly string[];
  /** Fields that can be sorted on, besides createdAt and updatedAt. */
  sortFields: readonly string[];
  /** Extra columns in the dashboard list. */
  columns: readonly string[];
  /** True when the resource belongs to a business instead of directly to the event. */
  viaBusiness?: boolean;
  fields: readonly FieldDef[];
}

const featured: FieldDef = { name: "featured", label: "Feature on Home", type: "boolean" };
const sortOrder: FieldDef = {
  name: "sortOrder",
  label: "Display order",
  type: "integer",
  help: "Lower numbers appear first.",
  defaultValue: "0",
};
const cover: FieldDef = { name: "coverMediaId", label: "Cover image", type: "media" };
const gallery: FieldDef = { name: "galleryMediaIds", label: "Gallery", type: "mediaList" };
const mapPoint: FieldDef = {
  name: "mapPointId",
  label: "Location",
  type: "relation",
  relation: "map-points",
};
const business: FieldDef = {
  name: "businessId",
  label: "Business",
  type: "relation",
  relation: "businesses",
  required: true,
};

export const RESOURCES: Record<ResourceKey, ResourceDef> = {
  cultures: {
    key: "cultures",
    label: "Culture zones",
    singular: "culture zone",
    titleField: "name",
    searchFields: ["name", "shortDescription", "background"],
    filterFields: ["featured", "mapPointId"],
    sortFields: ["name", "sortOrder"],
    columns: ["featured", "sortOrder"],
    fields: [
      { name: "name", label: "Culture name", type: "text", required: true },
      {
        name: "shortDescription",
        label: "Short description",
        type: "textarea",
        required: true,
        max: 300,
      },
      { name: "background", label: "Cultural background", type: "textarea" },
      cover,
      gallery,
      { name: "highlights", label: "Highlights", type: "list" },
      { name: "foodNotes", label: "Traditional food", type: "textarea" },
      { name: "craftNotes", label: "Crafts and merchandise", type: "textarea" },
      { name: "tags", label: "Tags", type: "list" },
      { name: "accentColor", label: "Accent colour", type: "color" },
      mapPoint,
      { name: "operatingSchedule", label: "Opening schedule", type: "text" },
      featured,
      sortOrder,
    ],
  },
  activities: {
    key: "activities",
    label: "Programme",
    singular: "activity",
    titleField: "title",
    searchFields: ["title", "description", "host"],
    filterFields: ["category", "cultureId", "mapPointId", "activityStatus", "featured"],
    sortFields: ["title", "startAt", "sortOrder"],
    columns: ["startAt", "category", "activityStatus"],
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "description", label: "Description", type: "textarea" },
      {
        name: "category",
        label: "Category",
        type: "enum",
        options: ACTIVITY_CATEGORIES,
        required: true,
      },
      {
        name: "customCategory",
        label: "Custom category name",
        type: "text",
        help: "Shown instead of the category when set.",
      },
      { name: "cultureId", label: "Culture zone", type: "relation", relation: "cultures" },
      mapPoint,
      { name: "startAt", label: "Starts", type: "datetime", required: true },
      { name: "endAt", label: "Ends", type: "datetime", required: true },
      { name: "host", label: "Host or organiser", type: "text" },
      cover,
      {
        name: "registrationStatus",
        label: "Registration",
        type: "enum",
        options: REGISTRATION_STATUSES,
        defaultValue: "NOT_REQUIRED",
      },
      { name: "registrationUrl", label: "Registration link", type: "url" },
      { name: "capacity", label: "Capacity", type: "integer", min: 1 },
      {
        name: "activityStatus",
        label: "Running status",
        type: "enum",
        options: ACTIVITY_STATUSES,
        defaultValue: "SCHEDULED",
      },
      {
        name: "changeNote",
        label: "Change or cancellation note",
        type: "text",
        help: "Shown to attendees beside the status.",
      },
      featured,
      sortOrder,
    ],
  },
  "map-points": {
    key: "map-points",
    label: "Facilities and locations",
    singular: "location",
    titleField: "name",
    searchFields: ["name", "description", "boothNumber"],
    filterFields: ["category"],
    sortFields: ["name", "sortOrder"],
    columns: ["category", "boothNumber"],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      {
        name: "category",
        label: "Category",
        type: "enum",
        options: MAP_CATEGORIES,
        required: true,
      },
      { name: "description", label: "Description", type: "textarea" },
      {
        name: "positionX",
        label: "Position across the map (%)",
        type: "number",
        min: 0,
        max: 100,
        required: true,
      },
      {
        name: "positionY",
        label: "Position down the map (%)",
        type: "number",
        min: 0,
        max: 100,
        required: true,
      },
      { name: "boothNumber", label: "Booth number", type: "text", max: 40 },
      { name: "openingHours", label: "Opening hours", type: "text" },
      { name: "latitude", label: "Latitude", type: "number", min: -90, max: 90 },
      { name: "longitude", label: "Longitude", type: "number", min: -180, max: 180 },
      { name: "isStepFree", label: "Confirmed step-free access", type: "boolean" },
      { name: "accessibilityNotes", label: "Accessibility notes", type: "textarea", max: 1000 },
      sortOrder,
    ],
  },
  businesses: {
    key: "businesses",
    label: "Vendors and exhibitors",
    singular: "business",
    titleField: "name",
    searchFields: ["name", "description", "category", "cuisine", "boothNumber"],
    filterFields: ["type", "category", "mapPointId", "sponsorTier", "featured"],
    sortFields: ["name", "sortOrder"],
    columns: ["type", "category", "boothNumber"],
    fields: [
      {
        name: "type",
        label: "Listing type",
        type: "enum",
        options: BUSINESS_TYPES,
        required: true,
      },
      { name: "name", label: "Business name", type: "text", required: true },
      { name: "category", label: "Business category", type: "text", required: true, max: 80 },
      { name: "cuisine", label: "Cuisine (food stalls)", type: "text", max: 80 },
      { name: "description", label: "Introduction", type: "textarea" },
      { name: "logoMediaId", label: "Logo", type: "media" },
      cover,
      gallery,
      { name: "boothNumber", label: "Booth number", type: "text", max: 40 },
      mapPoint,
      { name: "operatingHours", label: "Operating hours", type: "text" },
      { name: "phone", label: "Public phone", type: "text", max: 40 },
      { name: "email", label: "Public email", type: "email" },
      { name: "website", label: "Website", type: "url" },
      { name: "instagramUrl", label: "Instagram", type: "url" },
      { name: "facebookUrl", label: "Facebook", type: "url" },
      { name: "youtubeUrl", label: "YouTube", type: "url" },
      { name: "linkedinUrl", label: "LinkedIn", type: "url" },
      {
        name: "sponsorTier",
        label: "Sponsor level",
        type: "enum",
        options: SPONSOR_TIERS,
        defaultValue: "NONE",
      },
      featured,
      sortOrder,
    ],
  },
  products: {
    key: "products",
    label: "Products and menu items",
    singular: "product",
    titleField: "name",
    searchFields: ["name", "description", "category"],
    filterFields: ["businessId", "category", "availability"],
    sortFields: ["name", "sortOrder"],
    columns: ["businessId", "priceText"],
    viaBusiness: true,
    fields: [
      business,
      { name: "name", label: "Name", type: "text", required: true },
      { name: "description", label: "Description", type: "textarea", max: 1500 },
      { name: "imageMediaId", label: "Image", type: "media" },
      { name: "category", label: "Category", type: "text", max: 80 },
      { name: "priceText", label: "Price indication", type: "text", max: 60 },
      {
        name: "availability",
        label: "Availability",
        type: "enum",
        options: AVAILABILITIES,
        defaultValue: "UNSPECIFIED",
      },
      { name: "dietaryTags", label: "Dietary tags", type: "list" },
      { name: "allergens", label: "Allergens", type: "list" },
      {
        name: "dietaryVerified",
        label: "Dietary and allergen details verified",
        type: "boolean",
        help: "Attendees see dietary and allergen details only when this is ticked.",
      },
      sortOrder,
    ],
  },
  offers: {
    key: "offers",
    label: "Offers",
    singular: "offer",
    titleField: "title",
    searchFields: ["title", "description"],
    filterFields: ["businessId"],
    sortFields: ["title", "validUntil", "sortOrder"],
    columns: ["businessId", "validUntil"],
    viaBusiness: true,
    fields: [
      business,
      { name: "title", label: "Title", type: "text", required: true },
      { name: "description", label: "Details and conditions", type: "textarea", max: 2000 },
      { name: "imageMediaId", label: "Image", type: "media" },
      { name: "priceText", label: "Price or discount", type: "text", max: 60 },
      { name: "validFrom", label: "Valid from", type: "datetime" },
      { name: "validUntil", label: "Valid until", type: "datetime" },
      sortOrder,
    ],
  },
  announcements: {
    key: "announcements",
    label: "Announcements",
    singular: "announcement",
    titleField: "title",
    searchFields: ["title", "body"],
    filterFields: ["category", "priority", "pinned"],
    sortFields: ["title", "publishAt", "expiresAt"],
    columns: ["priority", "publishAt", "expiresAt"],
    fields: [
      { name: "title", label: "Title", type: "text", required: true, max: 140 },
      { name: "body", label: "Message", type: "textarea", required: true },
      {
        name: "category",
        label: "Category",
        type: "enum",
        options: ANNOUNCEMENT_CATEGORIES,
        defaultValue: "GENERAL",
      },
      {
        name: "priority",
        label: "Priority",
        type: "enum",
        options: PRIORITIES,
        defaultValue: "NORMAL",
      },
      { name: "pinned", label: "Pin to top", type: "boolean" },
      { name: "imageMediaId", label: "Image", type: "media" },
      { name: "activityId", label: "Related activity", type: "relation", relation: "activities" },
      {
        name: "publishAt",
        label: "Show from",
        type: "datetime",
        help: "Leave empty to show as soon as it is published.",
      },
      { name: "expiresAt", label: "Hide after", type: "datetime" },
    ],
  },
  faqs: {
    key: "faqs",
    label: "FAQs",
    singular: "question",
    titleField: "question",
    searchFields: ["question", "answer", "category"],
    filterFields: ["category"],
    sortFields: ["question", "sortOrder"],
    columns: ["category", "sortOrder"],
    fields: [
      { name: "question", label: "Question", type: "text", required: true },
      { name: "answer", label: "Answer", type: "textarea", required: true },
      { name: "category", label: "Category", type: "text", max: 80 },
      sortOrder,
    ],
  },
  "info-pages": {
    key: "info-pages",
    label: "Event information",
    singular: "information page",
    titleField: "title",
    searchFields: ["title", "body"],
    filterFields: ["kind"],
    sortFields: ["title", "sortOrder"],
    columns: ["kind", "sortOrder"],
    fields: [
      { name: "kind", label: "Section", type: "enum", options: INFO_PAGE_KINDS, required: true },
      { name: "title", label: "Title", type: "text", required: true },
      { name: "body", label: "Content", type: "textarea", required: true },
      { name: "phone", label: "Phone", type: "text", max: 40 },
      { name: "email", label: "Email", type: "email" },
      { name: "url", label: "Link", type: "url" },
      sortOrder,
    ],
  },
};

export const EVENT_FIELDS: readonly FieldDef[] = [
  { name: "name", label: "Event name", type: "text", required: true },
  { name: "edition", label: "Edition", type: "text", required: true, max: 60 },
  { name: "tagline", label: "Tagline", type: "text" },
  { name: "description", label: "Description", type: "textarea" },
  { name: "startAt", label: "Starts", type: "datetime" },
  { name: "endAt", label: "Ends", type: "datetime" },
  {
    name: "timezone",
    label: "Time zone",
    type: "timezone",
    required: true,
    help: "IANA name, for example Asia/Kolkata. All programme times use it.",
  },
  { name: "venueName", label: "Venue", type: "text" },
  { name: "venueAddress", label: "Venue address", type: "textarea", max: 600 },
  { name: "logoMediaId", label: "Event logo", type: "media" },
  { name: "heroMediaId", label: "Home artwork", type: "media" },
  { name: "mapMediaId", label: "Venue map image", type: "media" },
  { name: "accentColor", label: "Accent colour", type: "color" },
  {
    name: "enabledModules",
    label: "Modules shown in the app",
    type: "list",
    help: `One per line: ${EVENT_MODULES.join(", ")}.`,
  },
  { name: "supportEmail", label: "Support email", type: "email" },
  { name: "privacyPolicyUrl", label: "Privacy policy link", type: "url" },
];

export const MEDIA_FIELDS: readonly FieldDef[] = [
  { name: "altText", label: "Description for screen readers", type: "text", required: true },
  { name: "rightsOwner", label: "Rights owner or source", type: "text", required: true },
];

export function isResourceKey(value: string): value is ResourceKey {
  return (RESOURCE_KEYS as readonly string[]).includes(value);
}
