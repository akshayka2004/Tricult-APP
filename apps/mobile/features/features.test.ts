/// <reference types="node" />
import { readFileSync } from "node:fs";
import { type Activity, MAP_RELEASED } from "@tricult/shared";
import { describe, expect, it } from "vitest";
import { colors } from "../constants/theme";
import { contrast, readableOn } from "../utils/color";
import { filterActivities, groupByDay, highlightDay, planConflicts, upcoming } from "./programme";
import { planReminder, reminderChanges } from "./reminders";

const activity = (id: string, startAt: string, endAt: string, extra: Partial<Activity> = {}) =>
  ({
    id,
    title: id,
    description: null,
    category: "TALK",
    customCategory: null,
    cultureId: null,
    mapPointId: null,
    host: null,
    activityStatus: "SCHEDULED",
    startAt,
    endAt,
    ...extra,
  }) as Activity;

const zone = "Asia/Kolkata";
// 23:30 UTC on the 29th is already the 30th in India.
const late = activity("late", "2027-01-29T23:30:00Z", "2027-01-30T00:30:00Z");
const noon = activity("noon", "2027-01-30T06:30:00Z", "2027-01-30T07:30:00Z", {
  category: "WORKSHOP",
});
const next = activity("next", "2027-01-31T12:00:00Z", "2027-01-31T13:00:00Z");
const all = [next, noon, late];

describe("programme", () => {
  it("groups by the event's days in time order", () => {
    expect(groupByDay(all, zone).map((g) => [g.day, g.data.map((a) => a.id)])).toEqual([
      ["2027-01-30", ["late", "noon"]],
      ["2027-01-31", ["next"]],
    ]);
  });
  it("combines day, time, category and search filters", () => {
    const ids = (f: Parameters<typeof filterActivities>[1]) =>
      filterActivities(all, f, zone).map((a) => a.id);
    expect(ids({ day: "2027-01-30", time: "morning" })).toEqual(["late"]);
    expect(ids({ categories: ["WORKSHOP"] })).toEqual(["noon"]);
    expect(ids({ query: "NEXT" })).toEqual(["next"]);
    expect(ids({ cultureId: "none" })).toEqual([]);
  });
  it("highlights today, else the next day with activities", () => {
    expect(highlightDay(all, zone, Date.parse("2027-01-01T00:00:00Z"))).toMatchObject({
      day: "2027-01-30",
      isToday: false,
    });
    expect(highlightDay(all, zone, Date.parse("2027-01-31T01:00:00Z"))?.isToday).toBe(true);
    expect(highlightDay(all, zone, Date.parse("2027-03-01T00:00:00Z"))).toBeNull();
  });
  it("lists only what is still to come", () => {
    expect(upcoming(all, Date.parse("2027-01-30T12:00:00Z")).map((a) => a.id)).toEqual(["next"]);
  });
  it("names clashing saved activities", () => {
    const other = activity("other", noon.startAt, noon.endAt);
    expect(planConflicts([noon, other]).get("noon")).toEqual(["other"]);
  });
});

describe("reminders", () => {
  const now = Date.parse("2027-01-30T00:00:00Z");
  const at = planReminder(noon, now)!.toISOString();
  it("fires fifteen minutes early and never in the past", () => {
    expect(at).toBe("2027-01-30T06:15:00.000Z");
    expect(planReminder(noon, Date.parse(noon.startAt))).toBeNull();
  });
  it("follows schedule changes and cancellations", () => {
    const saved = { noon: { at } };
    expect(reminderChanges(saved, [noon], now)).toEqual([]);
    const moved = { ...noon, startAt: "2027-01-30T08:00:00Z" };
    expect(reminderChanges(saved, [moved], now)).toEqual([{ id: "noon", activity: moved }]);
    const off = { ...noon, activityStatus: "CANCELLED" as const };
    expect(reminderChanges(saved, [off], now)).toEqual([{ id: "noon", activity: null }]);
    expect(reminderChanges(saved, [], now)).toEqual([{ id: "noon", activity: null }]);
  });
});

describe("release switches", () => {
  it("keeps the native settings in step with the shared map switch", () => {
    const read = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8");
    expect(read("../app.config.ts")).toContain(`MAP_RELEASED: boolean = ${MAP_RELEASED};`);
    const excluded = JSON.parse(read("../package.json")).expo.autolinking.exclude;
    expect(excluded.includes("expo-location")).toBe(!MAP_RELEASED);
  });
});

describe("colour", () => {
  it("keeps text readable on every brand colour", () => {
    for (const colour of [colors.orange, colors.purple, colors.pink, colors.acid, colors.cobalt]) {
      expect(contrast(colour, readableOn(colour))).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(colors.cream, colors.muted)).toBeGreaterThanOrEqual(4.5);
  });
});
