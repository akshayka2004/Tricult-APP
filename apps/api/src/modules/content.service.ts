/** Create, edit, publish and remove content. One service drives every resource. */
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  type AdminRecord,
  buildSchema,
  buildUpdateSchema,
  can,
  type ContentStatus,
  CONTENT_STATUSES,
  findConflicts,
  type Paginated,
  type ResourceKey,
  RESOURCES,
  type SessionUser,
} from "@tricult/shared";
import { assertCan } from "../auth/guard";
import { Audit } from "../common/audit";
import { type ListQuery, validate } from "../common/validation";
import { Database } from "../database/database.module";
import { Bundles } from "./bundle";

const MODEL = {
  cultures: "culture",
  activities: "activity",
  "map-points": "mapPoint",
  businesses: "business",
  products: "product",
  offers: "offer",
  announcements: "announcement",
  faqs: "faq",
  "info-pages": "infoPage",
} as const satisfies Record<ResourceKey, string>;

/** The parts of a Prisma delegate used here. */
interface Delegate {
  findMany(args: object): Promise<AdminRecord[]>;
  findUnique(args: object): Promise<AdminRecord | null>;
  count(args: object): Promise<number>;
  create(args: object): Promise<AdminRecord>;
  update(args: object): Promise<AdminRecord>;
  delete(args: object): Promise<AdminRecord>;
}

type Data = Record<string, unknown>;

@Injectable()
export class ContentService {
  constructor(
    private readonly database: Database,
    private readonly audit: Audit,
    private readonly bundles: Bundles,
  ) {}

  private delegate(key: ResourceKey): Delegate {
    return this.database.db[MODEL[key]] as unknown as Delegate;
  }

  private scope(key: ResourceKey, eventId: string) {
    return RESOURCES[key].viaBusiness ? { business: { eventId } } : { eventId };
  }

  async resolveEventId(requested?: string): Promise<string> {
    const db = this.database.db;
    const event = requested
      ? await db.event.findUnique({ where: { id: requested }, select: { id: true } })
      : await db.event.findFirst({
          orderBy: [{ isCurrent: "desc" }, { createdAt: "desc" }],
          select: { id: true },
        });
    if (!event)
      throw new NotFoundException(requested ? "Event not found" : "Create an event first");
    return event.id;
  }

