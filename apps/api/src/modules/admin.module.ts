/** Event editions, administrators, overview, analytics, audit log and feedback. */
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  Inject,
  Module,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiTags } from "@nestjs/swagger";
import {
  buildSchema,
  buildUpdateSchema,
  can,
  CONTENT_STATUSES,
  EVENT_FIELDS,
  EVENT_MODULES,
  RESOURCE_KEYS,
  RESOURCES,
  type SessionUser,
  userCreateSchema,
  userUpdateSchema,
} from "@tricult/shared";
import { z } from "zod";
import { AnyAdmin, CurrentUser, Require } from "../auth/guard";
import { hashPassword } from "../auth/password";
import { Audit } from "../common/audit";
import { idPipeSchema, listQuerySchema, openApiSchema, validate } from "../common/validation";
import { CONFIG, type Config } from "../config";
import { Database } from "../database/database.module";
import type { AdminUser } from "../database/prisma";
import { Bundles } from "./bundle";
import { ContentModule } from "./content.module";
import { ContentService } from "./content.service";

const id = (value: string) => validate(idPipeSchema, value);
const statusBody = z.strictObject({ status: z.enum(CONTENT_STATUSES) });

function checkEvent(data: Record<string, unknown>) {
  const modules = data.enabledModules as string[] | undefined;
  const unknown = modules?.filter((m) => !(EVENT_MODULES as readonly string[]).includes(m));
  if (unknown?.length) {
    const message = `Unknown module: ${unknown.join(", ")}`;
    throw new BadRequestException({ message, details: [{ field: "enabledModules", message }] });
  }
  if (
    data.startAt &&
    data.endAt &&
    new Date(data.endAt as string) <= new Date(data.startAt as string)
  ) {
    const message = "The end must be after the start";
    throw new BadRequestException({ message, details: [{ field: "endAt", message }] });
  }
}

@ApiTags("admin events")
@ApiBearerAuth()
@Controller({ path: "admin/events", version: "1" })
class EventsController {
  constructor(
    private readonly database: Database,
    private readonly audit: Audit,
    private readonly bundles: Bundles,
    private readonly content: ContentService,
  ) {}

  @Get()
  @Require("events", "read")
  async list() {
    const items = await this.database.db.event.findMany({
      orderBy: [{ isCurrent: "desc" }, { createdAt: "desc" }],
    });
    return { items, page: 1, pageSize: items.length, total: items.length };
  }

  /** The published-app view of an edition including drafts. */
  @Get(":id/preview")
  @Require("events", "read")
  preview(@Param("id") eventId: string) {
    return this.content.resolveEventId(id(eventId)).then((e) => this.bundles.build(e, true));
  }

  @Get(":id")
  @Require("events", "read")
  get(@Param("id") eventId: string) {
    return this.database.db.event.findUniqueOrThrow({ where: { id: id(eventId) } });
  }

  @Post()
  @Require("events", "write")
  @ApiBody({ schema: openApiSchema(buildSchema(EVENT_FIELDS)) as object })
  async create(@Body() body: unknown, @CurrentUser() user: SessionUser) {
    const data = validate(buildSchema(EVENT_FIELDS), body) as any;
    checkEvent(data);
    data.enabledModules ??= [...EVENT_MODULES];
    const event = await this.database.db.event.create({ data });
    await this.changed(user, "event.create", event);
    return event;
  }

  @Patch(":id")
  @Require("events", "write")
  async update(@Param("id") raw: string, @Body() body: unknown, @CurrentUser() user: SessionUser) {
    const data = validate(buildUpdateSchema(EVENT_FIELDS), body) as any;
    const existing = await this.database.db.event.findUniqueOrThrow({ where: { id: id(raw) } });
    checkEvent({ ...existing, ...data });
    if (data.enabledModules === null) data.enabledModules = [];
    const event = await this.database.db.event.update({ where: { id: existing.id }, data });
    await this.changed(user, "event.update", event, Object.keys(data).join(", "));
    return event;
  }

  @Post(":id/status")
  @HttpCode(200)
  @Require("events", "review")
  async status(@Param("id") raw: string, @Body() body: unknown, @CurrentUser() user: SessionUser) {
    const { status } = validate(statusBody, body);
    const event = await this.database.db.event.update({ where: { id: id(raw) }, data: { status } });
    await this.changed(user, `event.status.${status.toLowerCase()}`, event);
    return event;
  }

  /** Chooses the edition the public app shows. */
  @Post(":id/current")
  @HttpCode(200)
  @Require("events", "review")
  async current(@Param("id") raw: string, @CurrentUser() user: SessionUser) {
    const eventId = id(raw);
    const db = this.database.db;
    const target = await db.event.findUniqueOrThrow({ where: { id: eventId } });
    if (target.status !== "PUBLISHED") {
      throw new ConflictException("Publish this edition before showing it in the app");
    }
    const [, event] = await db.$transaction([
      db.event.updateMany({
        where: { isCurrent: true, id: { not: eventId } },
        data: { isCurrent: false },
      }),
      db.event.update({ where: { id: eventId }, data: { isCurrent: true } }),
    ]);
    await this.changed(user, "event.current", event);
    return event;
  }

