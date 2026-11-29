"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { api } from "@/lib/api";
import { type Media, useCan, useMedia } from "@/lib/hooks";
import { Failure, Notice } from "./ui";

export function UploadForm({ onUploaded }: { onUploaded?: (media: Media) => void }) {
  const client = useQueryClient();
  const file = useRef<HTMLInputElement>(null);
  const [altText, setAlt] = useState("");
  const [rightsOwner, setRights] = useState("");
  const upload = useMutation({
    mutationFn: () => {
      const form = new FormData();
      const chosen = file.current?.files?.[0];
      if (chosen) form.append("file", chosen);
      form.append("altText", altText);
      form.append("rightsOwner", rightsOwner);
      return api<Media>("admin/media", { method: "POST", body: form });
    },
    onSuccess: (media) => {
      client.invalidateQueries({ queryKey: ["media"] });
      setAlt("");
      if (file.current) file.current.value = "";
      onUploaded?.(media);
    },
  });
  // Not a <form>, so it can sit inside the content form.
  return (
    <fieldset className="grid gap-2 rounded-lg border border-dashed border-ink/40 p-3 sm:grid-cols-2">
      <legend className="px-1 text-sm font-bold">Upload an image</legend>
      <label className="sm:col-span-2">
        <span className="text-sm">JPEG, PNG or WebP, up to 10 MB</span>
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="input" />
      </label>
      <label>
        <span className="text-sm">Description for screen readers</span>
        <input className="input" value={altText} onChange={(e) => setAlt(e.target.value)} />
      </label>
      <label>
        <span className="text-sm">Rights owner or source</span>
        <input className="input" value={rightsOwner} onChange={(e) => setRights(e.target.value)} />
      </label>
      {upload.isError && (
        <div className="sm:col-span-2">
          <Notice>
            {upload.error.message}
            {(upload.error as { details?: { field: string; message: string }[] }).details?.map(
              (d) => (
                <div key={d.field}>
                  {d.field}: {d.message}
                </div>
              ),
            )}
          </Notice>
        </div>
      )}
      <button
        type="button"
        className="btn btn-primary justify-self-start"
        disabled={upload.isPending}
        onClick={() => upload.mutate()}
      >
        {upload.isPending ? "Uploading…" : "Upload"}
      </button>
    </fieldset>
  );
}

/** Chooses one image, or several for a gallery. */
export function MediaPicker({
  value,
  onChange,
  multiple,
  label,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  multiple?: boolean;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const media = useMedia(search);
  const can = useCan();
  const byId = new Map(media.data?.items.map((m) => [m.id, m]));

  const toggle = (id: string) => {
    if (!multiple) {
      onChange([id]);
      setOpen(false);
    } else onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {value.map((id) => (
          <figure key={id} className="w-28">
            {byId.get(id) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={byId.get(id)!.url}
                alt={byId.get(id)!.altText}
                className="h-20 w-28 rounded-lg object-cover"
              />
            ) : (
              <div className="grid h-20 w-28 place-items-center rounded-lg bg-line text-xs">
                Selected
              </div>
            )}
            <button
              type="button"
              className="link text-xs"
              onClick={() => onChange(value.filter((v) => v !== id))}
            >
              Remove
            </button>
          </figure>
        ))}
        <button type="button" className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Close library" : `Choose ${label.toLowerCase()}`}
        </button>
      </div>
      {open && (
        <div className="space-y-3 rounded-lg border border-line bg-white p-3">
          <input
            className="input"
            placeholder="Search images"
            aria-label="Search images"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {media.isError && <Failure error={media.error} retry={() => media.refetch()} />}
          <div className="grid max-h-72 grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-2 overflow-auto">
            {media.data?.items.map((m) => (
              <button
                type="button"
                key={m.id}
                onClick={() => toggle(m.id)}
                aria-pressed={value.includes(m.id)}
                className={`cursor-pointer overflow-hidden rounded-lg border-4 ${value.includes(m.id) ? "border-purple" : "border-transparent"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.url}
                  alt={m.altText}
                  loading="lazy"
                  className="h-20 w-full object-cover"
                />
              </button>
            ))}
          </div>
          {media.data?.items.length === 0 && <p className="text-muted">No images found.</p>}
          {can("media", "write") && <UploadForm onUploaded={(m) => toggle(m.id)} />}
        </div>
      )}
    </div>
  );
}
