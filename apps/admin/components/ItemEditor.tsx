"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type AdminRecord, buildSchema, type FieldDef, type Subject } from "@tricult/shared";
import Link from "next/link";
import { type FormEvent, type ReactNode, useState } from "react";
import { api, RequestError } from "@/lib/api";
import { changed, type FormState, fromForm, toForm } from "@/lib/form";
import { useCan } from "@/lib/hooks";
import { FieldsForm } from "./FieldsForm";
import { StatusActions } from "./StatusActions";
import { DemoBadge, Failure, Loading, Notice, PageHeader, StatusBadge } from "./ui";

interface Props {
  /** API collection, for example "admin/content/faqs". */
  collection: string;
  subject: Subject;
  fields: readonly FieldDef[];
  /** Id of an existing item; omitted to create one. */
  id?: string;
  singular: string;
  titleField: string;
  timeZone: string;
  createQuery?: string;
  initial?: Record<string, unknown>;
  backHref: string;
  onCreated: (record: AdminRecord) => void;
  onDeleted?: () => void;
  extra?: (record: AdminRecord) => ReactNode;
}

export function ItemEditor(props: Props) {
  const record = useQuery({
    queryKey: ["item", props.collection, props.id],
    queryFn: () => api<AdminRecord>(`${props.collection}/${props.id}`),
    enabled: !!props.id,
  });
  if (props.id && record.isPending) return <Loading />;
  if (record.isError) return <Failure error={record.error} retry={() => record.refetch()} />;
  // Remounting after each save reloads the form from the stored values.
  return <Editor key={record.data?.updatedAt ?? "new"} {...props} record={record.data} />;
}

function Editor({
  collection,
  subject,
  fields,
  singular,
  titleField,
  timeZone,
  createQuery = "",
  initial,
  backHref,
  onCreated,
  onDeleted,
  extra,
  record,
}: Props & { record?: AdminRecord }) {
  const can = useCan();
  const client = useQueryClient();
  const [state, setState] = useState<FormState>(() => toForm(fields, record ?? initial, timeZone));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const live = record?.status === "PUBLISHED";
  const editable = can(subject, "write") && (!live || can(subject, "review"));

  const save = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      record
        ? api<AdminRecord>(`${collection}/${record.id}`, { method: "PATCH", body })
        : api<AdminRecord>(`${collection}${createQuery}`, { method: "POST", body }),
    onSuccess: async (result) => {
      setSaved(true);
      setDirty(false);
      await client.invalidateQueries();
      if (!record) onCreated(result);
    },
    onError: (error) => {
      if (error instanceof RequestError) {
        setErrors(Object.fromEntries(error.details.map((d) => [d.field, d.message])));
      }
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSaved(false);
    let body: Record<string, unknown>;
    try {
      body = fromForm(fields, state, timeZone);
    } catch (error) {
      setErrors({ form: (error as Error).message });
      return;
    }
    const parsed = buildSchema(fields).safeParse(body);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    if (record) {
      const original = fromForm(fields, toForm(fields, record, timeZone), timeZone);
      const patch = changed(original, body);
      if (!Object.keys(patch).length) {
        setSaved(true);
        return;
      }
      save.mutate(patch);
    } else save.mutate(body);
  };

  const failedCount = Object.keys(errors).length;
  return (
    <>
      <PageHeader title={record ? String(record[titleField]) : `New ${singular}`}>
        <Link href={backHref} className="link">
          Back to list
        </Link>
      </PageHeader>
      {record && (
        <div className="card mb-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={record.status} />
            {record.isDemo && <DemoBadge />}
            <span className="text-sm text-muted">
              {live
                ? "Attendees can see this. Saved changes appear in the app within a minute."
                : "Attendees cannot see this yet."}
            </span>
          </div>
          <StatusActions
            path={`${collection}/${record.id}`}
            subject={subject}
            status={record.status}
            onDeleted={onDeleted}
            disabled={dirty}
          />
          {dirty && <p className="text-sm text-muted">Save your changes before changing status.</p>}
        </div>
      )}
      <form onSubmit={submit} noValidate className="card space-y-4">
        {!editable && <Notice tone="warning">Your role can view this but not change it.</Notice>}
        <fieldset disabled={!editable || save.isPending}>
          <FieldsForm
            fields={fields}
            state={state}
            errors={errors}
            timeZone={timeZone}
            onChange={(name, value) => {
              setDirty(true);
              setSaved(false);
              setState((s) => ({ ...s, [name]: value }));
            }}
          />
        </fieldset>
        {failedCount > 0 && <Notice>{errors.form ?? "Check the highlighted fields."}</Notice>}
        {save.isError && failedCount === 0 && <Notice>{save.error.message}</Notice>}
        {saved && <Notice tone="success">Saved.</Notice>}
        {editable && (
          <button type="submit" className="btn btn-primary" disabled={save.isPending}>
            {save.isPending ? "Saving…" : record ? "Save changes" : "Create draft"}
          </button>
        )}
      </form>
      {record && extra?.(record)}
    </>
  );
}
