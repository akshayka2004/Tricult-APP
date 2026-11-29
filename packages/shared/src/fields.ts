/**
 * Field definitions are the single description of editable content. The API validates with the
 * zod schema built from them and the dashboard draws its forms from the same list.
 */
import { z } from "zod";

export type FieldType =
  | "text"
  | "textarea"
  | "list"
  | "boolean"
  | "integer"
  | "number"
  | "enum"
  | "datetime"
  | "url"
  | "email"
  | "color"
  | "timezone"
  | "relation"
  | "media"
  | "mediaList";

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: readonly string[];
  /** Resource key the relation points at. */
  relation?: string;
  help?: string;
  min?: number;
  max?: number;
  defaultValue?: string | boolean;
}

const idSchema = z.string().uuid("Choose an item from the list");

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .url("Enter a full web address")
  .refine((v) => /^https?:\/\//i.test(v), "Address must start with http:// or https://");

export function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

function baseSchema(field: FieldDef): z.ZodType {
  switch (field.type) {
    case "text":
      return z
        .string()
        .trim()
        .min(1, "Required")
        .max(field.max ?? 200);
    case "textarea":
      return z
        .string()
        .trim()
        .min(1, "Required")
        .max(field.max ?? 6000);
    case "list":
      return z.array(z.string().trim().min(1).max(200)).max(field.max ?? 40);
    case "boolean":
      return z.boolean();
    case "integer":
      return z
        .number()
        .int("Whole numbers only")
        .min(field.min ?? 0)
        .max(field.max ?? 1_000_000);
    case "number":
      return z
        .number()
        .min(field.min ?? -1_000_000)
        .max(field.max ?? 1_000_000);
    case "enum":
      return z.enum(field.options as [string, ...string[]]);
    case "datetime":
      return z.iso.datetime({ offset: true, message: "Enter a date and time" });
    case "url":
      return httpUrl;
    case "email":
      return z.string().trim().email("Enter a valid email address").max(200);
    case "color":
      return z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #FF5A14");
    case "timezone":
      return z.string().refine(isTimeZone, "Unknown time zone, for example Asia/Kolkata");
    case "relation":
    case "media":
      return idSchema;
    case "mediaList":
      return z.array(idSchema).max(field.max ?? 24);
  }
}

const isListType = (type: FieldType) => type === "list" || type === "mediaList";

function fieldSchema(field: FieldDef): z.ZodType {
  const base = baseSchema(field);
  if (field.required) return base;
  // Lists and booleans keep a value; every other optional field can be cleared with null or "".
  if (isListType(field.type) || field.type === "boolean") return base.optional();
  // A cleared field that has a default is left out, so the default applies.
  if (field.defaultValue !== undefined) {
    return z.preprocess((v) => (v === "" || v === null ? undefined : v), base.optional());
  }
  return z.preprocess((v) => (v === "" ? null : v), base.nullable()).optional();
}

/** Strict object schema: unknown keys are rejected. */
export function buildSchema(fields: readonly FieldDef[]) {
  return z.strictObject(
    Object.fromEntries(fields.map((f) => [f.name, fieldSchema(f)])) as Record<string, z.ZodType>,
  );
}

export function buildUpdateSchema(fields: readonly FieldDef[]) {
  return buildSchema(fields).partial();
}
