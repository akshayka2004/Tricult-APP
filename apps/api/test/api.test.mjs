import * as shared from "@tricult/shared";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ADMIN, startApi } from "./setup.mjs";

let api;
let root;
const tokens = {};

const staff = {
  ops: "OPERATIONS_ADMIN",
  content: "CONTENT_MANAGER",
  moderator: "CONTENT_MODERATOR",
};

beforeAll(async () => {
  api = await startApi();
  root = await api.login(ADMIN.email, ADMIN.password);
  for (const [name, role] of Object.entries(staff)) {
    const email = `${name}@test.local`;
    const password = `${name}-password-123456`;
    const created = await api.call("POST", "/v1/admin/users", {
      token: root,
      body: { email, name, roles: [role], password },
    });
    expect(created.status).toBe(201);
    tokens[name] = await api.login(email, password);
  }
});

afterAll(() => api?.close());

const bundle = async () => (await api.call("GET", "/v1/bundle")).body;
const create = (resource, body, token = root) =>
  api.call("POST", `/v1/admin/content/${resource}`, { token, body });
const setStatus = (resource, id, status, token = root) =>
  api.call("POST", `/v1/admin/content/${resource}/${id}/status`, { token, body: { status } });
const patch = (resource, id, body, token = root) =>
  api.call("PATCH", `/v1/admin/content/${resource}/${id}`, { token, body });

const talk = (extra = {}) => ({
  title: "Unlisted talk",
  category: "TALK",
  startAt: "2027-03-01T10:00:00Z",
  endAt: "2027-03-01T11:00:00Z",
  ...extra,
});

describe("data model", () => {
  it("keeps database enums identical to the shared lists", async () => {
    const rows = await api.db.$queryRaw`
      SELECT t.typname AS name, array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS values
      FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid GROUP BY t.typname`;
    const database = Object.fromEntries(rows.map((r) => [r.name, r.values]));
    expect(database).toEqual({
      ContentStatus: shared.CONTENT_STATUSES,
      MapCategory: shared.MAP_CATEGORIES,
      ActivityCategory: shared.ACTIVITY_CATEGORIES,
      ActivityStatus: shared.ACTIVITY_STATUSES,
      RegistrationStatus: shared.REGISTRATION_STATUSES,
      BusinessType: shared.BUSINESS_TYPES,
      SponsorTier: shared.SPONSOR_TIERS,
      Availability: shared.AVAILABILITIES,
      AnnouncementCategory: shared.ANNOUNCEMENT_CATEGORIES,
      Priority: shared.PRIORITIES,
      InfoPageKind: shared.INFO_PAGE_KINDS,
      Role: shared.ROLES,
    });
  });

  it("accepts a create for every resource using only its shared definition", async () => {
    const business = (await bundle()).businesses[0].id;
    const samples = {
      cultures: { name: "A", shortDescription: "B" },
      activities: talk(),
      "map-points": { name: "A", category: "OTHER", positionX: 1, positionY: 2 },
      businesses: { type: "VENDOR", name: "A", category: "B" },
      products: { businessId: business, name: "A" },
      offers: { businessId: business, title: "A" },
      announcements: { title: "A", body: "B" },
      faqs: { question: "A", answer: "B" },
      "info-pages": { kind: "ABOUT", title: "A", body: "B" },
    };
    for (const key of shared.RESOURCE_KEYS) {
      // Every field, cleared, must also be storable.
      const optional = Object.fromEntries(
        shared.RESOURCES[key].fields
          .filter((f) => !f.required)
          .map((f) => [
            f.name,
            f.type === "list" || f.type === "mediaList" ? [] : f.type === "boolean" ? false : null,
          ]),
      );
      const result = await create(key, { ...optional, ...samples[key] });
      expect(result.status, `${key}: ${JSON.stringify(result.body)}`).toBe(201);
      expect(result.body.status).toBe("DRAFT");
      expect(
        (await api.call("DELETE", `/v1/admin/content/${key}/${result.body.id}`, { token: root }))
          .status,
      ).toBe(204);
    }
  });
});

