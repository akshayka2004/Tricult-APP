/** Anonymous, read-only access to published content, plus anonymous analytics and feedback. */
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Module,
  NotFoundException,
  Param,
  Post,
  Query,
  Req,
  Res,
  ServiceUnavailableException,
  VERSION_NEUTRAL,
} from "@nestjs/common";
import { ApiBody, ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import {
  analyticsBatchSchema,
  type ContentBundle,
  FACILITY_CATEGORIES,
  feedbackSchema,
  matchesQuery,
  type Paginated,
} from "@tricult/shared";
import type { Request, Response } from "express";
import { Public } from "../auth/guard";
import {
  idPipeSchema,
  type ListQuery,
  listQuerySchema,
  openApiSchema,
  validate,
} from "../common/validation";
import { Database } from "../database/database.module";
import { Bundles } from "./bundle";

type Row = { id: string; [key: string]: unknown };

const rows = (list: object[]) => list as Row[];

/** Collection name -> rows taken from the published bundle. */
const COLLECTIONS: Record<string, (b: ContentBundle) => Row[]> = {
  cultures: (b) => rows(b.cultures),
  activities: (b) => rows(b.activities),
  programme: (b) => rows(b.activities),
  map: (b) => rows(b.mapPoints),
  facilities: (b) => rows(b.mapPoints.filter((p) => FACILITY_CATEGORIES.includes(p.category))),
  businesses: (b) => rows(b.businesses),
  vendors: (b) => rows(b.businesses.filter((x) => x.type === "VENDOR")),
  exhibitors: (b) => rows(b.businesses.filter((x) => x.type === "EXHIBITOR")),
  food: (b) => rows(b.businesses.filter((x) => x.type === "FOOD")),
  products: (b) => rows(b.products),
  offers: (b) => rows(b.offers),
  announcements: (b) => rows(b.announcements),
  faqs: (b) => rows(b.faqs),
  information: (b) => rows(b.infoPages),
};
const NAMES = Object.keys(COLLECTIONS);

const FILTERS = [
  "category",
  "type",
  "cultureId",
  "mapPointId",
  "businessId",
  "activityStatus",
  "priority",
  "sponsorTier",
  "featured",
  "pinned",
  "kind",
];
const TEXT = ["name", "title", "question", "description", "shortDescription", "body", "answer"];

function page(items: Row[], query: ListQuery): Paginated<Row> {
  let result = items;
  for (const key of FILTERS) {
    const value = (query as Record<string, unknown>)[key];
    if (typeof value === "string") result = result.filter((r) => String(r[key]) === value);
  }
  if (query.q) {
    result = result.filter((r) =>
      matchesQuery(
        query.q!,
        [...TEXT, "category", "boothNumber", "cuisine"].map((k) => r[k] as string | undefined),
      ),
    );
  }
  if (query.sort) {
    const key = query.sort;
    const direction = query.order === "desc" ? -1 : 1;
    result = [...result].sort(
      (a, b) =>
        direction *
        String(a[key] ?? "").localeCompare(String(b[key] ?? ""), undefined, { numeric: true }),
    );
  }
  const start = (query.page - 1) * query.pageSize;
  return {
    items: result.slice(start, start + query.pageSize),
    page: query.page,
    pageSize: query.pageSize,
    total: result.length,
  };
}

@ApiTags("public")
@Public()
@Controller({ version: "1" })
class PublicController {
  constructor(
    private readonly bundles: Bundles,
    private readonly database: Database,
  ) {}

  @Get("bundle")
  @ApiOperation({ summary: "All published content. Send If-None-Match to receive 304." })
  async bundle(@Req() request: Request, @Res() response: Response) {
    const bundle = await this.bundles.current();
    const etag = `"${bundle.version}"`;
    response.set({ ETag: etag, "Cache-Control": "no-cache" });
    const known = (request.headers["if-none-match"] ?? "").replace(/^W\//, "");
    if (known === etag) {
      response.status(304).end();
      return;
    }
    response.json(bundle);
  }

  @Get("events")
  async events() {
    const bundle = await this.bundles.current();
    return { items: [bundle.event], page: 1, pageSize: 1, total: 1 };
  }

  @Get(NAMES)
  @ApiQuery({ name: "page", required: false })
  @ApiQuery({ name: "pageSize", required: false })
  @ApiQuery({ name: "q", required: false })
  @ApiQuery({ name: "sort", required: false })
  @ApiQuery({ name: "order", required: false, enum: ["asc", "desc"] })
  async list(@Req() request: Request, @Query() raw: unknown) {
    const query = validate(listQuerySchema, raw);
    const name = request.path.replace(/\/$/, "").split("/").pop()!;
    const select = COLLECTIONS[name];
    if (!select) throw new NotFoundException();
    return page(select(await this.bundles.current()), query);
  }

  @Get(NAMES.map((n) => `${n}/:id`))
  async one(@Req() request: Request, @Param("id") raw: string) {
    const id = validate(idPipeSchema, raw);
    const name = request.path.replace(/\/$/, "").split("/").at(-2)!;
    const row = COLLECTIONS[name]?.(await this.bundles.current()).find((r) => r.id === id);
    if (!row) throw new NotFoundException("Not found");
    return row;
  }

  @Post("analytics")
  @HttpCode(202)
  @Throttle({ default: { limit: 600, ttl: 60_000 } })
  @ApiBody({ schema: openApiSchema(analyticsBatchSchema) as object })
  async analytics(@Body() raw: unknown) {
    const { events } = validate(analyticsBatchSchema, raw);
    const { event } = await this.bundles.current();
    await this.database.db.analyticsEvent.createMany({
      data: events.map((e) => ({
        eventId: event.id,
        type: e.type,
        targetId: e.targetId,
        query: e.type === "search" ? scrubQuery(e.query) : null,
      })),
    });
    return { accepted: events.length };
  }

  @Post("feedback")
  @HttpCode(201)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiBody({ schema: openApiSchema(feedbackSchema) as object })
  async feedback(@Body() raw: unknown) {
    const body = validate(feedbackSchema, raw);
    const { event } = await this.bundles.current();
    await this.database.db.feedback.create({ data: { eventId: event.id, ...body } });
    return { received: true };
  }
}

/** Search text can contain personal details typed by mistake, so numbers and addresses go. */
export function scrubQuery(query: string | undefined) {
  const cleaned = query
    ?.toLowerCase()
    .replace(/\S+@\S+/g, "")
    .replace(/\+?\d[\d\s-]{5,}\d/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || null;
}

@ApiTags("health")
@Public()
@Controller({ path: "health", version: VERSION_NEUTRAL })
class HealthController {
  constructor(private readonly database: Database) {}

  @Get()
  async health() {
    try {
      await this.database.db.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException("Database unreachable");
    }
    return { status: "ok" };
  }
}

@Module({ controllers: [HealthController, PublicController] })
export class PublicModule {}