  private async changed(
    user: SessionUser,
    action: string,
    event: { id: string; name: string; edition: string },
    extra?: string,
  ) {
    this.bundles.invalidate();
    const summary = `${event.name} ${event.edition}${extra ? ` (${extra})` : ""}`;
    await this.audit.record(user, { action, targetType: "events", targetId: event.id, summary });
  }
}

const publicUser = (u: AdminUser) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  roles: u.roles,
  active: u.active,
  lastLoginAt: u.lastLoginAt,
  createdAt: u.createdAt,
});

@ApiTags("admin users")
@ApiBearerAuth()
@Controller({ path: "admin/users", version: "1" })
class UsersController {
  constructor(
    @Inject(CONFIG) private readonly config: Config,
    private readonly database: Database,
    private readonly audit: Audit,
  ) {}

  @Get()
  @Require("users", "read")
  async list() {
    const users = await this.database.db.adminUser.findMany({ orderBy: { name: "asc" } });
    return { items: users.map(publicUser), authMode: this.config.AUTH_MODE };
  }

  @Post()
  @Require("users", "write")
  @ApiBody({ schema: openApiSchema(userCreateSchema) as object })
  async create(@Body() raw: unknown, @CurrentUser() actor: SessionUser) {
    const { password, ...data } = validate(userCreateSchema, raw);
    if (this.config.AUTH_MODE === "local" && !password) {
      throw new BadRequestException({
        message: "Set a password",
        details: [{ field: "password", message: "Set a password" }],
      });
    }
    const user = await this.database.db.adminUser.create({
      data: {
        ...data,
        passwordHash:
          this.config.AUTH_MODE === "local" && password ? await hashPassword(password) : null,
      },
    });
    await this.audit.record(actor, {
      action: "user.create",
      targetType: "users",
      targetId: user.id,
      summary: `${user.email}: ${user.roles.join(", ")}`,
    });
    return publicUser(user);
  }

  @Patch(":id")
  @Require("users", "write")
  async update(@Param("id") raw: string, @Body() body: unknown, @CurrentUser() actor: SessionUser) {
    const userId = id(raw);
    const { password, ...data } = validate(userUpdateSchema, body);
    const db = this.database.db;
    const target = await db.adminUser.findUniqueOrThrow({ where: { id: userId } });
    const losesAccess =
      data.active === false || (data.roles && !data.roles.includes("SUPER_ADMIN"));
    if (userId === actor.id && losesAccess) {
      throw new ConflictException("You cannot remove your own administrator access");
    }
    if (target.roles.includes("SUPER_ADMIN") && target.active && losesAccess) {
      const others = await db.adminUser.count({
        where: { id: { not: userId }, active: true, roles: { has: "SUPER_ADMIN" } },
      });
      if (!others) throw new ConflictException("At least one Super Admin must remain");
    }
    const user = await db.adminUser.update({
      where: { id: userId },
      data: {
        ...data,
        ...(password && this.config.AUTH_MODE === "local"
          ? { passwordHash: await hashPassword(password), failedLogins: 0, lockedUntil: null }
          : {}),
        // Any change to access or password signs the account out everywhere.
        ...(password || data.roles || data.active === false
          ? { sessionVersion: { increment: 1 } }
          : {}),
      },
    });
    const changes = [
      data.roles ? `roles: ${data.roles.join(", ")}` : null,
      data.active === undefined ? null : data.active ? "enabled" : "disabled",
      password ? "password reset" : null,
      data.name ? "name" : null,
    ].filter(Boolean);
    await this.audit.record(actor, {
      action: "user.update",
      targetType: "users",
      targetId: user.id,
      summary: `${user.email} (${changes.join("; ")})`,
    });
    return publicUser(user);
  }
}

@ApiTags("admin insight")
@ApiBearerAuth()
@Controller({ path: "admin", version: "1" })
class InsightController {
  constructor(
    private readonly database: Database,
    private readonly content: ContentService,
  ) {}