describe("public content", () => {
  it("serves the demonstration event, clearly marked", async () => {
    const data = await bundle();
    expect(data.event.isDemo).toBe(true);
    expect(data.cultures).toHaveLength(6);
    expect(data.activities.length).toBeGreaterThan(5);
    expect(data.media[data.event.heroMediaId].url).toContain("/media/");
    expect(data.event).not.toHaveProperty("status");
    const file = data.media[data.event.heroMediaId].url.split("/media/")[1];
    const served = await fetch(`${api.base}/media/${file}`);
    expect(served.status).toBe(200);
    expect(served.headers.get("content-type")).toBe("image/webp");
  });

  it("leaves the dormant map out", async () => {
    const data = await bundle();
    expect(shared.MAP_RELEASED).toBe(false);
    expect(data.event.enabledModules).not.toContain("map");
    expect(data.event.mapMediaId).toBeNull();
    // Locations stay: facilities and booth details use them.
    expect(data.mapPoints.length).toBeGreaterThan(0);
  });

  it("answers 304 while nothing has changed", async () => {
    const first = await api.call("GET", "/v1/bundle");
    const second = await api.call("GET", "/v1/bundle", {
      headers: { "if-none-match": first.headers.get("etag") },
    });
    expect(second.status).toBe(304);
  });

  it("lists, pages, searches, filters and sorts", async () => {
    const page = await api.call("GET", "/v1/activities?pageSize=3&page=2&sort=title");
    expect(page.body.items).toHaveLength(3);
    expect(page.body.total).toBeGreaterThan(5);
    const vendors = await api.call("GET", "/v1/vendors");
    expect(vendors.body.items.every((v) => v.type === "VENDOR")).toBe(true);
    const found = await api.call("GET", "/v1/activities?q=percussion");
    expect(found.body.items).toHaveLength(1);
    const one = await api.call("GET", `/v1/activities/${found.body.items[0].id}`);
    expect(one.body.title).toContain("Percussion");
    const filtered = await api.call("GET", "/v1/activities?category=WORKSHOP");
    expect(filtered.body.items.every((a) => a.category === "WORKSHOP")).toBe(true);
    for (const path of [
      "programme",
      "map",
      "facilities",
      "businesses",
      "exhibitors",
      "food",
      "products",
      "offers",
      "announcements",
      "faqs",
      "information",
      "cultures",
      "events",
    ]) {
      expect((await api.call("GET", `/v1/${path}`)).status, path).toBe(200);
    }
    expect((await api.call("GET", "/v1/activities?pageSize=9999")).status).toBe(400);
    expect((await api.call("GET", "/v1/nothing")).status).toBe(404);
    expect((await api.call("GET", "/v1/activities/not-an-id")).status).toBe(400);
  });

  it("reports health", async () => {
    expect((await api.call("GET", "/health")).body).toEqual({ status: "ok" });
  });
});

