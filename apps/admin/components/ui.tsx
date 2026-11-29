"use client";

import { type ContentStatus, labelFor } from "@tricult/shared";
import { type ReactNode, useState } from "react";

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-center gap-3">
      <h1 className="mr-auto text-3xl">{title}</h1>
      {children}
    </header>
  );
}

const STATUS_STYLE: Record<ContentStatus, string> = {
  PUBLISHED: "bg-lime",
  DRAFT: "bg-cream border border-ink/30",
  IN_REVIEW: "bg-acid",
  ARCHIVED: "bg-ink text-white",
};

export const StatusBadge = ({ status }: { status: ContentStatus }) => (
  <span
    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_STYLE[status]}`}
  >
    {labelFor(status)}
  </span>
);

export const DemoBadge = () => (
  <span className="inline-block rounded-full bg-pink px-2.5 py-0.5 text-xs font-bold text-ink">
    Sample
  </span>
);

export function Notice({
  tone = "error",
  children,
}: {
  tone?: "error" | "success" | "warning";
  children: ReactNode;
}) {
  const style = {
    error: "border-danger bg-red-50 text-danger",
    success: "border-ink bg-lime/30",
    warning: "border-ink bg-acid/50",
  }[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-lg border-2 p-3 ${style}`}
    >
      {children}
    </div>
  );
}

export const Loading = () => (
  <p role="status" className="animate-pulse p-6 text-muted">
    Loading…
  </p>
);

export function Failure({ error, retry }: { error: Error; retry?: () => void }) {
  return (
    <Notice>
      <p>{error.message}</p>
      {retry && (
        <button className="btn mt-2" onClick={retry}>
          Try again
        </button>
      )}
    </Notice>
  );
}

/** A button that asks for a second, explicit click before doing something hard to undo. */
export function ConfirmButton({
  label,
  question,
  onConfirm,
  disabled,
}: {
  label: string;
  question: string;
  onConfirm: () => void;
  disabled?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button
        type="button"
        className="btn btn-danger"
        disabled={disabled}
        onClick={() => setAsking(true)}
      >
        {label}
      </button>
    );
  }
  return (
    <span role="group" className="inline-flex flex-wrap items-center gap-2">
      <span className="text-sm font-bold text-danger">{question}</span>
      <button
        type="button"
        className="btn btn-dark"
        disabled={disabled}
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        Yes, {label.toLowerCase()}
      </button>
      <button type="button" className="btn" onClick={() => setAsking(false)}>
        Cancel
      </button>
    </span>
  );
}

export function Pager({
  page,
  pageSize,
  total,
  onChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center gap-3">
      <button className="btn" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span className="text-sm">
        Page {page} of {pages} · {total} item{total === 1 ? "" : "s"}
      </span>
      <button className="btn" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </nav>
  );
}