  /** Counts for the dashboard home. Sections a role cannot read are omitted. */
  @Get("overview")
  @AnyAdmin()
  async overview(@CurrentUser() user: SessionUser, @Query("eventId") requested?: string) {
    const db = this.database.db;
    const eventId = await this.content.resolveEventId(requested ? id(requested) : undefined);
    const live = { eventId, status: { not: "ARCHIVED" as const } };
    const [activities, cultures, vendors, exhibitors, food, announcements] = await Promise.all([
      db.activity.count({ where: live }),
      db.culture.count({ where: live }),
      db.business.count({ where: { ...live, type: "VENDOR" } }),
      db.business.count({ where: { ...live, type: "EXHIBITOR" } }),
      db.business.count({ where: { ...live, type: "FOOD" } }),
      db.announcement.count({ where: { eventId, status: "PUBLISHED" } }),
    ]);

    const review: Array<{ resource: string; id: string; title: string }> = [];
    for (const key of RESOURCE_KEYS) {
      if (!can(user.roles, key, "read")) continue;
      const page = await this.content.list(key, {
        page: 1,
        pageSize: 20,
        order: "asc",
        status: "IN_REVIEW",
        eventId,
      });
      for (const row of page.items) {
        review.push({ resource: key, id: row.id, title: String(row[RESOURCES[key].titleField]) });
      }
    }

    return {
      eventId,
      counts: { activities, cultures, vendors, exhibitors, food, announcements },
      awaitingReview: review,
      recentActivity: can(user.roles, "audit", "read")
        ? await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 10 })
        : null,
      engagement: can(user.roles, "analytics", "read")
        ? await this.totals(eventId, since(30))
        : null,
    };
  }

  private async totals(eventId: string, from: Date) {
    const grouped = await this.database.db.analyticsEvent.groupBy({
      by: ["type"],
      where: { eventId, createdAt: { gte: from } },
      _count: { _all: true },
      orderBy: { type: "asc" },
    });
    return grouped.map((g) => ({ type: g.type, count: g._count._all }));
  }

  @Get("analytics")
  @Require("analytics", "read")
  async analytics(@Query() raw: unknown) {
    const query = validate(
      z.looseObject({
        days: z.coerce.number().int().min(1).max(365).default(30),
        eventId: z.string().uuid().optional(),
      }),
      raw,
    );
    const db = this.database.db;
    const eventId = await this.content.resolveEventId(query.eventId);
    const from = since(query.days);
    const event = await db.event.findUniqueOrThrow({ where: { id: eventId } });

    const [totals, daily, targets, searches] = await Promise.all([
      this.totals(eventId, from),
      db.$queryRaw<Array<{ day: string; count: number }>>`
        SELECT to_char("createdAt" AT TIME ZONE ${event.timezone}, 'YYYY-MM-DD') AS day,
               count(*)::int AS count
        FROM "AnalyticsEvent"
        WHERE "eventId" = ${eventId}::uuid AND "createdAt" >= ${from}
        GROUP BY 1 ORDER BY 1`,
      db.$queryRaw<Array<{ type: string; targetId: string; count: number }>>`
        SELECT type, "targetId", count(*)::int AS count
        FROM "AnalyticsEvent"
        WHERE "eventId" = ${eventId}::uuid AND "createdAt" >= ${from} AND "targetId" IS NOT NULL
        GROUP BY type, "targetId" ORDER BY count DESC LIMIT 200`,
      db.$queryRaw<Array<{ query: string; count: number }>>`
        SELECT query, count(*)::int AS count
        FROM "AnalyticsEvent"
        WHERE "eventId" = ${eventId}::uuid AND "createdAt" >= ${from} AND query IS NOT NULL
        GROUP BY query ORDER BY count DESC LIMIT 20`,
    ]);

    const ids = targets.map((t) => t.targetId);
    const where = { id: { in: ids } };
    const named = (
      await Promise.all([
        db.culture.findMany({ where, select: { id: true, name: true } }),
        db.business.findMany({ where, select: { id: true, name: true } }),
        db.mapPoint.findMany({ where, select: { id: true, name: true } }),
        db.activity.findMany({ where, select: { id: true, title: true } }),
        db.offer.findMany({ where, select: { id: true, title: true } }),
        db.announcement.findMany({ where, select: { id: true, title: true } }),
      ])
    ).flat() as Array<{ id: string; name?: string; title?: string }>;
    const names = new Map(named.map((n) => [n.id, n.name ?? n.title!]));

    return {
      days: query.days,
      totals,
      daily,
      top: targets
        .filter((t) => names.has(t.targetId))
        .map((t) => ({ ...t, name: names.get(t.targetId)! })),
      searches,
    };
  }

  @Get("audit")
  @Require("audit", "read")
  async audit(@Query() raw: unknown) {
    const query = validate(listQuerySchema, raw);
    const where = query.q
      ? {
          OR: ["summary", "actorEmail", "action"].map((f) => ({
            [f]: { contains: query.q, mode: "insensitive" as const },
          })),
        }
      : {};
    const [items, total] = await Promise.all([
      this.database.db.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.database.db.auditLog.count({ where }),
    ]);
    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  @Get("feedback")
  @Require("analytics", "read")
  async feedback(@Query() raw: unknown) {
    const query = validate(listQuerySchema, raw);
    const eventId = await this.content.resolveEventId(
      (query as Record<string, unknown>).eventId as string | undefined,
    );
    const [items, total] = await Promise.all([
      this.database.db.feedback.findMany({
        where: { eventId },
        orderBy: { createdAt: "desc" },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.database.db.feedback.count({ where: { eventId } }),
    ]);
    return { items, page: query.page, pageSize: query.pageSize, total };
  }
}

const since = (days: number) => new Date(Date.now() - days * 86_400_000);

@Module({
  imports: [ContentModule],
  controllers: [EventsController, UsersController, InsightController],
})
export class AdminModule {}
