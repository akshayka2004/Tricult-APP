/** Converts between stored records and what form controls hold. */
import { type FieldDef, isoToZonedInput, zonedInputToIso } from "@tricult/shared";

export type FormValue = string | boolean | string[];
export type FormState = Record<string, FormValue>;

const isList = (f: FieldDef) => f.type === "list" || f.type === "mediaList";

export function toForm(
  fields: readonly FieldDef[],
  record: Record<string, unknown> | undefined,
  timeZone: string,
): FormState {
  return Object.fromEntries(
    fields.map((f): [string, FormValue] => {
      const value = record?.[f.name] ?? f.defaultValue;
      if (f.type === "boolean") return [f.name, value === true];
      if (f.type === "mediaList") return [f.name, (value as string[] | undefined) ?? []];
      // Lists are edited as one entry per line.
      if (f.type === "list") return [f.name, ((value as string[] | undefined) ?? []).join("\n")];
      if (value === null || value === undefined) return [f.name, ""];
      if (f.type === "datetime") return [f.name, isoToZonedInput(value as string, timeZone)];
      return [f.name, String(value)];
    }),
  );
}

export function fromForm(
  fields: readonly FieldDef[],
  state: FormState,
  timeZone: string,
): Record<string, unknown> {
  return Object.fromEntries(
    fields.map((f): [string, unknown] => {
      const value = state[f.name]!;
      if (f.type === "boolean") return [f.name, value];
      if (isList(f)) {
        const items = Array.isArray(value) ? value : String(value).split("\n");
        return [f.name, items.map((v) => v.trim()).filter(Boolean)];
      }
      const text = String(value).trim();
      if (!text) return [f.name, f.required ? "" : null];
      if (f.type === "integer" || f.type === "number") return [f.name, Number(text)];
      if (f.type === "datetime") return [f.name, zonedInputToIso(text, timeZone)];
      return [f.name, text];
    }),
  );
}

/** Only the fields that differ, so an update does not overwrite unrelated edits. */
export function changed(before: Record<string, unknown>, after: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(after).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(before[k])),
  );
}
