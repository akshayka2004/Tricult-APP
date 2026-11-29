import { describe, expect, it } from "vitest";
import {
  RESOURCES,
  buildSchema,
  buildUpdateSchema,
  can,
  countdownTo,
  dayKey,
  findConflicts,
  formatTime,
  isoToZonedInput,
  liveState,
  matchesQuery,
  sortAnnouncements,
  zonedInputToIso,
} from "./index";

describe("time", () => {
  it("uses the event time zone, not the machine's", () => {
    expect(formatTime("2027-01-30T12:35:00Z", "Asia/Kolkata")).toBe("6:05 pm");
    expect(dayKey("2027-01-30T20:00:00Z", "Asia/Kolkata")).toBe("2027-01-31");
  });
  it("round-trips wall-clock input, including across daylight saving", () => {
    for (const zone of ["Asia/Kolkata", "Europe/London", "America/New_York"]) {
      for (const input of ["2027-01-15T09:30", "2027-07-15T23:45", "2027-03-28T12:00"]) {
        expect(isoToZonedInput(zonedInputToIso(input, zone), zone)).toBe(input);
      }
    }
    expect(zonedInputToIso("2027-01-30T18:05", "Asia/Kolkata")).toBe("2027-01-30T12:35:00.000Z");
  });
  it("stops the countdown once the event starts", () => {
    const start = "2027-01-02T00:00:00Z";
    expect(countdownTo(start, Date.parse("2027-01-01T22:30:00Z"))).toEqual({
      days: 0,
      hours: 1,
      minutes: 30,
    });
    expect(countdownTo(start, Date.parse(start))).toBeNull();
  });
});

const slot = (id: string, from: string, to: string, extra = {}) => ({
  id,
  startAt: `2027-01-30T${from}:00Z`,
  endAt: `2027-01-30T${to}:00Z`,
  activityStatus: "SCHEDULED" as const,
  ...extra,
});

describe("schedule", () => {
  it("reports overlaps, ignoring touching and cancelled slots", () => {
    const result = findConflicts([
      slot("a", "10:00", "11:00"),
      slot("b", "10:30", "11:30"),
      slot("c", "11:30", "12:00"),
      slot("d", "10:00", "12:00", { activityStatus: "CANCELLED" }),
    ]);
    expect(result.get("a")).toEqual(["b"]);
    expect(result.get("b")).toEqual(["a"]);
    expect(result.has("c")).toBe(false);
    expect(result.has("d")).toBe(false);
  });
  it("can limit overlaps to one location", () => {
    const slots = [
      slot("a", "10:00", "11:00", { mapPointId: "x" }),
      slot("b", "10:00", "11:00", { mapPointId: "y" }),
      slot("c", "10:00", "11:00", { mapPointId: "x" }),
    ];
    expect(findConflicts(slots, { samePlaceOnly: true }).get("a")).toEqual(["c"]);
  });
  it("derives the live state", () => {
    const s = slot("a", "10:00", "11:00");
    expect(liveState(s, Date.parse("2027-01-30T09:00:00Z"))).toBe("upcoming");
    expect(liveState(s, Date.parse("2027-01-30T10:00:00Z"))).toBe("live");
    expect(liveState(s, Date.parse("2027-01-30T11:00:00Z"))).toBe("ended");
  });
  it("puts urgent announcements above pinned promotions", () => {
    const at = "2027-01-01T00:00:00Z";
    const order = sortAnnouncements([
      { id: "pinned", priority: "NORMAL" as const, pinned: true, publishedAt: at },
      { id: "urgent", priority: "URGENT" as const, pinned: false, publishedAt: at },
      { id: "plain", priority: "NORMAL" as const, pinned: false, publishedAt: at },
    ]).map((a) => a.id);
    expect(order).toEqual(["urgent", "pinned", "plain"]);
  });
  it("matches all words, ignoring case and accents", () => {
    expect(matchesQuery("cafe dance", ["Café", "Dance floor"])).toBe(true);
    expect(matchesQuery("cafe opera", ["Café"])).toBe(false);
  });
});

describe("content schemas", () => {
  const schema = buildSchema(RESOURCES.activities.fields);
  const valid = {
    title: "Talk",
    category: "TALK",
    startAt: "2027-01-30T10:00:00Z",
    endAt: "2027-01-30T11:00:00Z",
  };
  it("accepts the required fields alone", () => {
    expect(schema.safeParse(valid).success).toBe(true);
  });
  it("rejects unknown keys, bad links and missing titles", () => {
    expect(schema.safeParse({ ...valid, status: "PUBLISHED" }).success).toBe(false);
    expect(schema.safeParse({ ...valid, registrationUrl: "javascript:alert(1)" }).success).toBe(
      false,
    );
    expect(schema.safeParse({ ...valid, title: " " }).success).toBe(false);
  });
  it("lets optional fields be cleared and updates be partial", () => {
    expect(schema.parse({ ...valid, host: "" }).host).toBeNull();
    expect(buildUpdateSchema(RESOURCES.activities.fields).parse({ title: "New" })).toEqual({
      title: "New",
    });
  });
});

describe("permissions", () => {
  it("limits each role", () => {
    expect(can(["SUPER_ADMIN"], "users", "write")).toBe(true);
    expect(can(["OPERATIONS_ADMIN"], "users", "write")).toBe(false);
    expect(can(["CONTENT_MANAGER"], "activities", "review")).toBe(true);
    expect(can(["CONTENT_MANAGER"], "businesses", "write")).toBe(false);
    expect(can(["CONTENT_MANAGER"], "events", "write")).toBe(false);
    expect(can(["CONTENT_MODERATOR"], "activities", "write")).toBe(false);
    expect(can([], "cultures", "read")).toBe(false);
  });
});
