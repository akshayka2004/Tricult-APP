"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ContentStatus, type Subject } from "@tricult/shared";
import { api } from "@/lib/api";
import { useCan } from "@/lib/hooks";
import { ConfirmButton, Notice } from "./ui";

/** Publish, unpublish, review and archive controls allowed for this role. */
export function StatusActions({
  path,
  subject,
  status,
  onDeleted,
  disabled,
}: {
  /** API path of the item, for example "admin/content/faqs/<id>". */
  path: string;
  subject: Subject;
  status: ContentStatus;
  onDeleted?: () => void;
  disabled?: boolean;
}) {
  const can = useCan();
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries();
  const set = useMutation({
    mutationFn: (next: ContentStatus) =>
      api(`${path}/status`, { method: "POST", body: { status: next } }),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: () => api(path, { method: "DELETE" }),
    onSuccess: () => onDeleted?.(),
  });
  const busy = set.isPending || remove.isPending || disabled;
  const review = can(subject, "review");
  const button = (label: string, next: ContentStatus, tone = "") => (
    <button
      type="button"
      className={`btn ${tone}`}
      disabled={busy}
      onClick={() => set.mutate(next)}
    >
      {label}
    </button>
  );
  return (
    <div className="flex flex-wrap items-center gap-2">
      {review &&
        status !== "PUBLISHED" &&
        status !== "ARCHIVED" &&
        button(
          status === "IN_REVIEW" ? "Approve and publish" : "Publish",
          "PUBLISHED",
          "btn-primary",
        )}
      {status === "DRAFT" &&
        can(subject, "write") &&
        !review &&
        button("Send for review", "IN_REVIEW")}
      {status === "DRAFT" && review && button("Send for review", "IN_REVIEW")}
      {review && status === "IN_REVIEW" && button("Reject to draft", "DRAFT")}
      {review && status === "PUBLISHED" && button("Unpublish", "DRAFT")}
      {review && status === "ARCHIVED" && button("Restore as draft", "DRAFT")}
      {review && status !== "ARCHIVED" && button("Archive", "ARCHIVED")}
      {onDeleted && can(subject, "delete") && status !== "PUBLISHED" && (
        <ConfirmButton
          label="Delete"
          question="Delete permanently?"
          disabled={busy}
          onConfirm={() => remove.mutate()}
        />
      )}
      {(set.error || remove.error) && <Notice>{(set.error ?? remove.error)!.message}</Notice>}
    </div>
  );
}