  async list(key: ResourceKey, query: ListQuery): Promise<Paginated<AdminRecord>> {
    const def = RESOURCES[key];
    const raw = query as Record<string, unknown>;
    const eventId = await this.resolveEventId(raw.eventId as string | undefined);
    const and: object[] = [this.scope(key, eventId)];

    const status = raw.status as string | undefined;
    if (status) {
      if (!(CONTENT_STATUSES as readonly string[]).includes(status)) {
        throw new BadRequestException("Unknown status");
      }
      and.push({ status });
    } else {
      and.push({ status: { not: "ARCHIVED" } });
    }

    for (const name of def.filterFields) {
      const value = raw[name];
      if (typeof value !== "string" || value === "") continue;
      const field = def.fields.find((f) => f.name === name)!;
      if (field.type === "enum" && !field.options!.includes(value)) {
        throw new BadRequestException(`Unknown ${name}`);
      }
      if (field.type === "relation") validateId(value);
      and.push({ [name]: field.type === "boolean" ? value === "true" : value });
    }

    if (query.q) {
      // List columns cannot be searched by substring; text columns only.
      and.push({
        OR: def.searchFields.map((f) => ({ [f]: { contains: query.q, mode: "insensitive" } })),
      });
    }

    const sortable = [...def.sortFields, "createdAt", "updatedAt"];
    const sort = query.sort ?? (key === "activities" ? "startAt" : "updatedAt");
    if (!sortable.includes(sort)) throw new BadRequestException(`Cannot sort by ${sort}`);
    const order = query.sort || key === "activities" ? query.order : "desc";

    const where = { AND: and };
    const model = this.delegate(key);
    const [items, total] = await Promise.all([
      model.findMany({
        where,
        orderBy: [{ [sort]: order }, { id: "asc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      model.count({ where }),
    ]);
    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  async get(key: ResourceKey, id: string): Promise<AdminRecord> {
    const row = await this.delegate(key).findUnique({ where: { id } });
    if (!row) throw new NotFoundException("Not found");
    return row;
  }

  private async eventOf(key: ResourceKey, row: Data): Promise<string> {
    if (!RESOURCES[key].viaBusiness) return row.eventId as string;
    const business = await this.database.db.business.findUniqueOrThrow({
      where: { id: row.businessId as string },
      select: { eventId: true },
    });
    return business.eventId;
  }

  /** Linked items must exist and belong to the same event. */
  private async checkReferences(key: ResourceKey, data: Data, eventId: string) {
    const problems: Array<{ field: string; message: string }> = [];
    for (const field of RESOURCES[key].fields) {
      const value = data[field.name];
      if (value === undefined || value === null) continue;
      if (field.type === "relation") {
        const target = field.relation as ResourceKey;
        const found = await this.delegate(target).count({
          where: { AND: [{ id: value }, this.scope(target, eventId)] },
        });
        if (!found) problems.push({ field: field.name, message: "That item is not in this event" });
      } else if (field.type === "media" || field.type === "mediaList") {
        const ids = [...new Set([value].flat() as string[])];
        if (!ids.length) continue;
        const found = await this.database.db.mediaAsset.count({ where: { id: { in: ids } } });
        if (found !== ids.length) {
          problems.push({ field: field.name, message: "That image is not in the media library" });
        }
      }
    }
    if (problems.length) {
      throw new BadRequestException({ message: "Check the highlighted fields", details: problems });
    }
  }

  private checkRules(key: ResourceKey, data: Data) {
    const after = (start: string, end: string, message: string) => {
      const a = data[start];
      const b = data[end];
      if (a && b && new Date(b as string) <= new Date(a as string)) {
        throw new BadRequestException({ message, details: [{ field: end, message }] });
      }
    };
    if (key === "activities") after("startAt", "endAt", "The end must be after the start");
    if (key === "offers") after("validFrom", "validUntil", "The end date must be after the start");
    if (key === "announcements") {
      after("publishAt", "expiresAt", "The hide time must be after the show time");
    }
  }

  async create(key: ResourceKey, body: unknown, user: SessionUser, requestedEvent?: string) {
    const def = RESOURCES[key];
    const data = validate(buildSchema(def.fields), body) as Data;
    const eventId = await this.resolveEventId(requestedEvent);
    await this.checkReferences(key, data, eventId);
    this.checkRules(key, data);
    const row = await this.delegate(key).create({
      data: { ...data, ...(def.viaBusiness ? {} : { eventId }) },
    });
    await this.changed(user, "create", key, row);
    return row;
  }

  async update(key: ResourceKey, id: string, body: unknown, user: SessionUser) {
    const def = RESOURCES[key];
    const data = validate(buildUpdateSchema(def.fields), body) as Data;
    if (!Object.keys(data).length) throw new BadRequestException("Nothing to change");
    const existing = await this.get(key, id);
    // Editing something attendees can see is publishing, so it needs the same permission.
    if (existing.status === "PUBLISHED") assertCan(user, key, "review");
    await this.checkReferences(key, data, await this.eventOf(key, existing));
    const merged = { ...existing, ...data };
    this.checkRules(key, merged);

    if (key === "activities" && existing.status === "PUBLISHED") {
      const moved = (["startAt", "endAt"] as const).some(
        (f) => data[f] && new Date(data[f] as string).getTime() !== (existing[f] as Date).getTime(),
      );
      if (moved) {
        // Keep the first published times so attendees see what changed.
        data.previousStartAt = existing.previousStartAt ?? existing.startAt;
        data.previousEndAt = existing.previousEndAt ?? existing.endAt;
        const restored =
          new Date(merged.startAt as string).getTime() ===
            new Date(data.previousStartAt as Date).getTime() &&
          new Date(merged.endAt as string).getTime() ===
            new Date(data.previousEndAt as Date).getTime();
        if (restored) data.previousStartAt = data.previousEndAt = null;
      }
    }

    const row = await this.delegate(key).update({ where: { id }, data });
    await this.changed(user, "update", key, row, Object.keys(data).join(", "));
    return row;
  }

  async setStatus(key: ResourceKey, id: string, status: ContentStatus, user: SessionUser) {
    const existing = await this.get(key, id);
    // Sending a draft to review is part of writing; everything else is review.
    const submitting = status === "IN_REVIEW" && existing.status === "DRAFT";
    if (!(submitting && can(user.roles, key, "write"))) assertCan(user, key, "review");

    const data: Data = { status };
    if (key === "announcements" && status === "PUBLISHED" && existing.status !== "PUBLISHED") {
      data.publishedAt = new Date();
    }
    if (key === "activities" && status !== "PUBLISHED") {
      data.previousStartAt = data.previousEndAt = null;
    }
    const row = await this.delegate(key).update({ where: { id }, data });
    await this.changed(user, `status.${status.toLowerCase()}`, key, row);
    return row;
  }

  async remove(key: ResourceKey, id: string, user: SessionUser) {
    const existing = await this.get(key, id);
    if (existing.status === "PUBLISHED") {
      throw new ConflictException("Unpublish or archive this before deleting it");
    }
    await this.delegate(key).delete({ where: { id } });
    await this.changed(user, "delete", key, existing);
  }

  /** Activities booked into the same location at overlapping times. */
  async conflicts(requestedEvent?: string) {
    const eventId = await this.resolveEventId(requestedEvent);
    const activities = await this.database.db.activity.findMany({
      where: { eventId, status: { not: "ARCHIVED" } },
    });
    const slots = activities.map((a) => ({
      ...a,
      startAt: a.startAt.toISOString(),
      endAt: a.endAt.toISOString(),
    }));
    const byId = new Map(activities.map((a) => [a.id, a.title]));
    return [...findConflicts(slots, { samePlaceOnly: true })].map(([id, others]) => ({
      id,
      title: byId.get(id)!,
      clashesWith: others.map((o) => ({ id: o, title: byId.get(o)! })),
    }));
  }

  private async changed(
    user: SessionUser,
    action: string,
    key: ResourceKey,
    row: Data,
    extra?: string,
  ) {
    this.bundles.invalidate();
    const title = String(row[RESOURCES[key].titleField] ?? row.id);
    await this.audit.record(user, {
      action: `content.${action}`,
      targetType: key,
      targetId: row.id as string,
      summary: extra ? `${title} (${extra})` : title,
    });
  }
}

function validateId(value: string) {
  if (!/^[0-9a-f-]{36}$/i.test(value)) throw new BadRequestException("Not a valid id");
}
