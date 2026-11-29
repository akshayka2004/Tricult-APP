"use client";

import {
  EVENT_MODULES,
  type FieldDef,
  isFieldReleased,
  isModuleReleased,
  labelFor,
  type ResourceKey,
  RESOURCES,
} from "@tricult/shared";
import { useId } from "react";
import type { FormState, FormValue } from "@/lib/form";
import { useOptions } from "@/lib/hooks";
import { MediaPicker } from "./MediaPicker";

type Errors = Record<string, string>;

function RelationSelect({
  field,
  value,
  onChange,
  ...aria
}: {
  field: FieldDef;
  value: string;
  onChange: (value: string) => void;
  id: string;
  "aria-invalid": boolean;
}) {
  const target = field.relation as ResourceKey;
  const options = useOptions(target);
  const title = RESOURCES[target].titleField;
  return (
    <select {...aria} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{field.required ? "Choose…" : "None"}</option>
      {options.data?.map((o) => (
        <option key={o.id} value={o.id}>
          {String(o[title])}
          {o.status !== "PUBLISHED" ? ` (${labelFor(o.status).toLowerCase()})` : ""}
        </option>
      ))}
    </select>
  );
}

function Control({
  field,
  value,
  onChange,
  id,
  invalid,
}: {
  field: FieldDef;
  value: FormValue;
  onChange: (value: FormValue) => void;
  id: string;
  invalid: boolean;
}) {
  const common = { id, "aria-invalid": invalid, "aria-describedby": `${id}-help` };
  const text = typeof value === "string" ? value : "";

  if (field.name === "enabledModules") {
    const on = new Set(text.split("\n").filter(Boolean));
    return (
      <div className="flex flex-wrap gap-4" id={id}>
        {EVENT_MODULES.filter(isModuleReleased).map((m) => (
          <label key={m} className="flex min-h-10 items-center gap-2">
            <input
              type="checkbox"
              className="size-5 accent-purple"
              checked={on.has(m)}
              onChange={(e) => {
                const next = new Set(on);
                if (e.target.checked) next.add(m);
                else next.delete(m);
                onChange(EVENT_MODULES.filter((x) => next.has(x)).join("\n"));
              }}
            />
            {labelFor(m.toUpperCase())}
          </label>
        ))}
      </div>
    );
  }

  switch (field.type) {
    case "boolean":
      return (
        <input
          {...common}
          type="checkbox"
          className="size-6 accent-purple"
          checked={value === true}
          onChange={(e) => onChange(e.target.checked)}
        />
      );
    case "textarea":
    case "list":
      return (
        <textarea
          {...common}
          className="input"
          rows={field.type === "list" ? 3 : 5}
          value={text}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "enum":
      return (
        <select
          {...common}
          className="input"
          value={text}
          onChange={(e) => onChange(e.target.value)}
        >
          {!field.defaultValue && <option value="">Choose…</option>}
          {field.options!.map((o) => (
            <option key={o} value={o}>
              {labelFor(o)}
            </option>
          ))}
        </select>
      );
    case "relation":
      return <RelationSelect {...common} field={field} value={text} onChange={onChange} />;
    case "media":
      return (
        <MediaPicker
          label={field.label}
          value={text ? [text] : []}
          onChange={(v) => onChange(v[0] ?? "")}
        />
      );
    case "mediaList":
      return (
        <MediaPicker multiple label={field.label} value={value as string[]} onChange={onChange} />
      );
    case "color":
      return (
        <div className="flex gap-2">
          <input
            type="color"
            aria-label={`Pick ${field.label.toLowerCase()}`}
            className="h-11 w-14 rounded border border-ink/40"
            value={/^#[0-9a-f]{6}$/i.test(text) ? text : "#5b1fbf"}
            onChange={(e) => onChange(e.target.value)}
          />
          <input
            {...common}
            className="input"
            placeholder="Not set"
            value={text}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      );
    default: {
      const type = {
        datetime: "datetime-local",
        integer: "number",
        number: "number",
        email: "email",
        url: "url",
      }[field.type as string];
      return (
        <input
          {...common}
          className="input"
          type={type ?? "text"}
          step={field.type === "number" ? "any" : undefined}
          min={field.min}
          max={field.type === "integer" || field.type === "number" ? field.max : undefined}
          value={text}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    }
  }
}

export function FieldsForm({
  fields,
  state,
  errors,
  timeZone,
  onChange,
}: {
  fields: readonly FieldDef[];
  state: FormState;
  errors: Errors;
  timeZone: string;
  onChange: (name: string, value: FormValue) => void;
}) {
  const prefix = useId();
  const wide = new Set(["textarea", "list", "media", "mediaList"]);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {fields
        .filter((f) => isFieldReleased(f.name))
        .map((field) => {
          const id = `${prefix}-${field.name}`;
          const error = errors[field.name];
          const grouped = wide.has(field.type) || field.name === "enabledModules";
          const help =
            field.name === "enabledModules"
              ? "Untick a module to hide it in the app."
              : (field.help ??
                (field.type === "datetime"
                  ? `Event time (${timeZone}).`
                  : field.type === "list"
                    ? "One per line."
                    : undefined));
          return (
            <div key={field.name} className={grouped ? "md:col-span-2" : undefined}>
              <label htmlFor={id} className="mb-1 block text-sm font-bold">
                {field.label}
                {field.required && <span className="text-danger"> *</span>}
              </label>
              <Control
                field={field}
                id={id}
                invalid={!!error}
                value={state[field.name]!}
                onChange={(v) => onChange(field.name, v)}
              />
              <p
                id={`${id}-help`}
                className={`mt-1 text-sm ${error ? "font-bold text-danger" : "text-muted"}`}
              >
                {error ?? help}
              </p>
            </div>
          );
        })}
    </div>
  );
}