describe("publishing", () => {
  it("shows changes only after publishing, and removes them again", async () => {
    const before = await bundle();
    const created = await create("activities", talk(), tokens.content);
    const { id } = created.body;
    const listed = () => bundle().then((b) => b.activities.find((a) => a.id === id));

    expect(await listed()).toBeUndefined();
    expect((await api.call("GET", `/v1/activities/${id}`)).status).toBe(404);
    expect((await bundle()).version).toBe(before.version);

    await setStatus("activities", id, "PUBLISHED", tokens.content);
    expect((await listed()).title).toBe("Unlisted talk");
    expect((await bundle()).version).not.toBe(before.version);

    await patch(
      "activities",
      id,
      { startAt: "2027-03-01T12:00:00Z", endAt: "2027-03-01T13:00:00Z", changeNote: "Moved" },
      tokens.content,
    );
    let live = await listed();
    expect(live.startAt).toBe("2027-03-01T12:00:00.000Z");
    expect(live.previousStartAt).toBe("2027-03-01T10:00:00.000Z");

    await patch("activities", id, {
      startAt: "2027-03-01T10:00:00Z",
      endAt: "2027-03-01T11:00:00Z",
    });
    expect((await listed()).previousStartAt).toBeNull();

    await patch("activities", id, { activityStatus: "CANCELLED" });
    expect((await listed()).activityStatus).toBe("CANCELLED");

    expect(
      (await api.call("DELETE", `/v1/admin/content/activities/${id}`, { token: root })).status,
    ).toBe(409);
    await setStatus("activities", id, "ARCHIVED");
    live = await listed();
    expect(live).toBeUndefined();
  });

  it("hides announcements outside their window and ranks urgent ones first", async () => {
    const make = async (body) => {
      const row = await create("announcements", { body: "x", ...body });
      await setStatus("announcements", row.body.id, "PUBLISHED");
      return row.body.id;
    };
    const future = await make({ title: "Later", publishAt: "2099-01-01T00:00:00Z" });
    const expired = await make({ title: "Gone", expiresAt: "2000-01-01T00:00:00Z" });
    const urgent = await make({ title: "Gate closed", priority: "URGENT" });
    const ids = (await bundle()).announcements.map((a) => a.id);
    expect(ids).not.toContain(future);
    expect(ids).not.toContain(expired);
    expect(ids[0]).toBe(urgent);
  });

  it("withholds unverified dietary information", async () => {
    const stall = (await bundle()).businesses.find((b) => b.type === "FOOD").id;
    const item = await create("products", {
      businessId: stall,
      name: "Dish",
      dietaryTags: ["Vegan"],
      allergens: ["Nuts"],
    });
    await setStatus("products", item.body.id, "PUBLISHED");
    const read = async () => (await bundle()).products.find((p) => p.id === item.body.id);
    expect((await read()).dietaryTags).toEqual([]);
    expect((await read()).allergens).toEqual([]);
    await patch("products", item.body.id, { dietaryVerified: true });
    expect((await read()).dietaryTags).toEqual(["Vegan"]);
  });

  it("hides everything belonging to an unpublished business", async () => {
    const data = await bundle();
    const business = data.offers[0].businessId;
    await setStatus("businesses", business, "DRAFT");
    const after = await bundle();
    expect(after.businesses.some((b) => b.id === business)).toBe(false);
    expect(after.products.some((p) => p.businessId === business)).toBe(false);
    expect(after.offers.some((o) => o.businessId === business)).toBe(false);
    await setStatus("businesses", business, "PUBLISHED");
  });

  it("drops links to hidden locations", async () => {
    const data = await bundle();
    const culture = data.cultures[0];
    await setStatus("map-points", culture.mapPointId, "DRAFT");
    expect((await bundle()).cultures.find((c) => c.id === culture.id).mapPointId).toBeNull();
    await setStatus("map-points", culture.mapPointId, "PUBLISHED");
  });

  it("honours module switches", async () => {
    const { event } = await bundle();
    const modules = event.enabledModules;
    await api.call("PATCH", `/v1/admin/events/${event.id}`, {
      token: root,
      body: { enabledModules: modules.filter((m) => m !== "shopping") },
    });
    expect((await bundle()).businesses.some((b) => b.type === "VENDOR")).toBe(false);
    await api.call("PATCH", `/v1/admin/events/${event.id}`, {
      token: root,
      body: { enabledModules: modules },
    });
    const bad = await api.call("PATCH", `/v1/admin/events/${event.id}`, {
      token: root,
      body: { enabledModules: ["ticketing"] },
    });
    expect(bad.status).toBe(400);
  });

  it("previews drafts to staff only", async () => {
    const { event } = await bundle();
    const draft = await create("faqs", { question: "Draft?", answer: "Yes" });
    const path = `/v1/admin/events/${event.id}/preview`;
    const preview = await api.call("GET", path, { token: root });
    expect(preview.body.faqs.some((f) => f.id === draft.body.id)).toBe(true);
    expect((await bundle()).faqs.some((f) => f.id === draft.body.id)).toBe(false);
    expect((await api.call("GET", path)).status).toBe(401);
  });

  it("reports clashes in one location", async () => {
    const point = (await bundle()).mapPoints[0].id;
    const a = await create("activities", talk({ title: "Clash A", mapPointId: point }));
    await create("activities", talk({ title: "Clash B", mapPointId: point }));
    const result = await api.call("GET", "/v1/admin/programme/conflicts", { token: root });
    expect(result.body.find((c) => c.id === a.body.id).clashesWith[0].title).toBe("Clash B");
  });

  it("switches the public app between editions", async () => {
    const first = (await bundle()).event.id;
    const second = await api.call("POST", "/v1/admin/events", {
      token: root,
      body: { name: "TRICULT", edition: "Second", timezone: "Asia/Kolkata" },
    });
    expect(second.status).toBe(201);
    const path = `/v1/admin/events/${second.body.id}`;
    expect((await api.call("POST", `${path}/current`, { token: root })).status).toBe(409);
    await api.call("POST", `${path}/status`, { token: root, body: { status: "PUBLISHED" } });
    expect((await api.call("POST", `${path}/current`, { token: root })).status).toBe(200);
    const now = await bundle();
    expect(now.event.id).toBe(second.body.id);
    expect(now.activities).toEqual([]);
    await api.call("POST", `/v1/admin/events/${first}/current`, { token: root });
    expect((await bundle()).event.id).toBe(first);
  });

  it("refuses links across editions", async () => {
    const events = (await api.call("GET", "/v1/admin/events", { token: root })).body.items;
    const other = events.find((e) => !e.isCurrent).id;
    const culture = (await bundle()).cultures[0].id;
    const result = await api.call("POST", `/v1/admin/content/activities?eventId=${other}`, {
      token: root,
      body: talk({ cultureId: culture }),
    });
    expect(result.status).toBe(400);
    expect(result.body.details[0].field).toBe("cultureId");
  });
});

