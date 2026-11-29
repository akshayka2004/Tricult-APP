import { buildSchema, RESOURCES } from "@tricult/shared";
import { describe, expect, it } from "vitest";
import { changed, fromForm, toForm } from "./form";

const fields = RESOURCES.activities.fields;
const zone = "Asia/Kolkata";

describe("content forms", () => {
  const record = {
    title: "Talk",
    category: "TALK",
    startAt: "2027-01-30T12:35:00.000Z",
    endAt: "2027-01-30T13:35:00.000Z",
    capacity: 30,
    featured: true,
  };

  it("shows times in the event zone and sends them back unchanged", () => {
    const form = toForm(fields, record, zone);
    expect(form.startAt).toBe("2027-01-30T18:05");
    const sent = fromForm(fields, form, zone);
    expect(sent).toMatchObject({ ...record, host: null });
    expect(buildSchema(fields).safeParse(sent).success).toBe(true);
  });

  it("starts new items with defaults and flags missing required values", () => {
    const form = toForm(fields, undefined, zone);
    expect(form.activityStatus).toBe("SCHEDULED");
    const result = buildSchema(fields).safeParse(fromForm(fields, form, zone));
    expect(result.success).toBe(false);
  });

  it("turns lines into lists", () => {
    const culture = RESOURCES.cultures.fields;
    const form = toForm(culture, { tags: ["a", "b"] }, zone);
    expect(form.tags).toBe("a\nb");
    expect(fromForm(culture, { ...form, tags: " a \n\n c " }, zone).tags).toEqual(["a", "c"]);
  });

  it("sends only what changed", () => {
    expect(changed({ a: 1, b: [1] }, { a: 2, b: [1] })).toEqual({ a: 2 });
  });
});
