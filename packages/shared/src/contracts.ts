/** Shapes returned by the public API and consumed by the app. */
import { z } from "zod";
import {
  ANALYTICS_TYPES,
  type ActivityCategory,
  type ActivityStatus,
  type AnnouncementCategory,
  type Availability,
  type BusinessType,
  type ContentStatus,
  type EventModule,
  type InfoPageKind,
  type MapCategory,
  type Priority,
  type RegistrationStatus,
  type Role,
  type SponsorTier,
} from "./enums";

interface Base {
  id: string;
  isDemo: boolean;
  sortOrder: number;
  updatedAt: string;
}

export interface PublicEvent {
  id: string;
  name: string;
  edition: string;
  tagline: string | null;
  description: string | null;
  startAt: string | null;
  endAt: string | null;
  timezone: string;
  venueName: string | null;
  venueAddress: string | null;
  logoMediaId: string | null;
  heroMediaId: string | null;
  mapMediaId: string | null;
  accentColor: string | null;
  enabledModules: EventModule[];
  supportEmail: string | null;
  privacyPolicyUrl: string | null;
  isDemo: boolean;
  updatedAt: string;
}

export interface PublicMedia {
  id: string;
  url: string;
  mimeType: string;
  width: number | null;
  height: number | null;
  altText: string;
  rightsOwner: string;
}

export interface Culture extends Base {
  name: string;
  shortDescription: string;
  background: string | null;
  coverMediaId: string | null;
  galleryMediaIds: string[];
  highlights: string[];
  foodNotes: string | null;
  craftNotes: string | null;
  tags: string[];
  accentColor: string | null;
  mapPointId: string | null;
  operatingSchedule: string | null;
  featured: boolean;
}

export interface Activity extends Base {
  title: string;
  description: string | null;
  category: ActivityCategory;
  customCategory: string | null;
  cultureId: string | null;
  mapPointId: string | null;
  startAt: string;
  endAt: string;
  /** Set by the server when a published activity's times change. */
  previousStartAt: string | null;
  previousEndAt: string | null;
  host: string | null;
  coverMediaId: string | null;
  registrationStatus: RegistrationStatus;
  registrationUrl: string | null;
  capacity: number | null;
  activityStatus: ActivityStatus;
  changeNote: string | null;
  featured: boolean;
}

export interface MapPoint extends Base {
  name: string;
  category: MapCategory;
  description: string | null;
  positionX: number;
  positionY: number;
  boothNumber: string | null;
  openingHours: string | null;
  latitude: number | null;
  longitude: number | null;
  isStepFree: boolean;
  accessibilityNotes: string | null;
}

export interface Business extends Base {
  type: BusinessType;
  name: string;
  category: string;
  cuisine: string | null;
  description: string | null;
  logoMediaId: string | null;
  coverMediaId: string | null;
  galleryMediaIds: string[];
  boothNumber: string | null;
  mapPointId: string | null;
  operatingHours: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  youtubeUrl: string | null;
  linkedinUrl: string | null;
  sponsorTier: SponsorTier;
  featured: boolean;
}

export interface Product extends Base {
  businessId: string;
  name: string;
  description: string | null;
  imageMediaId: string | null;
  category: string | null;
  priceText: string | null;
  availability: Availability;
  /** Empty unless the organiser marked the details as verified. */
  dietaryTags: string[];
  allergens: string[];
  dietaryVerified: boolean;
}

export interface Offer extends Base {
  businessId: string;
  title: string;
  description: string | null;
  imageMediaId: string | null;
  priceText: string | null;
  validFrom: string | null;
  validUntil: string | null;
}

export interface Announcement extends Base {
  title: string;
  body: string;
  category: AnnouncementCategory;
  priority: Priority;
  pinned: boolean;
  imageMediaId: string | null;
  activityId: string | null;
  publishedAt: string;
  expiresAt: string | null;
}

export interface Faq extends Base {
  question: string;
  answer: string;
  category: string | null;
}

export interface InfoPage extends Base {
  kind: InfoPageKind;
  title: string;
  body: string;
  phone: string | null;
  email: string | null;
  url: string | null;
}

/** Everything the app needs, in one cacheable document. */
export interface ContentBundle {
  /** Changes whenever the content below changes. */
  version: string;
  generatedAt: string;
  event: PublicEvent;
  cultures: Culture[];
  activities: Activity[];
  mapPoints: MapPoint[];
  businesses: Business[];
  products: Product[];
  offers: Offer[];
  announcements: Announcement[];
  faqs: Faq[];
  infoPages: InfoPage[];
  media: Record<string, PublicMedia>;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface ApiError {
  statusCode: number;
  error: string;
  message: string;
  details?: Array<{ field: string; message: string }>;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  roles: Role[];
}

export type AdminRecord = Record<string, unknown> & {
  id: string;
  status: ContentStatus;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
};

export const analyticsBatchSchema = z.strictObject({
  events: z
    .array(
      z.strictObject({
        type: z.enum(ANALYTICS_TYPES),
        targetId: z.string().uuid().optional(),
        query: z.string().trim().max(60).optional(),
      }),
    )
    .min(1)
    .max(50),
});
export type AnalyticsBatch = z.infer<typeof analyticsBatchSchema>;

export const feedbackSchema = z.strictObject({
  message: z.string().trim().min(5, "Add a few more words").max(1500),
  rating: z.number().int().min(1).max(5).optional(),
});
export type FeedbackInput = z.infer<typeof feedbackSchema>;

export const PASSWORD_MIN = 12;

export const loginSchema = z.strictObject({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(1).max(200),
});

export const userCreateSchema = z.strictObject({
  email: z.string().trim().toLowerCase().email().max(200),
  name: z.string().trim().min(1).max(120),
  roles: z
    .array(z.enum(["SUPER_ADMIN", "OPERATIONS_ADMIN", "CONTENT_MANAGER", "CONTENT_MODERATOR"]))
    .min(1),
  /** Used only with local sign-in. Supabase accounts set their password in Supabase. */
  password: z
    .string()
    .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters`)
    .max(200)
    .optional(),
});

export const userUpdateSchema = userCreateSchema
  .omit({ email: true })
  .partial()
  .extend({ active: z.boolean().optional() });
