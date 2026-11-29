/**
 * Builds the public content document. All publication rules live here, so the list endpoints,
 * the app's bundle and the dashboard preview agree about what is visible.
 */
import { Global, Injectable, Module, NotFoundException } from "@nestjs/common";
import {
  type ContentBundle,
  EVENT_MODULES,
  type EventModule,
  isModuleReleased,
  MAP_RELEASED,
  sortAnnouncements,
} from "@tricult/shared";
import { createHash } from "node:crypto";
import { Database } from "../database/database.module";
import { Storage } from "./storage";

const CACHE_MS = 3000;

const HIDDEN = ["status", "createdAt", "eventId", "uploadedBy"] as const;

function strip<T extends Record<string, unknown>>(row: T) {
  const copy: Record<string, unknown> = { ...row };
  for (const key of HIDDEN) delete copy[key];
  return copy;
}

@Injectable()
export class Bundles {
  private cache: { at: number; bundle: ContentBundle } | null = null;
  private generation = 0;

  constructor(
    private readonly database: Database,
    private readonly storage: Storage,
  ) {}

  /** Called after any change so the next request sees it. */
  invalidate() {
    this.cache = null;
    this.generation++;
  }

  async current(): Promise<ContentBundle> {
    if (this.cache && Date.now() - this.cache.at < CACHE_MS) return this.cache.bundle;
    const generation = this.generation;
    const event = await this.database.db.event.findFirst({
      where: { isCurrent: true, status: "PUBLISHED" },
    });
    if (!event) throw new NotFoundException("No event has been published yet");
    const bundle = await this.build(event.id, false);
    // Do not keep a result that was read before a change made in the meantime.
    if (generation === this.generation) this.cache = { at: Date.now(), bundle };
    return bundle;
  }

  /** `preview` includes drafts and items in review, for signed-in staff. */
  async build(eventId: string, preview: boolean): Promise<ContentBundle> {
    const db = this.database.db;
    const now = new Date();
    const event = await db.event.findUniqueOrThrow({ where: { id: eventId } });
    const modules = event.enabledModules
      .filter((m): m is EventModule => (EVENT_MODULES as readonly string[]).includes(m))
      .filter(isModuleReleased);
    const mapMediaId = MAP_RELEASED ? event.mapMediaId : null;
    const on = (m: EventModule) => modules.includes(m);
    const visible = preview
      ? { status: { not: "ARCHIVED" as const } }
      : { status: "PUBLISHED" as const };
    const where = { eventId, ...visible };
    const orderBy = [{ sortOrder: "asc" as const }, { id: "asc" as const }];

    const businessTypes = [
      ...(on("shopping") ? (["VENDOR"] as const) : []),
      ...(on("business") ? (["EXHIBITOR"] as const) : []),
      ...(on("food") ? (["FOOD"] as const) : []),
    ];

    const [cultures, activities, mapPoints, businesses, announcements, faqs, infoPages] =
      await Promise.all([
        on("cultures")
          ? db.culture.findMany({ where, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] })
          : [],
        on("programme")
          ? db.activity.findMany({ where, orderBy: [{ startAt: "asc" }, { sortOrder: "asc" }] })
          : [],
        // Facilities and safety locations stay available even when the map screen is off.
        db.mapPoint.findMany({ where, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
        db.business.findMany({
          where: { ...where, type: { in: [...businessTypes] } },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        }),
        db.announcement.findMany({
          where: preview
            ? where
            : {
                ...where,
                AND: [
                  { OR: [{ publishAt: null }, { publishAt: { lte: now } }] },
                  { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
                ],
              },
        }),
        db.faq.findMany({ where, orderBy }),
        db.infoPage.findMany({ where, orderBy }),
      ]);

    const children = { businessId: { in: businesses.map((b) => b.id) }, ...visible };
    const [products, offers] = await Promise.all([
      db.product.findMany({ where: children, orderBy }),
      db.offer.findMany({
        where: preview
          ? children
          : {
              ...children,
              AND: [
                { OR: [{ validFrom: null }, { validFrom: { lte: now } }] },
                { OR: [{ validUntil: null }, { validUntil: { gt: now } }] },
              ],
            },
        orderBy,
      }),
    ]);

    // Links to anything not included are removed so nothing hidden leaks or dangles.
    const pointIds = new Set(mapPoints.map((p) => p.id));
    const cultureIds = new Set(cultures.map((c) => c.id));
    const activityIds = new Set(activities.map((a) => a.id));
    const keep = (id: string | null, set: Set<string>) => (id && set.has(id) ? id : null);

    const mediaIds = new Set<string>();
    const use = (...ids: Array<string | null | undefined>) => {
      for (const id of ids) if (id) mediaIds.add(id);
    };
    use(event.logoMediaId, event.heroMediaId, mapMediaId);
    cultures.forEach((c) => use(c.coverMediaId, ...c.galleryMediaIds));
    activities.forEach((a) => use(a.coverMediaId));
    businesses.forEach((b) => use(b.logoMediaId, b.coverMediaId, ...b.galleryMediaIds));
    [...products, ...offers, ...announcements].forEach((r) => use(r.imageMediaId));

    const media = await db.mediaAsset.findMany({
      where: { id: { in: [...mediaIds] } },
      orderBy: { id: "asc" },
    });

    const content = {
      event: {
        ...strip(event),
        isCurrent: undefined,
        enabledModules: modules,
        mapMediaId,
      },
      cultures: cultures.map((c) => ({ ...strip(c), mapPointId: keep(c.mapPointId, pointIds) })),
      activities: activities.map((a) => ({
        ...strip(a),
        mapPointId: keep(a.mapPointId, pointIds),
        cultureId: keep(a.cultureId, cultureIds),
      })),
      mapPoints: mapPoints.map(strip),
      businesses: businesses.map((b) => ({
        ...strip(b),
        mapPointId: keep(b.mapPointId, pointIds),
      })),
      products: products.map((p) => ({
        ...strip(p),
        // Unverified dietary or allergen information is never shown to attendees.
        dietaryTags: p.dietaryVerified ? p.dietaryTags : [],
        allergens: p.dietaryVerified ? p.allergens : [],
      })),
      offers: offers.map(strip),
      announcements: sortAnnouncements(
        announcements.map((a) => ({
          ...strip(a),
          publishAt: undefined,
          priority: a.priority,
          pinned: a.pinned,
          activityId: keep(a.activityId, activityIds),
          publishedAt: (a.publishAt ?? a.publishedAt ?? a.createdAt).toISOString(),
        })),
      ),
      faqs: faqs.map(strip),
      infoPages: infoPages.map(strip),
      media: Object.fromEntries(
        media.map((m) => [
          m.id,
          {
            id: m.id,
            url: this.storage.url(m.storagePath),
            mimeType: m.mimeType,
            width: m.width,
            height: m.height,
            altText: m.altText,
            rightsOwner: m.rightsOwner,
          },
        ]),
      ),
    };

    const json = JSON.stringify(content);
    const version = createHash("sha256").update(json).digest("base64url").slice(0, 22);
    return {
      version,
      generatedAt: now.toISOString(),
      ...(JSON.parse(json) as Omit<ContentBundle, "version" | "generatedAt">),
    };
  }
}

@Global()
@Module({ providers: [Bundles], exports: [Bundles] })
export class BundleModule {}