describe("validation", () => {
  it("explains what is wrong, field by field", async () => {
    const result = await create("activities", talk({ endAt: "2027-03-01T09:00:00Z" }));
    expect(result.status).toBe(400);
    expect(result.body.details[0].field).toBe("endAt");
    expect((await create("activities", { title: "x" })).status).toBe(400);
    expect((await create("faqs", { question: "q", answer: "a", status: "PUBLISHED" })).status).toBe(
      400,
    );
    expect(
      (
        await create("businesses", {
          type: "VENDOR",
          name: "a",
          category: "b",
          website: "javascript:alert(1)",
        })
      ).status,
    ).toBe(400);
    expect(
      (await api.call("POST", "/v1/admin/content/faqs", { token: root, body: "{oops" })).status,
    ).toBe(400);
    expect(
      (await api.call("GET", "/v1/admin/content/faqs?sort=passwordHash", { token: root })).status,
    ).toBe(400);
    expect((await api.call("GET", "/v1/admin/content/secrets", { token: root })).status).toBe(404);
  });
});

describe("access control", () => {
  const protectedRoutes = [
    ["GET", "/v1/admin/content/cultures"],
    ["POST", "/v1/admin/content/cultures"],
    ["GET", "/v1/admin/users"],
    ["GET", "/v1/admin/events"],
    ["GET", "/v1/admin/media"],
    ["POST", "/v1/admin/media"],
    ["GET", "/v1/admin/overview"],
    ["GET", "/v1/admin/analytics"],
    ["GET", "/v1/admin/audit"],
    ["GET", "/v1/admin/feedback"],
    ["GET", "/v1/auth/me"],
  ];

  it("refuses anonymous and forged callers", async () => {
    for (const [method, path] of protectedRoutes) {
      expect((await api.call(method, path)).status, path).toBe(401);
      expect(
        (await api.call(method, path, { token: "eyJhbGciOiJub25lIn0.eyJzdWIiOiJ4In0." })).status,
        path,
      ).toBe(401);
    }
  });

  it("limits each role on the server", async () => {
    const business = (await bundle()).businesses[0].id;
    const status = async (promise) => (await promise).status;

    expect(await status(patch("businesses", business, { name: "x" }, tokens.content))).toBe(403);
    expect(await status(setStatus("businesses", business, "ARCHIVED", tokens.content))).toBe(403);
    expect(await status(create("activities", talk(), tokens.moderator))).toBe(403);
    expect(await status(api.call("GET", "/v1/admin/users", { token: tokens.ops }))).toBe(403);
    expect(await status(api.call("GET", "/v1/admin/audit", { token: tokens.content }))).toBe(403);
    expect(
      await status(api.call("POST", "/v1/admin/events", { token: tokens.content, body: {} })),
    ).toBe(403);
    const draft = await create("faqs", { question: "q", answer: "a" }, tokens.content);
    expect(
      await status(
        api.call("DELETE", `/v1/admin/content/faqs/${draft.body.id}`, { token: tokens.content }),
      ),
    ).toBe(403);
    expect(await status(setStatus("faqs", draft.body.id, "IN_REVIEW", tokens.content))).toBe(200);
    const overview = await api.call("GET", "/v1/admin/overview", { token: tokens.content });
    expect(overview.body.recentActivity).toBeNull();
    expect(overview.body.awaitingReview.some((r) => r.id === draft.body.id)).toBe(true);
    expect(
      await status(
        api.call("DELETE", `/v1/admin/content/faqs/${draft.body.id}`, { token: tokens.ops }),
      ),
    ).toBe(204);
  });

  it("protects the last administrator and one's own access", async () => {
    const me = (await api.call("GET", "/v1/auth/me", { token: root })).body;
    const result = await api.call("PATCH", `/v1/admin/users/${me.id}`, {
      token: root,
      body: { active: false },
    });
    expect(result.status).toBe(409);
  });

  it("ends sessions when access changes", async () => {
    const users = (await api.call("GET", "/v1/admin/users", { token: root })).body.items;
    expect(JSON.stringify(users)).not.toContain("passwordHash");
    const moderator = users.find((u) => u.email === "moderator@test.local");
    await api.call("PATCH", `/v1/admin/users/${moderator.id}`, {
      token: root,
      body: { active: false },
    });
    expect((await api.call("GET", "/v1/auth/me", { token: tokens.moderator })).status).toBe(401);
  });

  it("locks an account after repeated wrong passwords", async () => {
    const body = { email: "content@test.local", password: "wrong" };
    for (let i = 0; i < 5; i++) {
      expect((await api.call("POST", "/v1/auth/login", { body })).status).toBe(401);
    }
    const right = await api.call("POST", "/v1/auth/login", {
      body: { ...body, password: "content-password-123456" },
    });
    expect(right.status).toBe(401);
    expect(right.body.message).toContain("Too many attempts");
  });

  it("records who did what", async () => {
    const log = await api.call("GET", "/v1/admin/audit?pageSize=200", { token: root });
    const actions = log.body.items.map((i) => i.action);
    for (const action of [
      "auth.login",
      "auth.locked",
      "user.create",
      "user.update",
      "content.create",
      "content.status.published",
      "event.current",
    ]) {
      expect(actions).toContain(action);
    }
    expect(JSON.stringify(log.body)).not.toContain("password-123456");
  });

  it("signs out everywhere", async () => {
    const token = await api.login("ops@test.local", "ops-password-123456");
    expect((await api.call("POST", "/v1/auth/logout", { token })).status).toBe(204);
    expect((await api.call("GET", "/v1/auth/me", { token })).status).toBe(401);
  });
});

describe("media", () => {
  const upload = (
    buffer,
    type,
    token = root,
    fields = { altText: "A square", rightsOwner: "Test" },
  ) => {
    const form = new FormData();
    form.append("file", new Blob([buffer], { type }), "upload");
    for (const [k, v] of Object.entries(fields)) form.append(k, v);
    return api.call("POST", "/v1/admin/media", { token, body: form });
  };

  it("optimises images, rejects everything else, and protects images in use", async () => {
    const big = await sharp({
      create: { width: 3200, height: 1600, channels: 3, background: "#f50" },
    })
      .png()
      .toBuffer();
    const result = await upload(big, "image/png");
    expect(result.status, JSON.stringify(result.body)).toBe(201);
    expect(result.body.width).toBe(2400);
    expect(result.body.mimeType).toBe("image/webp");

    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script></svg>',
    );
    expect((await upload(svg, "image/svg+xml")).status).toBe(400);
    expect((await upload(Buffer.from("not an image"), "image/png")).status).toBe(400);
    expect((await upload(big, "image/png", root, { altText: "", rightsOwner: "x" })).status).toBe(
      400,
    );
    expect((await upload(Buffer.alloc(11 * 1024 * 1024), "image/png")).status).toBe(413);

    const culture = (await bundle()).cultures[0];
    await patch("cultures", culture.id, { coverMediaId: result.body.id });
    expect((await bundle()).media[result.body.id].altText).toBe("A square");
    const remove = () => api.call("DELETE", `/v1/admin/media/${result.body.id}`, { token: root });
    expect((await remove()).status).toBe(409);
    await patch("cultures", culture.id, { coverMediaId: culture.coverMediaId });
    expect((await remove()).status).toBe(204);
  });
});

describe("analytics and feedback", () => {
  it("stores anonymous events and reports them", async () => {
    const business = (await bundle()).businesses[0];
    const sent = await api.call("POST", "/v1/analytics", {
      body: {
        events: [
          { type: "vendor_view", targetId: business.id },
          { type: "search", query: "Prints me@example.com +91 98765 43210" },
        ],
      },
    });
    expect(sent.status).toBe(202);
    expect(
      (await api.call("POST", "/v1/analytics", { body: { events: [{ type: "tracking" }] } }))
        .status,
    ).toBe(400);
    expect(
      (
        await api.call("POST", "/v1/analytics", {
          body: { events: [{ type: "map_open", deviceId: "x" }] },
        })
      ).status,
    ).toBe(400);

    const report = (await api.call("GET", "/v1/admin/analytics?days=7", { token: root })).body;
    expect(report.totals).toContainEqual({ type: "vendor_view", count: 1 });
    expect(report.top[0]).toMatchObject({ targetId: business.id, name: business.name });
    expect(report.searches).toEqual([{ query: "prints", count: 1 }]);
    expect(report.daily[0].count).toBe(2);
  });

  it("accepts feedback", async () => {
    const sent = await api.call("POST", "/v1/feedback", {
      body: { message: "Lovely event", rating: 5 },
    });
    expect(sent.status).toBe(201);
    const list = await api.call("GET", "/v1/admin/feedback", { token: root });
    expect(list.body.items[0].message).toBe("Lovely event");
  });
});
